import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApplicationsList } from '@/hooks/useApplications'
import { useRecruitersList } from '@/hooks/useRecruiters'
import { useCreateReminder, useUpdateReminder } from '@/hooks/useReminders'
import { DB_REMINDER_TYPES } from '@/services/remindersService'
import type {
  DbReminderTypeValue,
  Reminder,
  ReminderPriority,
  ReminderStatusValue,
} from '@/types'

const reminderSchema = z.object({
  title: z.string().trim().min(1, 'Reminder title is required').max(140),
  reminderType: z.enum([
    'Follow-up',
    'Interview Preparation',
    'Application Deadline',
    'Assessment',
    'Recruiter Contact',
    'Other',
  ]),
  dueAt: z.string().min(1, 'Due date and time are required'),
  priority: z.enum(['High', 'Medium', 'Low']),
  status: z.enum(['Pending', 'Completed', 'Dismissed']),
  applicationId: z.string().nullable().optional(),
  contactId: z.string().nullable().optional(),
  description: z.string().trim().max(2000).optional(),
})

function toLocalDateTimeInput(iso?: string): string {
  const target = iso ? new Date(iso) : new Date(Date.now() + 24 * 60 * 60 * 1000)
  if (Number.isNaN(target.getTime())) return ''
  if (!iso) target.setHours(10, 0, 0, 0)
  const offset = target.getTimezoneOffset() * 60_000
  return new Date(target.getTime() - offset).toISOString().slice(0, 16)
}

interface ReminderFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  reminder?: Reminder | null
  onSuccess?: (saved: Reminder, mode: 'create' | 'edit') => void
}

function ReminderFormInner({
  reminder,
  onClose,
  onSuccess,
}: {
  reminder?: Reminder | null
  onClose: () => void
  onSuccess?: (saved: Reminder, mode: 'create' | 'edit') => void
}) {
  const { data: applications = [] } = useApplicationsList()
  const { data: recruiters = [] } = useRecruitersList()
  const createMutation = useCreateReminder()
  const updateMutation = useUpdateReminder()
  const isPending = createMutation.isPending || updateMutation.isPending

  const [title, setTitle] = useState(reminder?.title ?? '')
  const [reminderType, setReminderType] = useState<DbReminderTypeValue>(
    reminder?.dbType ?? 'Follow-up'
  )
  const [dueAt, setDueAt] = useState(toLocalDateTimeInput(reminder?.dueAt))
  const [priority, setPriority] = useState<ReminderPriority>(reminder?.priority ?? 'Medium')
  const [status, setStatus] = useState<ReminderStatusValue>(reminder?.status ?? 'Pending')
  const [applicationId, setApplicationId] = useState<string>(reminder?.applicationId ?? 'none')
  const [contactId, setContactId] = useState<string>(reminder?.contactId ?? 'none')
  const [description, setDescription] = useState(reminder?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isPending) return

    const parsed = reminderSchema.safeParse({
      title,
      reminderType,
      dueAt,
      priority,
      status,
      applicationId: applicationId === 'none' ? null : applicationId,
      contactId: contactId === 'none' ? null : contactId,
      description,
    })

    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        if (!next[key]) next[key] = issue.message
      }
      setErrors(next)
      return
    }

    setErrors({})
    try {
      const saved = reminder
        ? await updateMutation.mutateAsync({ id: reminder.id, input: parsed.data })
        : await createMutation.mutateAsync(parsed.data)
      onClose()
      onSuccess?.(saved, reminder ? 'edit' : 'create')
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to save reminder.',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errors.form && (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {errors.form}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="rem-title">Reminder title *</Label>
        <Input
          id="rem-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Send thank-you note after technical round"
          disabled={isPending}
        />
        {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Reminder type</Label>
          <Select
            value={reminderType}
            onValueChange={(v) => setReminderType(v as DbReminderTypeValue)}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DB_REMINDER_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rem-due">Due date &amp; time *</Label>
          <Input
            id="rem-due"
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            disabled={isPending}
          />
          {errors.dueAt && <p className="text-xs text-destructive">{errors.dueAt}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Priority</Label>
          <Select
            value={priority}
            onValueChange={(v) => setPriority(v as ReminderPriority)}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="High">High</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as ReminderStatusValue)}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
              <SelectItem value="Dismissed">Dismissed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Linked Application</Label>
          <Select value={applicationId} onValueChange={setApplicationId} disabled={isPending}>
            <SelectTrigger>
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {applications.map((app) => (
                <SelectItem key={app.id} value={app.id}>
                  {app.jobTitle} · {app.companyName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Linked Contact</Label>
          <Select value={contactId} onValueChange={setContactId} disabled={isPending}>
            <SelectTrigger>
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {recruiters.map(({ contact }) => (
                <SelectItem key={contact.id} value={contact.id}>
                  {contact.name}
                  {contact.companyName ? ` (${contact.companyName})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="rem-notes">Notes</Label>
        <Textarea
          id="rem-notes"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Context or checklist for this reminder..."
          disabled={isPending}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {reminder ? 'Save Changes' : 'Create Reminder'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ReminderFormDialog({
  open,
  onOpenChange,
  reminder,
  onSuccess,
}: ReminderFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{reminder ? 'Edit Reminder' : 'New Reminder'}</DialogTitle>
          <DialogDescription>
            {reminder
              ? `Update due date, status, or details for "${reminder.title}".`
              : 'Schedule a follow-up, assessment deadline, or recruiter check-in.'}
          </DialogDescription>
        </DialogHeader>
        <ReminderFormInner
          key={open ? (reminder?.id ?? 'new') : 'closed'}
          reminder={reminder}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
