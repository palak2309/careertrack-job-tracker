import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  BellRing,
  Briefcase,
  Building2,
  CalendarDays,
  FileText,
  LayoutDashboard,
  MessageSquareMore,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/utils/cn'

export interface NavItem {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const NAV_SECTIONS: { heading: string; items: NavItem[] }[] = [
  {
    heading: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard },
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
      { label: 'Resume Library', to: '/resumes', icon: FileText },
    ],
  },
  {
    heading: 'Intelligence',
    items: [
      { label: 'AI Assistant', to: '/ai-assistant', icon: Sparkles, badge: 'Gemini' },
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
  const navContent = (
    <div className="flex h-full flex-col bg-card border-r border-border">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-border/70">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-violet-600 to-pink-500 text-white shadow-sm shadow-purple-500/25">
            <Briefcase className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-base font-bold tracking-tight text-foreground leading-none">
              CareerTrack
            </p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground leading-none">
              Job &amp; Internship CRM
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary lg:hidden cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary navigation">
        {NAV_SECTIONS.map((section) => (
          <div key={section.heading}>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {section.heading}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                          isActive
                            ? 'bg-gradient-to-r from-purple-600/12 via-violet-500/10 to-pink-500/10 text-purple-700 dark:text-purple-300 shadow-[inset_0_0_0_1px_rgba(124,58,237,0.18)]'
                            : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex items-center gap-3">
                            <Icon
                              className={cn(
                                'h-4 w-4 transition-colors',
                                isActive
                                  ? 'text-purple-600 dark:text-purple-400'
                                  : 'text-muted-foreground group-hover:text-foreground'
                              )}
                            />
                            <span>{item.label}</span>
                          </span>
                          {item.badge && (
                            <span className="rounded-full bg-pink-500/12 px-2 py-0.5 text-[10px] font-semibold text-pink-600 dark:text-pink-300">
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

      {/* Workspace phase footer */}
      <div className="p-4 border-t border-border/70">
        <div className="rounded-2xl border border-purple-200/70 dark:border-purple-800/50 bg-gradient-to-br from-purple-50/90 via-card to-pink-50/70 dark:from-purple-950/40 dark:via-card dark:to-pink-950/30 p-3.5">
          <p className="text-xs font-semibold text-foreground">Phase 1 · Frontend Ready</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            One workspace. Every application. Every opportunity.
          </p>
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
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  )
}
