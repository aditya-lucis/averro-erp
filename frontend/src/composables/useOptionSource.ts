/** Option sources for schema-driven forms/search-selects (cached via TanStack Query). */
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import type { Account, Employee, FiscalPeriod, Item, Partner, Warehouse } from '@/types'

interface OptionRow {
  value: string
  label: string
  sub?: string
}

type Sources = 'accounts' | 'customers' | 'vendors' | 'items' | 'warehouses' | 'employees' | 'departments' | 'companies' | 'periods' | 'taxCodes'

export function useOptionSource(source: string | undefined) {
  const key = computed(() => [source])
  const result = useQuery({
    queryKey: key,
    queryFn: async (): Promise<OptionRow[]> => {
      switch (source as Sources | undefined) {
        case 'accounts': {
          const rows = await api.get<Account[]>('finance/accounts')
          return rows.filter((a) => a.isPostable).map((a) => ({ value: a.code, label: `${a.code} — ${a.name.id}`, sub: a.type }))
        }
        case 'customers': {
          const rows = await api.get<Partner[]>('sales/customers')
          return rows.map((p) => ({ value: p.id, label: p.name, sub: `${p.city} · ${p.terms}` }))
        }
        case 'vendors': {
          const rows = await api.get<Partner[]>('procurement/vendors')
          return rows.map((p) => ({ value: p.id, label: p.name, sub: `${p.city} · ${p.terms}` }))
        }
        case 'items': {
          const rows = await api.get<Item[]>('inventory/items')
          return rows.map((i) => ({ value: i.code, label: i.name, sub: `${i.code} · ${i.category}` }))
        }
        case 'warehouses': {
          const rows = await api.get<Warehouse[]>('org/warehouses')
          return rows.map((w) => ({ value: w.id, label: w.name, sub: w.city }))
        }
        case 'employees': {
          const rows = await api.get<Employee[]>('hcm/employees')
          return rows.map((e) => ({ value: e.id, label: e.name, sub: `${e.position} · ${e.department}` }))
        }
        case 'departments': {
          const rows = await api.get<{ id: string; name: { id: string; en: string } }[]>('org/departments')
          return rows.map((d) => ({ value: d.id, label: d.name.id }))
        }
        case 'companies': {
          const rows = await api.get<{ id: string; code: string; name: string }[]>('org/companies')
          return rows.map((c) => ({ value: c.id, label: c.name, sub: c.code }))
        }
        case 'periods': {
          const rows = await api.get<FiscalPeriod[]>('finance/periods')
          return rows.map((p) => ({ value: p.period, label: p.period }))
        }
        case 'taxCodes': {
          const rows = await api.get<{ code: string; name: { id: string; en: string }; rate: number }[]>('finance/tax-codes')
          return rows.map((r) => ({ value: r.code, label: r.name.id, sub: `${(r.rate * 100).toFixed(2)}%` }))
        }
        default:
          return []
      }
    },
    enabled: computed(() => Boolean(source)),
    staleTime: 120_000,
  })
  return result
}
