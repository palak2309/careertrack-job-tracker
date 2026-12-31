import { useState, type FormEvent } from 'react'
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
import type {
  CareerCertification,
  CareerEducation,
  CareerExperience,
  CareerProject,
} from '@/types/careerProfile'

function makeId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/* ---------------- Education Dialog ---------------- */

export function EducationDialog({
  open,
  onOpenChange,
  item,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: CareerEducation | null
  onSave: (entry: CareerEducation) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Education' : 'Add Education'}</DialogTitle>
          <DialogDescription>
            Record your university, degree, dates, grades, and academic highlights.
          </DialogDescription>
        </DialogHeader>
        <EducationFormInner
          key={open ? (item?.id ?? 'new') : 'closed'}
          item={item}
          onClose={() => onOpenChange(false)}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  )
}

function EducationFormInner({
  item,
  onClose,
  onSave,
}: {
  item: CareerEducation | null
  onClose: () => void
  onSave: (entry: CareerEducation) => void
}) {
  const [institution, setInstitution] = useState(item?.institution ?? '')
  const [degree, setDegree] = useState(item?.degree ?? '')
  const [fieldOfStudy, setFieldOfStudy] = useState(item?.fieldOfStudy ?? '')
  const [startDate, setStartDate] = useState(item?.startDate ?? '')
  const [endDate, setEndDate] = useState(item?.endDate ?? '')
  const [isCurrent, setIsCurrent] = useState(Boolean(item?.isCurrent))
  const [grade, setGrade] = useState(item?.grade ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!institution.trim() || !degree.trim()) {
      setError('Institution and degree are required.')
      return
    }
    onSave({
      id: item?.id ?? makeId(),
      institution: institution.trim(),
      degree: degree.trim(),
      fieldOfStudy: fieldOfStudy.trim(),
      startDate: startDate.trim(),
      endDate: isCurrent ? undefined : endDate.trim() || undefined,
      isCurrent,
      grade: grade.trim() || undefined,
      description: description.trim() || undefined,
    })
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <p className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="edu-inst">Institution *</Label>
        <Input id="edu-inst" value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="e.g. Stanford University" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="edu-degree">Degree *</Label>
          <Input id="edu-degree" value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="e.g. B.Tech / B.S." />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edu-field">Field of study</Label>
          <Input id="edu-field" value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)} placeholder="e.g. Computer Science" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="edu-start">Start date</Label>
          <Input id="edu-start" type="month" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edu-end">End date</Label>
          <Input id="edu-end" type="month" value={endDate} onChange={(e) => setEndDate(e.target.value)} disabled={isCurrent} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edu-grade">Grade / CGPA</Label>
          <Input id="edu-grade" value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="e.g. 9.1 / 10" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
        <input type="checkbox" checked={isCurrent} onChange={(e) => setIsCurrent(e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
        Currently studying here
      </label>
      <div className="space-y-1.5">
        <Label htmlFor="edu-desc">Description / coursework</Label>
        <Textarea id="edu-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Relevant coursework, honors, societies..." />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">{item ? 'Update Education' : 'Add Education'}</Button>
      </DialogFooter>
    </form>
  )
}

/* ---------------- Experience Dialog ---------------- */

export function ExperienceDialog({
  open,
  onOpenChange,
  item,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: CareerExperience | null
  onSave: (entry: CareerExperience) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Experience' : 'Add Work Experience'}</DialogTitle>
          <DialogDescription>
            Record internships, full-time roles, or contract work with responsibilities and impact.
          </DialogDescription>
        </DialogHeader>
        <ExperienceFormInner
          key={open ? (item?.id ?? 'new') : 'closed'}
          item={item}
          onClose={() => onOpenChange(false)}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  )
}

function ExperienceFormInner({
  item,
  onClose,
  onSave,
}: {
  item: CareerExperience | null
  onClose: () => void
  onSave: (entry: CareerExperience) => void
}) {
  const [company, setCompany] = useState(item?.company ?? '')
  const [jobTitle, setJobTitle] = useState(item?.jobTitle ?? '')
  const [employmentType, setEmploymentType] = useState(item?.employmentType ?? 'Full-time')
  const [location, setLocation] = useState(item?.location ?? '')
  const [startDate, setStartDate] = useState(item?.startDate ?? '')
  const [endDate, setEndDate] = useState(item?.endDate ?? '')
  const [isCurrent, setIsCurrent] = useState(Boolean(item?.isCurrent))
  const [responsibilities, setResponsibilities] = useState(item?.responsibilities ?? '')
  const [achievements, setAchievements] = useState(item?.achievements ?? '')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!company.trim() || !jobTitle.trim()) {
      setError('Company and job title are required.')
      return
    }
    onSave({
      id: item?.id ?? makeId(),
      company: company.trim(),
      jobTitle: jobTitle.trim(),
      employmentType,
      location: location.trim() || undefined,
      startDate: startDate.trim(),
      endDate: isCurrent ? undefined : endDate.trim() || undefined,
      isCurrent,
      responsibilities: responsibilities.trim() || undefined,
      achievements: achievements.trim() || undefined,
    })
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <p className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="exp-company">Company *</Label>
          <Input id="exp-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Stripe" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exp-title">Job title *</Label>
          <Input id="exp-title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Software Engineer Intern" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label>Employment type</Label>
          <Select value={employmentType} onValueChange={setEmploymentType}>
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
          <Label htmlFor="exp-loc">Location</Label>
          <Input id="exp-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Remote / Bengaluru" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="exp-start">Start date</Label>
          <Input id="exp-start" type="month" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exp-end">End date</Label>
          <Input id="exp-end" type="month" value={endDate} onChange={(e) => setEndDate(e.target.value)} disabled={isCurrent} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
        <input type="checkbox" checked={isCurrent} onChange={(e) => setIsCurrent(e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
        I currently work in this role
      </label>
      <div className="space-y-1.5">
        <Label htmlFor="exp-resp">Key responsibilities</Label>
        <Textarea id="exp-resp" value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} placeholder="Core scope, systems owned, or collaboration..." />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="exp-ach">Measurable achievements</Label>
        <Textarea id="exp-ach" value={achievements} onChange={(e) => setAchievements(e.target.value)} placeholder="Latency improvements, shipped features, metrics..." />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">{item ? 'Update Experience' : 'Add Experience'}</Button>
      </DialogFooter>
    </form>
  )
}

/* ---------------- Project Dialog ---------------- */

export function ProjectDialog({
  open,
  onOpenChange,
  item,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: CareerProject | null
  onSave: (entry: CareerProject) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Project' : 'Add Project'}</DialogTitle>
          <DialogDescription>
            Showcase shipped builds, technologies used, repository, and live demo URLs.
          </DialogDescription>
        </DialogHeader>
        <ProjectFormInner
          key={open ? (item?.id ?? 'new') : 'closed'}
          item={item}
          onClose={() => onOpenChange(false)}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  )
}

function ProjectFormInner({
  item,
  onClose,
  onSave,
}: {
  item: CareerProject | null
  onClose: () => void
  onSave: (entry: CareerProject) => void
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [techInput, setTechInput] = useState(item?.technologies.join(', ') ?? '')
  const [repositoryUrl, setRepositoryUrl] = useState(item?.repositoryUrl ?? '')
  const [demoUrl, setDemoUrl] = useState(item?.demoUrl ?? '')
  const [startDate, setStartDate] = useState(item?.startDate ?? '')
  const [endDate, setEndDate] = useState(item?.endDate ?? '')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Project name is required.')
      return
    }
    const technologies = techInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    onSave({
      id: item?.id ?? makeId(),
      name: name.trim(),
      description: description.trim(),
      technologies,
      repositoryUrl: repositoryUrl.trim() || undefined,
      demoUrl: demoUrl.trim() || undefined,
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
    })
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <p className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="proj-name">Project name *</Label>
        <Input id="proj-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Distributed Task Queue" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="proj-desc">Description</Label>
        <Textarea id="proj-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Problem solved, architecture, and outcomes..." />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="proj-tech">Technologies (comma-separated)</Label>
        <Input id="proj-tech" value={techInput} onChange={(e) => setTechInput(e.target.value)} placeholder="React, TypeScript, PostgreSQL, Express" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="proj-repo">Repository URL</Label>
          <Input id="proj-repo" type="url" value={repositoryUrl} onChange={(e) => setRepositoryUrl(e.target.value)} placeholder="https://github.com/..." />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="proj-demo">Demo URL</Label>
          <Input id="proj-demo" type="url" value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} placeholder="https://..." />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="proj-start">Start date</Label>
          <Input id="proj-start" type="month" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="proj-end">End date</Label>
          <Input id="proj-end" type="month" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">{item ? 'Update Project' : 'Add Project'}</Button>
      </DialogFooter>
    </form>
  )
}

/* ---------------- Certification Dialog ---------------- */

export function CertificationDialog({
  open,
  onOpenChange,
  item,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: CareerCertification | null
  onSave: (entry: CareerCertification) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Certification' : 'Add Certification'}</DialogTitle>
          <DialogDescription>
            Add verified credentials, issuing organization, date, and credential link.
          </DialogDescription>
        </DialogHeader>
        <CertificationFormInner
          key={open ? (item?.id ?? 'new') : 'closed'}
          item={item}
          onClose={() => onOpenChange(false)}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  )
}

function CertificationFormInner({
  item,
  onClose,
  onSave,
}: {
  item: CareerCertification | null
  onClose: () => void
  onSave: (entry: CareerCertification) => void
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [issuingOrganization, setIssuingOrganization] = useState(item?.issuingOrganization ?? '')
  const [issueDate, setIssueDate] = useState(item?.issueDate ?? '')
  const [credentialUrl, setCredentialUrl] = useState(item?.credentialUrl ?? '')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !issuingOrganization.trim()) {
      setError('Certification name and issuing organization are required.')
      return
    }
    onSave({
      id: item?.id ?? makeId(),
      name: name.trim(),
      issuingOrganization: issuingOrganization.trim(),
      issueDate: issueDate.trim() || undefined,
      credentialUrl: credentialUrl.trim() || undefined,
    })
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <p className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="cert-name">Certification name *</Label>
        <Input id="cert-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. AWS Certified Developer" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="cert-org">Issuing organization *</Label>
          <Input id="cert-org" value={issuingOrganization} onChange={(e) => setIssuingOrganization(e.target.value)} placeholder="e.g. Amazon Web Services" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cert-date">Issue date</Label>
          <Input id="cert-date" type="month" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cert-url">Credential URL</Label>
        <Input id="cert-url" type="url" value={credentialUrl} onChange={(e) => setCredentialUrl(e.target.value)} placeholder="https://..." />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">{item ? 'Update Certification' : 'Add Certification'}</Button>
      </DialogFooter>
    </form>
  )
}
