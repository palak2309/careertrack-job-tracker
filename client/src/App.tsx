import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import {
  BarChart3,
  BellRing,
  Briefcase,
  Building2,
  CalendarDays,
  FileText,
  MessageSquareMore,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { ThemeProvider } from '@/context/ThemeContext'
import { AppLayout } from '@/layouts/AppLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { ModuleRoadmapPage } from '@/pages/ModuleRoadmapPage'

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
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route
                path="/applications"
                element={
                  <ModuleRoadmapPage
                    title="Applications Pipeline"
                    description="Full CRUD job application management with table view, drag-and-drop Kanban board, filtering, sorting, and status history."
                    phase="Phase 3"
                    icon={Briefcase}
                    plannedFeatures={[
                      'Table view & Kanban board across 10 statuses',
                      'Search, multi-facet filtering, sorting & pagination',
                      'Dedicated Application Details page & status audit history',
                      'Supabase PostgreSQL persistence via Express REST API',
                    ]}
                  />
                }
              />
              <Route
                path="/companies"
                element={
                  <ModuleRoadmapPage
                    title="Company Directory"
                    description="Centralized company profiles linked to multiple job applications, industry notes, and LinkedIn links."
                    phase="Phase 4"
                    icon={Building2}
                    plannedFeatures={[
                      'Company profiles with industry, location & website',
                      'Linked applications roll-up per company',
                      'Company research notes and culture insights',
                      'Direct search and recruiter association',
                    ]}
                  />
                }
              />
              <Route
                path="/recruiters"
                element={
                  <ModuleRoadmapPage
                    title="Recruiter Contacts"
                    description="Track recruiter conversations, designations, contact info, and associated roles."
                    phase="Phase 4"
                    icon={Users}
                    plannedFeatures={[
                      'Recruiter profiles with email, phone & LinkedIn',
                      'Conversation history log & last contact date',
                      'Link recruiters across multiple applications',
                      'Quick follow-up reminder creation',
                    ]}
                  />
                }
              />
              <Route
                path="/interviews"
                element={
                  <ModuleRoadmapPage
                    title="Interview Rounds"
                    description="Manage multi-round interviews, meeting links, interviewers, preparation notes, and feedback."
                    phase="Phase 5"
                    icon={MessageSquareMore}
                    plannedFeatures={[
                      'Multiple rounds per application (Screening, Technical, HR)',
                      'Meeting links, interviewer details & outcome tracking',
                      'Dedicated interview preparation notes workspace',
                      'Automatic application status history updates',
                    ]}
                  />
                }
              />
              <Route
                path="/reminders"
                element={
                  <ModuleRoadmapPage
                    title="Reminders & Notifications"
                    description="Never miss a follow-up or deadline with scheduled reminder processing, in-app alerts, and Resend email notifications."
                    phase="Phase 6"
                    icon={BellRing}
                    plannedFeatures={[
                      'Follow-up, interview, assessment & deadline reminders',
                      'In-app notification center & browser alerts',
                      'Scheduled Resend email delivery with duplicate prevention',
                      'Priority sorting and completion workflows',
                    ]}
                  />
                }
              />
              <Route
                path="/resumes"
                element={
                  <ModuleRoadmapPage
                    title="Resume Library"
                    description="Store versioned PDF resumes in Supabase Storage with custom tags, skills, and application links."
                    phase="Phase 7"
                    icon={FileText}
                    plannedFeatures={[
                      'Secure PDF upload & download via Supabase Storage RLS',
                      'Multiple named resume versions with skill tags',
                      'Associate specific resume versions with applications',
                      'Direct integration with Gemini AI matching',
                    ]}
                  />
                }
              />
              <Route
                path="/ai-assistant"
                element={
                  <ModuleRoadmapPage
                    title="AI Career Assistant"
                    description="Gemini-powered resume matching, skill gap analysis, job description parsing, and recruiter email drafting."
                    phase="Phase 7"
                    icon={Sparkles}
                    plannedFeatures={[
                      'PDF resume vs. job description transparent match scoring',
                      'Technical & soft skill gap analysis with learning roadmap',
                      'Follow-up, thank-you & outreach email generator',
                      'Structured job description requirements extraction',
                    ]}
                  />
                }
              />
              <Route
                path="/analytics"
                element={
                  <ModuleRoadmapPage
                    title="Career Analytics"
                    description="Database-backed conversion metrics, response rates, employment-type breakdowns, and time-to-interview insights."
                    phase="Phase 8"
                    icon={BarChart3}
                    plannedFeatures={[
                      'Interview, offer & rejection conversion rates',
                      'Applications by employment type, work mode & company',
                      'Average time between application and first interview',
                      'Monthly pipeline velocity trends',
                    ]}
                  />
                }
              />
              <Route
                path="/calendar"
                element={
                  <ModuleRoadmapPage
                    title="Opportunity Calendar"
                    description="Unified monthly and weekly calendar of interviews, application deadlines, assessments, and follow-ups."
                    phase="Phase 8"
                    icon={CalendarDays}
                    plannedFeatures={[
                      'Monthly and weekly interactive calendar views',
                      'Color-coded interview, deadline & reminder events',
                      'Quick jump to linked application details',
                      'Optional Google Calendar sync',
                    ]}
                  />
                }
              />
              <Route
                path="/settings"
                element={
                  <ModuleRoadmapPage
                    title="Account & Workspace Settings"
                    description="Profile management, Supabase Auth session settings, notification preferences, and theme customization."
                    phase="Phase 2"
                    icon={Settings}
                    plannedFeatures={[
                      'Supabase Auth profile, password reset & session controls',
                      'Email & browser notification preferences',
                      'Theme & workspace defaults',
                      'Data export & account security controls',
                    ]}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  )
}

export default App
