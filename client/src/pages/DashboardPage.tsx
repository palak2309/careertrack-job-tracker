import { useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  Award,
  BellRing,
  Briefcase,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Info,
  Plus,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/dashboard/StatCard'
import { MonthlyActivityChart } from '@/components/dashboard/MonthlyActivityChart'
import { StatusDistributionChart } from '@/components/dashboard/StatusDistributionChart'
import { RecentApplicationsCard } from '@/components/dashboard/RecentApplicationsCard'
import { UpcomingInterviewsCard } from '@/components/dashboard/UpcomingInterviewsCard'
import { PendingRemindersCard } from '@/components/dashboard/PendingRemindersCard'
import { ActivityTimelineCard } from '@/components/dashboard/ActivityTimelineCard'
import { useAuth } from '@/hooks/useAuth'
import { useDashboardSummary } from '@/hooks/useDashboard'
import type { AppLayoutOutletContext } from '@/layouts/AppLayout'
import {
  clearLegacyLocalDrafts,
  getLegacyLocalDraftCount,
} from '@/services/dashboardService'

export function DashboardPage() {
  const { openQuickAdd, searchQuery, lastSavedMessage, clearLastSavedMessage } =
    useOutletContext<AppLayoutOutletContext>()
  const { user, profile, isProfileLoading } = useAuth()
  const { data, isLoading, isFetching, isError, error, refetch } = useDashboardSummary()
  const [legacyDraftCount, setLegacyDraftCount] = useState<number>(() =>
    getLegacyLocalDraftCount()
  )

  const profileGreeting = profile?.full_name?.trim()
    ? profile.full_name.trim()
    : profile?.email || user?.email || null

  const filteredRecentApps = useMemo(() => {
    const apps = data?.recentApplications ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return apps
    return apps.filter(
      (app) =>
        app.companyName.toLowerCase().includes(q) ||
        app.jobTitle.toLowerCase().includes(q) ||
        app.status.toLowerCase().includes(q)
    )
  }, [data?.recentApplications, searchQuery])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-[var(--radius-card)] border border-border bg-secondary/60"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-80 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
          <div className="lg:col-span-4 h-80 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" strokeWidth={1.65} />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Unable to load dashboard summary
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'An unexpected error occurred.'}
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4" strokeWidth={1.65} />
          Retry
        </Button>
      </div>
    )
  }

  const { stats, monthlyActivity, statusDistribution, upcomingInterviews, pendingReminders, recentActivity } =
    data

  return (
    <div className="space-y-6">
      {/* Quick Add database confirmation banner */}
      {lastSavedMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 px-4 py-3 text-sm text-foreground"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[var(--brand-teal)]"
              strokeWidth={1.75}
            />
            <span className="truncate">{lastSavedMessage}</span>
          </div>
          <button
            type="button"
            onClick={clearLastSavedMessage}
            className="rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Dismiss saved notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Optional Phase 1 localStorage legacy draft notice (never auto-imported) */}
      {legacyDraftCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border bg-secondary/70 px-4 py-3 text-xs text-[var(--text-secondary)]">
          <div className="flex items-start sm:items-center gap-2.5">
            <Info className="h-4 w-4 shrink-0 text-primary mt-0.5 sm:mt-0" strokeWidth={1.75} />
            <span>
              {legacyDraftCount} legacy Phase 1 browser preview{' '}
              {legacyDraftCount === 1 ? 'entry exists' : 'entries exist'} in localStorage. Your dashboard displays live Supabase database records only.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              clearLegacyLocalDrafts()
              setLegacyDraftCount(0)
            }}
            className="self-end sm:self-auto shrink-0 font-medium text-primary hover:underline cursor-pointer"
          >
            Clear local preview drafts
          </button>
        </div>
      )}

      {/* Editorial overview header */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              <span>00 · CareerTrack Overview</span>
              {!isProfileLoading && profileGreeting && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-foreground">{profileGreeting}</span>
                </>
              )}
              {!isProfileLoading && !profile?.full_name?.trim() && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link to="/settings" className="text-primary hover:underline">
                    Complete profile
                  </Link>
                </>
              )}
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Application Command Center
            </h1>
            <p className="text-sm text-muted-foreground">
              One workspace. Every application. Every opportunity.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Refresh dashboard data"
              title="Refresh dashboard data"
            >
              <RefreshCw
                className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
                strokeWidth={1.65}
              />
            </Button>
            <Button type="button" onClick={openQuickAdd} size="lg">
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Quick Add Application
            </Button>
          </div>
        </div>
      </section>

      {/* 6 KPI Statistics Cards */}
      <section
        aria-label="Application statistics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4"
      >
        <StatCard
          indexLabel="01"
          title="Total Applications"
          value={stats.totalApplications}
          subtitle="All tracked opportunities"
          icon={Briefcase}
          tone="purple"
        />
        <StatCard
          indexLabel="02"
          title="In Progress"
          value={stats.inProgress}
          subtitle="Applied through HR round"
          icon={Clock}
          tone="lavender"
        />
        <StatCard
          indexLabel="03"
          title="Interviews Scheduled"
          value={stats.interviewsScheduled}
          subtitle="Upcoming interview rounds"
          icon={CalendarCheck2}
          tone="indigo"
        />
        <StatCard
          indexLabel="04"
          title="Offers Received"
          value={stats.offersReceived}
          subtitle="Confirmed job offers"
          icon={Award}
          tone="emerald"
        />
        <StatCard
          indexLabel="05"
          title="Rejected"
          value={stats.rejectedApplications}
          subtitle="Closed applications"
          icon={XCircle}
          tone="rose"
        />
        <StatCard
          indexLabel="06"
          title="Pending Reminders"
          value={stats.pendingFollowUps}
          subtitle="All pending reminder tasks"
          icon={BellRing}
          tone="pink"
        />
      </section>

      {/* Asymmetric Charts Row: 2/3 primary trend + 1/3 distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <MonthlyActivityChart data={monthlyActivity} />
        </div>
        <div className="lg:col-span-4">
          <StatusDistributionChart data={statusDistribution} />
        </div>
      </section>

      {/* Operations Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <RecentApplicationsCard
            applications={filteredRecentApps}
            onOpenQuickAdd={openQuickAdd}
          />
        </div>
        <div className="lg:col-span-5">
          <UpcomingInterviewsCard interviews={upcomingInterviews} />
        </div>
      </section>

      {/* Follow-ups & Timeline Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <PendingRemindersCard reminders={pendingReminders} />
        </div>
        <div className="lg:col-span-6">
          <ActivityTimelineCard logs={recentActivity} />
        </div>
      </section>
    </div>
  )
}
