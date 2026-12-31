import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BellRing,
  Briefcase,
  Building2,
  CalendarDays,
  Compass,
  FileSearch,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquareMore,
  Settings,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { BrandMark } from '@/components/ui/BrandMark'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/utils/cn'

export interface NavItem {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  badge?: string
}

const NAV_SECTIONS: { heading: string; items: NavItem[] }[] = [
  {
    heading: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Job Discovery', to: '/jobs', icon: Compass },
      { label: 'Applications', to: '/applications', icon: Briefcase },
      { label: 'Interviews', to: '/interviews', icon: MessageSquareMore },
      { label: 'Reminders', to: '/reminders', icon: BellRing },
      { label: 'Calendar', to: '/calendar', icon: CalendarDays },
    ],
  },
  {
    heading: 'Network & Assets',
    items: [
      { label: 'Companies', to: '/companies', icon: Building2 },
      { label: 'Recruiters', to: '/recruiters', icon: Users },
      { label: 'Career Profile', to: '/profile', icon: UserCheck },
      { label: 'Resume Library', to: '/resumes', icon: FileText },
      { label: 'Resume Intelligence', to: '/resume-intelligence', icon: FileSearch, badge: 'AI' },
    ],
  },
  {
    heading: 'Intelligence',
    items: [
      { label: 'Career Intelligence', to: '/career-intelligence', icon: Sparkles, badge: 'USP 4' },
      { label: 'Analytics', to: '/analytics', icon: BarChart3 },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
]

interface SidebarProps {
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    onCloseMobile()
    await signOut()
    navigate('/login', { replace: true })
  }

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Account'
  const displayEmail = profile?.email || user?.email || ''

  const navContent = (
    <div className="flex h-full flex-col border-r border-border bg-secondary/75 dark:bg-secondary">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link to="/" onClick={onCloseMobile} className="flex items-center gap-3 min-w-0">
          <BrandMark />
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold tracking-tight text-foreground leading-none">
              CareerTrack
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground leading-none truncate">
              Career CRM
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-[var(--radius-control)] p-1.5 text-muted-foreground transition-colors hover:bg-card hover:text-foreground lg:hidden cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" strokeWidth={1.65} />
        </button>
      </div>

      {/* Navigation sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary navigation">
        {NAV_SECTIONS.map((section) => (
          <div key={section.heading}>
            <p className="px-3 mb-2 text-xs font-medium text-muted-foreground">
              {section.heading}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/dashboard'}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex h-9 items-center justify-between rounded-[var(--radius-control)] px-3 text-sm font-medium transition-[background-color,border-color,color] duration-150',
                          isActive
                            ? 'border border-border bg-card text-foreground shadow-[var(--shadow-xs)]'
                            : 'border border-transparent text-[var(--text-secondary)] hover:bg-card/65 hover:text-foreground'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-primary"
                              aria-hidden="true"
                            />
                          )}
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="flex w-5 shrink-0 items-center justify-center">
                              <Icon
                                strokeWidth={1.65}
                                className={cn(
                                  'h-4 w-4 transition-colors',
                                  isActive
                                    ? 'text-primary'
                                    : 'text-muted-foreground group-hover:text-foreground'
                                )}
                              />
                            </span>
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.badge && (
                            <span className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)]">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Authenticated user session footer */}
      <div className="border-t border-border p-4">
        <div className="rounded-[var(--radius-card)] border border-border bg-card p-3.5 shadow-[var(--shadow-xs)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{displayName}</p>
              <p className="text-[11px] text-muted-foreground truncate">{displayEmail}</p>
            </div>
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[var(--brand-teal)]"
              title="Authenticated session"
              aria-hidden="true"
            />
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-secondary/70 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.65} />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-[var(--shadow-md)]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  )
}
