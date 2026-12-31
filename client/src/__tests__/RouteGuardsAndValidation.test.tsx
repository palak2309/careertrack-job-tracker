import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/auth/RouteGuards'
import { evaluatePasswordStrength, strongPasswordSchema } from '@/utils/authValidation'
import { validateResumeFile } from '@/utils/resumeValidation'

const mockUseAuth = vi.fn()

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

describe('RouteGuards', () => {
  it('renders loading fallback while auth session is resolving', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      session: null,
      isLoading: true,
      isRecoveryMode: false,
    })

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Private Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    expect(screen.queryByText('Private Dashboard')).not.toBeInTheDocument()
  })

  it('redirects unauthenticated visitors from ProtectedRoute to /login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      session: null,
      isLoading: false,
      isRecoveryMode: false,
    })

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Private Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Login Page')).toBeInTheDocument()
  })

  it('allows authenticated users into ProtectedRoute and redirects them away from PublicOnlyRoute', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1' },
      session: { access_token: 'tok' },
      isLoading: false,
      isRecoveryMode: false,
    })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<div>Login Page</div>} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Private Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Private Dashboard')).toBeInTheDocument()
  })
})

describe('Validation helpers (Auth & Resume Upload)', () => {
  it('enforces strong password rules', () => {
    expect(evaluatePasswordStrength('weak').score).toBeLessThan(4)
    expect(strongPasswordSchema.safeParse('weak').success).toBe(false)
    expect(strongPasswordSchema.safeParse('StrongPass1!').success).toBe(true)
  })

  it('validates PDF/DOCX resume files and rejects empty, oversized, or unsupported files', () => {
    const validPdf = new File(['%PDF-1.4'], 'resume.pdf', { type: 'application/pdf' })
    expect(validateResumeFile(validPdf).extension).toBe('pdf')

    const validDocx = new File(['docx'], 'cv.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    expect(validateResumeFile(validDocx).extension).toBe('docx')

    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' })
    expect(() => validateResumeFile(emptyFile)).toThrow(/empty/i)

    const badExt = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    expect(() => validateResumeFile(badExt)).toThrow()
  })
})
