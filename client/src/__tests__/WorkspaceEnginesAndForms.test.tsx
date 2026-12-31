import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CompanyFormDialog } from '@/components/companies/CompanyFormDialog'
import type { CareerProfileRecord } from '@/types/careerProfile'
import type { DiscoveredJob } from '@/types/jobs'
import { computeCareerAnalytics } from '@/utils/analyticsEngine'
import {
  computeSkillGapAnalysis,
  evaluateJobMatch,
  validateGrowthGoalInput,
} from '@/utils/careerIntelligenceEngine'

const mockCreateCompany = vi.fn()
const mockUpdateCompany = vi.fn()

vi.mock('@/hooks/useCompanies', () => ({
  useCreateCompany: () => ({ mutateAsync: mockCreateCompany, isPending: false }),
  useUpdateCompany: () => ({ mutateAsync: mockUpdateCompany, isPending: false }),
}))

describe('Analytics & Career Intelligence Engines', () => {
  it('computes honest analytics KPIs: 1 Applied application yields 0% response/interview/offer', () => {
    const report = computeCareerAnalytics(
      {
        applications: [
          {
            id: 'app-1',
            companyName: 'Acme',
            jobTitle: 'Backend Engineer',
            status: 'Applied',
            priority: 'Medium',
            workMode: 'Remote',
            employmentType: 'Full-time',
            applicationDate: '2026-12-01',
            createdAt: '2026-12-01T10:00:00Z',
            updatedAt: '2026-12-01T10:00:00Z',
          },
        ],
        statusHistory: [
          {
            id: 'h-1',
            applicationId: 'app-1',
            previousStatus: null,
            newStatus: 'Applied',
            changedAt: '2026-12-01T10:00:00Z',
          },
        ],
        interviews: [],
        reminders: [],
        companiesCount: 1,
        contactsCount: 0,
      },
      { datePreset: 'all', statuses: [], workModes: [], employmentTypes: [] },
      new Date('2026-12-31T00:00:00Z')
    )

    expect(report.overview.totalApplications).toBe(1)
    expect(report.overview.responseRate.percentage).toBe(0)
    expect(report.overview.interviewConversionRate.percentage).toBe(0)
    expect(report.overview.offerConversionRate.percentage).toBe(0)
    expect(report.overview.rejectionRate.percentage).toBe(0)
    expect(report.overview.avgDaysToFirstResponse.days).toBeNull()
  })

  it('evaluates job match, skill gaps, and growth goal validation deterministically', () => {
    const profile: CareerProfileRecord = {
      id: 'prof-1',
      userId: 'user-1',
      fullName: 'Palak Pathan',
      headline: 'Full-Stack Engineer',
      summary: 'Building TypeScript and React apps.',
      currentLocation: 'Bengaluru',
      targetRoles: ['Full-Stack Engineer'],
      targetLocations: ['Bengaluru', 'Remote'],
      preferredWorkModes: ['Remote'],
      yearsOfExperience: 2,
      skills: [
        {
          id: 's1',
          name: 'TypeScript',
          category: 'Language',
        },
      ],
      education: [],
      workExperience: [],
      projects: [],
      certifications: [],
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    }

    const job: DiscoveredJob = {
      id: 'job-1',
      userId: 'user-1',
      sourceKey: 'manual',
      sourceLabel: 'Manual Import',
      canonicalUrl: 'https://example.com/jobs/1',
      jobUrl: 'https://example.com/jobs/1',
      companyName: 'Northstar',
      jobTitle: 'Full-Stack Engineer',
      description: 'TypeScript and PostgreSQL role',
      requirements: 'TypeScript, PostgreSQL',
      requiredSkills: ['TypeScript', 'PostgreSQL'],
      preferredSkills: ['Docker'],
      location: 'Mumbai',
      workMode: 'Onsite',
      employmentType: 'Full-time',
      experienceLevel: '1-3 years',
      salaryCurrency: 'INR',
      postedAt: '2026-12-20T00:00:00Z',
      isSaved: false,
      isViewed: false,
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-20T00:00:00Z',
    }

    const assessment = evaluateJobMatch(job, profile)
    expect(assessment.subScores.workMode).toBe('incompatible')
    expect(assessment.hardIncompatibilities.length).toBeGreaterThan(0)
    expect(assessment.overallScore).not.toBeNull()

    const gaps = computeSkillGapAnalysis(profile, [job])
    expect(
      gaps.items.filter((g) => g.classification === 'strong_match').map((g) => g.skill)
    ).toContain('TypeScript')
    expect(
      gaps.items.filter((g) => g.classification === 'missing_required').map((g) => g.skill)
    ).toContain('PostgreSQL')
    expect(
      gaps.items.filter((g) => g.classification === 'missing_preferred').map((g) => g.skill)
    ).toContain('Docker')

    expect(
      validateGrowthGoalInput({
        targetRole: '',
        objective: '',
        applicationTargetPerWeek: 5,
        status: 'In Progress',
      })
    ).toMatch(/required/i)
  })
})

describe('CompanyFormDialog validation and submission states', () => {
  it('shows validation error when submitted empty and calls create mutation on valid input', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    mockCreateCompany.mockResolvedValueOnce({
      id: 'comp-1',
      name: 'Acme Corp',
    })

    render(<CompanyFormDialog open={true} onOpenChange={onOpenChange} />)

    await user.click(screen.getByRole('button', { name: /Add Company|Save/i }))
    expect(screen.getByText('Company name is required')).toBeInTheDocument()
    expect(mockCreateCompany).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/Company Name/i), 'Acme Corp')
    await user.click(screen.getByRole('button', { name: /Add Company|Save/i }))

    expect(mockCreateCompany).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
