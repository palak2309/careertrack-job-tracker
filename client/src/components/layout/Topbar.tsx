import { Bell, LogOut, Menu, Moon, Plus, Search, Sun } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'

interface TopbarProps {
  onOpenMobileMenu: () => void
  onOpenQuickAdd: () => void
  pendingRemindersCount: number
  searchQuery: string
  onSearchChange: (value: string) => void
}

export function Topbar({
  onOpenMobileMenu,
  onOpenQuickAdd,
  pendingRemindersCount,
  searchQuery,
  onSearchChange,
}: TopbarProps) {
  const { theme, toggleTheme } = useTheme()
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:hidden cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" strokeWidth={1.65} />
        </button>

        {/* Search bar */}
        <div className="relative hidden sm:block w-full max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.65}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search companies, roles, stages"
            className="h-9 w-full rounded-[var(--radius-control)] border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
            aria-label="Filter dashboard"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <span
          className="hidden md:inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)]"
          title="Connected to authenticated Supabase PostgreSQL with Row Level Security"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-teal)]" aria-hidden="true" />
          Supabase · RLS
        </span>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => navigate('/reminders')}
          aria-label="View reminders"
          className="relative"
        >
          <Bell className="h-4 w-4" strokeWidth={1.65} />
          {pendingRemindersCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand-rose)] px-1 font-mono text-[10px] font-medium tabular-nums text-white">
              {pendingRemindersCount > 9 ? '9+' : pendingRemindersCount}
            </span>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" strokeWidth={1.65} />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.65} />
          )}
        </Button>

        <Button
          type="button"
          onClick={onOpenQuickAdd}
          size="sm"
          className="h-9 px-3.5"
          aria-label="Quick Add Application"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">Quick Add</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleSignOut}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.65} />
        </Button>
      </div>
    </header>
  )
}
