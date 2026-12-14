/** Shared GL aggregation for financial statements (from posted journal lines, demo mode). */
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import type { Account, BaseDoc } from '@/types'

export interface AccountAggregate {
  code: string
  name: string
  type: Account['type']
  normal: 'debit' | 'credit'
  debit: number
  credit: number
  net: number
}

export function useGlData() {
  const accountsQ = useQuery({
    queryKey: ['finance', 'accounts'],
    queryFn: () => api.get<Account[]>('finance/accounts'),
  })
  const journalsQ = useQuery({
    queryKey: ['finance', 'statements', 'journals'],
    queryFn: () => api.get<{ items: BaseDoc[]; total: number }>('finance/journals', { params: { perPage: 100, companyId: 'ALL' } }),
  })

  const aggregates = computed<Map<string, AccountAggregate>>(() => {
    const map = new Map<string, AccountAggregate>()
    for (const acc of accountsQ.data.value ?? []) {
      map.set(acc.code, {
        code: acc.code,
        name: acc.name.id,
        type: acc.type,
        normal: acc.normal,
        debit: 0,
        credit: 0,
        net: 0,
      })
    }
    for (const doc of journalsQ.data.value?.items ?? []) {
      if (doc.status !== 'POSTED') continue
      for (const line of (doc.lines ?? []) as Record<string, unknown>[]) {
        const code = String(line.accountCode ?? '')
        const agg = map.get(code)
        if (!agg) continue
        agg.debit += Number(line.debit ?? 0)
        agg.credit += Number(line.credit ?? 0)
      }
    }
    for (const agg of map.values()) {
      agg.net = agg.normal === 'debit' ? agg.debit - agg.credit : agg.credit - agg.debit
    }
    return map
  })

  const byType = computed(() => {
    const out: Record<string, AccountAggregate[]> = { Aset: [], Liabilitas: [], Ekuitas: [], Pendapatan: [], Beban: [] }
    for (const agg of aggregates.value.values()) {
      if (agg.debit === 0 && agg.credit === 0) continue
      out[agg.type]?.push(agg)
    }
    for (const k of Object.keys(out)) out[k].sort((a, b) => a.code.localeCompare(b.code))
    return out
  })

  const totals = computed(() => ({
    debit: [...aggregates.value.values()].reduce((s, a) => s + a.debit, 0),
    credit: [...aggregates.value.values()].reduce((s, a) => s + a.credit, 0),
  }))

  return { accountsQ, journalsQ, aggregates, byType, totals }
}
