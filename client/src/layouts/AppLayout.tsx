import { Suspense, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { QuickAddApplicationModal } from '@/components/dashboard/QuickAddApplicationModal'
import { WorkspaceContentFallback } from '@/components/ui/PageFallback'
import { useDashboardSummary } from '@/hooks/useDashboard'
import type { JobApplication } from '@/types'

export interface AppLayoutOutletContext {
  openQuickAdd: () => void
  searchQuery: string
  lastSavedMessage: string | null
  clearLastSavedMessage: () => void
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [lastSavedMessage, setLastSavedMessage] = useState<string | null>(null)

  const { data } = useDashboardSummary()

  const handleApplicationSaved = (saved: JobApplication) => {
    setLastSavedMessage(
      `Saved "${saved.jobTitle}" at ${saved.companyName} (${saved.status}) to Supabase.`
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <Topbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
          pendingRemindersCount={data?.stats.pendingFollowUps ?? 0}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          <Suspense fallback={<WorkspaceContentFallback />}>
            <Outlet
              context={
                {
                  openQuickAdd: () => setQuickAddOpen(true),
                  searchQuery,
                  lastSavedMessage,
                  clearLastSavedMessage: () => setLastSavedMessage(null),
                } satisfies AppLayoutOutletContext
              }
            />
          </Suspense>
        </main>
      </div>

      <QuickAddApplicationModal
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        onSaved={handleApplicationSaved}
      />
    </div>
  )
}
