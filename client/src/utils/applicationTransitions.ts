import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types'

/**
 * Valid workflow transitions across CareerTrack's 10 PostgreSQL application statuses.
 * Prevents skipping stages (e.g. Saved -> Offer Received) or reviving terminal rows directly into Offers.
 */
export const ALLOWED_STATUS_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  Saved: ['Applied', 'Assessment', 'Screening', 'Withdrawn'],
  Applied: [
    'Saved',
    'Assessment',
    'Screening',
    'Interview',
    'Technical Round',
    'HR Round',
    'Offer Received',
    'Rejected',
    'Withdrawn',
  ],
  Assessment: [
    'Applied',
    'Screening',
    'Interview',
    'Technical Round',
    'HR Round',
    'Offer Received',
    'Rejected',
    'Withdrawn',
  ],
  Screening: [
    'Applied',
    'Assessment',
    'Interview',
    'Technical Round',
    'HR Round',
    'Offer Received',
    'Rejected',
    'Withdrawn',
  ],
  Interview: [
    'Screening',
    'Assessment',
    'Technical Round',
    'HR Round',
    'Offer Received',
    'Rejected',
    'Withdrawn',
  ],
  'Technical Round': [
    'Interview',
    'HR Round',
    'Offer Received',
    'Rejected',
    'Withdrawn',
  ],
  'HR Round': [
    'Technical Round',
    'Interview',
    'Offer Received',
    'Rejected',
    'Withdrawn',
  ],
  'Offer Received': ['HR Round', 'Rejected', 'Withdrawn'],
  Rejected: ['Saved', 'Applied'],
  Withdrawn: ['Saved', 'Applied'],
}

export function isKnownApplicationStatus(value: string): value is ApplicationStatus {
  return (APPLICATION_STATUSES as readonly string[]).includes(value)
}

export function isValidStatusTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  if (!isKnownApplicationStatus(from) || !isKnownApplicationStatus(to)) {
    return false
  }
  if (from === to) return false
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to)
}

export function getValidNextStatuses(current: ApplicationStatus): ApplicationStatus[] {
  return [...ALLOWED_STATUS_TRANSITIONS[current]]
}

export function getTransitionBlockedReason(
  from: ApplicationStatus,
  to: ApplicationStatus
): string {
  if (from === to) {
    return `Application is already in "${to}".`
  }
  if (from === 'Saved' && (to === 'Offer Received' || to === 'Rejected')) {
    return `Move a saved opportunity to "Applied" before marking it as "${to}".`
  }
  if (from === 'Rejected' || from === 'Withdrawn') {
    return `"${from}" applications must be reopened to "Saved" or "Applied" first.`
  }
  return `Cannot move directly from "${from}" to "${to}".`
}
