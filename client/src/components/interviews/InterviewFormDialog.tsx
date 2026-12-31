import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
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
import { useCreateInterview, useUpdateInterview } from '@/hooks/useInterviews'
import type { InterviewResult, InterviewRound, InterviewType } from '@/types'

const interviewSchema = z.object({
  applicationId: z.string().min(1, 'Select a linked application'),
  roundName: z.string().trim().min(1, 'Round name is required').max(120),
  interviewType: z.enum(['Online', 'Phone', 'In-person']),
  scheduledAt: z.string().min(1, 'Scheduled date and time are required'),
  durationMinutes: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || (/^\d+$/.test(v) && Number(v) > 0), {
      message: 'Duration must be a positive number of minutes',
    }),
  meetingLink: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^https?:\/\/.+/.test(val), {
      message: 'Enter a valid URL starting with http:// or https://',
    }),
  location: z.string().trim().max(140).optional(),
  interviewerName: z.string().trim().max(120).optional(),
  interviewerEmail: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'Enter a valid email address',
    }),
  preparationNotes: z.string().trim().max(4000).optional(),
  feedback: z.string().trim().max(4000).optional(),
  result: z.enum(['Pending', 'Passed', 'Failed', 'Rescheduled', 'Cancelled']),
})

function toLocalDateTimeInput(iso?: string): string {
  if (!iso) {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000)
    d.setMinutes(0, 0, 0)
    const offset = d.getTimezoneOffset() * 60_000
    return new Date(d.getTime() - offset).toISOString().slice(0, 16)
  }
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const offset = d.getTimezoneOffset() * 60_000
  return new Date(d.getTime() - offset).toISOString().slice(0, 16)
}

interface InterviewFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  interview?: InterviewRound | null
  defaultApplicationId?: string
  onSuccess?: (saved: InterviewRound, mode: 'create' | 'edit') => void
}

function InterviewFormInner({
  interview,
  defaultApplicationId,
  onClose,
  onSuccess,
}: {
  interview?: InterviewRound | null
  defaultApplicationId?: string
  onClose: () => void
  onSuccess?: (saved: InterviewRound, mode: 'create' | 'edit') => void
}) {
  const { data: applications = [] } = useApplicationsList()
  const createMutation = useCreateInterview()
  const updateMutation = useUpdateInterview()
  const isPending = createMutation.isPending || updateMutation.isPending

  const [applicationId, setApplicationId] = useState(
    interview?.applicationId ?? defaultApplicationId ?? ''
  )
  const [roundName, setRoundName] = useState(interview?.roundName ?? '')
  const [interviewType, setInterviewType] = useState<InterviewType>(
    interview?.interviewType === 'Phone' || interview?.interviewType === 'In-person'
      ? interview.interviewType
      : 'Online'
  )
  const [scheduledAt, setScheduledAt] = useState(toLocalDateTimeInput(interview?.scheduledAt))
  const [durationMinutes, setDurationMinutes] = useState(
    interview?.durationMinutes ? String(interview.durationMinutes) : ''
  )
  const [meetingLink, setMeetingLink] = useState(interview?.meetingLink ?? '')
  const [location, setLocation] = useState(interview?.location ?? '')
  const [interviewerName, setInterviewerName] = useState(interview?.interviewerName ?? '')
  const [interviewerEmail, setInterviewerEmail] = useState(interview?.interviewerContact ?? '')
  const [preparationNotes, setPreparationNotes] = useState(interview?.interviewNotes ?? '')
  const [feedback, setFeedback] = useState(interview?.feedback ?? '')
  const [result, setResult] = useState<InterviewResult>(interview?.result ?? 'Pending')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isPending) return

    const parsed = interviewSchema.safeParse({
      applicationId,
      roundName,
      interviewType,
      scheduledAt,
      durationMinutes,
      meetingLink,
      location,
      interviewerName,
      interviewerEmail,
      preparationNotes,
      feedback,
      result,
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
    const payload = {
      applicationId: parsed.data.applicationId,
      roundName: parsed.data.roundName,
      interviewType: parsed.data.interviewType,
      scheduledAt: parsed.data.scheduledAt,
      durationMinutes: parsed.data.durationMinutes ? Number(parsed.data.durationMinutes) : null,
      meetingLink: parsed.data.meetingLink,
      location: parsed.data.location,
      interviewerName: parsed.data.interviewerName,
      interviewerEmail: parsed.data.interviewerEmail,
      preparationNotes: parsed.data.preparationNotes,
      feedback: parsed.data.feedback,
      result: parsed.data.result,
    }

    try {
      const saved = interview
        ? await updateMutation.mutateAsync({ id: interview.id, input: payload })
        : await createMutation.mutateAsync(payload)
      onClose()
      onSuccess?.(saved, interview ? 'edit' : 'create')
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to save interview.',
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

      {applications.length === 0 ? (
        <div className="rounded-[var(--radius-control)] border border-border bg-secondary/60 p-4 text-xs text-[var(--text-secondary)] space-y-2">
          <p>
            Every interview round must be linked to an existing job application. Create an application first before scheduling an interview.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link to="/applications" onClick={onClose}>
              Open Applications
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <Label>Job Application *</Label>
            <Select value={applicationId} onValueChange={setApplicationId} disabled={isPending}>
              <SelectTrigger>
                <SelectValue placeholder="Select an application" />
              </SelectTrigger>
              <SelectContent>
                {applications.map((app) => (
                  <SelectItem key={app.id} value={app.id}>
                    {app.jobTitle} · {app.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.applicationId && (
              <p className="text-xs text-destructive">{errors.applicationId}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="int-round">Round name *</Label>
              <Input
                id="int-round"
                value={roundName}
                onChange={(e) => setRoundName(e.target.value)}
                placeholder="e.g. Technical Screening"
                disabled={isPending}
              />
              {errors.roundName && <p className="text-xs text-destructive">{errors.roundName}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="int-scheduled">Date &amp; time *</Label>
              <Input
                id="int-scheduled"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                disabled={isPending}
              />
              {errors.scheduledAt && (
                <p className="text-xs text-destructive">{errors.scheduledAt}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Format</Label>
              <Select
                value={interviewType}
                onValueChange={(v) => setInterviewType(v as InterviewType)}
                disabled={isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Online">Online</SelectItem>
                  <SelectItem value="Phone">Phone</SelectItem>
                  <SelectItem value="In-person">In-person</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Result / Status</Label>
              <Select
                value={result}
                onValueChange={(v) => setResult(v as InterviewResult)}
                disabled={isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Passed">Passed</SelectItem>
                  <SelectItem value="Failed">Failed</SelectItem>
                  <SelectItem value="Rescheduled">Rescheduled</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="int-duration">Duration (min)</Label>
              <Input
                id="int-duration"
                type="number"
                min={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="45"
                disabled={isPending}
              />
              {errors.durationMinutes && (
                <p className="text-xs text-destructive">{errors.durationMinutes}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="int-url">Meeting link</Label>
              <Input
                id="int-url"
                type="url"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="https://meet.google.com/..."
                disabled={isPending}
              />
              {errors.meetingLink && (
                <p className="text-xs text-destructive">{errors.meetingLink}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="int-location">Location (if in-person)</Label>
              <Input
                id="int-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Office address / room"
                disabled={isPending}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="int-interviewer">Interviewer name</Label>
              <Input
                id="int-interviewer"
                value={interviewerName}
                onChange={(e) => setInterviewerName(e.target.value)}
                placeholder="e.g. Rohan Kulkarni"
                disabled={isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="int-email">Interviewer email</Label>
              <Input
                id="int-email"
                type="email"
                value={interviewerEmail}
                onChange={(e) => setInterviewerEmail(e.target.value)}
                placeholder="interviewer@company.com"
                disabled={isPending}
              />
              {errors.interviewerEmail && (
                <p className="text-xs text-destructive">{errors.interviewerEmail}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="int-prep">Preparation notes</Label>
            <Textarea
              id="int-prep"
              value={preparationNotes}
              onChange={(e) => setPreparationNotes(e.target.value)}
              placeholder="Topics to revise, project stories, questions to ask..."
              disabled={isPending}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="int-feedback">Post-interview feedback</Label>
            <Textarea
              id="int-feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Questions asked, debrief notes, next-step expectations..."
              disabled={isPending}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {interview ? 'Save Changes' : 'Schedule Interview'}
            </Button>
          </DialogFooter>
        </>
      )}
    </form>
  )
}

export function InterviewFormDialog({
  open,
  onOpenChange,
  interview,
  defaultApplicationId,
  onSuccess,
}: InterviewFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{interview ? 'Edit Interview Round' : 'Schedule Interview Round'}</DialogTitle>
          <DialogDescription>
            {interview
              ? `Update schedule or outcome for ${interview.roundName}.`
              : 'Record an interview schedule, link, interviewer, and preparation checklist.'}
          </DialogDescription>
        </DialogHeader>
        <InterviewFormInner
          key={open ? (interview?.id ?? 'new') : 'closed'}
          interview={interview}
          defaultApplicationId={defaultApplicationId}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
