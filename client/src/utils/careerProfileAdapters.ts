import { z } from 'zod'
import type { WorkMode } from '@/types'
import type {
  CareerCertification,
  CareerEducation,
  CareerExperience,
  CareerProfileRecord,
  CareerProject,
  CareerSkill,
} from '@/types/careerProfile'

export interface DbCareerProfileRow {
  id: string
  user_id: string
  headline: string | null
  summary: string | null
  current_location: string | null
  target_roles: string[] | null
  target_locations: string[] | null
  preferred_work_modes: string[] | null
  years_of_experience: number | string | null
  linkedin_url: string | null
  github_url: string | null
  portfolio_url: string | null
  skills: unknown
  education: unknown
  work_experience: unknown
  projects: unknown
  certifications: unknown
  source_resume_id: string | null
  ai_extracted_at: string | null
  ai_extraction_version: string | null
  created_at: string
  updated_at: string
  source_resume?:
    | {
        id: string
        title: string
        version: number
        file_name: string
        created_at: string
      }
    | {
        id: string
        title: string
        version: number
        file_name: string
        created_at: string
      }[]
    | null
}

const skillSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  category: z.enum([
    'Technical',
    'Language',
    'Framework',
    'Database',
    'Cloud & Tools',
    'Soft',
    'Interest',
  ]),
})

const educationSchema = z.object({
  id: z.string().min(1),
  institution: z.string().trim().min(1),
  degree: z.string().trim().min(1),
  fieldOfStudy: z.string().trim().default(''),
  startDate: z.string().trim().default(''),
  endDate: z.string().optional(),
  isCurrent: z.boolean().optional(),
  grade: z.string().optional(),
  description: z.string().optional(),
})

const experienceSchema = z.object({
  id: z.string().min(1),
  company: z.string().trim().min(1),
  jobTitle: z.string().trim().min(1),
  employmentType: z.string().trim().default('Full-time'),
  location: z.string().optional(),
  startDate: z.string().trim().default(''),
  endDate: z.string().optional(),
  isCurrent: z.boolean().optional(),
  responsibilities: z.string().optional(),
  achievements: z.string().optional(),
})

const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  description: z.string().trim().default(''),
  technologies: z.array(z.string()).default([]),
  repositoryUrl: z.string().optional(),
  demoUrl: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
})

const certificationSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  issuingOrganization: z.string().trim().min(1),
  issueDate: z.string().optional(),
  credentialUrl: z.string().optional(),
})

function safeParseJsonArray<T>(raw: unknown, itemSchema: z.ZodType<T>): T[] {
  if (!Array.isArray(raw)) return []
  const result: T[] = []
  for (const entry of raw) {
    const parsed = itemSchema.safeParse(entry)
    if (parsed.success) {
      result.push(parsed.data)
    }
  }
  return result
}

function normalizeWorkModes(raw: string[] | null | undefined): WorkMode[] {
  if (!Array.isArray(raw)) return []
  const valid = new Set<WorkMode>(['Remote', 'Hybrid', 'On-site'])
  return raw.filter((v): v is WorkMode => valid.has(v as WorkMode))
}

export function createEmptyCareerProfile(
  userId: string,
  fullName = '',
  avatarUrl?: string | null
): CareerProfileRecord {
  return {
    userId,
    fullName,
    avatarUrl: avatarUrl ?? undefined,
    targetRoles: [],
    targetLocations: [],
    preferredWorkModes: [],
    yearsOfExperience: 0,
    skills: [],
    education: [],
    workExperience: [],
    projects: [],
    certifications: [],
  }
}

export function fromDbCareerProfileRow(
  row: DbCareerProfileRow | null,
  userId: string,
  profileMeta: { fullName?: string | null; avatarUrl?: string | null }
): CareerProfileRecord {
  if (!row) {
    return createEmptyCareerProfile(userId, profileMeta.fullName ?? '', profileMeta.avatarUrl)
  }

  const linkedResume = Array.isArray(row.source_resume)
    ? (row.source_resume[0] ?? null)
    : (row.source_resume ?? null)

  const years = Number(row.years_of_experience ?? 0)

  return {
    id: row.id,
    userId: row.user_id,
    fullName: profileMeta.fullName ?? '',
    avatarUrl: profileMeta.avatarUrl ?? undefined,
    headline: row.headline ?? undefined,
    summary: row.summary ?? undefined,
    currentLocation: row.current_location ?? undefined,
    linkedinUrl: row.linkedin_url ?? undefined,
    githubUrl: row.github_url ?? undefined,
    portfolioUrl: row.portfolio_url ?? undefined,
    targetRoles: Array.isArray(row.target_roles) ? row.target_roles : [],
    targetLocations: Array.isArray(row.target_locations) ? row.target_locations : [],
    preferredWorkModes: normalizeWorkModes(row.preferred_work_modes),
    yearsOfExperience: Number.isFinite(years) && years >= 0 ? years : 0,
    skills: safeParseJsonArray<CareerSkill>(row.skills, skillSchema),
    education: safeParseJsonArray<CareerEducation>(row.education, educationSchema),
    workExperience: safeParseJsonArray<CareerExperience>(row.work_experience, experienceSchema),
    projects: safeParseJsonArray<CareerProject>(row.projects, projectSchema),
    certifications: safeParseJsonArray<CareerCertification>(
      row.certifications,
      certificationSchema
    ),
    sourceResumeId: row.source_resume_id ?? undefined,
    sourceResumeTitle: linkedResume?.title,
    sourceResumeVersion: linkedResume?.version,
    sourceResumeFileName: linkedResume?.file_name,
    sourceResumeCreatedAt: linkedResume?.created_at,
    aiExtractedAt: row.ai_extracted_at ?? undefined,
    aiExtractionVersion: row.ai_extraction_version ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function toDbCareerProfilePayload(profile: CareerProfileRecord) {
  return {
    headline: profile.headline?.trim() || null,
    summary: profile.summary?.trim() || null,
    current_location: profile.currentLocation?.trim() || null,
    target_roles: profile.targetRoles.map((r) => r.trim()).filter(Boolean),
    target_locations: profile.targetLocations.map((l) => l.trim()).filter(Boolean),
    preferred_work_modes: profile.preferredWorkModes,
    years_of_experience: Math.max(0, Number(profile.yearsOfExperience) || 0),
    linkedin_url: profile.linkedinUrl?.trim() || null,
    github_url: profile.githubUrl?.trim() || null,
    portfolio_url: profile.portfolioUrl?.trim() || null,
    skills: profile.skills,
    education: profile.education,
    work_experience: profile.workExperience,
    projects: profile.projects,
    certifications: profile.certifications,
    source_resume_id: profile.sourceResumeId ?? null,
    ai_extracted_at: profile.aiExtractedAt ?? null,
    ai_extraction_version: profile.aiExtractionVersion ?? null,
  }
}

export interface ProfileCompletenessSection {
  id: string
  label: string
  earned: number
  max: number
  completed: boolean
  suggestion: string
}

export interface ProfileCompletenessResult {
  score: number
  completedCount: number
  totalSections: number
  sections: ProfileCompletenessSection[]
}

export function calculateProfileCompleteness(
  profile: CareerProfileRecord
): ProfileCompletenessResult {
  const hasPersonal =
    Boolean(profile.fullName.trim()) &&
    Boolean(profile.headline?.trim()) &&
    Boolean(
      profile.currentLocation?.trim() ||
        profile.linkedinUrl?.trim() ||
        profile.githubUrl?.trim() ||
        profile.portfolioUrl?.trim()
    )

  const hasSummary = (profile.summary?.trim().length ?? 0) >= 30
  const nonInterestSkills = profile.skills.filter((s) => s.category !== 'Interest')
  const hasSkills = nonInterestSkills.length >= 3
  const hasEducation = profile.education.length >= 1
  const hasExperience = profile.workExperience.length >= 1
  const hasProjects = profile.projects.length >= 1
  const hasCertifications = profile.certifications.length >= 1
  const hasPreferences =
    profile.targetRoles.length >= 1 &&
    (profile.targetLocations.length >= 1 || profile.preferredWorkModes.length >= 1)

  const sections: ProfileCompletenessSection[] = [
    {
      id: 'personal',
      label: 'Personal Overview',
      earned: hasPersonal ? 15 : 0,
      max: 15,
      completed: hasPersonal,
      suggestion: 'Add your full name, headline, location, and at least one profile link.',
    },
    {
      id: 'summary',
      label: 'Professional Summary',
      earned: hasSummary ? 15 : 0,
      max: 15,
      completed: hasSummary,
      suggestion: 'Write a concise summary (at least 30 characters) describing your focus.',
    },
    {
      id: 'skills',
      label: 'Skills Matrix',
      earned: hasSkills ? 15 : 0,
      max: 15,
      completed: hasSkills,
      suggestion: 'Add at least 3 technical or soft skills across categories.',
    },
    {
      id: 'education',
      label: 'Education',
      earned: hasEducation ? 15 : 0,
      max: 15,
      completed: hasEducation,
      suggestion: 'Record your degree, institution, and study dates.',
    },
    {
      id: 'experience',
      label: 'Work Experience',
      earned: hasExperience ? 10 : 0,
      max: 10,
      completed: hasExperience,
      suggestion: 'Add internships or roles if applicable (leave empty if none yet).',
    },
    {
      id: 'projects',
      label: 'Projects',
      earned: hasProjects ? 15 : 0,
      max: 15,
      completed: hasProjects,
      suggestion: 'Showcase at least 1 project with technologies and links.',
    },
    {
      id: 'certifications',
      label: 'Certifications',
      earned: hasCertifications ? 5 : 0,
      max: 5,
      completed: hasCertifications,
      suggestion: 'Add relevant certifications or credentials if earned.',
    },
    {
      id: 'preferences',
      label: 'Career Preferences',
      earned: hasPreferences ? 10 : 0,
      max: 10,
      completed: hasPreferences,
      suggestion: 'Specify target job titles and preferred work modes or locations.',
    },
  ]

  const score = sections.reduce((sum, s) => sum + s.earned, 0)
  const completedCount = sections.filter((s) => s.completed).length

  return {
    score,
    completedCount,
    totalSections: sections.length,
    sections,
  }
}
