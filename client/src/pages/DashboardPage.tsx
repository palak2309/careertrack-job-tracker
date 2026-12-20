import { useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  Award,
  BellRing,
  Briefcase,
  CalendarCheck2,
  Clock,
  Plus,
  RefreshCw,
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
import { useDashboardSummary } from '@/hooks/useDashboard'
import type { AppLayoutOutletContext } from '@/layouts/AppLayout'

export function DashboardPage() {
  const { openQuickAdd, searchQuery } = useOutletContext<AppLayoutOutletContext>()
  const { data, isLoading, isError, error, refetch } = useDashboardSummary()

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
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-secondary/70" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 rounded-2xl bg-secondary/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-secondary/70" />
          <div className="lg:col-span-5 h-80 rounded-2xl bg-secondary/70" />
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/80 p-6 text-center dark:border-red-900/60 dark:bg-red-950/30">
        <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Unable to load dashboard summary
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'An unexpected error occurred.'}
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    )
  }

  const { stats, monthlyActivity, statusDistribution, upcomingInterviews, pendingReminders, recentActivity } =
    data

  return (
    <div className="space-y-6">
      {/* Subtle branded hero header */}
      <section className="relative overflow-hidden rounded-2xl border border-purple-200/70 dark:border-purple-900/60 bg-gradient-to-r from-purple-50/90 via-card to-pink-50/80 dark:from-purple-950/40 dark:via-card dark:to-pink-950/30 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-purple-600/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
              CareerTrack Overview
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Application Command Center
            </h1>
            <p className="text-sm text-muted-foreground">
              One workspace. Every application. Every opportunity.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" onClick={openQuickAdd} size="lg">
              <Plus className="h-4 w-4" />
              Quick Add Application
            </Button>
          </div>
        </div>
      </section>

      {/* 6 KPI Statistics Cards */}
      <section aria-label="Application statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Applications"
          value={stats.totalApplications}
          subtitle="All tracked opportunities"
          icon={Briefcase}
          tone="purple"
        />
        <StatCard
          title="In Progress"
          value={stats.inProgress}
          subtitle="Applied through HR round"
          icon={Clock}
          tone="lavender"
        />
        <StatCard
          title="Interviews Scheduled"
          value={stats.interviewsScheduled}
          subtitle="Active interview stages"
          icon={CalendarCheck2}
          tone="indigo"
        />
        <StatCard
          title="Offers Received"
          value={stats.offersReceived}
          subtitle="Confirmed job offers"
          icon={Award}
          tone="emerald"
        />
        <StatCard
          title="Rejected"
          value={stats.rejectedApplications}
          subtitle="Closed applications"
          icon={XCircle}
          tone="rose"
        />
        <StatCard
          title="Pending Follow-ups"
          value={stats.pendingFollowUps}
          subtitle="Upcoming reminder tasks"
          icon={BellRing}
          tone="pink"
        />
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <MonthlyActivityChart data={monthlyActivity} />
        </div>
        <div className="lg:col-span-5">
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
