import type { ApplicationPriority, ApplicationStatus, ReminderPriority } from '@/types'

export const STATUS_BADGE_STYLES: Record<ApplicationStatus, string> = {
  Saved:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
  Applied:
    'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/70',
  Assessment:
    'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
  Screening:
    'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800/70',
  Interview:
    'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800/70',
  'Technical Round':
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
  'HR Round':
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
  'Offer Received':
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  Rejected:
    'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70',
  Withdrawn:
    'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800/70 dark:text-zinc-400 dark:border-zinc-700',
}

export const STATUS_CHART_COLORS: Record<ApplicationStatus, string> = {
  Saved: '#94a3b8',
  Applied: '#8b5cf6',
  Assessment: '#a78bfa',
  Screening: '#d946ef',
  Interview: '#ec4899',
  'Technical Round': '#6366f1',
  'HR Round': '#f472b6',
  'Offer Received': '#10b981',
  Rejected: '#ef4444',
  Withdrawn: '#71717a',
}

export const PRIORITY_BADGE_STYLES: Record<ApplicationPriority | ReminderPriority, string> = {
  High: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800/70',
  Medium:
    'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/70',
  Low: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
}

export const ACTIVE_PIPELINE_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Assessment',
  'Screening',
  'Interview',
  'Technical Round',
  'HR Round',
]

export const INTERVIEW_STAGE_STATUSES: ApplicationStatus[] = [
  'Interview',
  'Technical Round',
  'HR Round',
]
