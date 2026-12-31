import type {
  CareerCertification,
  CareerEducation,
  CareerExperience,
  CareerProfileRecord,
  CareerProject,
  CareerSkill,
  CareerSkillCategory,
} from '@/types/careerProfile'
import type {
  ExtractedSkillItem,
  ResumeIntelligenceResult,
  SkillTaxonomyCategory,
} from '@/types/resumeIntelligence'

export type ScalarConflictDecision = 'keep_existing' | 'accept_extracted' | 'edit' | 'skip'

export interface ScalarFieldDecision {
  decision: ScalarConflictDecision
  editedValue?: string
}

export interface ProfileMergeApprovalInput {
  existingProfile: CareerProfileRecord
  extracted: ResumeIntelligenceResult['extractedProfile']
  scalarDecisions: {
    fullName: ScalarFieldDecision
    headline: ScalarFieldDecision
    summary: ScalarFieldDecision
    currentLocation: ScalarFieldDecision
  }
  approvedSkills: ExtractedSkillItem[]
  approvedEducationIndices: number[]
  approvedExperienceIndices: number[]
  approvedProjectIndices: number[]
  approvedCertificationIndices: number[]
  sourceResumeId: string
  analyzedAt: string
  modelName: string
}

function makeId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function mapTaxonomyToProfileCategory(
  category: SkillTaxonomyCategory
): CareerSkillCategory {
  switch (category) {
    case 'Programming Languages':
      return 'Language'
    case 'Frameworks & Libraries':
      return 'Framework'
    case 'Databases':
      return 'Database'
    case 'Cloud & Infrastructure':
    case 'Developer Tools':
      return 'Cloud & Tools'
    case 'Professional & Soft Skills':
      return 'Soft'
    case 'Specialist Technologies':
    default:
      return 'Technical'
  }
}

function resolveScalarField(
  existingValue: string | undefined,
  extractedValue: string | null,
  choice: ScalarFieldDecision
): string | undefined {
  switch (choice.decision) {
    case 'accept_extracted':
      return extractedValue?.trim() || existingValue
    case 'edit':
      return choice.editedValue?.trim() || existingValue
    case 'keep_existing':
    case 'skip':
    default:
      return existingValue
  }
}

export function applyApprovedResumeExtraction(
  input: ProfileMergeApprovalInput
): CareerProfileRecord {
  const { existingProfile, extracted, scalarDecisions } = input

  // 1. Scalar fields — never overwrite without explicit user approval
  const fullName =
    resolveScalarField(existingProfile.fullName, extracted.personal.fullName, scalarDecisions.fullName) ??
    ''
  const headline = resolveScalarField(
    existingProfile.headline,
    extracted.personal.headline,
    scalarDecisions.headline
  )
  const summary = resolveScalarField(
    existingProfile.summary,
    extracted.personal.summary,
    scalarDecisions.summary
  )
  const currentLocation = resolveScalarField(
    existingProfile.currentLocation,
    extracted.personal.location,
    scalarDecisions.currentLocation
  )

  // 2. Skills — preserve existing skills and merge approved new ones case-insensitively
  const mergedSkills: CareerSkill[] = [...existingProfile.skills]
  const existingSkillNames = new Set(
    existingProfile.skills.map((s) => `${s.category}:${s.name.trim().toLowerCase()}`)
  )
  for (const item of input.approvedSkills) {
    const mappedCategory = mapTaxonomyToProfileCategory(item.category)
    const key = `${mappedCategory}:${item.name.trim().toLowerCase()}`
    if (!item.name.trim() || existingSkillNames.has(key)) continue
    existingSkillNames.add(key)
    mergedSkills.push({
      id: makeId(),
      name: item.name.trim(),
      category: mappedCategory,
    })
  }

  // 3. Education — append approved entries not already present
  const mergedEducation: CareerEducation[] = [...existingProfile.education]
  const existingEduKeys = new Set(
    existingProfile.education.map(
      (e) => `${e.institution.trim().toLowerCase()}::${e.degree.trim().toLowerCase()}`
    )
  )
  for (const idx of input.approvedEducationIndices) {
    const item = extracted.education[idx]
    if (!item) continue
    const degree = item.degree?.trim() || 'Degree'
    const key = `${item.institution.trim().toLowerCase()}::${degree.toLowerCase()}`
    if (existingEduKeys.has(key)) continue
    existingEduKeys.add(key)
    mergedEducation.push({
      id: makeId(),
      institution: item.institution.trim(),
      degree,
      fieldOfStudy: item.fieldOfStudy?.trim() || '',
      startDate: item.startDate?.trim() || '',
      endDate: item.endDate?.trim() || undefined,
      grade: item.grade?.trim() || undefined,
      description: item.description?.trim() || undefined,
    })
  }

  // 4. Work Experience — append approved entries not already present
  const mergedExperience: CareerExperience[] = [...existingProfile.workExperience]
  const existingExpKeys = new Set(
    existingProfile.workExperience.map(
      (w) => `${w.company.trim().toLowerCase()}::${w.jobTitle.trim().toLowerCase()}`
    )
  )
  for (const idx of input.approvedExperienceIndices) {
    const item = extracted.experience[idx]
    if (!item) continue
    const key = `${item.company.trim().toLowerCase()}::${item.jobTitle.trim().toLowerCase()}`
    if (existingExpKeys.has(key)) continue
    existingExpKeys.add(key)
    mergedExperience.push({
      id: makeId(),
      company: item.company.trim(),
      jobTitle: item.jobTitle.trim(),
      employmentType: item.employmentType?.trim() || 'Full-time',
      location: item.location?.trim() || undefined,
      startDate: item.startDate?.trim() || '',
      endDate: item.endDate?.trim() || undefined,
      responsibilities: item.responsibilities?.trim() || undefined,
      achievements: item.achievements?.trim() || undefined,
    })
  }

  // 5. Projects — append approved entries not already present
  const mergedProjects: CareerProject[] = [...existingProfile.projects]
  const existingProjectNames = new Set(
    existingProfile.projects.map((p) => p.name.trim().toLowerCase())
  )
  for (const idx of input.approvedProjectIndices) {
    const item = extracted.projects[idx]
    if (!item) continue
    const key = item.name.trim().toLowerCase()
    if (existingProjectNames.has(key)) continue
    existingProjectNames.add(key)
    mergedProjects.push({
      id: makeId(),
      name: item.name.trim(),
      description: item.description?.trim() || '',
      technologies: item.technologies.map((t) => t.trim()).filter(Boolean),
      repositoryUrl: item.repositoryUrl?.trim() || undefined,
      demoUrl: item.demoUrl?.trim() || undefined,
      startDate: item.startDate?.trim() || undefined,
      endDate: item.endDate?.trim() || undefined,
    })
  }

  // 6. Certifications — append approved entries not already present
  const mergedCertifications: CareerCertification[] = [...existingProfile.certifications]
  const existingCertKeys = new Set(
    existingProfile.certifications.map((c) => c.name.trim().toLowerCase())
  )
  for (const idx of input.approvedCertificationIndices) {
    const item = extracted.certifications[idx]
    if (!item) continue
    const key = item.name.trim().toLowerCase()
    if (existingCertKeys.has(key)) continue
    existingCertKeys.add(key)
    mergedCertifications.push({
      id: makeId(),
      name: item.name.trim(),
      issuingOrganization: item.issuingOrganization?.trim() || 'Unspecified Issuer',
      issueDate: item.issueDate?.trim() || undefined,
      credentialUrl: item.credentialUrl?.trim() || undefined,
    })
  }

  return {
    ...existingProfile,
    fullName,
    headline,
    summary,
    currentLocation,
    skills: mergedSkills,
    education: mergedEducation,
    workExperience: mergedExperience,
    projects: mergedProjects,
    certifications: mergedCertifications,
    sourceResumeId: input.sourceResumeId,
    aiExtractedAt: input.analyzedAt,
    aiExtractionVersion: input.modelName,
  }
}
