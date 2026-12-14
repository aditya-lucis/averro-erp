<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Check, X as XIcon, Clock } from 'lucide-vue-next'
import type { ApprovalStep } from '@/types'

defineProps<{ steps: ApprovalStep[] }>()
const { t, locale } = useI18n()
</script>

<template>
  <ol class="relative space-y-0">
    <li v-for="(step, i) in steps" :key="i" class="relative flex gap-3 pb-5 last:pb-0">
      <!-- Rail -->
      <span v-if="i < steps.length - 1" class="absolute left-[11px] top-6 h-full w-0.5 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
      <!-- Marker -->
      <span :class="[
        'relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full text-white',
        step.status === 'approved' ? 'bg-emerald-500' : step.status === 'rejected' ? 'bg-rose-500' : step.status === 'current' ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600',
      ]">
        <Check v-if="step.status === 'approved'" :size="13" />
        <XIcon v-else-if="step.status === 'rejected'" :size="13" />
        <Clock v-else :size="12" />
      </span>
      <div class="min-w-0 flex-1 pt-0.5">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-sm font-medium text-slate-700 dark:text-slate-200">
            {{ locale === 'id' ? step.roleName.id : step.roleName.en }}
          </p>
          <span v-if="step.status === 'current'" class="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            {{ t('approval.currentStep') }}
          </span>
        </div>
        <p class="text-xs text-slate-500 dark:text-slate-400">{{ step.approver }}</p>
        <p v-if="step.at" class="text-[11px] text-slate-400">{{ new Date(step.at).toLocaleString(locale === 'id' ? 'id-ID' : 'en-GB') }}</p>
        <p v-if="step.comment" class="mt-1 rounded-md bg-slate-50 px-2 py-1 text-xs italic text-slate-500 dark:bg-slate-800 dark:text-slate-400">{{ step.comment }}</p>
      </div>
    </li>
    <li v-if="steps.length === 0" class="text-sm text-slate-400">{{ t('approval.noApprovals') }}</li>
  </ol>
</template>
