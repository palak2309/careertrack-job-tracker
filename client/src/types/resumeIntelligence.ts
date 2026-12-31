export const SKILL_TAXONOMY = [
  'Programming Languages',
  'Frameworks & Libraries',
  'Databases',
  'Cloud & Infrastructure',
  'Developer Tools',
  'Specialist Technologies',
  'Professional & Soft Skills',
] as const

export type SkillTaxonomyCategory = (typeof SKILL_TAXONOMY)[number]

export interface ExtractedSkillItem {
  name: string
  category: SkillTaxonomyCategory
  origin: 'explicit' | 'project_inferred' | 'both'
  evidenceSnippet: string | null
  possibleDuplicateOf: string | null
}

export interface ExtractedEducationItem {
  institution: string
  degree: string | null
  fieldOfStudy: string | null
  startDate: string | null
  endDate: string | null
  grade: string | null
  description: string | null
  isUncertain: boolean
  evidenceSnippet: string | null
}

export interface ExtractedExperienceItem {
  company: string
  jobTitle: string
  employmentType: string | null
  startDate: string | null
  endDate: string | null
  location: string | null
  responsibilities: string | null
  achievements: string | null
  isUncertain: boolean
  evidenceSnippet: string | null
}

export interface ExtractedProjectItem {
  name: string
  description: string | null
  technologies: string[]
  repositoryUrl: string | null
  demoUrl: string | null
  startDate: string | null
  endDate: string | null
  isUncertain: boolean
  evidenceSnippet: string | null
}

export interface ExtractedCertificationItem {
  name: string
  issuingOrganization: string | null
  issueDate: string | null
  credentialUrl: string | null
  isUncertain: boolean
  evidenceSnippet: string | null
}

export interface ResumeSectionFinding {
  section: string
  status: 'strong' | 'needs_improvement' | 'missing'
  summary: string
  recommendations: string[]
  suggestedWording: string[]
}

export interface ResumeIntelligenceResult {
  extractedProfile: {
    personal: {
      fullName: string | null
      headline: string | null
      email: string | null
      phone: string | null
      location: string | null
      summary: string | null
    }
    skills: ExtractedSkillItem[]
    education: ExtractedEducationItem[]
    experience: ExtractedExperienceItem[]
    projects: ExtractedProjectItem[]
    certifications: ExtractedCertificationItem[]
    additional: {
      languages: string[]
      awards: string[]
      publications: string[]
      extracurriculars: string[]
    }
    uncertainFields: Array<{
      field: string
      reason: string
    }>
  }
  analysis: {
    heuristicScore: number
    scoringRubricSummary: string
    overallAssessment: string
    strengths: string[]
    weaknesses: string[]
    sectionFindings: ResumeSectionFinding[]
    missingInformationChecklist: string[]
    inconsistencies: string[]
  }
}

export interface AnalyzeResumeResponse {
  resumeId: string
  resumeTitle: string
  fileName: string
  analyzedAt: string
  providerName: string
  modelName: string
  extractionMeta: {
    format: 'PDF' | 'DOCX'
    pageCount: number | null
    characterCount: number
    wasTruncated: boolean
  }
  result: ResumeIntelligenceResult
}

export interface AiProviderStatus {
  configured: boolean
  providerName: string
  modelName: string
  privacySummary: string
  missingEnvVars: string[]
}
