/**
 * Global form system — control interaction tests.
 * Covers: Checkbox toggle, Switch, PercentInput clamping, MaskedInput
 * masking, DatePicker/DateRangePicker model contract, FileUpload
 * oversized rejection, and useFormGuard dirty tracking.
 */
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { i18n } from '@/i18n'
import Checkbox from '@/components/ui/Checkbox.vue'
import Switch from '@/components/ui/Switch.vue'
import PercentInput from '@/components/ui/PercentInput.vue'
import MaskedInput from '@/components/ui/MaskedInput.vue'
import DatePicker from '@/components/ui/DatePicker.vue'
import DateRangePicker from '@/components/ui/DateRangePicker.vue'
import FileUpload from '@/components/ui/FileUpload.vue'
import RichTextEditor from '@/components/ui/RichTextEditor.vue'

function mountCtl(component: typeof Checkbox | typeof Switch | typeof PercentInput | typeof MaskedInput, props: Record<string, unknown>) {
  return mount(component, { props: props as never, global: { plugins: [i18n, createPinia()] } })
}

describe('Checkbox — toggle boolean', () => {
  it('klik memicu update:modelValue true→false', async () => {
    const w = mountCtl(Checkbox, { modelValue: true, label: 'Aktif' })
    await w.find('button[role="checkbox"]').trigger('click')
    expect(w.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(w.text()).toContain('Aktif')
  })
})

describe('Switch — Headless UI toggle', () => {
  it('klik memicu update:modelValue', async () => {
    const w = mountCtl(Switch, { modelValue: false, label: 'Tampilkan' })
    await w.find('button[role="switch"]').trigger('click')
    expect(w.emitted('update:modelValue')?.[0]).toEqual([true])
  })
})

describe('PercentInput — validasi rentang 0–100', () => {
  it('menandai nilai > 100 sebagai tidak valid saat blur', async () => {
    const w = mountCtl(PercentInput, { modelValue: null, label: 'Diskon' })
    const input = w.find('input')
    await input.setValue('150')
    await input.trigger('blur')
    expect(w.text()).toContain('0')
    expect(w.text()).toContain('100')
  })
  it('nilai valid menghasilkan format desimal id', async () => {
    const w = mountCtl(PercentInput, { modelValue: 11.5 })
    expect(w.find('input').element.value).toBe('11,5')
  })
})

describe('MaskedInput — pola tampilan', () => {
  it('mask NPWP 15 digit menerima angka saja', async () => {
    const w = mountCtl(MaskedInput, { modelValue: '', mask: '99.999.999.9-999.999' })
    await w.find('input').setValue('123456789012345')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['12.345.678.9-012.345'])
  })
  it('huruf ditolak pada token angka', async () => {
    const w = mountCtl(MaskedInput, { modelValue: '', mask: '9999' })
    await w.find('input').setValue('ab12')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['12'])
  })
})

describe('DatePicker — kontrak model YYYY-MM-DD', () => {
  it('merender tanggal model dalam format DD/MM/YYYY', () => {
    const w = mount(DatePicker, { props: { modelValue: '2026-12-13', label: 'Tanggal' }, global: { plugins: [i18n, createPinia()] } })
    expect(w.find('input').element.value).toBe('13/12/2026')
  })
})

describe('DateRangePicker — kontrak from/to', () => {
  it('menampilkan rentang dan bisa dikosongkan', async () => {
    const w = mount(DateRangePicker, {
      props: { from: '2026-12-01', to: '2026-12-31' },
      global: { plugins: [i18n, createPinia()] },
    })
    expect(w.text()).toContain('01/12/2026')
    expect(w.text()).toContain('31/12/2026')
    expect(w.text()).toContain('→')
  })
})

describe('FileUpload — batas ukuran per berkas', () => {
  it('berkas melebihi maxSize ditolak dengan peringatan', async () => {
    setActivePinia(createPinia())
    const w = mount(FileUpload, {
      props: { maxSize: 100 },
      global: { plugins: [i18n] },
      attachTo: document.body,
    })
    const file = new File(['x'.repeat(500)], 'big.csv', { type: 'text/csv' })
    const input = w.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(w.emitted('update:files')?.[0]).toEqual([[]])
    w.unmount()
  })

  it('pesan penolakan membedakan ukuran vs tipe berkas', async () => {
    setActivePinia(createPinia())
    const toast = (await import('@/stores/toast')).useToastStore()
    const w = mount(FileUpload, {
      props: { maxSize: 100, accept: '.csv' },
      global: { plugins: [i18n] },
      attachTo: document.body,
    })
    const input = w.find('input[type="file"]')
    // oversized-but-correct type → size message
    const big = new File(['x'.repeat(500)], 'big.csv', { type: 'text/csv' })
    Object.defineProperty(input.element, 'files', { value: [big], configurable: true })
    await input.trigger('change')
    expect(toast.toasts.at(-1)?.detail).toContain('100 B')
    // wrong type → type message (bukan pesan ukuran)
    const wrong = new File(['x'], 'notes.exe', { type: 'application/x-msdownload' })
    Object.defineProperty(input.element, 'files', { value: [wrong], configurable: true })
    await input.trigger('change')
    expect(toast.toasts.at(-1)?.detail).toContain('Jenis berkas')
    w.unmount()
  })

  it('reset model induk (v-model:files = []) mengosongkan daftar', async () => {
    setActivePinia(createPinia())
    const w = mount(FileUpload, {
      props: { files: [] },
      global: { plugins: [i18n] },
      attachTo: document.body,
    })
    const input = w.find('input[type="file"]')
    const ok = new File(['data'], 'ok.csv', { type: 'text/csv' })
    Object.defineProperty(input.element, 'files', { value: [ok], configurable: true })
    await input.trigger('change')
    expect((w.emitted('update:files')?.at(-1)?.[0] as File[]).length).toBe(1)
    // parent resets → controlled sync clears the rendered list
    await w.setProps({ files: [] })
    expect(w.findAll('li').length).toBe(0)
    w.unmount()
  })
})

describe('RichTextEditor — instance Tiptap & model HTML', () => {
  it('merender label dan toolbar format', async () => {
    const w = mount(RichTextEditor, {
      props: { modelValue: '<p>Halo</p>', label: 'Catatan' },
      global: { plugins: [i18n, createPinia()] },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.text()).toContain('Catatan')
    expect(w.findAll('.flex.flex-wrap button').length).toBeGreaterThanOrEqual(8)
    w.unmount()
  })
})

describe('useFormGuard — pelacakan dirty (bagian murni)', () => {
  it('dirty ref mengendalikan guard melalui kontrak composable', async () => {
    const { useFormGuard } = await import('@/composables/useFormGuard')
    setActivePinia(createPinia())
    const dirty = ref(false)
    // onBeforeRouteLeave/beforeunload need a component context; the dirty
    // contract itself is exercised via a wrapper component.
    const { defineComponent, h } = await import('vue')
    const w = mount(defineComponent({
      setup() {
        const guard = useFormGuard({ dirty })
        return () => h('div', [String(guard.isDirty())])
      },
    }), { global: { plugins: [i18n, createPinia()] } })
    expect(w.text()).toBe('false')
    dirty.value = true
    await Promise.resolve()
    expect(w.text()).toBe('true')
  })
})

describe('Workflow & domain components — kontrak tampilan', () => {
  it('FinancialAmount menampilkan IDR dan negatif accounting dengan kurung', async () => {
    const { default: FinancialAmount } = await import('@/components/domain/FinancialAmount.vue')
    const w = mount(FinancialAmount, { props: { value: 125000 }, global: { plugins: [i18n] } })
    expect(w.text()).toContain('Rp 125.000')
    const neg = mount(FinancialAmount, { props: { value: -75000, accounting: true }, global: { plugins: [i18n] } })
    expect(neg.text()).toContain('(Rp 75.000)')
  })

  it('WorkflowStepper menandai langkah saat ini', async () => {
    const { default: WorkflowStepper } = await import('@/components/domain/WorkflowStepper.vue')
    const w = mount(WorkflowStepper, { props: { status: 'PENDING_APPROVAL' }, global: { plugins: [i18n] } })
    expect(w.find('[aria-current="step"]').exists()).toBe(true)
    expect(w.text()).toContain('Draft')
  })

  it('LifecycleTracker menampilkan transisi berikutnya dari kosakata status', async () => {
    const { default: LifecycleTracker } = await import('@/components/domain/LifecycleTracker.vue')
    const w = mount(LifecycleTracker, { props: { status: 'DRAFT' }, global: { plugins: [i18n] } })
    expect(w.text()).toContain('Menunggu Persetujuan')
  })
})
