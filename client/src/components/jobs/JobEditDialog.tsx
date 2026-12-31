import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useUpdateDiscoveredJob } from '@/hooks/useJobs'
import type { EmploymentType } from '@/types'
import type { DiscoveredJob, DiscoveredWorkMode } from '@/types/jobs'
import { validateManualJobInput } from '@/utils/jobDiscoveryEngine'
import { parseSalaryOrStipend } from '@/utils/schemaAdapters'

interface JobEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  job: DiscoveredJob
  onSuccess?: (updated: DiscoveredJob) => void
}

function JobEditFormInner({
  job,
  onClose,
  onSuccess,
}: {
  job: DiscoveredJob
  onClose: () => void
  onSuccess?: (updated: DiscoveredJob) => void
}) {
  const updateMutation = useUpdateDiscoveredJob()

  const [jobTitle, setJobTitle] = useState(job.jobTitle)
  const [companyName, setCompanyName] = useState(job.companyName)
  const [workMode, setWorkMode] = useState<DiscoveredWorkMode>(job.workMode)
  const [employmentType, setEmploymentType] = useState<EmploymentType>(job.employmentType)
  const [location, setLocation] = useState(job.location ?? '')
  const [salaryDisplay, setSalaryDisplay] = useState(job.salaryDisplay ?? '')
  const [jobUrl, setJobUrl] = useState(job.jobUrl ?? '')
  const [description, setDescription] = useState(job.description ?? '')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const payload = {
      jobTitle: jobTitle.trim(),
      companyName: companyName.trim(),
      workMode,
      employmentType,
      location: location.trim() || undefined,
      salaryDisplay: salaryDisplay.trim() || undefined,
      jobUrl: jobUrl.trim() || undefined,
      description: description.trim() || undefined,
    }

    const validationError = validateManualJobInput(payload)
    if (validationError) {
      setErrorMsg(validationError)
      return
    }

    const parsedSalary = parseSalaryOrStipend(payload.salaryDisplay)
    if (
      parsedSalary.salary_min != null &&
      parsedSalary.salary_max != null &&
      parsedSalary.salary_max < parsedSalary.salary_min
    ) {
      setErrorMsg('Maximum salary cannot be less than minimum salary.')
      return
    }

    setErrorMsg(null)

    try {
      const updated = await updateMutation.mutateAsync({
        jobId: job.id,
        input: payload,
      })
      onClose()
      onSuccess?.(updated)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update job listing.')
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="edit-job-title">Job Title *</Label>
          <Input
            id="edit-job-title"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Frontend Engineer"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-job-company">Company Name *</Label>
          <Input
            id="edit-job-company"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Acme Labs"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-job-work-mode">Work Mode</Label>
          <Select
            value={workMode}
            onValueChange={(v) => setWorkMode(v as DiscoveredWorkMode)}
          >
            <SelectTrigger id="edit-job-work-mode">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Remote">Remote</SelectItem>
              <SelectItem value="Hybrid">Hybrid</SelectItem>
              <SelectItem value="Onsite">Onsite</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-job-emp-type">Employment Type</Label>
          <Select
            value={employmentType}
            onValueChange={(v) => setEmploymentType(v as EmploymentType)}
          >
            <SelectTrigger id="edit-job-emp-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Full-time">Full-time</SelectItem>
              <SelectItem value="Part-time">Part-time</SelectItem>
              <SelectItem value="Internship">Internship</SelectItem>
              <SelectItem value="Contract">Contract</SelectItem>
              <SelectItem value="Freelance">Freelance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-job-location">Location</Label>
          <Input
            id="edit-job-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Bengaluru, India"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-job-salary">Salary / Compensation</Label>
          <Input
            id="edit-job-salary"
            value={salaryDisplay}
            onChange={(e) => setSalaryDisplay(e.target.value)}
            placeholder="e.g. 12-18 LPA or $120,000"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="edit-job-url">Job URL</Label>
        <Input
          id="edit-job-url"
          type="url"
          value={jobUrl}
          onChange={(e) => setJobUrl(e.target.value)}
          placeholder="https://careers.company.com/jobs/123"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="edit-job-description">Role Description</Label>
        <Textarea
          id="edit-job-description"
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Paste or edit role responsibilities and summary..."
        />
      </div>

      <DialogFooter className="pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={updateMutation.isPending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={updateMutation.isPending}>
          {updateMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Save Changes
        </Button>
      </DialogFooter>
    </form>
  )
}

export function JobEditDialog({ open, onOpenChange, job, onSuccess }: JobEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Job Opportunity</DialogTitle>
          <DialogDescription>
            Update details for this manually imported listing. Bookmark, viewed state, and
            application links are preserved.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <JobEditFormInner
            key={`${job.id}:${job.updatedAt}`}
            job={job}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
