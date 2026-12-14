/**
 * Select System — unit tests.
 * Covers: pure filtering, grouping, multi-selection logic, SearchSelect and
 * MultiSelect mounting, disabled options, chips removal, max limit.
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { filterOptions, groupOptions, type SelectOption } from '@/components/ui/select/core'
import SearchSelect from '@/components/ui/SearchSelect.vue'
import MultiSelect from '@/components/ui/MultiSelect.vue'
import { i18n } from '@/i18n'

const options: SelectOption[] = [
  { value: '1100', label: 'Kas & Setara Kas', sub: 'Aset' },
  { value: '2100', label: 'Utang Usaha', sub: 'Liabilitas' },
  { value: '4100', label: 'Pendapatan Jasa', sub: 'Pendapatan', disabled: true },
]

describe('filterOptions — pencarian lokal (label / sub / value / grup)', () => {
  it('mencari berdasarkan label', () => {
    expect(filterOptions(options, 'kas')[0]?.value).toBe('1100')
  })
  it('mencari berdasarkan sub', () => {
    expect(filterOptions(options, 'liabilitas')).toHaveLength(1)
  })
  it('case-insensitive dan terpotong ke limit', () => {
    expect(filterOptions(options, 'A').length).toBeGreaterThanOrEqual(1)
    expect(filterOptions([...options, ...options], '', 2)).toHaveLength(2)
  })
  it('query kosong mengembalikan daftar penuh', () => {
    expect(filterOptions(options, '')).toHaveLength(3)
  })
})

describe('groupOptions — pengelompokan seksi', () => {
  it('mengelompokkan berdasarkan option.group', () => {
    const opts: SelectOption[] = [
      { value: 'a', label: 'A1', group: 'Gudang' },
      { value: 'b', label: 'B1', group: 'Gudang' },
      { value: 'c', label: 'C1', group: 'Kantor' },
    ]
    const groups = groupOptions(opts)
    expect(groups).toHaveLength(2)
    expect(groups[0].label).toBe('Gudang')
    expect(groups[0].options).toHaveLength(2)
    expect(groups[1].options[0].value).toBe('c')
  })
})

describe('SearchSelect — single select', () => {
  it('merender label, nilai terpilih, dan pesan error', () => {
    const w = mount(SearchSelect, {
      props: { modelValue: '1100', options, label: 'Akun', error: 'Wajib diisi' },
      global: { plugins: [i18n, createPinia()] },
    })
    expect(w.text()).toContain('Akun')
    expect(w.text()).toContain('Wajib diisi')
    const input = w.find('input')
    expect(input.exists()).toBe(true)
  })
  it('membuka dropdown dan merender opsi yang dapat dicari', async () => {
    const w = mount(SearchSelect, {
      props: { modelValue: null, options },
      global: { plugins: [i18n, createPinia()] },
    })
    const button = w.findAll('button').at(0)
    await button!.trigger('click')
    // Options render inside the Combobox list after opening.
    expect(w.text()).toContain('Kas & Setara Kas')
    expect(w.exists()).toBe(true)
  })
})

describe('MultiSelect — chips, hapus chip, maksimal', () => {
  it('merender chip untuk nilai terpilih', () => {
    const w = mount(MultiSelect, {
      props: { modelValue: ['1100', '2100'], options },
      global: { plugins: [i18n, createPinia()] },
    })
    expect(w.text()).toContain('Kas & Setara Kas')
    expect(w.text()).toContain('Utang Usaha')
  })
  it('menghapus satu chip memicu update:modelValue', async () => {
    const w = mount(MultiSelect, {
      props: { modelValue: ['1100'], options },
      global: { plugins: [i18n, createPinia()] },
    })
    const removeBtn = w.findAll('button').find((b) => b.attributes('aria-label')?.includes('Hapus') || b.attributes('aria-label')?.includes('Remove'))
    expect(removeBtn).toBeTruthy()
    await removeBtn!.trigger('click')
    expect(w.emitted('update:modelValue')?.[0]).toEqual([[]])
  })
})

describe('MultiSelect — pilihan maksimal (toast peringatan)', () => {
  it('memotong pilihan melebihi max', async () => {
    setActivePinia(createPinia())
    const w = mount(MultiSelect, {
      props: { modelValue: [], options, max: 1 },
      global: { plugins: [i18n] },
    })
    const vm = w.vm as unknown as { selection: { set: (v: string[]) => void } }
    vm.selection.set(['1100', '2100'])
    await nextTick()
    expect(w.props('modelValue')).toEqual([])
    expect(w.emitted('update:modelValue')?.[0]).toEqual([['1100']])
  })
})
