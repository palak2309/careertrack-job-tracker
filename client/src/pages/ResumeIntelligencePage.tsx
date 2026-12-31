import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FileText,
  History,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCareerProfile, useSaveCareerProfile } from '@/hooks/useCareerProfile'
import {
  useAiProviderStatus,
  useAnalyzeResume,
  useSessionAnalysisHistory,
} from '@/hooks/useResumeIntelligence'
import { useResumesList } from '@/hooks/useResumes'
import {
  SKILL_TAXONOMY,
  type AnalyzeResumeResponse,
  type ExtractedSkillItem,
  type SkillTaxonomyCategory,
} from '@/types/resumeIntelligence'
import { cn } from '@/utils/cn'
import { formatDateTime, formatShortDate } from '@/utils/formatters'
import {
  applyApprovedResumeExtraction,
  type ScalarConflictDecision,
  type ScalarFieldDecision,
} from '@/utils/resumeProfileMerge'

type ReviewTab = 'quality' | 'skills' | 'extracted' | 'merge'

function AnalysisReviewPanel({
  analysisResponse,
  onAppliedFeedback,
}: {
  analysisResponse: AnalyzeResumeResponse
  onAppliedFeedback: (msg: { type: 'success' | 'error'; text: string }) => void
}) {
  const { data: existingProfile } = useCareerProfile()
  const saveProfileMutation = useSaveCareerProfile()

  const [activeTab, setActiveTab] = useState<ReviewTab>('quality')
  const { extractedProfile, analysis } = analysisResponse.result

  // Editable skill taxonomy overrides
  const [skillItems, setSkillItems] = useState<ExtractedSkillItem[]>(extractedProfile.skills)
  const [selectedSkillIndices, setSelectedSkillIndices] = useState<Set<number>>(
    () => new Set(extractedProfile.skills.map((_, i) => i))
  )

  const [selectedEduIndices, setSelectedEduIndices] = useState<Set<number>>(
    () => new Set(extractedProfile.education.map((_, i) => i))
  )
  const [selectedExpIndices, setSelectedExpIndices] = useState<Set<number>>(
    () => new Set(extractedProfile.experience.map((_, i) => i))
  )
  const [selectedProjIndices, setSelectedProjIndices] = useState<Set<number>>(
    () => new Set(extractedProfile.projects.map((_, i) => i))
  )
  const [selectedCertIndices, setSelectedCertIndices] = useState<Set<number>>(
    () => new Set(extractedProfile.certifications.map((_, i) => i))
  )

  const [scalarDecisions, setScalarDecisions] = useState<{
    fullName: ScalarFieldDecision
    headline: ScalarFieldDecision
    summary: ScalarFieldDecision
    currentLocation: ScalarFieldDecision
  }>(() => ({
    fullName: {
      decision:
        !existingProfile?.fullName?.trim() && extractedProfile.personal.fullName
          ? 'accept_extracted'
          : 'keep_existing',
      editedValue: extractedProfile.personal.fullName ?? '',
    },
    headline: {
      decision:
        !existingProfile?.headline?.trim() && extractedProfile.personal.headline
          ? 'accept_extracted'
          : 'keep_existing',
      editedValue: extractedProfile.personal.headline ?? '',
    },
    summary: {
      decision:
        !existingProfile?.summary?.trim() && extractedProfile.personal.summary
          ? 'accept_extracted'
          : 'keep_existing',
      editedValue: extractedProfile.personal.summary ?? '',
    },
    currentLocation: {
      decision:
        !existingProfile?.currentLocation?.trim() && extractedProfile.personal.location
          ? 'accept_extracted'
          : 'keep_existing',
      editedValue: extractedProfile.personal.location ?? '',
    },
  }))

  const toggleIndex = (
    setter: React.Dispatch<React.SetStateAction<Set<number>>>,
    idx: number
  ) => {
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const handleApplyToCareerProfile = async () => {
    if (!existingProfile) {
      onAppliedFeedback({
        type: 'error',
        text: 'Career Profile is still loading. Please retry in a moment.',
      })
      return
    }

    const approvedSkills = skillItems.filter((_, idx) => selectedSkillIndices.has(idx))
    const mergedProfile = applyApprovedResumeExtraction({
      existingProfile,
      extracted: extractedProfile,
      scalarDecisions,
      approvedSkills,
      approvedEducationIndices: Array.from(selectedEduIndices),
      approvedExperienceIndices: Array.from(selectedExpIndices),
      approvedProjectIndices: Array.from(selectedProjIndices),
      approvedCertificationIndices: Array.from(selectedCertIndices),
      sourceResumeId: analysisResponse.resumeId,
      analyzedAt: analysisResponse.analyzedAt,
      modelName: analysisResponse.modelName,
    })

    try {
      await saveProfileMutation.mutateAsync(mergedProfile)
      onAppliedFeedback({
        type: 'success',
        text: 'Approved resume fields applied and saved to your Connected Career Profile.',
      })
    } catch (err) {
      onAppliedFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to apply changes to Career Profile.',
      })
    }
  }

  const scalarRows: Array<{
    key: 'fullName' | 'headline' | 'currentLocation' | 'summary'
    label: string
    existingVal: string | undefined
    extractedVal: string | null
    multiline?: boolean
  }> = [
    {
      key: 'fullName',
      label: 'Full Name',
      existingVal: existingProfile?.fullName,
      extractedVal: extractedProfile.personal.fullName,
    },
    {
      key: 'headline',
      label: 'Professional Headline',
      existingVal: existingProfile?.headline,
      extractedVal: extractedProfile.personal.headline,
    },
    {
      key: 'currentLocation',
      label: 'Location',
      existingVal: existingProfile?.currentLocation,
      extractedVal: extractedProfile.personal.location,
    },
    {
      key: 'summary',
      label: 'Professional Summary',
      existingVal: existingProfile?.summary,
      extractedVal: extractedProfile.personal.summary,
      multiline: true,
    },
  ]

  return (
    <div className="space-y-5">
      {/* Meta & Tab Navigation */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] md:flex-row md:items-center md:justify-between">
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">
            {analysisResponse.resumeTitle} ({analysisResponse.fileName})
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">
            {analysisResponse.providerName} · {analysisResponse.modelName} ·{' '}
            {analysisResponse.extractionMeta.format}
            {analysisResponse.extractionMeta.pageCount
              ? ` (${analysisResponse.extractionMeta.pageCount} pages)`
              : ''}{' '}
            · {analysisResponse.extractionMeta.characterCount.toLocaleString()} chars ·{' '}
            {formatDateTime(analysisResponse.analyzedAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'quality', label: 'Quality & Critique' },
              { id: 'skills', label: `Skills (${skillItems.length})` },
              { id: 'extracted', label: 'Extracted Sections' },
              { id: 'merge', label: 'Apply to Profile' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                activeTab === tab.id
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                  : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB A: Quality & Recommendations */}
      {activeTab === 'quality' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-4">
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle>Heuristic Quality Score</CardTitle>
                <CardDescription>
                  CareerTrack structure &amp; clarity rubric (NOT an ATS guarantee)
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 sm:pt-5 space-y-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-semibold tabular-nums text-[var(--brand-primary)]">
                    {Math.round(analysis.heuristicScore)}
                  </span>
                  <span className="font-mono text-sm text-muted-foreground">/ 100</span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {analysis.scoringRubricSummary}
                </p>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle>Overall Assessment</CardTitle>
                <CardDescription>Evidence-based evaluation across 10 quality criteria</CardDescription>
              </CardHeader>
              <CardContent className="pt-5 sm:pt-5 space-y-4">
                <p className="text-sm leading-relaxed text-foreground">
                  {analysis.overallAssessment}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-[var(--radius-control)] border border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] p-3.5 space-y-1.5">
                    <p className="text-xs font-semibold text-foreground">Strengths</p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-foreground">
                      {analysis.strengths.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-[var(--brand-amber)]/30 bg-[var(--brand-amber-soft)] p-3.5 space-y-1.5">
                    <p className="text-xs font-semibold text-foreground">Weaknesses</p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-foreground">
                      {analysis.weaknesses.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="border-b border-border/70 pb-4">
              <CardTitle>Section-by-Section Findings &amp; Suggested Wording</CardTitle>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5 space-y-4">
              {analysis.sectionFindings.map((finding) => (
                <div
                  key={finding.section}
                  className="rounded-[var(--radius-control)] border border-border bg-background/70 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{finding.section}</p>
                    <span
                      className={cn(
                        'rounded border px-2 py-0.5 font-mono text-[10px] uppercase',
                        finding.status === 'strong'
                          ? 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-foreground'
                          : finding.status === 'missing'
                            ? 'border-destructive/30 bg-destructive/10 text-destructive'
                            : 'border-[var(--brand-amber)]/30 bg-[var(--brand-amber-soft)] text-foreground'
                      )}
                    >
                      {finding.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{finding.summary}</p>
                  {finding.recommendations.length > 0 && (
                    <div className="text-xs space-y-1">
                      <p className="font-medium text-foreground">Recommendations:</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                        {finding.recommendations.map((rec) => (
                          <li key={rec}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {finding.suggestedWording.length > 0 && (
                    <div className="rounded border border-border bg-secondary/40 p-2.5 text-xs space-y-1">
                      <p className="font-medium text-foreground">Suggested wording improvements:</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                        {finding.suggestedWording.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}

              {(analysis.missingInformationChecklist.length > 0 ||
                analysis.inconsistencies.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {analysis.missingInformationChecklist.length > 0 && (
                    <div className="rounded-[var(--radius-control)] border border-border bg-secondary/30 p-3.5 text-xs space-y-1.5">
                      <p className="font-semibold text-foreground">Missing Information Checklist</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                        {analysis.missingInformationChecklist.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.inconsistencies.length > 0 && (
                    <div className="rounded-[var(--radius-control)] border border-border bg-secondary/30 p-3.5 text-xs space-y-1.5">
                      <p className="font-semibold text-foreground">Unclear / Inconsistent Notes</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                        {analysis.inconsistencies.map((inc) => (
                          <li key={inc}>{inc}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB B: Skill Intelligence */}
      {activeTab === 'skills' && (
        <Card>
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle>Extracted Skill Intelligence</CardTitle>
            <CardDescription>
              Review taxonomy categories, evidence snippets, and duplicate flags before merging to
              your Career Profile (no proficiency claimed from frequency)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 sm:pt-5 space-y-4">
            {skillItems.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                No explicit or project-inferred skills detected.
              </p>
            ) : (
              <div className="space-y-2.5">
                {skillItems.map((skill, idx) => (
                  <div
                    key={`${skill.name}-${idx}`}
                    className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-border bg-background/70 p-3.5 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedSkillIndices.has(idx)}
                        onChange={() => toggleIndex(setSelectedSkillIndices, idx)}
                        className="mt-1 h-4 w-4 accent-[var(--brand-primary)]"
                        aria-label={`Select skill ${skill.name}`}
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{skill.name}</span>
                          <span className="rounded border border-border bg-secondary/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                            {skill.origin.replace('_', ' ')}
                          </span>
                          {skill.possibleDuplicateOf && (
                            <span className="rounded border border-[var(--brand-amber)]/30 bg-[var(--brand-amber-soft)] px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                              Possible duplicate of {skill.possibleDuplicateOf}
                            </span>
                          )}
                        </div>
                        {skill.evidenceSnippet && (
                          <p className="text-xs text-muted-foreground truncate">
                            Evidence: &ldquo;{skill.evidenceSnippet}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    <Select
                      value={skill.category}
                      onValueChange={(newCat) =>
                        setSkillItems((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, category: newCat as SkillTaxonomyCategory }
                              : item
                          )
                        )
                      }
                    >
                      <SelectTrigger className="w-full md:w-[230px]" aria-label={`Category for ${skill.name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SKILL_TAXONOMY.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB C: Extracted Sections & Uncertain Fields */}
      {activeTab === 'extracted' && (
        <div className="space-y-5">
          {extractedProfile.uncertainFields.length > 0 && (
            <Card className="border-[var(--brand-amber)]/40">
              <CardHeader className="border-b border-border/70 pb-3.5">
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlertTriangle className="h-4 w-4 text-[var(--brand-amber)]" />
                  Uncertain Extractions Requiring Review
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4">
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {extractedProfile.uncertainFields.map((u) => (
                    <li key={`${u.field}-${u.reason}`}>
                      <strong className="text-foreground">{u.field}:</strong> {u.reason}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader className="border-b border-border/70 pb-3.5">
                <CardTitle className="text-base">
                  Education ({extractedProfile.education.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4 space-y-3 text-xs">
                {extractedProfile.education.length === 0 ? (
                  <p className="text-muted-foreground">No education entries extracted.</p>
                ) : (
                  extractedProfile.education.map((edu, i) => (
                    <div key={`${edu.institution}-${i}`} className="rounded border border-border p-3 space-y-1">
                      <p className="font-semibold text-foreground">
                        {edu.degree || 'Degree'} {edu.fieldOfStudy ? `· ${edu.fieldOfStudy}` : ''}
                      </p>
                      <p className="text-muted-foreground">
                        {edu.institution} · {edu.startDate || '?'} — {edu.endDate || '?'}
                      </p>
                      {edu.isUncertain && (
                        <span className="inline-block rounded bg-[var(--brand-amber-soft)] px-1.5 py-0.5 font-mono text-[10px]">
                          Flagged uncertain
                        </span>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70 pb-3.5">
                <CardTitle className="text-base">
                  Work Experience ({extractedProfile.experience.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4 space-y-3 text-xs">
                {extractedProfile.experience.length === 0 ? (
                  <p className="text-muted-foreground">No formal work experience extracted.</p>
                ) : (
                  extractedProfile.experience.map((exp, i) => (
                    <div key={`${exp.company}-${i}`} className="rounded border border-border p-3 space-y-1">
                      <p className="font-semibold text-foreground">
                        {exp.jobTitle} · {exp.company}
                      </p>
                      <p className="text-muted-foreground">
                        {exp.startDate || '?'} — {exp.endDate || '?'}
                        {exp.location ? ` · ${exp.location}` : ''}
                      </p>
                      {exp.responsibilities && (
                        <p className="text-muted-foreground">{exp.responsibilities}</p>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70 pb-3.5">
                <CardTitle className="text-base">
                  Projects ({extractedProfile.projects.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4 space-y-3 text-xs">
                {extractedProfile.projects.length === 0 ? (
                  <p className="text-muted-foreground">No projects extracted.</p>
                ) : (
                  extractedProfile.projects.map((proj, i) => (
                    <div key={`${proj.name}-${i}`} className="rounded border border-border p-3 space-y-1">
                      <p className="font-semibold text-foreground">{proj.name}</p>
                      {proj.description && <p className="text-muted-foreground">{proj.description}</p>}
                      {proj.technologies.length > 0 && (
                        <p className="font-mono text-[11px] text-foreground">
                          Stack: {proj.technologies.join(', ')}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70 pb-3.5">
                <CardTitle className="text-base">
                  Certifications &amp; Additional Info
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4 space-y-3 text-xs">
                {extractedProfile.certifications.map((c, i) => (
                  <div key={`${c.name}-${i}`} className="rounded border border-border p-2.5">
                    <p className="font-semibold text-foreground">{c.name}</p>
                    <p className="text-muted-foreground">
                      {c.issuingOrganization || 'Issuer unspecified'}
                      {c.issueDate ? ` · ${c.issueDate}` : ''}
                    </p>
                  </div>
                ))}
                {extractedProfile.additional.languages.length > 0 && (
                  <p className="text-muted-foreground">
                    <strong className="text-foreground">Languages:</strong>{' '}
                    {extractedProfile.additional.languages.join(', ')}
                  </p>
                )}
                {extractedProfile.additional.awards.length > 0 && (
                  <p className="text-muted-foreground">
                    <strong className="text-foreground">Awards:</strong>{' '}
                    {extractedProfile.additional.awards.join('; ')}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB D: Compare & Apply to Career Profile (Conflict Resolution) */}
      {activeTab === 'merge' && (
        <Card>
          <CardHeader className="border-b border-border/70 pb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Compare &amp; Approve Changes to Career Profile</CardTitle>
              <CardDescription>
                Existing manual values are never overwritten unless you explicitly accept or edit
                below.
              </CardDescription>
            </div>
            <Button
              type="button"
              onClick={() => void handleApplyToCareerProfile()}
              disabled={saveProfileMutation.isPending}
            >
              {saveProfileMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserCheck className="h-4 w-4" />
              )}
              Apply Approved Changes
            </Button>
          </CardHeader>
          <CardContent className="pt-5 sm:pt-5 space-y-6">
            {/* Scalar Field Conflict Table */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Personal Overview Conflict Resolution
              </h3>
              <div className="space-y-3">
                {scalarRows.map((row) => {
                  const state = scalarDecisions[row.key]
                  return (
                    <div
                      key={row.key}
                      className="rounded-[var(--radius-control)] border border-border bg-background/70 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">{row.label}</span>
                        <Select
                          value={state.decision}
                          onValueChange={(val) =>
                            setScalarDecisions((prev) => ({
                              ...prev,
                              [row.key]: {
                                ...prev[row.key],
                                decision: val as ScalarConflictDecision,
                                editedValue:
                                  prev[row.key].editedValue || row.extractedVal || row.existingVal || '',
                              },
                            }))
                          }
                        >
                          <SelectTrigger className="w-[210px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="keep_existing">Keep existing value</SelectItem>
                            <SelectItem value="accept_extracted" disabled={!row.extractedVal}>
                              Accept extracted value
                            </SelectItem>
                            <SelectItem value="edit">Edit before accepting</SelectItem>
                            <SelectItem value="skip">Skip field</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="rounded border border-border bg-secondary/30 p-2.5">
                          <p className="font-mono text-[10px] uppercase text-muted-foreground">
                            Existing Career Profile
                          </p>
                          <p className="mt-1 text-foreground whitespace-pre-wrap">
                            {row.existingVal?.trim() || '— Empty —'}
                          </p>
                        </div>
                        <div className="rounded border border-border bg-secondary/30 p-2.5">
                          <p className="font-mono text-[10px] uppercase text-muted-foreground">
                            Extracted from Resume
                          </p>
                          <p className="mt-1 text-foreground whitespace-pre-wrap">
                            {row.extractedVal?.trim() || '— Not found —'}
                          </p>
                        </div>
                      </div>

                      {state.decision === 'edit' && (
                        row.multiline ? (
                          <Textarea
                            value={state.editedValue ?? ''}
                            onChange={(e) =>
                              setScalarDecisions((prev) => ({
                                ...prev,
                                [row.key]: { ...prev[row.key], editedValue: e.target.value },
                              }))
                            }
                          />
                        ) : (
                          <Input
                            value={state.editedValue ?? ''}
                            onChange={(e) =>
                              setScalarDecisions((prev) => ({
                                ...prev,
                                [row.key]: { ...prev[row.key], editedValue: e.target.value },
                              }))
                            }
                          />
                        )
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Structured Section Checkboxes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border/60 text-xs">
              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  Skills to Add ({selectedSkillIndices.size}/{skillItems.length})
                </p>
                <p className="text-muted-foreground">
                  Adjust individual selections and categories in the Skills tab. Existing profile
                  skills are preserved.
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  Education ({selectedEduIndices.size}/{extractedProfile.education.length})
                </p>
                {extractedProfile.education.map((edu, idx) => (
                  <label key={`${edu.institution}-${idx}`} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEduIndices.has(idx)}
                      onChange={() => toggleIndex(setSelectedEduIndices, idx)}
                      className="h-4 w-4 accent-[var(--brand-primary)]"
                    />
                    <span>
                      {edu.degree || 'Degree'} · {edu.institution}
                    </span>
                  </label>
                ))}
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  Work Experience ({selectedExpIndices.size}/{extractedProfile.experience.length})
                </p>
                {extractedProfile.experience.map((exp, idx) => (
                  <label key={`${exp.company}-${idx}`} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedExpIndices.has(idx)}
                      onChange={() => toggleIndex(setSelectedExpIndices, idx)}
                      className="h-4 w-4 accent-[var(--brand-primary)]"
                    />
                    <span>
                      {exp.jobTitle} · {exp.company}
                    </span>
                  </label>
                ))}
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  Projects ({selectedProjIndices.size}/{extractedProfile.projects.length}) &amp;
                  Certifications ({selectedCertIndices.size}/{extractedProfile.certifications.length})
                </p>
                {extractedProfile.projects.map((p, idx) => (
                  <label key={`${p.name}-${idx}`} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedProjIndices.has(idx)}
                      onChange={() => toggleIndex(setSelectedProjIndices, idx)}
                      className="h-4 w-4 accent-[var(--brand-primary)]"
                    />
                    <span>Project: {p.name}</span>
                  </label>
                ))}
                {extractedProfile.certifications.map((c, idx) => (
                  <label key={`${c.name}-${idx}`} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCertIndices.has(idx)}
                      onChange={() => toggleIndex(setSelectedCertIndices, idx)}
                      className="h-4 w-4 accent-[var(--brand-primary)]"
                    />
                    <span>Cert: {c.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function ResumeIntelligencePage() {
  const [searchParams] = useSearchParams()
  const initialResumeId = searchParams.get('resumeId') ?? ''

  const { data: resumes = [], isLoading: resumesLoading } = useResumesList()
  const { data: providerStatus, isLoading: statusLoading } = useAiProviderStatus()
  const analyzeMutation = useAnalyzeResume()

  const [selectedResumeId, setSelectedResumeId] = useState(initialResumeId)
  const effectiveResumeId = useMemo(() => {
    if (selectedResumeId && resumes.some((r) => r.resume.id === selectedResumeId)) {
      return selectedResumeId
    }
    return resumes[0]?.resume.id ?? ''
  }, [selectedResumeId, resumes])

  const { data: sessionHistory = [] } = useSessionAnalysisHistory(effectiveResumeId)
  const [consentGranted, setConsentGranted] = useState(false)
  const [activeResponse, setActiveResponse] = useState<AnalyzeResumeResponse | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const handleRunAnalysis = async () => {
    if (!effectiveResumeId || !consentGranted || analyzeMutation.isPending) return
    setFeedback(null)

    try {
      const response = await analyzeMutation.mutateAsync({
        resumeId: effectiveResumeId,
        consentGranted: true,
      })
      setActiveResponse(response)
      setFeedback({
        type: 'success',
        text: `Completed AI analysis for "${response.resumeTitle}". Review extracted fields before applying to your Career Profile.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'AI resume analysis failed.',
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            USP 2 · Structured Extraction &amp; Critique
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
            AI Resume Intelligence
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Extract structured skills, education, experience, and projects from your private PDF or
            DOCX resumes, review evidence-based recommendations, and approve updates to your Career
            Profile.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link to="/resumes">
              <FileText className="h-3.5 w-3.5" />
              Resume Library
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link to="/profile">
              <UserCheck className="h-3.5 w-3.5" />
              Career Profile
            </Link>
          </Button>
        </div>
      </section>

      {/* Provider Configuration Banner */}
      {!statusLoading && providerStatus && !providerStatus.configured && (
        <div className="rounded-[var(--radius-card)] border border-[var(--brand-amber)]/40 bg-[var(--brand-amber-soft)] p-4 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <AlertTriangle className="h-4 w-4 text-[var(--brand-amber)] shrink-0" />
            AI Provider Not Configured ({providerStatus.providerName})
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Set <span className="font-mono text-foreground">{providerStatus.missingEnvVars.join(', ')}</span> in{' '}
            <span className="font-mono text-foreground">server/.env</span> and restart the Express
            server to run live AI resume extraction. CareerTrack never simulates AI responses.
          </p>
        </div>
      )}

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
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Control Panel: Select Resume & Explicit Consent */}
      <Card>
        <CardHeader className="border-b border-border/70 pb-4">
          <CardTitle>Run Resume Analysis</CardTitle>
          <CardDescription>
            Files are downloaded server-side from your private Storage folder only after you grant
            consent below
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 sm:pt-5 space-y-4">
          {resumesLoading ? (
            <div className="h-16 rounded bg-secondary/50 animate-pulse" />
          ) : resumes.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No resumes in your Resume Library"
              description="Upload a text-based PDF or DOCX resume first, then return here to run AI extraction and critique."
              action={
                <Button asChild size="sm">
                  <Link to="/resumes">
                    Go to Resume Library
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-8 space-y-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Select uploaded resume
                  </label>
                  <Select value={effectiveResumeId} onValueChange={setSelectedResumeId}>
                    <SelectTrigger aria-label="Select resume to analyze">
                      <SelectValue placeholder="Choose a resume" />
                    </SelectTrigger>
                    <SelectContent>
                      {resumes.map(({ resume }) => (
                        <SelectItem key={resume.id} value={resume.id}>
                          {resume.title} (v{resume.version}) · {resume.format} ·{' '}
                          {formatShortDate(resume.createdAt)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-4 flex justify-end">
                  <Button
                    type="button"
                    onClick={() => void handleRunAnalysis()}
                    disabled={
                      !effectiveResumeId ||
                      !consentGranted ||
                      analyzeMutation.isPending ||
                      !providerStatus?.configured
                    }
                    className="w-full md:w-auto"
                  >
                    {analyzeMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analysing Resume…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Analyse Resume
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-[var(--radius-control)] border border-border bg-secondary/30 p-3.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGranted}
                  onChange={(e) => setConsentGranted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span className="text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Explicit AI Processing Consent:</strong> I
                  authorise CareerTrack to extract text from this private resume in memory and send
                  it to <strong className="text-foreground">{providerStatus?.providerName ?? 'Google Gemini API'}</strong>{' '}
                  ({providerStatus?.modelName ?? 'gemini-helium'}) for structured extraction and
                  critique. Raw text is not retained on the Express server.
                </span>
              </label>

              {analyzeMutation.isError && (
                <div className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                  <span>
                    {analyzeMutation.error instanceof Error
                      ? analyzeMutation.error.message
                      : 'Analysis failed.'}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleRunAnalysis()}
                    disabled={!consentGranted || !providerStatus?.configured}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Active Review Panel */}
      {activeResponse && (
        <AnalysisReviewPanel
          key={`${activeResponse.resumeId}-${activeResponse.analyzedAt}`}
          analysisResponse={activeResponse}
          onAppliedFeedback={setFeedback}
        />
      )}

      {/* Session Analysis History */}
      <Card>
        <CardHeader className="border-b border-border/70 pb-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-muted-foreground" />
                Session Analysis History
              </CardTitle>
              <CardDescription>
                Analyses completed during this browser session for the selected resume
              </CardDescription>
            </div>
            <ShieldCheck className="h-4 w-4 text-[var(--brand-teal)]" />
          </div>
        </CardHeader>
        <CardContent className="pt-4 sm:pt-4 space-y-2.5 text-xs">
          {sessionHistory.length === 0 ? (
            <p className="text-muted-foreground">
              No analyses run in this session yet for the selected resume.
            </p>
          ) : (
            sessionHistory.map((item) => (
              <div
                key={item.analyzedAt}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-background/70 px-3 py-2"
              >
                <span>
                  <strong className="text-foreground">{item.resumeTitle}</strong> · Score:{' '}
                  {Math.round(item.result.analysis.heuristicScore)}/100 ·{' '}
                  {formatDateTime(item.analyzedAt)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveResponse(item)}
                >
                  Open Review
                </Button>
              </div>
            ))
          )}
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Persistent multi-session analysis logs require an approved `resume_analyses` table
            migration (not added automatically).
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
