/**
 * Resource hooks — TanStack Query integration for config-driven documents.
 * Server-state (lists, details, workflow actions) all flow through here so
 * every page gets caching, loading/error states and invalidation for free.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '@/api'
import { describeError } from '@/utils/errors'
import type { ApiError, Paginated } from '@/api/types'
import type { BaseDoc, DocTypeDef } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

export interface ListParams {
  page?: number
  perPage?: number
  q?: string
  sort?: string
  order?: 'asc' | 'desc'
  status?: string
  dateFrom?: string
  dateTo?: string
  companyId?: string
  [key: string]: unknown
}

export function useDocList(def: DocTypeDef, params: ListParams) {
  const auth = useAuthStore()
  const companyId = computed(() => params.companyId ?? auth.companyId ?? undefined)
  return useQuery({
    queryKey: computed(() => ['docs', def.key, { ...params, companyId: companyId.value }]),
    queryFn: async () => {
      return api.get<Paginated<BaseDoc>>(def.resource, {
        params: { ...params, companyId: companyId.value } as Record<string, unknown>,
      })
    },
  })
}

export function useDocDetail(def: DocTypeDef, id: string | undefined) {
  return useQuery({
    queryKey: ['docs', def.key, 'detail', id],
    queryFn: () => api.get<BaseDoc>(`${def.resource}/${id}`),
    enabled: Boolean(id),
  })
}

export function useDocAction(def: DocTypeDef, fixedDocId?: string) {
  const qc = useQueryClient()
  const toast = useToastStore()
  const { t } = useI18n()
  return useMutation({
    mutationFn: async (vars: { id: string; actionKey: string; comment?: string; reason?: string }) => {
      return api.post<BaseDoc>(`${def.resource}/${vars.id}/${vars.actionKey}`, {
        body: { comment: vars.comment, reason: vars.reason },
        idempotency: true,
      })
    },
    onSuccess: (data, vars) => {
      qc.invalidateQueries({ queryKey: ['docs', def.key] })
      qc.invalidateQueries({ queryKey: ['approvals'] })
      void fixedDocId
      toast.success(`${def.singular.id} ${data.docNumber} — ${vars.actionKey}`, '')
    },
    onError: (err) => {
      const d = describeError(err as ApiError, t)
      toast.error(d.title, d.detail)
    },
  })
}

export function useDocCreate(def: DocTypeDef) {
  const qc = useQueryClient()
  const toast = useToastStore()
  const { t } = useI18n()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post<BaseDoc>(def.resource, { body, idempotency: true }),
    onSuccess: (doc) => {
      qc.invalidateQueries({ queryKey: ['docs', def.key] })
      toast.success(`${def.singular.id} ${doc.docNumber} dibuat (Draft)`)
    },
    onError: (err) => {
      const d = describeError(err as ApiError, t)
      toast.error(d.title, d.detail)
    },
  })
}

export function useDocUpdate(def: DocTypeDef, docId: string) {
  const qc = useQueryClient()
  const toast = useToastStore()
  const { t } = useI18n()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api.patch<BaseDoc>(`${def.resource}/${docId}`, { body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['docs', def.key] })
      toast.success('Perubahan disimpan')
    },
    onError: (err) => {
      const d = describeError(err as ApiError, t)
      toast.error(d.title, d.detail)
    },
  })
}

export function useResource<T>(key: string[], path: string, params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: key,
    queryFn: () => api.get<T>(path, { params: params as Record<string, unknown> }),
    enabled,
  })
}
