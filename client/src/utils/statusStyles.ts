import type { ApplicationPriority, ApplicationStatus, ReminderPriority } from '@/types'

export const STATUS_BADGE_STYLES: Record<ApplicationStatus, string> = {
  Saved:
    'bg-secondary text-[var(--text-secondary)] border-border',
  Applied:
    'bg-accent text-accent-foreground border-[var(--brand-primary)]/25',
  Assessment:
    'bg-secondary text-[var(--brand-deep)] border-[var(--border-strong)]',
  Screening:
    'bg-[var(--brand-rose-soft)] text-[var(--brand-rose)] border-[var(--brand-rose)]/25',
  Interview:
    'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] border-[var(--brand-teal)]/25',
  'Technical Round':
    'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] border-[var(--brand-teal)]/35',
  'HR Round':
    'bg-accent text-accent-foreground border-[var(--brand-primary)]/30',
  'Offer Received':
    'bg-emerald-500/12 text-emerald-700 border-emerald-600/25 dark:text-emerald-300 dark:border-emerald-500/30',
  Rejected:
    'bg-rose-500/10 text-rose-700 border-rose-600/25 dark:text-rose-300 dark:border-rose-500/30',
  Withdrawn:
    'bg-muted text-muted-foreground border-border',
}

export const STATUS_CHART_COLORS: Record<ApplicationStatus, string> = {
  Saved: '#9E96AC',
  Applied: '#5D3A9B',
  Assessment: '#876BC2',
  Screening: '#B83B64',
  Interview: '#0F766E',
  'Technical Round': '#149488',
  'HR Round': '#C76988',
  'Offer Received': '#15803D',
  Rejected: '#BE123C',
  Withdrawn: '#6B6478',
}

export const PRIORITY_BADGE_STYLES: Record<ApplicationPriority | ReminderPriority, string> = {
  High: 'bg-[var(--brand-rose-soft)] text-[var(--brand-rose)] border-[var(--brand-rose)]/25',
  Medium: 'bg-accent text-accent-foreground border-[var(--brand-primary)]/20',
  Low: 'bg-secondary text-muted-foreground border-border',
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
