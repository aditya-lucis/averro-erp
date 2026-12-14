/**
 * Hotkeys & permission composable — unit tests.
 * Covers: useHotkeys registration + matching (mod/shift/alt), cleanup on
 * unmount, and usePermission can/canAll/canAny reactive checks.
 */
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { useHotkeys } from '@/composables/useHotkeys'
import { usePermission } from '@/composables/usePermission'
import { useAuthStore } from '@/stores/auth'

describe('useHotkeys — pintasan keyboard terpusat', () => {
  it('memanggil handler untuk mod+k (Ctrl di non-Mac)', () => {
    const spy = vi.fn()
    const w = mount(defineComponent({
      setup() {
        const { register } = useHotkeys()
        register({ 'mod+k': spy })
        return () => h('div')
      },
    }), { global: { plugins: [createPinia()] } })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }))
    expect(spy).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true, cancelable: true }))
    expect(spy).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('kombinasi dengan shift+alt dipisah dengan benar', () => {
    const spy = vi.fn()
    const w = mount(defineComponent({
      setup() {
        const { register } = useHotkeys()
        register({ 'shift+alt+d': spy })
        return () => h('div')
      },
    }), { global: { plugins: [createPinia()] } })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', shiftKey: true, altKey: true, bubbles: true, cancelable: true }))
    expect(spy).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('listener dilepas saat komponen di-unmount (tanpa leak)', () => {
    const spy = vi.fn()
    const w = mount(defineComponent({
      setup() {
        const { register } = useHotkeys()
        register({ 'mod+j': spy })
        return () => h('div')
      },
    }), { global: { plugins: [createPinia()] } })
    w.unmount()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', ctrlKey: true, bubbles: true, cancelable: true }))
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('usePermission — pemeriksaan RBAC reaktif', () => {
  it('can/canAll/canAny atas izin sesi', () => {
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.permissions = ['finance.journal.read', 'finance.journal.approve']
    const { can, canAll, canAny } = usePermission()
    expect(can('finance.journal.read')).toBe(true)
    expect(can('finance.journal.post')).toBe(false)
    expect(canAll(['finance.journal.read', 'finance.journal.approve'])).toBe(true)
    expect(canAll(['finance.journal.read', 'finance.journal.post'])).toBe(false)
    expect(canAny(['finance.journal.post', 'finance.journal.approve'])).toBe(true)
  })

  it('wildcard module (**/rest dan */satu-segmen) dihormati', () => {
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.permissions = ['finance.**']
    const { can } = usePermission()
    expect(can('finance.coa.read')).toBe(true)
    expect(can('finance.journal.post')).toBe(true)
    expect(can('inventory.item.read')).toBe(false)
    // single-segment wildcard: 'finance.*' matches only two-segment permissions
    auth.permissions = ['finance.*']
    expect(can('finance.coa')).toBe(true)
    expect(can('finance.coa.read')).toBe(false)
  })
})
