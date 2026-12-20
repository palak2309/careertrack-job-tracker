import { Bell, Menu, Moon, Plus, Search, Sun } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'
import { dashboardService } from '@/services/dashboardService'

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
  const navigate = useNavigate()
  const isBackendConnected = dashboardService.isBackendConfigured()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-secondary lg:hidden cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Search bar */}
        <div className="relative hidden sm:block w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter dashboard by company or role..."
            className="h-9 w-full rounded-xl border border-border bg-secondary/45 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-purple-500 focus:bg-card focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all"
            aria-label="Filter dashboard"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <span
          className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-purple-50/80 px-2.5 py-1 text-[11px] font-medium text-purple-700 dark:border-purple-800/70 dark:bg-purple-950/60 dark:text-purple-300"
          title={
            isBackendConnected
              ? 'Connected to Express & Supabase API'
              : 'Phase 1 local browser storage — Supabase & Express connect in Phase 2'
          }
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isBackendConnected ? 'bg-emerald-500' : 'bg-pink-500'
            }`}
          />
          {isBackendConnected ? 'API Connected' : 'Local Preview (Phase 1)'}
        </span>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => navigate('/reminders')}
          aria-label="View reminders"
          className="relative"
        >
          <Bell className="h-4 w-4" />
          {pendingRemindersCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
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
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </Button>

        <Button
          type="button"
          onClick={onOpenQuickAdd}
          size="sm"
          className="h-9 px-3.5"
          aria-label="Quick Add Application"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Quick Add</span>
        </Button>
      </div>
    </header>
  )
}
