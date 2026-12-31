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
import { useCreateApplication, useUpdateApplication } from '@/hooks/useApplications'
import { useResumesList } from '@/hooks/useResumes'
import type { ApplicationFormInput } from '@/services/applicationsService'
import {
  APPLICATION_STATUSES,
  type ApplicationPriority,
  type ApplicationStatus,
  type EmploymentType,
  type JobApplication,
  type WorkMode,
} from '@/types'
import { getValidNextStatuses } from '@/utils/applicationTransitions'

const applicationFormSchema = z
  .object({
    companyName: z.string().trim().min(1, 'Company name is required').max(120),
    jobTitle: z.string().trim().min(1, 'Job title is required').max(140),
    jobLocation: z.string().trim().max(120).optional(),
    workMode: z.enum(['Remote', 'Hybrid', 'On-site']),
    employmentType: z.enum(['Internship', 'Full-time', 'Part-time', 'Contract', 'Freelance']),
    salaryOrStipend: z.string().trim().max(80).optional(),
    applicationDate: z.string().min(1, 'Application date is required'),
    applicationDeadline: z.string().optional(),
    status: z.enum([
      'Saved',
      'Applied',
      'Assessment',
      'Screening',
      'Interview',
      'Technical Round',
      'HR Round',
      'Offer Received',
      'Rejected',
      'Withdrawn',
    ]),
    priority: z.enum(['High', 'Medium', 'Low']),
    jobPostingUrl: z
      .string()
      .trim()
      .optional()
      .refine((val) => !val || /^https?:\/\/.+/.test(val), {
        message: 'Enter a valid URL starting with http:// or https://',
      }),
    jobDescription: z.string().trim().max(8000).optional(),
    personalNotes: z.string().trim().max(2000).optional(),
  })
  .refine(
    (data) =>
      !data.applicationDeadline ||
      !data.applicationDate ||
      data.applicationDeadline >= data.applicationDate,
    {
      path: ['applicationDeadline'],
      message: 'Deadline cannot be earlier than application date',
    }
  )

interface ApplicationFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  application?: JobApplication | null
  onSuccess?: (saved: JobApplication, mode: 'create' | 'edit') => void
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

interface InnerFormProps {
  application?: JobApplication | null
  onClose: () => void
  onSuccess?: (saved: JobApplication, mode: 'create' | 'edit') => void
}

function ApplicationFormInner({ application, onClose, onSuccess }: InnerFormProps) {
  const isEditing = Boolean(application)
  const createMutation = useCreateApplication()
  const updateMutation = useUpdateApplication()
  const { data: resumeItems = [] } = useResumesList()

  const [companyName, setCompanyName] = useState(application?.companyName ?? '')
  const [jobTitle, setJobTitle] = useState(application?.jobTitle ?? '')
  const [jobLocation, setJobLocation] = useState(application?.jobLocation ?? '')
  const [workMode, setWorkMode] = useState<WorkMode>(application?.workMode ?? 'Remote')
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    application?.employmentType ?? 'Full-time'
  )
  const [salaryOrStipend, setSalaryOrStipend] = useState(application?.salaryOrStipend ?? '')
  const [applicationDate, setApplicationDate] = useState(
    application?.applicationDate ?? getTodayIso()
  )
  const [applicationDeadline, setApplicationDeadline] = useState(
    application?.applicationDeadline ?? ''
  )
  const [status, setStatus] = useState<ApplicationStatus>(application?.status ?? 'Applied')
  const [priority, setPriority] = useState<ApplicationPriority>(application?.priority ?? 'Medium')
  const [resumeId, setResumeId] = useState<string>(application?.resumeId ?? 'none')
  const [jobPostingUrl, setJobPostingUrl] = useState(application?.jobPostingUrl ?? '')
  const [jobDescription, setJobDescription] = useState(application?.jobDescription ?? '')
  const [personalNotes, setPersonalNotes] = useState(application?.personalNotes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isPending = createMutation.isPending || updateMutation.isPending

  const selectableStatuses: ApplicationStatus[] = application
    ? [application.status, ...getValidNextStatuses(application.status)]
    : APPLICATION_STATUSES

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isPending) return

    const parsed = applicationFormSchema.safeParse({
      companyName,
      jobTitle,
      jobLocation,
      workMode,
      employmentType,
      salaryOrStipend,
      applicationDate,
      applicationDeadline,
      status,
      priority,
      jobPostingUrl,
      jobDescription,
      personalNotes,
    })

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        if (!nextErrors[key]) nextErrors[key] = issue.message
      }
      setErrors(nextErrors)
      return
    }

    setErrors({})
    const payload: ApplicationFormInput = {
      ...parsed.data,
      resumeId: resumeId !== 'none' ? resumeId : undefined,
    }

    try {
      const saved = application
        ? await updateMutation.mutateAsync({
            id: application.id,
            input: payload,
            previousStatus: application.status,
          })
        : await createMutation.mutateAsync(payload)

      onClose()
      onSuccess?.(saved, application ? 'edit' : 'create')
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to save application right now.',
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="app-company">Company name *</Label>
          <Input
            id="app-company"
            value={companyName}
            onChange={(e) => {
              setCompanyName(e.target.value)
              clearFieldError('companyName')
            }}
            placeholder="e.g. Stripe"
            disabled={isPending}
          />
          {errors.companyName && <p className="text-xs text-destructive">{errors.companyName}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-title">Job title *</Label>
          <Input
            id="app-title"
            value={jobTitle}
            onChange={(e) => {
              setJobTitle(e.target.value)
              clearFieldError('jobTitle')
            }}
            placeholder="e.g. Frontend Engineer"
            disabled={isPending}
          />
          {errors.jobTitle && <p className="text-xs text-destructive">{errors.jobTitle}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as ApplicationStatus)}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {selectableStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isEditing && (
            <p className="text-[11px] text-muted-foreground">
              Showing valid transitions from current stage
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>Work mode</Label>
          <Select
            value={workMode}
            onValueChange={(v) => setWorkMode(v as WorkMode)}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Remote">Remote</SelectItem>
              <SelectItem value="Hybrid">Hybrid</SelectItem>
              <SelectItem value="On-site">On-site</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Employment type</Label>
          <Select
            value={employmentType}
            onValueChange={(v) => setEmploymentType(v as EmploymentType)}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Internship">Internship</SelectItem>
              <SelectItem value="Full-time">Full-time</SelectItem>
              <SelectItem value="Part-time">Part-time</SelectItem>
              <SelectItem value="Contract">Contract</SelectItem>
              <SelectItem value="Freelance">Freelance</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Priority</Label>
          <Select
            value={priority}
            onValueChange={(v) => setPriority(v as ApplicationPriority)}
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
          <Label htmlFor="app-date">Application date *</Label>
          <Input
            id="app-date"
            type="date"
            value={applicationDate}
            onChange={(e) => {
              setApplicationDate(e.target.value)
              clearFieldError('applicationDate')
            }}
            disabled={isPending}
          />
          {errors.applicationDate && (
            <p className="text-xs text-destructive">{errors.applicationDate}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-deadline">Application deadline</Label>
          <Input
            id="app-deadline"
            type="date"
            value={applicationDeadline}
            onChange={(e) => {
              setApplicationDeadline(e.target.value)
              clearFieldError('applicationDeadline')
            }}
            disabled={isPending}
          />
          {errors.applicationDeadline && (
            <p className="text-xs text-destructive">{errors.applicationDeadline}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="app-location">Location</Label>
          <Input
            id="app-location"
            value={jobLocation}
            onChange={(e) => setJobLocation(e.target.value)}
            placeholder="e.g. Bengaluru / San Francisco"
            disabled={isPending}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-salary">Salary / Stipend</Label>
          <Input
            id="app-salary"
            value={salaryOrStipend}
            onChange={(e) => setSalaryOrStipend(e.target.value)}
            placeholder="e.g. $120,000 or ₹60,000/mo"
            disabled={isPending}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Resume version</Label>
        <Select
          value={resumeId}
          onValueChange={setResumeId}
          disabled={isPending}
        >
          <SelectTrigger aria-label="Select resume version">
            <SelectValue placeholder="None selected" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None attached</SelectItem>
            {resumeItems.map(({ resume }) => (
              <SelectItem key={resume.id} value={resume.id}>
                {resume.title} (v{resume.version}){resume.isDefault ? ' · Default' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="app-url">Job posting URL</Label>
        <Input
          id="app-url"
          type="url"
          value={jobPostingUrl}
          onChange={(e) => {
            setJobPostingUrl(e.target.value)
            clearFieldError('jobPostingUrl')
          }}
          placeholder="https://company.com/careers/role"
          disabled={isPending}
        />
        {errors.jobPostingUrl && (
          <p className="text-xs text-destructive">{errors.jobPostingUrl}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="app-description">Job description</Label>
        <Textarea
          id="app-description"
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste key responsibilities or role requirements..."
          disabled={isPending}
          className="min-h-[92px]"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="app-notes">Personal notes</Label>
        <Textarea
          id="app-notes"
          value={personalNotes}
          onChange={(e) => setPersonalNotes(e.target.value)}
          placeholder="Referral contact, preparation reminders, or compensation notes..."
          disabled={isPending}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEditing ? 'Save Changes' : 'Add Application'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ApplicationFormDialog({
  open,
  onOpenChange,
  application,
  onSuccess,
}: ApplicationFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{application ? 'Edit Application' : 'Add Job Application'}</DialogTitle>
          <DialogDescription>
            {application
              ? `Update details or advance stage for ${application.jobTitle} at ${application.companyName}.`
              : 'Record a new opportunity directly into your Supabase applications pipeline.'}
          </DialogDescription>
        </DialogHeader>
        <ApplicationFormInner
          key={open ? (application?.id ?? 'new') : 'closed'}
          application={application}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
