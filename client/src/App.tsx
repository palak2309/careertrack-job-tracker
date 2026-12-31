import { Suspense, lazy } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/auth/RouteGuards'
import { RouteLoadingFallback } from '@/components/ui/PageFallback'

const LandingPage = lazy(() =>
  import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage }))
)
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
)
const SignupPage = lazy(() =>
  import('@/pages/auth/SignupPage').then((m) => ({ default: m.SignupPage }))
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
)
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
)
const AuthCallbackPage = lazy(() =>
  import('@/pages/auth/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage }))
)
const AppLayout = lazy(() =>
  import('@/layouts/AppLayout').then((m) => ({ default: m.AppLayout }))
)
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
)
const ApplicationsPage = lazy(() =>
  import('@/pages/ApplicationsPage').then((m) => ({ default: m.ApplicationsPage }))
)
const ApplicationDetailPage = lazy(() =>
  import('@/pages/ApplicationDetailPage').then((m) => ({ default: m.ApplicationDetailPage }))
)
const CompaniesPage = lazy(() =>
  import('@/pages/CompaniesPage').then((m) => ({ default: m.CompaniesPage }))
)
const CompanyDetailPage = lazy(() =>
  import('@/pages/CompanyDetailPage').then((m) => ({ default: m.CompanyDetailPage }))
)
const RecruitersPage = lazy(() =>
  import('@/pages/RecruitersPage').then((m) => ({ default: m.RecruitersPage }))
)
const RecruiterDetailPage = lazy(() =>
  import('@/pages/RecruiterDetailPage').then((m) => ({ default: m.RecruiterDetailPage }))
)
const InterviewsPage = lazy(() =>
  import('@/pages/InterviewsPage').then((m) => ({ default: m.InterviewsPage }))
)
const InterviewDetailPage = lazy(() =>
  import('@/pages/InterviewDetailPage').then((m) => ({ default: m.InterviewDetailPage }))
)
const RemindersPage = lazy(() =>
  import('@/pages/RemindersPage').then((m) => ({ default: m.RemindersPage }))
)
const ResumesPage = lazy(() =>
  import('@/pages/ResumesPage').then((m) => ({ default: m.ResumesPage }))
)
const ResumeIntelligencePage = lazy(() =>
  import('@/pages/ResumeIntelligencePage').then((m) => ({
    default: m.ResumeIntelligencePage,
  }))
)
const CareerIntelligencePage = lazy(() =>
  import('@/pages/CareerIntelligencePage').then((m) => ({
    default: m.CareerIntelligencePage,
  }))
)
const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
)
const CalendarPage = lazy(() =>
  import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
)
const JobsPage = lazy(() =>
  import('@/pages/JobsPage').then((m) => ({ default: m.JobsPage }))
)
const JobDetailPage = lazy(() =>
  import('@/pages/JobDetailPage').then((m) => ({ default: m.JobDetailPage }))
)
const CareerProfilePage = lazy(() =>
  import('@/pages/CareerProfilePage').then((m) => ({ default: m.CareerProfilePage }))
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
)
const PrivacyPolicyPage = lazy(() =>
  import('@/pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
)
const TermsOfServicePage = lazy(() =>
  import('@/pages/TermsOfServicePage').then((m) => ({ default: m.TermsOfServicePage }))
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsOfServicePage />} />

                <Route element={<PublicOnlyRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                </Route>

                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/applications" element={<ApplicationsPage />} />
                    <Route path="/applications/:id" element={<ApplicationDetailPage />} />
                    <Route path="/companies" element={<CompaniesPage />} />
                    <Route path="/companies/:id" element={<CompanyDetailPage />} />
                    <Route path="/recruiters" element={<RecruitersPage />} />
                    <Route path="/recruiters/:id" element={<RecruiterDetailPage />} />
                    <Route path="/interviews" element={<InterviewsPage />} />
                    <Route path="/interviews/:id" element={<InterviewDetailPage />} />
                    <Route path="/reminders" element={<RemindersPage />} />
                    <Route path="/resumes" element={<ResumesPage />} />
                    <Route path="/resume-intelligence" element={<ResumeIntelligencePage />} />
                    <Route path="/career-intelligence" element={<CareerIntelligencePage />} />
                    <Route path="/ai-assistant" element={<CareerIntelligencePage />} />
                    <Route path="/analytics" element={<AnalyticsPage />} />
                    <Route path="/calendar" element={<CalendarPage />} />
                    <Route path="/jobs" element={<JobsPage />} />
                    <Route path="/jobs/:id" element={<JobDetailPage />} />
                    <Route path="/profile" element={<CareerProfilePage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}

export default App
