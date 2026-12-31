import { useState, type FormEvent } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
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
import { useCreateManualJob } from '@/hooks/useJobs'
import type { EmploymentType } from '@/types'
import type { DiscoveredJob, DiscoveredWorkMode } from '@/types/jobs'
import { detectDuplicateDiscoveredJob, type DuplicateMatch } from '@/utils/jobDiscoveryEngine'

interface ManualJobImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingJobs: DiscoveredJob[]
  onSuccess?: (saved: DiscoveredJob) => void
}

function ManualJobImportInner({
  existingJobs,
  onClose,
  onSuccess,
}: {
  existingJobs: DiscoveredJob[]
  onClose: () => void
  onSuccess?: (saved: DiscoveredJob) => void
}) {
  const createMutation = useCreateManualJob()

  const [jobUrl, setJobUrl] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [sourceLabel, setSourceLabel] = useState('Company Careers Page')
  const [location, setLocation] = useState('')
  const [workMode, setWorkMode] = useState<DiscoveredWorkMode>('Remote')
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-time')
  const [experienceLevel, setExperienceLevel] = useState('')
  const [salaryDisplay, setSalaryDisplay] = useState('')
  const [postedAt, setPostedAt] = useState('')
  const [applicationDeadline, setApplicationDeadline] = useState('')
  const [requiredSkillsInput, setRequiredSkillsInput] = useState('')
  const [preferredSkillsInput, setPreferredSkillsInput] = useState('')
  const [description, setDescription] = useState('')
  const [requirements, setRequirements] = useState('')
  const [isSaved, setIsSaved] = useState(true)

  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [duplicateWarning, setDuplicateWarning] = useState<DuplicateMatch | null>(null)

  const submitJob = async (ignoreDuplicate: boolean) => {
    if (!companyName.trim() || !jobTitle.trim()) {
      setErrorMsg('Company name and job title are required.')
      return
    }

    if (jobUrl.trim() && !/^https?:\/\/.+/.test(jobUrl.trim())) {
      setErrorMsg('Reference URL must start with http:// or https://.')
      return
    }

    if (!ignoreDuplicate) {
      const dup = detectDuplicateDiscoveredJob(
        {
          sourceKey: 'manual',
          jobUrl: jobUrl.trim() || undefined,
          companyName: companyName.trim(),
          jobTitle: jobTitle.trim(),
          location: location.trim() || undefined,
        },
        existingJobs
      )
      if (dup.isDuplicate) {
        setDuplicateWarning(dup)
        return
      }
    }

    setErrorMsg(null)
    setDuplicateWarning(null)

    const splitSkills = (raw: string) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

    try {
      const saved = await createMutation.mutateAsync({
        jobUrl: jobUrl.trim() || undefined,
        companyName: companyName.trim(),
        jobTitle: jobTitle.trim(),
        sourceLabel: sourceLabel.trim() || 'Manual Import',
        location: location.trim() || undefined,
        workMode,
        employmentType,
        experienceLevel: experienceLevel.trim() || undefined,
        salaryDisplay: salaryDisplay.trim() || undefined,
        postedAt: postedAt.trim() || undefined,
        applicationDeadline: applicationDeadline.trim() || undefined,
        requiredSkills: splitSkills(requiredSkillsInput),
        preferredSkills: splitSkills(preferredSkillsInput),
        description: description.trim() || undefined,
        requirements: requirements.trim() || undefined,
        isSaved,
      })
      onClose()
      onSuccess?.(saved)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save opportunity.')
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submitJob(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {duplicateWarning?.matchedJob && (
        <div className="rounded-[var(--radius-control)] border border-[var(--brand-amber)]/40 bg-[var(--brand-amber-soft)] p-3.5 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <AlertTriangle className="h-4 w-4 text-[var(--brand-amber)] shrink-0" />
            Potential Duplicate Detected ({duplicateWarning.reason?.replace(/_/g, ' ')})
          </div>
          <p className="text-muted-foreground">
            Matches existing listing: <strong className="text-foreground">{duplicateWarning.matchedJob.jobTitle}</strong> at{' '}
            {duplicateWarning.matchedJob.companyName} ({duplicateWarning.matchedJob.sourceLabel}).
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDuplicateWarning(null)}
            >
              Review Fields
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void submitJob(true)}
              disabled={createMutation.isPending}
            >
              Save Anyway
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="mji-company">Company name *</Label>
          <Input
            id="mji-company"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Linear"
            disabled={createMutation.isPending}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mji-title">Job title *</Label>
          <Input
            id="mji-title"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Product Engineer"
            disabled={createMutation.isPending}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="mji-url">Reference job URL</Label>
          <Input
            id="mji-url"
            type="url"
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            placeholder="https://company.com/careers/role"
            disabled={createMutation.isPending}
          />
          <p className="text-[11px] text-muted-foreground">
            Stored strictly as a reference link (no automated scraping).
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mji-source">Original source</Label>
          <Input
            id="mji-source"
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
            placeholder="e.g. Company Careers, LinkedIn, Referral"
            disabled={createMutation.isPending}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="space-y-1.5">
          <Label>Work mode</Label>
          <Select value={workMode} onValueChange={(v) => setWorkMode(v as DiscoveredWorkMode)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Remote">Remote</SelectItem>
              <SelectItem value="Hybrid">Hybrid</SelectItem>
              <SelectItem value="Onsite">Onsite</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Employment type</Label>
          <Select
            value={employmentType}
            onValueChange={(v) => setEmploymentType(v as EmploymentType)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Full-time">Full-time</SelectItem>
              <SelectItem value="Internship">Internship</SelectItem>
              <SelectItem value="Part-time">Part-time</SelectItem>
              <SelectItem value="Contract">Contract</SelectItem>
              <SelectItem value="Freelance">Freelance</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mji-exp">Experience level</Label>
          <Input
            id="mji-exp"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
            placeholder="e.g. Entry / 0-2 yrs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="mji-loc">Location</Label>
          <Input
            id="mji-loc"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Bengaluru / Remote"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mji-sal">Salary / Stipend</Label>
          <Input
            id="mji-sal"
            value={salaryDisplay}
            onChange={(e) => setSalaryDisplay(e.target.value)}
            placeholder="e.g. $110,000 - $135,000 or ₹50,000/mo"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="mji-posted">Posted date</Label>
          <Input
            id="mji-posted"
            type="date"
            value={postedAt}
            onChange={(e) => setPostedAt(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mji-deadline">Application deadline</Label>
          <Input
            id="mji-deadline"
            type="date"
            value={applicationDeadline}
            onChange={(e) => setApplicationDeadline(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="mji-req-skills">Required skills (comma-separated)</Label>
          <Input
            id="mji-req-skills"
            value={requiredSkillsInput}
            onChange={(e) => setRequiredSkillsInput(e.target.value)}
            placeholder="React, TypeScript, PostgreSQL"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mji-pref-skills">Preferred skills (comma-separated)</Label>
          <Input
            id="mji-pref-skills"
            value={preferredSkillsInput}
            onChange={(e) => setPreferredSkillsInput(e.target.value)}
            placeholder="Docker, GraphQL"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mji-desc">Role description</Label>
        <Textarea
          id="mji-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Summary of responsibilities and team focus..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mji-reqs">Requirements</Label>
        <Textarea
          id="mji-reqs"
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          placeholder="Qualifications, coursework, or portfolio expectations..."
        />
      </div>

      <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
        <input
          type="checkbox"
          checked={isSaved}
          onChange={(e) => setIsSaved(e.target.checked)}
          className="h-4 w-4 accent-[var(--brand-primary)]"
        />
        Save to my bookmarked opportunities immediately
      </label>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={createMutation.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={createMutation.isPending}>
          {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Opportunity
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ManualJobImportDialog({
  open,
  onOpenChange,
  existingJobs,
  onSuccess,
}: ManualJobImportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Job Opportunity</DialogTitle>
          <DialogDescription>
            Record a job reference URL and details manually to track, deduplicate, and import into
            Applications.
          </DialogDescription>
        </DialogHeader>
        <ManualJobImportInner
          key={open ? 'open' : 'closed'}
          existingJobs={existingJobs}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
