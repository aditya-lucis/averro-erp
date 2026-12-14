<script setup lang="ts">
/**
 * 3D warehouse map — selective Three.js usage for spatial stock visualization.
 * Bins are rendered as an InstancedMesh colored by utilization; pointer
 * raycasting drives hover tooltips and click-to-select details. This is the
 * only Three.js page in the app, so it lives in its own lazy route chunk.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useQuery } from '@tanstack/vue-query'
import { api, isMockMode } from '@/api'
import { mulberry32 } from '@/api/mock/rng'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import Badge from '@/components/ui/Badge.vue'
import { formatIDR } from '@/utils/format'
import type { Item, Warehouse } from '@/types'

const route = useRoute()

const { data: warehouses } = useQuery({
  queryKey: ['master', 'warehouses', 'w3d'],
  queryFn: () => api.get<Warehouse[]>('org/warehouses'),
})
const { data: items } = useQuery({
  queryKey: ['master', 'items', 'w3d'],
  queryFn: () => api.get<Item[]>('inventory/items'),
})

const selectedWh = ref('')
const selectedBin = ref<BinInfo | null>(null)
const container = ref<HTMLDivElement | null>(null)

/* ── Bin model (deterministic per warehouse) ──────────────────────────── */

interface BinInfo {
  code: string
  rack: number
  col: number
  level: number
  itemCode: string
  itemName: string
  qty: number
  uom: string
  value: number
  utilization: number
}

const BIN_CAPACITY = 500
const RACK_NAMES = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

function hashCode(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

function buildBins(wh: Warehouse, itemList: Item[]): BinInfo[] {
  const rng = mulberry32(hashCode(wh.id))
  const total = wh.bins
  const levels = 4
  const perRack = Math.max(8, Math.ceil(total / 4 / levels) * 2) // columns per rack
  const _racks = Math.max(2, Math.ceil(total / (perRack * levels)))
  const stocked = itemList
    .map((it) => ({ it, qty: it.stock[wh.id] ?? 0 }))
    .filter((r) => r.qty > 0)
    .sort((a, b) => b.qty * b.it.cost - a.qty * a.it.cost)
  const costByCode = new Map(itemList.map((it) => [it.code, it.cost] as const))

  const bins: BinInfo[] = []
  let si = 0
  let remaining = stocked[0]?.qty ?? 0
  for (let i = 0; i < total; i++) {
    const rack = Math.floor(i / (perRack * levels))
    const within = i % (perRack * levels)
    const col = Math.floor(within / levels)
    const level = within % levels
    const code = `${wh.code}-${RACK_NAMES[rack] ?? String(rack + 1)}-${String(col + 1).padStart(2, '0')}-L${level + 1}`
    let itemCode = ''
    let itemName = ''
    let qty = 0
    let uom = ''
    if (si < stocked.length && rng() > 0.18) {
      const cur = stocked[si]
      const put = Math.min(remaining, Math.round(BIN_CAPACITY * (0.25 + rng() * 0.7)))
      itemCode = cur.it.code
      itemName = cur.it.name
      uom = cur.it.uom
      qty = put
      remaining -= put
      if (remaining <= 0) {
        si += 1
        remaining = stocked[si]?.qty ?? 0
      }
    }
    bins.push({
      code, rack, col, level,
      itemCode, itemName, qty, uom,
      value: qty * (costByCode.get(itemCode) ?? 0),
      utilization: qty / BIN_CAPACITY,
    })
  }
  return bins
}

const bins = computed(() => {
  const wh = currentWh.value
  if (!wh || !items.value) return []
  return buildBins(wh, items.value)
})

const currentWh = computed(() => (warehouses.value ?? []).find((w) => w.id === selectedWh.value) ?? null)

const stats = computed(() => {
  const list = bins.value
  if (!list.length) return null
  const occupied = list.filter((b) => b.qty > 0)
  return {
    total: list.length,
    occupied: occupied.length,
    avgUtil: Math.round((occupied.reduce((s, b) => s + b.utilization, 0) / Math.max(1, occupied.length)) * 100),
    value: occupied.reduce((s, b) => s + b.value, 0),
  }
})

/* ── Three.js scene ───────────────────────────────────────────────────── */

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let mesh: THREE.InstancedMesh | null = null
let raf = 0
let ro: ResizeObserver | null = null
/* Pointer handlers stored so they can be detached on dispose (no leaks). */
let boundMove: ((ev: PointerEvent) => void) | null = null
let boundLeave: (() => void) | null = null
let boundClick: (() => void) | null = null
let raycaster: THREE.Raycaster | null = null
let pointerNdc: THREE.Vector2 | null = null
const baseColors: THREE.Color[] = []
let hoverIdx = -1
let selectedIdx = -1

const COLORS = {
  empty: new THREE.Color('#94a3b8'),
  low: new THREE.Color('#10b981'),
  mid: new THREE.Color('#2563eb'),
  high: new THREE.Color('#f59e0b'),
  full: new THREE.Color('#ef4444'),
  hover: new THREE.Color('#f8fafc'),
  selected: new THREE.Color('#0f172a'),
}

function utilColor(u: number): THREE.Color {
  if (u <= 0) return COLORS.empty
  if (u < 0.4) return COLORS.low
  if (u < 0.7) return COLORS.mid
  if (u < 0.85) return COLORS.high
  return COLORS.full
}

const tooltip = ref<{ x: number; y: number; bin: BinInfo } | null>(null)

function initScene() {
  const el = container.value
  const list = bins.value
  if (!el || !list.length || !currentWh.value) return

  raycaster = new THREE.Raycaster()
  pointerNdc = new THREE.Vector2()
  scene = new THREE.Scene()
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(el.clientWidth, el.clientHeight)
  el.appendChild(renderer.domElement)
  renderer.domElement.style.touchAction = 'none'

  const width = el.clientWidth || 800
  const height = el.clientHeight || 480
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 500)
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.maxPolarAngle = Math.PI / 2.15

  /* lights */
  scene.add(new THREE.AmbientLight(0xffffff, 0.75))
  const dir = new THREE.DirectionalLight(0xffffff, 1.1)
  dir.position.set(18, 30, 12)
  scene.add(dir)

  /* layout constants */
  const binW = 1.7, binD = 1.15, binH = 0.72, gap = 0.18, aisle = 2.6
  const racks = Math.max(...list.map((b) => b.rack)) + 1
  const perRack = Math.max(...list.map((b) => b.col)) + 1

  /* floor */
  const spanX = perRack * (binW + gap) + 4
  const spanZ = racks * (binD * 2 + aisle)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(spanX, spanZ + 4),
    new THREE.MeshLambertMaterial({ color: 0xd8dee9, side: THREE.DoubleSide, transparent: true, opacity: 0.5 }),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  const grid = new THREE.GridHelper(Math.max(spanX, spanZ), 20, 0xb4bfce, 0xd5dce6)
  grid.position.y = 0.01
  scene.add(grid)

  /* building outline */
  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(spanX, racks > 4 ? 5 : 4, spanZ + 2)),
    new THREE.LineBasicMaterial({ color: 0x64748b }),
  )
  shell.position.y = (racks > 4 ? 5 : 4) / 2
  scene.add(shell)

  /* bins as one InstancedMesh */
  const geo = new THREE.BoxGeometry(binW * 0.94, binH * 0.82, binD * 0.82)
  const mat = new THREE.MeshLambertMaterial()
  mesh = new THREE.InstancedMesh(geo, mat, list.length)
  const dummy = new THREE.Object3D()
  baseColors.length = 0
  list.forEach((b, i) => {
    const x = (b.col - (perRack - 1) / 2) * (binW + gap)
    const z = (b.rack - (racks - 1) / 2) * (binD * 2 + aisle)
    const y = binH / 2 + b.level * (binH + 0.14)
    dummy.position.set(x, y, z)
    dummy.updateMatrix()
    mesh!.setMatrixAt(i, dummy.matrix)
    const c = utilColor(b.utilization)
    baseColors.push(c.clone())
    mesh!.setColorAt(i, c)
  })
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)

  /* rack labels as sprites (one canvas per label) */
  const makeLabel = (text: string): THREE.Sprite => {
    const cvs = document.createElement('canvas')
    cvs.width = 64
    cvs.height = 64
    const ctx = cvs.getContext('2d')!
    ctx.fillStyle = '#334155'
    ctx.font = 'bold 44px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 32, 34)
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvs) }))
    sprite.scale.set(1.4, 1.4, 1)
    return sprite
  }
  for (let r = 0; r < racks; r++) {
    const sprite = makeLabel(RACK_NAMES[r] ?? String(r + 1))
    sprite.position.set(-spanX / 2 + 0.8, 1.2, (r - (racks - 1) / 2) * (binD * 2 + aisle))
    scene.add(sprite)
  }

  /* camera framing */
  camera.position.set(spanX * 0.75, Math.max(6, racks * 1.6), spanZ * 0.62)
  controls.target.set(0, 1.5, 0)
  controls.update()
  controls.saveState()

  /* pointer picking */
  const onMove = (ev: PointerEvent) => {
    const rect = renderer!.domElement.getBoundingClientRect()
    const ndc = pointerNdc!
    const rc = raycaster!
    ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
    ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
    rc.setFromCamera(ndc, camera!)
    const hits = rc.intersectObject(mesh!)
    const idx = hits.length ? (hits[0].instanceId ?? -1) : -1
    if (idx !== hoverIdx) {
      if (hoverIdx >= 0 && mesh && hoverIdx !== selectedIdx) mesh.setColorAt(hoverIdx, baseColors[hoverIdx])
      hoverIdx = idx
      if (hoverIdx >= 0 && mesh) mesh.setColorAt(hoverIdx, COLORS.hover)
      if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    if (hoverIdx >= 0) {
      tooltip.value = { x: ev.clientX - rect.left + 14, y: ev.clientY - rect.top + 14, bin: list[hoverIdx] }
      renderer!.domElement.style.cursor = 'pointer'
    } else {
      tooltip.value = null
      renderer!.domElement.style.cursor = 'grab'
    }
  }
  const onClick = () => {
    if (hoverIdx >= 0) {
      if (selectedIdx >= 0 && mesh) mesh.setColorAt(selectedIdx, baseColors[selectedIdx])
      selectedIdx = hoverIdx
      selectedBin.value = list[selectedIdx]
      if (mesh) mesh.setColorAt(selectedIdx, COLORS.selected)
      if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  const onLeave = () => {
    tooltip.value = null
    if (renderer) renderer.domElement.style.cursor = 'grab'
  }
  boundMove = onMove
  boundLeave = onLeave
  boundClick = onClick
  renderer.domElement.addEventListener('pointermove', onMove)
  renderer.domElement.addEventListener('pointerleave', onLeave)
  renderer.domElement.addEventListener('click', onClick)

  /* resize */
  ro = new ResizeObserver(() => {
    if (!renderer || !camera || !el) return
    const w = el.clientWidth
    const h = el.clientHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  })
  ro.observe(el)

  const tick = () => {
    if (!renderer || !scene || !camera) return
    controls?.update()
    renderer.render(scene, camera)
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

function disposeScene() {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  ro = null
  controls?.dispose()
  controls = null
  if (mesh) {
    mesh.geometry.dispose()
    ;(mesh.material as THREE.Material).dispose()
    mesh = null
  }
  if (scene) {
    scene.traverse((obj) => {
      const any = obj as unknown as { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[]; dispose?: () => void }
      any.geometry?.dispose?.()
      const m = any.material
      if (Array.isArray(m)) m.forEach((x) => x.dispose())
      else m?.dispose?.()
    })
    scene = null
  }
  /* Canvas pointer listeners must be detached so they never outlive the renderer. */
  if (renderer) {
    if (boundMove) renderer.domElement.removeEventListener('pointermove', boundMove)
    if (boundLeave) renderer.domElement.removeEventListener('pointerleave', boundLeave)
    if (boundClick) renderer.domElement.removeEventListener('click', boundClick)
  }
  boundMove = null
  boundLeave = null
  boundClick = null
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
  hoverIdx = -1
  selectedIdx = -1
  selectedBin.value = null
  tooltip.value = null
}

watch(selectedWh, () => {
  disposeScene()
  requestAnimationFrame(() => initScene())
})

onMounted(() => {
  const q = typeof route.query.wh === 'string' ? route.query.wh : ''
  selectedWh.value = q || warehouses.value?.[0]?.id || ''
})

watch([warehouses, items], () => {
  if (!selectedWh.value && warehouses.value?.length) selectedWh.value = String(route.query.wh ?? '') || warehouses.value[0].id
  if (selectedWh.value && !scene) initScene()
}, { immediate: true })

onBeforeUnmount(disposeScene)

function resetView() {
  controls?.reset()
}

function kpiTone(u: number): 'positive' | 'negative' | 'warning' {
  return u >= 0.85 ? 'negative' : u >= 0.7 ? 'warning' : 'positive'
}
function badgeTone(u: number): 'success' | 'warning' | 'danger' {
  return u >= 0.85 ? 'danger' : u >= 0.7 ? 'warning' : 'success'
}
const utilKpiTone = computed(() => kpiTone((stats.value?.avgUtil ?? 0) / 100))
const utilBadgeTone = computed(() => badgeTone(selectedBin.value?.utilization ?? 0))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Peta Gudang 3D</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Visualisasi spasial okupansi bin — geser untuk memutar, gulir untuk zoom, klik bin untuk detail</p>
      </div>
      <div class="flex items-center gap-2">
        <Select v-model="selectedWh" class="w-56">
          <option v-for="w in warehouses ?? []" :key="w.id" :value="w.id">{{ w.name }} ({{ w.code }})</option>
        </Select>
        <Button variant="outline" size="sm" @click="resetView">Reset Kamera</Button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total Bin" :value="String(stats?.total ?? 0)" icon="boxes" />
      <KpiCard label="Bin Terisi" :value="String(stats?.occupied ?? 0)" icon="package" tone="positive" />
      <KpiCard label="Okupansi Rata-rata" :value="`${stats?.avgUtil ?? 0}%`" icon="percent" :tone="utilKpiTone" />
      <KpiCard label="Nilai di Gudang" :value="formatIDR(stats?.value ?? 0)" icon="wallet" />
    </div>

    <Card padding="none">
      <div class="relative">
        <div ref="container" class="h-[520px] w-full overflow-hidden rounded-xl" role="img"
          :aria-label="`Peta 3D gudang ${currentWh?.name ?? ''} dengan ${stats?.total ?? 0} bin`" />
        <div v-if="tooltip" class="pointer-events-none absolute z-10 rounded-lg bg-slate-900/95 px-3 py-2 text-xs text-white shadow-lg"
          :style="{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }">
          <p class="font-semibold">{{ tooltip.bin.code }}</p>
          <p v-if="tooltip.bin.qty > 0">{{ tooltip.bin.itemName }} · {{ tooltip.bin.qty }} {{ tooltip.bin.uom }}</p>
          <p v-else>Kosong</p>
          <p>Okupansi: {{ Math.round(tooltip.bin.utilization * 100) }}%</p>
        </div>
        <div class="pointer-events-none absolute left-3 top-3 z-10 rounded-lg border border-slate-200 bg-white/90 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200">
          <p class="mb-1 font-semibold">Legenda okupansi bin</p>
          <ul class="space-y-0.5">
            <li class="flex items-center gap-2"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-slate-400" /> Kosong</li>
            <li class="flex items-center gap-2"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" /> &lt; 40%</li>
            <li class="flex items-center gap-2"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-blue-600" /> 40–70%</li>
            <li class="flex items-center gap-2"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" /> 70–85%</li>
            <li class="flex items-center gap-2"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" /> ≥ 85%</li>
          </ul>
        </div>
      </div>
    </Card>

    <Card v-if="selectedBin" :title="`Bin terpilih: ${selectedBin.code}`">
      <div class="grid gap-3 sm:grid-cols-3">
        <div><p class="text-xs text-slate-400">Item</p><p class="font-medium">{{ selectedBin.itemCode ? `${selectedBin.itemCode} — ${selectedBin.itemName}` : '— (bin kosong)' }}</p></div>
        <div><p class="text-xs text-slate-400">Kuantitas</p><p class="font-medium">{{ selectedBin.qty }} {{ selectedBin.uom || '—' }}</p></div>
        <div><p class="text-xs text-slate-400">Nilai</p><p class="font-medium">{{ formatIDR(selectedBin.value) }}</p></div>
        <div><p class="text-xs text-slate-400">Rak / Level</p><p class="font-medium">Rak {{ RACK_NAMES[selectedBin.rack] ?? selectedBin.rack + 1 }} · Level {{ selectedBin.level + 1 }}</p></div>
        <div><p class="text-xs text-slate-400">Okupansi</p>
          <Badge :tone="utilBadgeTone">{{ Math.round(selectedBin.utilization * 100) }}%</Badge>
        </div>
      </div>
    </Card>

    <div class="flex flex-wrap gap-2">
      <RouterLink to="/inventory/warehouses"><Button variant="outline" size="sm">Master Gudang</Button></RouterLink>
      <RouterLink to="/inventory/stock-ledger"><Button variant="outline" size="sm">Kartu Stok</Button></RouterLink>
    </div>
    <p v-if="isMockMode" class="text-xs text-slate-400">Alokasi item ke bin merupakan representasi demo deterministik (data uji); gudang nyata membaca dari penyimpanan bin backend.</p>
  </div>
</template>
