import type { WorkMode } from '@/types'

export type CareerSkillCategory =
  | 'Technical'
  | 'Language'
  | 'Framework'
  | 'Database'
  | 'Cloud & Tools'
  | 'Soft'
  | 'Interest'

export const SKILL_CATEGORIES: readonly CareerSkillCategory[] = [
  'Technical',
  'Language',
  'Framework',
  'Database',
  'Cloud & Tools',
  'Soft',
] as const

export interface CareerSkill {
  id: string
  name: string
  category: CareerSkillCategory
}

export interface CareerEducation {
  id: string
  institution: string
  degree: string
  fieldOfStudy: string
  startDate: string
  endDate?: string
  isCurrent?: boolean
  grade?: string
  description?: string
}

export interface CareerExperience {
  id: string
  company: string
  jobTitle: string
  employmentType: string
  location?: string
  startDate: string
  endDate?: string
  isCurrent?: boolean
  responsibilities?: string
  achievements?: string
}

export interface CareerProject {
  id: string
  name: string
  description: string
  technologies: string[]
  repositoryUrl?: string
  demoUrl?: string
  startDate?: string
  endDate?: string
}

export interface CareerCertification {
  id: string
  name: string
  issuingOrganization: string
  issueDate?: string
  credentialUrl?: string
}

export interface CareerProfileRecord {
  id?: string
  userId: string
  fullName: string
  avatarUrl?: string
  headline?: string
  summary?: string
  currentLocation?: string
  linkedinUrl?: string
  githubUrl?: string
  portfolioUrl?: string
  targetRoles: string[]
  targetLocations: string[]
  preferredWorkModes: WorkMode[]
  yearsOfExperience: number
  skills: CareerSkill[]
  education: CareerEducation[]
  workExperience: CareerExperience[]
  projects: CareerProject[]
  certifications: CareerCertification[]
  sourceResumeId?: string
  sourceResumeTitle?: string
  sourceResumeVersion?: number
  sourceResumeFileName?: string
  sourceResumeCreatedAt?: string
  aiExtractedAt?: string
  aiExtractionVersion?: string
  createdAt?: string
  updatedAt?: string
}

export interface LinkedInImportPreview {
  source: 'LinkedIn OpenID Connect'
  importedAt: string
  scopesGranted: string[]
  claims: {
    sub: string
    name: string | null
    givenName: string | null
    familyName: string | null
    email: string | null
    emailVerified: boolean | null
    pictureUrl: string | null
    locale: string | null
  }
  unavailableFields: string[]
}

export interface LinkedInOAuthStatus {
  configured: boolean
  scopes: string[]
  redirectUri: string | null
  missingEnvVars: string[]
}
