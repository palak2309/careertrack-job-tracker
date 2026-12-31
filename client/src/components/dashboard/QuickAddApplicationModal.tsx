import { useState } from 'react'
import { z } from 'zod'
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
import { useCreateQuickApplication } from '@/hooks/useDashboard'
import {
  APPLICATION_STATUSES,
  type ApplicationPriority,
  type ApplicationStatus,
  type EmploymentType,
  type JobApplication,
  type WorkMode,
} from '@/types'

const quickAddSchema = z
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
    personalNotes: z.string().trim().max(1000).optional(),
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

interface QuickAddApplicationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (application: JobApplication) => void
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function QuickAddApplicationModal({
  open,
  onOpenChange,
  onSaved,
}: QuickAddApplicationModalProps) {
  const createMutation = useCreateQuickApplication()

  const [companyName, setCompanyName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [jobLocation, setJobLocation] = useState('')
  const [workMode, setWorkMode] = useState<WorkMode>('Remote')
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-time')
  const [salaryOrStipend, setSalaryOrStipend] = useState('')
  const [applicationDate, setApplicationDate] = useState(getTodayIso)
  const [applicationDeadline, setApplicationDeadline] = useState('')
  const [status, setStatus] = useState<ApplicationStatus>('Applied')
  const [priority, setPriority] = useState<ApplicationPriority>('Medium')
  const [jobPostingUrl, setJobPostingUrl] = useState('')
  const [personalNotes, setPersonalNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const resetForm = () => {
    setCompanyName('')
    setJobTitle('')
    setJobLocation('')
    setWorkMode('Remote')
    setEmploymentType('Full-time')
    setSalaryOrStipend('')
    setApplicationDate(getTodayIso())
    setApplicationDeadline('')
    setStatus('Applied')
    setPriority('Medium')
    setJobPostingUrl('')
    setPersonalNotes('')
    setErrors({})
  }

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setErrors({})
    }
    onOpenChange(nextOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (createMutation.isPending) return

    const parsed = quickAddSchema.safeParse({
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
      personalNotes,
    })

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setErrors(nextErrors)
      return
    }

    setErrors({})
    try {
      const saved = await createMutation.mutateAsync(parsed.data)
      resetForm()
      onOpenChange(false)
      onSaved?.(saved)
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to save application right now.',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Quick Add Application</DialogTitle>
          <DialogDescription>
            Log an opportunity into your authenticated CareerTrack Supabase workspace.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errors.form && (
            <div className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
              {errors.form}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ct-company">Company Name *</Label>
              <Input
                id="ct-company"
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value)
                  clearFieldError('companyName')
                }}
                placeholder="e.g. Stripe"
              />
              {errors.companyName && <p className="text-xs text-destructive">{errors.companyName}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ct-title">Job Title *</Label>
              <Input
                id="ct-title"
                value={jobTitle}
                onChange={(e) => {
                  setJobTitle(e.target.value)
                  clearFieldError('jobTitle')
                }}
                placeholder="e.g. Software Engineer Intern"
              />
              {errors.jobTitle && <p className="text-xs text-destructive">{errors.jobTitle}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as ApplicationStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPLICATION_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Work Mode</Label>
              <Select value={workMode} onValueChange={(v) => setWorkMode(v as WorkMode)}>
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
              <Label>Employment Type</Label>
              <Select
                value={employmentType}
                onValueChange={(v) => setEmploymentType(v as EmploymentType)}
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
              <Select value={priority} onValueChange={(v) => setPriority(v as ApplicationPriority)}>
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
              <Label htmlFor="ct-app-date">Application Date *</Label>
              <Input
                id="ct-app-date"
                type="date"
                value={applicationDate}
                onChange={(e) => {
                  setApplicationDate(e.target.value)
                  clearFieldError('applicationDate')
                }}
              />
              {errors.applicationDate && (
                <p className="text-xs text-destructive">{errors.applicationDate}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ct-deadline">Deadline</Label>
              <Input
                id="ct-deadline"
                type="date"
                value={applicationDeadline}
                onChange={(e) => {
                  setApplicationDeadline(e.target.value)
                  clearFieldError('applicationDeadline')
                }}
              />
              {errors.applicationDeadline && (
                <p className="text-xs text-destructive">{errors.applicationDeadline}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ct-location">Location</Label>
              <Input
                id="ct-location"
                value={jobLocation}
                onChange={(e) => setJobLocation(e.target.value)}
                placeholder="e.g. Bengaluru / San Francisco"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ct-salary">Salary / Stipend</Label>
              <Input
                id="ct-salary"
                value={salaryOrStipend}
                onChange={(e) => setSalaryOrStipend(e.target.value)}
                placeholder="e.g. $45/hr or ₹60,000/mo"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ct-url">Job Posting URL</Label>
            <Input
              id="ct-url"
              type="url"
              value={jobPostingUrl}
              onChange={(e) => {
                setJobPostingUrl(e.target.value)
                clearFieldError('jobPostingUrl')
              }}
              placeholder="https://company.com/careers/role"
            />
            {errors.jobPostingUrl && (
              <p className="text-xs text-destructive">{errors.jobPostingUrl}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ct-notes">Personal Notes</Label>
            <Textarea
              id="ct-notes"
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
              placeholder="Referral details, key stack requirements, or follow-up plan..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleClose(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Saving...' : 'Save Application'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
