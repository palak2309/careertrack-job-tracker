import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  FolderGit2,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { LinkedInImportModal } from '@/components/profile/LinkedInImportModal'
import {
  CertificationDialog,
  EducationDialog,
  ExperienceDialog,
  ProjectDialog,
} from '@/components/profile/ProfileListDialogs'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  useCareerProfile,
  useLinkedInOAuthStatus,
  useSaveCareerProfile,
} from '@/hooks/useCareerProfile'
import { useResumesList } from '@/hooks/useResumes'
import { careerProfileService } from '@/services/careerProfileService'
import type { WorkMode } from '@/types'
import {
  SKILL_CATEGORIES,
  type CareerCertification,
  type CareerEducation,
  type CareerExperience,
  type CareerProfileRecord,
  type CareerProject,
  type CareerSkill,
  type CareerSkillCategory,
  type LinkedInImportPreview,
} from '@/types/careerProfile'
import { calculateProfileCompleteness } from '@/utils/careerProfileAdapters'
import { cn } from '@/utils/cn'
import { formatDateTime, formatShortDate } from '@/utils/formatters'

function makeSkillId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function CareerProfileEditor({
  initialProfile,
  onSavedFeedback,
}: {
  initialProfile: CareerProfileRecord
  onSavedFeedback: (msg: { type: 'success' | 'error'; text: string }) => void
}) {
  const saveMutation = useSaveCareerProfile()
  const { data: resumeItems = [] } = useResumesList()
  const { data: linkedinStatus } = useLinkedInOAuthStatus()

  const [draft, setDraft] = useState<CareerProfileRecord>(initialProfile)
  const [isDirty, setIsDirty] = useState(false)

  // Skill composer state
  const [newSkillName, setNewSkillName] = useState('')
  const [newSkillCategory, setNewSkillCategory] = useState<CareerSkillCategory>('Technical')
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null)

  // Tag composers for Career Preferences
  const [newRoleInput, setNewRoleInput] = useState('')
  const [newLocationInput, setNewLocationInput] = useState('')
  const [newInterestInput, setNewInterestInput] = useState('')

  // Item CRUD dialogs
  const [eduDialogOpen, setEduDialogOpen] = useState(false)
  const [editingEdu, setEditingEdu] = useState<CareerEducation | null>(null)
  const [expDialogOpen, setExpDialogOpen] = useState(false)
  const [editingExp, setEditingExp] = useState<CareerExperience | null>(null)
  const [projDialogOpen, setProjDialogOpen] = useState(false)
  const [editingProj, setEditingProj] = useState<CareerProject | null>(null)
  const [certDialogOpen, setCertDialogOpen] = useState(false)
  const [editingCert, setEditingCert] = useState<CareerCertification | null>(null)

  // LinkedIn OIDC import modal state
  const [searchParams, setSearchParams] = useSearchParams()
  const [linkedinModalOpen, setLinkedinModalOpen] = useState(false)
  const [linkedinStarting, setLinkedinStarting] = useState(false)
  const [linkedinPreview, setLinkedinPreview] = useState<LinkedInImportPreview | null>(null)
  const [lastImportedAt, setLastImportedAt] = useState<string | null>(null)

  useEffect(() => {
    const previewCode = searchParams.get('linkedin_preview')
    const statusParam = searchParams.get('linkedin_status')
    const msgParam = searchParams.get('linkedin_message')

    if (!previewCode && !statusParam) return

    let cancelled = false

    const clearQueryParams = () => {
      const next = new URLSearchParams(searchParams)
      next.delete('linkedin_preview')
      next.delete('linkedin_status')
      next.delete('linkedin_message')
      setSearchParams(next, { replace: true })
    }

    if (previewCode) {
      void careerProfileService
        .getLinkedInImportPreview(previewCode)
        .then((preview) => {
          if (cancelled) return
          setLinkedinPreview(preview)
          setLinkedinModalOpen(true)
          clearQueryParams()
        })
        .catch((err: unknown) => {
          if (cancelled) return
          onSavedFeedback({
            type: 'error',
            text:
              err instanceof Error
                ? err.message
                : 'Unable to load LinkedIn import preview.',
          })
          clearQueryParams()
        })
    } else if (statusParam) {
      void Promise.resolve().then(() => {
        if (cancelled) return
        onSavedFeedback({
          type: 'error',
          text:
            msgParam ||
            (statusParam === 'cancelled'
              ? 'LinkedIn authorization was cancelled.'
              : 'LinkedIn OAuth could not be completed.'),
        })
        clearQueryParams()
      })
    }

    return () => {
      cancelled = true
    }
  }, [searchParams, setSearchParams, onSavedFeedback])

  const updateDraft = (updater: (prev: CareerProfileRecord) => CareerProfileRecord) => {
    setDraft((prev) => updater(prev))
    setIsDirty(true)
  }

  const completeness = useMemo(() => calculateProfileCompleteness(draft), [draft])
  const selectedResume = useMemo(
    () => resumeItems.find((item) => item.resume.id === draft.sourceResumeId)?.resume ?? null,
    [resumeItems, draft.sourceResumeId]
  )

  const technicalSkills = useMemo(
    () => draft.skills.filter((s) => s.category !== 'Interest'),
    [draft.skills]
  )
  const careerInterests = useMemo(
    () => draft.skills.filter((s) => s.category === 'Interest'),
    [draft.skills]
  )

  const handleSaveProfile = async () => {
    try {
      const saved = await saveMutation.mutateAsync(draft)
      setDraft(saved)
      setIsDirty(false)
      onSavedFeedback({
        type: 'success',
        text: 'Career Profile saved to Supabase.',
      })
    } catch (err) {
      onSavedFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save career profile.',
      })
    }
  }

  const handleLinkedInClick = async () => {
    if (!linkedinStatus?.configured) {
      setLinkedinPreview(null)
      setLinkedinModalOpen(true)
      return
    }
    setLinkedinStarting(true)
    try {
      const authUrl = await careerProfileService.startLinkedInOAuth()
      window.location.assign(authUrl)
    } catch (err) {
      onSavedFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to start LinkedIn OAuth.',
      })
      setLinkedinStarting(false)
    }
  }

  const handleApproveLinkedInImport = ({
    applyName,
    applyPicture,
  }: {
    applyName: boolean
    applyPicture: boolean
  }) => {
    if (!linkedinPreview) return
    updateDraft((prev) => ({
      ...prev,
      fullName:
        applyName && linkedinPreview.claims.name
          ? linkedinPreview.claims.name
          : prev.fullName,
      avatarUrl:
        applyPicture && linkedinPreview.claims.pictureUrl
          ? linkedinPreview.claims.pictureUrl
          : prev.avatarUrl,
    }))
    setLastImportedAt(linkedinPreview.importedAt)
    setLinkedinPreview(null)
    onSavedFeedback({
      type: 'success',
      text: 'Approved LinkedIn fields staged in your profile. Click "Save Profile" to persist changes.',
    })
  }

  const handleAddOrUpdateSkill = () => {
    const clean = newSkillName.trim()
    if (!clean) return

    updateDraft((prev) => {
      if (editingSkillId) {
        return {
          ...prev,
          skills: prev.skills.map((s) =>
            s.id === editingSkillId ? { ...s, name: clean, category: newSkillCategory } : s
          ),
        }
      }
      const duplicate = prev.skills.some(
        (s) => s.name.toLowerCase() === clean.toLowerCase() && s.category === newSkillCategory
      )
      if (duplicate) return prev
      return {
        ...prev,
        skills: [...prev.skills, { id: makeSkillId(), name: clean, category: newSkillCategory }],
      }
    })
    setNewSkillName('')
    setEditingSkillId(null)
  }

  const toggleWorkMode = (mode: WorkMode) => {
    updateDraft((prev) => {
      const exists = prev.preferredWorkModes.includes(mode)
      return {
        ...prev,
        preferredWorkModes: exists
          ? prev.preferredWorkModes.filter((m) => m !== mode)
          : [...prev.preferredWorkModes, mode],
      }
    })
  }

  const upsertListItem = <T extends { id: string }>(list: T[], item: T): T[] => {
    const exists = list.some((entry) => entry.id === item.id)
    return exists ? list.map((entry) => (entry.id === item.id ? item : entry)) : [...list, item]
  }

  const initials = (draft.fullName || 'CT')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <div className="space-y-6">
      {/* Editorial Identity Header */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            {draft.avatarUrl ? (
              <img
                src={draft.avatarUrl}
                alt={draft.fullName || 'Profile avatar'}
                className="h-16 w-16 shrink-0 rounded-2xl border border-border object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-secondary font-display text-xl font-semibold text-foreground">
                {initials || 'CP'}
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Connected Career Identity
                </p>
                {lastImportedAt && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] px-2 py-0.5 font-mono text-[10px] text-foreground">
                    <Linkedin className="h-3 w-3 text-[#0A66C2]" />
                    LinkedIn profile imported · {formatDateTime(lastImportedAt)}
                  </span>
                )}
              </div>
              <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08] truncate">
                {draft.fullName.trim() || 'Your Career Profile'}
              </h1>
              <p className="text-sm text-muted-foreground truncate">
                {draft.headline?.trim() ||
                  'Add a professional headline, summary, skills, and portfolio to power matching.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleLinkedInClick()}
              disabled={linkedinStarting}
              className="h-9"
            >
              {linkedinStarting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Linkedin className="h-3.5 w-3.5 text-[#0A66C2]" />
              )}
              Import from LinkedIn
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSaveProfile()}
              disabled={saveMutation.isPending}
              className="h-9"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {isDirty ? 'Save Profile *' : 'Save Profile'}
            </Button>
          </div>
        </div>
      </section>

      {/* Profile Completeness & Resume Association Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-border/70 pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>Profile Completeness</CardTitle>
                <CardDescription>
                  Calculated strictly from populated fields ({completeness.completedCount}/
                  {completeness.totalSections} sections ready)
                </CardDescription>
              </div>
              <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--brand-primary)]">
                {completeness.score}%
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4 sm:pt-4 space-y-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-300"
                style={{ width: `${completeness.score}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {completeness.sections.map((sec) => (
                <div
                  key={sec.id}
                  className={cn(
                    'rounded-[var(--radius-control)] border px-2.5 py-2 text-xs',
                    sec.completed
                      ? 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-foreground'
                      : 'border-border bg-secondary/30 text-muted-foreground'
                  )}
                >
                  <p className="font-medium truncate">{sec.label}</p>
                  <p className="mt-0.5 font-mono text-[10px] tabular-nums">
                    {sec.earned}/{sec.max} pts
                  </p>
                </div>
              ))}
            </div>

            {completeness.sections.some((s) => !s.completed) && (
              <div className="space-y-1 text-xs text-muted-foreground border-t border-border/60 pt-3">
                <p className="font-medium text-foreground">Next steps to complete:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {completeness.sections
                    .filter((s) => !s.completed)
                    .slice(0, 3)
                    .map((s) => (
                      <li key={s.id}>{s.suggestion}</li>
                    ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resume Integration (source_resume_id) */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border/70 pb-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Primary Source Resume</CardTitle>
                <CardDescription>
                  Associate a saved resume from your private Resume Library
                </CardDescription>
              </div>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="pt-4 sm:pt-4 space-y-3.5">
            <div className="space-y-1.5">
              <Label>Linked resume version</Label>
              <Select
                value={draft.sourceResumeId ?? 'none'}
                onValueChange={(value) =>
                  updateDraft((prev) => ({
                    ...prev,
                    sourceResumeId: value === 'none' ? undefined : value,
                  }))
                }
              >
                <SelectTrigger aria-label="Select primary resume">
                  <SelectValue placeholder="None linked" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None linked</SelectItem>
                  {resumeItems.map(({ resume }) => (
                    <SelectItem key={resume.id} value={resume.id}>
                      {resume.title} (v{resume.version}){resume.isDefault ? ' · Default' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedResume ? (
              <div className="rounded-[var(--radius-control)] border border-border bg-secondary/40 p-3 text-xs space-y-1">
                <p className="font-semibold text-foreground">
                  {selectedResume.title} · v{selectedResume.version}
                </p>
                <p className="font-mono text-muted-foreground truncate">
                  {selectedResume.fileName}
                </p>
                <p className="text-muted-foreground">
                  Uploaded {formatShortDate(selectedResume.createdAt)}
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No resume attached yet.{' '}
                <Link to="/resumes" className="text-[var(--brand-primary)] hover:underline">
                  Manage Resume Library
                </Link>
              </p>
            )}

            <p className="text-[11px] text-muted-foreground border-t border-border/60 pt-2.5">
              AI resume extraction will connect directly to this linked resume in USP 2.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Section 1: Personal Overview */}
      <Card>
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Personal Overview &amp; Links</CardTitle>
              <CardDescription>
                Core identity, location, summary, and public portfolio URLs
              </CardDescription>
            </div>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent className="pt-5 sm:pt-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cp-fullname">Full name</Label>
              <Input
                id="cp-fullname"
                value={draft.fullName}
                onChange={(e) => updateDraft((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="e.g. Palak Pathan"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-headline">Professional headline</Label>
              <Input
                id="cp-headline"
                value={draft.headline ?? ''}
                onChange={(e) => updateDraft((p) => ({ ...p, headline: e.target.value }))}
                placeholder="e.g. Full-Stack Software Engineer · TypeScript & React"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-location">Current location</Label>
              <Input
                id="cp-location"
                value={draft.currentLocation ?? ''}
                onChange={(e) => updateDraft((p) => ({ ...p, currentLocation: e.target.value }))}
                placeholder="e.g. Bengaluru, India"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-summary">Professional summary</Label>
            <Textarea
              id="cp-summary"
              value={draft.summary ?? ''}
              onChange={(e) => updateDraft((p) => ({ ...p, summary: e.target.value }))}
              className="min-h-[96px]"
              placeholder="Summarize your technical strengths, domain focus, and what roles you are targeting..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cp-avatar">Photo URL</Label>
              <Input
                id="cp-avatar"
                type="url"
                value={draft.avatarUrl ?? ''}
                onChange={(e) => updateDraft((p) => ({ ...p, avatarUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-linkedin">LinkedIn URL</Label>
              <Input
                id="cp-linkedin"
                type="url"
                value={draft.linkedinUrl ?? ''}
                onChange={(e) => updateDraft((p) => ({ ...p, linkedinUrl: e.target.value }))}
                placeholder="https://linkedin.com/in/..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-github">GitHub URL</Label>
              <Input
                id="cp-github"
                type="url"
                value={draft.githubUrl ?? ''}
                onChange={(e) => updateDraft((p) => ({ ...p, githubUrl: e.target.value }))}
                placeholder="https://github.com/..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-portfolio">Portfolio URL</Label>
              <Input
                id="cp-portfolio"
                type="url"
                value={draft.portfolioUrl ?? ''}
                onChange={(e) => updateDraft((p) => ({ ...p, portfolioUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Skills Matrix */}
      <Card>
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Skills &amp; Competencies</CardTitle>
              <CardDescription>
                Categorized technical, language, framework, database, cloud, and soft skills
              </CardDescription>
            </div>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent className="pt-5 sm:pt-5 space-y-5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddOrUpdateSkill()
                }
              }}
              placeholder="e.g. TypeScript, PostgreSQL, Docker, System Design"
              className="flex-1"
              aria-label="Skill name"
            />
            <Select
              value={newSkillCategory}
              onValueChange={(v) => setNewSkillCategory(v as CareerSkillCategory)}
            >
              <SelectTrigger className="w-full sm:w-[175px]" aria-label="Skill category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SKILL_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" onClick={handleAddOrUpdateSkill} size="sm" className="h-10">
              <Plus className="h-4 w-4" />
              {editingSkillId ? 'Update Skill' : 'Add Skill'}
            </Button>
            {editingSkillId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10"
                onClick={() => {
                  setEditingSkillId(null)
                  setNewSkillName('')
                }}
              >
                Cancel
              </Button>
            )}
          </div>

          {technicalSkills.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No skills added yet. Add your core languages, frameworks, tools, and soft skills
              above.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SKILL_CATEGORIES.map((cat) => {
                const items = technicalSkills.filter((s) => s.category === cat)
                if (items.length === 0) return null
                return (
                  <div
                    key={cat}
                    className="rounded-[var(--radius-control)] border border-border bg-secondary/25 p-3.5 space-y-2.5"
                  >
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      {cat} ({items.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {items.map((skill: CareerSkill) => (
                        <span
                          key={skill.id}
                          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs text-foreground"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSkillId(skill.id)
                              setNewSkillName(skill.name)
                              setNewSkillCategory(skill.category)
                            }}
                            className="hover:text-[var(--brand-primary)] cursor-pointer"
                            title="Edit skill"
                          >
                            {skill.name}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                skills: prev.skills.filter((s) => s.id !== skill.id),
                              }))
                            }
                            className="text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label={`Remove ${skill.name}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section 3 & 4: Education & Work Experience */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader className="border-b border-border/70 pb-4 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[var(--brand-primary)]" />
                Education
              </CardTitle>
              <CardDescription>Degrees, institutions, grades, and coursework</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingEdu(null)
                setEduDialogOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent className="pt-4 sm:pt-4">
            {draft.education.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title="No education added"
                description="Add your university, degree, dates, and CGPA if applicable."
              />
            ) : (
              <ol className="space-y-4">
                {draft.education.map((edu) => (
                  <li
                    key={edu.id}
                    className="rounded-[var(--radius-control)] border border-border bg-background/70 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {edu.degree}
                          {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                        </p>
                        <p className="text-xs text-muted-foreground">{edu.institution}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingEdu(edu)
                            setEduDialogOpen(true)
                          }}
                          aria-label={`Edit ${edu.institution}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              education: p.education.filter((e) => e.id !== edu.id),
                            }))
                          }
                          aria-label={`Delete ${edu.institution}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {edu.startDate || 'Start'} — {edu.isCurrent ? 'Present' : edu.endDate || 'End'}
                      {edu.grade ? ` · Grade: ${edu.grade}` : ''}
                    </p>
                    {edu.description && (
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                        {edu.description}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border/70 pb-4 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[var(--brand-teal)]" />
                Work Experience
              </CardTitle>
              <CardDescription>Internships, jobs, and measurable achievements</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingExp(null)
                setExpDialogOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent className="pt-4 sm:pt-4">
            {draft.workExperience.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No work experience recorded"
                description="Add internships or formal roles when applicable. Projects and coursework also build your profile."
              />
            ) : (
              <ol className="space-y-4">
                {draft.workExperience.map((exp) => (
                  <li
                    key={exp.id}
                    className="rounded-[var(--radius-control)] border border-border bg-background/70 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{exp.jobTitle}</p>
                        <p className="text-xs text-muted-foreground">
                          {exp.company} · {exp.employmentType}
                          {exp.location ? ` · ${exp.location}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingExp(exp)
                            setExpDialogOpen(true)
                          }}
                          aria-label={`Edit ${exp.company}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              workExperience: p.workExperience.filter((e) => e.id !== exp.id),
                            }))
                          }
                          aria-label={`Delete ${exp.company}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {exp.startDate || 'Start'} — {exp.isCurrent ? 'Present' : exp.endDate || 'End'}
                    </p>
                    {exp.responsibilities && (
                      <p className="text-xs text-foreground whitespace-pre-wrap">
                        {exp.responsibilities}
                      </p>
                    )}
                    {exp.achievements && (
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                        Impact: {exp.achievements}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Section 5 & 6: Projects & Certifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-border/70 pb-4 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-[var(--brand-primary)]" />
                Projects
              </CardTitle>
              <CardDescription>Technical builds, stack, repository, and demo links</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingProj(null)
                setProjDialogOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Project
            </Button>
          </CardHeader>
          <CardContent className="pt-4 sm:pt-4">
            {draft.projects.length === 0 ? (
              <EmptyState
                icon={FolderGit2}
                title="No projects added yet"
                description="Showcase your strongest software, data, or engineering projects."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {draft.projects.map((proj) => (
                  <article
                    key={proj.id}
                    className="rounded-[var(--radius-control)] border border-border bg-background/70 p-4 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">{proj.name}</p>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingProj(proj)
                              setProjDialogOpen(true)
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-destructive"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                projects: p.projects.filter((pr) => pr.id !== proj.id),
                              }))
                            }
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      {(proj.startDate || proj.endDate) && (
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {proj.startDate || ''} — {proj.endDate || 'Present'}
                        </p>
                      )}
                      {proj.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {proj.description}
                        </p>
                      )}
                      {proj.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {proj.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="rounded border border-border bg-secondary/60 px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {(proj.repositoryUrl || proj.demoUrl) && (
                      <div className="flex flex-wrap gap-3 pt-2 border-t border-border/60 text-xs">
                        {proj.repositoryUrl && (
                          <a
                            href={proj.repositoryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-foreground hover:text-[var(--brand-primary)]"
                          >
                            <Github className="h-3.5 w-3.5" />
                            Repo
                          </a>
                        )}
                        {proj.demoUrl && (
                          <a
                            href={proj.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-foreground hover:text-[var(--brand-primary)]"
                          >
                            <Globe className="h-3.5 w-3.5" />
                            Demo
                          </a>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border/70 pb-4 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[var(--brand-amber)]" />
                Certifications
              </CardTitle>
              <CardDescription>Verified credentials and issue dates</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingCert(null)
                setCertDialogOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent className="pt-4 sm:pt-4">
            {draft.certifications.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No certifications added"
                description="Record cloud, language, or domain certifications with verification links."
              />
            ) : (
              <ul className="space-y-3">
                {draft.certifications.map((cert) => (
                  <li
                    key={cert.id}
                    className="rounded-[var(--radius-control)] border border-border bg-background/70 p-3.5 flex items-start justify-between gap-2"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground">{cert.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {cert.issuingOrganization}
                        {cert.issueDate ? ` · ${cert.issueDate}` : ''}
                      </p>
                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[var(--brand-primary)] hover:underline"
                        >
                          View Credential
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingCert(cert)
                          setCertDialogOpen(true)
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            certifications: p.certifications.filter((c) => c.id !== cert.id),
                          }))
                        }
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Section 7: Career Preferences */}
      <Card>
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[var(--brand-teal)]" />
                Career Preferences
              </CardTitle>
              <CardDescription>
                Target roles, preferred locations, work modes, experience level, and interests
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 sm:pt-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Target Job Titles */}
            <div className="space-y-2">
              <Label>Target job titles</Label>
              <div className="flex gap-2">
                <Input
                  value={newRoleInput}
                  onChange={(e) => setNewRoleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const val = newRoleInput.trim()
                      if (!val) return
                      updateDraft((p) => ({
                        ...p,
                        targetRoles: p.targetRoles.includes(val)
                          ? p.targetRoles
                          : [...p.targetRoles, val],
                      }))
                      setNewRoleInput('')
                    }
                  }}
                  placeholder="e.g. Frontend Engineer, SDE Intern"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const val = newRoleInput.trim()
                    if (!val) return
                    updateDraft((p) => ({
                      ...p,
                      targetRoles: p.targetRoles.includes(val)
                        ? p.targetRoles
                        : [...p.targetRoles, val],
                    }))
                    setNewRoleInput('')
                  }}
                >
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {draft.targetRoles.map((role) => (
                  <span
                    key={role}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-xs"
                  >
                    {role}
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          targetRoles: p.targetRoles.filter((r) => r !== role),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Preferred Locations */}
            <div className="space-y-2">
              <Label>Preferred locations</Label>
              <div className="flex gap-2">
                <Input
                  value={newLocationInput}
                  onChange={(e) => setNewLocationInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const val = newLocationInput.trim()
                      if (!val) return
                      updateDraft((p) => ({
                        ...p,
                        targetLocations: p.targetLocations.includes(val)
                          ? p.targetLocations
                          : [...p.targetLocations, val],
                      }))
                      setNewLocationInput('')
                    }
                  }}
                  placeholder="e.g. Bengaluru, Remote, London"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const val = newLocationInput.trim()
                    if (!val) return
                    updateDraft((p) => ({
                      ...p,
                      targetLocations: p.targetLocations.includes(val)
                        ? p.targetLocations
                        : [...p.targetLocations, val],
                    }))
                    setNewLocationInput('')
                  }}
                >
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {draft.targetLocations.map((loc) => (
                  <span
                    key={loc}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-xs"
                  >
                    <MapPin className="h-3 w-3 text-muted-foreground" />
                    {loc}
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          targetLocations: p.targetLocations.filter((l) => l !== loc),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-border/60">
            <div className="space-y-2">
              <Label>Preferred work modes</Label>
              <div className="flex flex-wrap gap-2">
                {(['Remote', 'Hybrid', 'On-site'] as const).map((mode) => {
                  const active = draft.preferredWorkModes.includes(mode)
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => toggleWorkMode(mode)}
                      className={cn(
                        'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                          : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {mode}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cp-years">Years of experience</Label>
              <Input
                id="cp-years"
                type="number"
                min={0}
                max={60}
                step="0.5"
                value={draft.yearsOfExperience}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    yearsOfExperience: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Career interests</Label>
              <div className="flex gap-2">
                <Input
                  value={newInterestInput}
                  onChange={(e) => setNewInterestInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const val = newInterestInput.trim()
                      if (!val) return
                      updateDraft((p) => ({
                        ...p,
                        skills: [
                          ...p.skills,
                          { id: makeSkillId(), name: val, category: 'Interest' },
                        ],
                      }))
                      setNewInterestInput('')
                    }
                  }}
                  placeholder="e.g. AI Systems, FinTech"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const val = newInterestInput.trim()
                    if (!val) return
                    updateDraft((p) => ({
                      ...p,
                      skills: [
                        ...p.skills,
                        { id: makeSkillId(), name: val, category: 'Interest' },
                      ],
                    }))
                    setNewInterestInput('')
                  }}
                >
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {careerInterests.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-xs"
                  >
                    {item.name}
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          skills: p.skills.filter((s) => s.id !== item.id),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <EducationDialog
        open={eduDialogOpen}
        onOpenChange={setEduDialogOpen}
        item={editingEdu}
        onSave={(entry) =>
          updateDraft((p) => ({ ...p, education: upsertListItem(p.education, entry) }))
        }
      />

      <ExperienceDialog
        open={expDialogOpen}
        onOpenChange={setExpDialogOpen}
        item={editingExp}
        onSave={(entry) =>
          updateDraft((p) => ({
            ...p,
            workExperience: upsertListItem(p.workExperience, entry),
          }))
        }
      />

      <ProjectDialog
        open={projDialogOpen}
        onOpenChange={setProjDialogOpen}
        item={editingProj}
        onSave={(entry) =>
          updateDraft((p) => ({ ...p, projects: upsertListItem(p.projects, entry) }))
        }
      />

      <CertificationDialog
        open={certDialogOpen}
        onOpenChange={setCertDialogOpen}
        item={editingCert}
        onSave={(entry) =>
          updateDraft((p) => ({
            ...p,
            certifications: upsertListItem(p.certifications, entry),
          }))
        }
      />

      <LinkedInImportModal
        open={linkedinModalOpen}
        onOpenChange={setLinkedinModalOpen}
        status={linkedinStatus}
        preview={linkedinPreview}
        currentFullName={draft.fullName}
        currentAvatarUrl={draft.avatarUrl}
        onApproveImport={handleApproveLinkedInImport}
      />
    </div>
  )
}

export function CareerProfilePage() {
  const { data: profile, isLoading, isError, error, refetch } = useCareerProfile()
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm',
            feedback.type === 'error'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-foreground'
          )}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-28 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse" />
          <div className="h-64 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse" />
        </div>
      ) : isError ? (
        <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Unable to load Career Profile
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : 'An unexpected error occurred.'}
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      ) : profile ? (
        <CareerProfileEditor
          key={profile.updatedAt ?? 'initial'}
          initialProfile={profile}
          onSavedFeedback={setFeedback}
        />
      ) : null}
    </div>
  )
}
