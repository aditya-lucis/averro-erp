<script setup lang="ts">
/**
 * Generic transaction form page — schema-driven (DocTypeDef.form).
 * zod validation, dynamic line items, computed display totals, unsaved
 * changes guard (useFormGuard), draft save, edit mode for DRAFT/REJECTED.
 */
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { docRegistryGet } from '@/modules/registry'
import { useDocDetail, useDocCreate, useDocUpdate } from '@/composables/useResource'
import { useOptionSource } from '@/composables/useOptionSource'
import { useFormGuard } from '@/composables/useFormGuard'
import { useAuthStore } from '@/stores/auth'
import PageHeader from '@/components/domain/PageHeader.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import SearchSelect from '@/components/ui/SearchSelect.vue'
import MoneyInput from '@/components/ui/MoneyInput.vue'
import Checkbox from '@/components/ui/Checkbox.vue'
import DatePicker from '@/components/ui/DatePicker.vue'
import PercentInput from '@/components/ui/PercentInput.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import InlineAlert from '@/components/feedback/InlineAlert.vue'
import { formatIDR } from '@/utils/format'
import type { FieldSchema } from '@/types'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const auth = useAuthStore()

const docKey = route.meta.docKey as string
const def = docRegistryGet(docKey)
const editingId = route.params.id as string | undefined
const fields = computed(() => def.form?.fields ?? [])
const lineSchema = computed(() => def.form?.lines)

const { data: existing } = useDocDetail(def, editingId)

/* Form state */
const model = reactive<Record<string, unknown>>({})
const lines = ref<Record<string, unknown>[]>([])

watch(
  () => existing.value,
  (doc) => {
    if (doc) {
      Object.assign(model, { ...doc, ...doc.meta })
      lines.value = (doc.lines ?? []).map((l) => ({ ...(l as Record<string, unknown>) }))
    }
  },
  { immediate: true },
)

if (!editingId) {
  for (const f of fields.value) {
    model[f.key] = f.defaultValue ?? ''
  }
  if (lineSchema.value) {
    lines.value = [blankLine()]
  }
}

function blankLine(): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  for (const c of lineSchema.value?.columns ?? []) row[c.key] = ''
  return row
}

function addLine() {
  lines.value.push(blankLine())
}
function removeLine(i: number) {
  lines.value.splice(i, 1)
}

function label(l: { id: string; en: string }): string {
  return locale.value === 'id' ? l.id : l.en
}

/* Field + line validation (localized messages; backend 422 mapped via mapFieldErrors). */
const errors = ref<Record<string, string>>({})
const lineErrors = ref<Record<number, Record<string, string>>>({})

function validate(): boolean {
  errors.value = {}
  lineErrors.value = {}
  for (const f of fields.value) {
    const v = model[f.key]
    if (f.required && (v === '' || v === null || v === undefined)) {
      errors.value[f.key] = t('form.requiredField', { field: label(f.label) })
      continue
    }
    if ((f.type === 'money' || f.type === 'number' || f.type === 'qty' || f.type === 'percent') && v !== '' && v !== undefined && !Number.isFinite(Number(v))) {
      errors.value[f.key] = t('form.invalidNumber')
    }
  }
  if (lineSchema.value) {
    const min = lineSchema.value.min ?? 1
    if (lines.value.filter((l) => Object.values(l).some((v) => v !== '' && v !== null && v !== undefined)).length < min) {
      errors.value.__lines = t('form.lineRequired')
    }
    lines.value.forEach((line, li) => {
      for (const c of lineSchema.value!.columns) {
        const v = line[c.key]
        if (c.required && (v === '' || v === null || v === undefined)) {
          ;(lineErrors.value[li] ??= {})[c.key] = t('form.requiredField', { field: label(c.label) })
        }
      }
    })
  }
  return Object.keys(errors.value).length === 0 && Object.keys(lineErrors.value).length === 0
}

/* Display totals: qty × price → dpp, vat 11% (display only — authoritative
 * totals come from the backend Tax Engine). */
const VAT_RATE = 0.11
function computeLine(line: Record<string, unknown>): Record<string, unknown> {
  const qty = Number(line.qty ?? 0)
  const price = Number(line.price ?? 0)
  if (!lineSchema.value?.columns.some((c) => c.key === 'dpp')) return line
  const dpp = qty * price
  return { ...line, dpp, vat: Math.round(dpp * VAT_RATE), total: Math.round(dpp * (1 + VAT_RATE)) }
}
watch(
  lines,
  (ls) => {
    ls.forEach((l, i) => {
      if (Number(l.qty) > 0 && Number(l.price) > 0) lines.value[i] = computeLine(l)
    })
  },
  { deep: true },
)

const totalDpp = computed(() => lines.value.reduce((s, l) => s + Number(l.dpp ?? 0), 0))
const totalVat = computed(() => lines.value.reduce((s, l) => s + Number(l.vat ?? 0), 0))
const grandTotal = computed(() => totalDpp.value + totalVat.value)
const hasLineTotals = computed(() => lineSchema.value?.columns.some((c) => c.key === 'dpp'))

/* Unsaved changes guard — centralized composable (route leave + beforeunload) */
const dirty = ref(false)
watch([model, lines], () => (dirty.value = true), { deep: true })
const { markClean } = useFormGuard({ dirty })

/* Save */
const createMutation = useDocCreate(def)
const updateMutation = useDocUpdate(def, editingId ?? '')
const saving = computed(() => createMutation.isPending.value || updateMutation.isPending.value)

async function save(): Promise<void> {
  if (!validate()) return
  const body: Record<string, unknown> = {}
  for (const f of fields.value) {
    const v = model[f.key]
    body[f.key] = ['money', 'number', 'qty', 'percent'].includes(f.type) ? Number(v ?? 0) : v
  }
  if (lineSchema.value) {
    body.lines = lines.value.filter((l) => Object.values(l).some((v) => v !== '' && v !== null && v !== undefined))
    body.amount = hasLineTotals.value ? grandTotal.value : Number(model.amount ?? 0)
  } else {
    body.amount = Number(model.amount ?? 0)
  }
  // counterparty resolution for partner-typed documents
  if (model.counterpartyId) {
    body.counterparty = { id: model.counterpartyId }
    if (def.module === 'finance' && def.key.includes('ar')) body.customerId = model.counterpartyId
    if (def.module === 'finance' && def.key.includes('ap')) body.vendorId = model.counterpartyId
    if (def.module === 'procurement') body.vendorId = model.counterpartyId
    if (def.module === 'sales') body.customerId = model.counterpartyId
  }
  if (editingId) {
    const res = await updateMutation.mutateAsync(body as never)
    markClean()
    router.push(`/${def.routePath}/${(res as { id: string }).id}`)
  } else {
    const res = await createMutation.mutateAsync(body as never)
    markClean()
    router.push(`/${def.routePath}/${(res as { id: string }).id}`)
  }
}

/* Field rendering helpers */
function optionFor(f: FieldSchema): { value: string; label: string }[] {
  return (f.options ?? []).map((o) => ({ value: o.value, label: label(o.label) }))
}

/** Map schema field types to native input types. */
function inputType(t: FieldSchema['type']): 'text' | 'number' | 'date' | 'month' | 'textarea' {
  if (t === 'textarea') return 'textarea'
  if (t === 'date') return 'date'
  if (t === 'period') return 'month'
  if (t === 'text') return 'text'
  return 'number'
}

const sources = new Map<string, ReturnType<typeof useOptionSource>>()
for (const f of fields.value) {
  if (f.optionSource) sources.set(f.key, useOptionSource(f.optionSource))
}
const lineSources = new Map<string, ReturnType<typeof useOptionSource>>()
for (const c of lineSchema.value?.columns ?? []) {
  if (c.optionSource) lineSources.set(c.key, useOptionSource(c.optionSource))
}
</script>

<template>
  <div>
    <PageHeader :icon="def.icon" :title="editingId ? `${$t('common.edit')} ${label(def.singular)}` : `${$t('common.create')} ${label(def.singular)}`">
      <template #actions>
        <Button variant="secondary" size="sm" @click="router.back()">{{ $t('common.cancel') }}</Button>
        <Button variant="primary" size="sm" :loading="saving" :disabled="!auth.can(`${def.permissionBase}.create`)" @click="save()">
          {{ $t('common.save') }} {{ $t('common.actions').toLowerCase() === 'actions' ? 'Draft' : 'Draft' }}
        </Button>
      </template>
    </PageHeader>

    <ErrorState v-if="editingId && existing?.status && !(def.editableStatuses ?? ['DRAFT', 'REJECTED']).includes(existing.status)"
      :title="$t('common.error')" :detail="$t('journal.locked')" />

    <div v-else class="grid gap-5 xl:grid-cols-3">
      <!-- Main column -->
      <div class="space-y-5 xl:col-span-2">
        <Card :title="$t('common.overview')">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div v-for="f in fields" :key="f.key" :class="f.colSpan === 2 ? 'md:col-span-2' : f.colSpan === 3 ? 'md:col-span-3' : ''">
              <template v-if="f.type === 'searchselect'">
                <SearchSelect v-model="(model as Record<string, unknown>)[f.key] as string"
                  :options="sources.get(f.key)?.data?.value ?? []" :label="label(f.label)" :required="f.required"
                  :error="errors[f.key]" :placeholder="$t('form.selectOption')" clearable />
              </template>
              <template v-else-if="f.type === 'select'">
                <Select v-model="(model as Record<string, unknown>)[f.key] as string" :options="optionFor(f)"
                  :label="label(f.label)" :required="f.required" :error="errors[f.key]" :placeholder="$t('form.selectOption')" />
              </template>
              <template v-else-if="f.type === 'money'">
                <MoneyInput :model-value="Number(model[f.key] ?? 0)" @update:model-value="(model as Record<string, unknown>)[f.key] = $event"
                  :label="label(f.label)" :required="f.required" :error="errors[f.key]" :help="f.help ? label(f.help) : undefined" />
              </template>
              <template v-else-if="f.type === 'date'">
                <DatePicker v-model="(model as Record<string, unknown>)[f.key] as string"
                  :label="label(f.label)" :required="f.required" :error="errors[f.key]" :help="f.help ? label(f.help) : undefined" />
              </template>
              <template v-else-if="f.type === 'checkbox'">
                <Checkbox :model-value="Boolean(model[f.key])" @update:model-value="(model as Record<string, unknown>)[f.key] = $event"
                  :label="label(f.label)" :help="f.help ? label(f.help) : undefined" />
              </template>
              <template v-else-if="f.type === 'percent'">
                <PercentInput :model-value="Number(model[f.key] ?? 0)" @update:model-value="(model as Record<string, unknown>)[f.key] = $event"
                  :label="label(f.label)" :required="f.required" :error="errors[f.key]" :help="f.help ? label(f.help) : undefined" />
              </template>
              <template v-else>
                <Input v-model="(model as Record<string, unknown>)[f.key] as string" :type="inputType(f.type)" :label="label(f.label)"
                  :required="f.required" :error="errors[f.key]" :placeholder="f.placeholder" :help="f.help ? label(f.help) : undefined" />
              </template>
            </div>
          </div>
        </Card>

        <!-- Lines editor -->
        <Card v-if="lineSchema" :title="label(lineSchema.label)">
          <div class="space-y-3">
            <div v-for="(line, i) in lines" :key="i"
              class="grid grid-cols-2 items-end gap-3 rounded-xl bg-slate-50/80 p-3 md:grid-cols-4 dark:bg-slate-800/40">
              <div v-for="c in lineSchema.columns" :key="c.key">
                <template v-if="c.type === 'searchselect'">
                  <SearchSelect v-model="(line as Record<string, unknown>)[c.key] as string"
                    :options="lineSources.get(c.key)?.data?.value ?? []" :label="label(c.label)" :required="c.required"
                    :error="lineErrors[i]?.[c.key]" />
                </template>
                <template v-else-if="c.type === 'money'">
                  <MoneyInput :model-value="Number(line[c.key] ?? 0)" @update:model-value="(line as Record<string, unknown>)[c.key] = $event"
                    :label="label(c.label)" :required="c.required" :error="lineErrors[i]?.[c.key]" />
                </template>
                <template v-else-if="c.type === 'select'">
                  <Select v-model="(line as Record<string, unknown>)[c.key] as string" :options="(c.options ?? []).map((o) => ({ value: o.value, label: label(o.label) }))"
                    :label="label(c.label)" :required="c.required" />
                </template>
                <template v-else>
                  <Input v-model="(line as Record<string, unknown>)[c.key] as string" :type="inputType(c.type)" :label="label(c.label)"
                    :required="c.required" :error="lineErrors[i]?.[c.key]" :step="c.step" />
                </template>
              </div>
              <div class="flex justify-end md:col-span-1">
                <Button variant="ghost" size="sm" class="text-rose-600 dark:text-rose-400" :disabled="lines.length <= 1"
                  @click="removeLine(i)">
                  {{ $t('form.removeLine') }}
                </Button>
              </div>
            </div>
            <Button variant="outline" size="sm" @click="addLine">{{ $t('form.addLine') }}</Button>
          </div>

          <!-- Display totals -->
          <div v-if="hasLineTotals" class="mt-4 flex flex-col items-end gap-1 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
            <p class="flex w-64 justify-between text-slate-500"><span>{{ $t('common.dpp') }}</span><span class="tnum font-medium text-slate-700 dark:text-slate-300">{{ formatIDR(totalDpp) }}</span></p>
            <p class="flex w-64 justify-between text-slate-500"><span>{{ $t('common.vat') }} (PPN-STD)</span><span class="tnum font-medium text-slate-700 dark:text-slate-300">{{ formatIDR(totalVat) }}</span></p>
            <p class="flex w-64 justify-between border-t border-slate-100 pt-1 text-base font-bold dark:border-slate-800"><span>{{ $t('common.grandTotal') }}</span><span class="tnum font-display text-primary-700 dark:text-primary-300">{{ formatIDR(grandTotal) }}</span></p>
            <p class="text-[11px] text-slate-400">* Total tampilan dihitung klien; nilai resmi ditetapkan backend Tax Engine saat posting.</p>
          </div>
        </Card>
      </div>

      <!-- Guidance -->
      <div class="space-y-4">
        <Card :title="$t('common.help')">
          <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
            <li>• {{ $t('form.draftSaved') }} — {{ $t('common.save') }} akan menyimpan dokumen berstatus <b>Draft</b>.</li>
            <li>• Alur persetujuan dimulai dari halaman detail ({{ $t('common.actions') }}).</li>
            <li>• PPN ditampilkan 11% efektif (PMK 131/2024 — DPP 11/12); tarif resmi dari Tax Engine backend.</li>
            <li v-if="errors.__lines" class="text-rose-600 dark:text-rose-400">• {{ errors.__lines }}</li>
          </ul>
        </Card>
        <Card :title="$t('app.demoMode')">
          <InlineAlert kind="info" :detail="$t('app.mockNoticeBody')" />
        </Card>
      </div>
    </div>
  </div>
</template>
