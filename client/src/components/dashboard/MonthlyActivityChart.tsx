import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/dashboard/EmptyState'
import type { MonthlyActivityPoint } from '@/types'

interface MonthlyActivityChartProps {
  data: MonthlyActivityPoint[]
}

export function MonthlyActivityChart({ data }: MonthlyActivityChartProps) {
  const hasAnyData = data.some((d) => d.applications > 0 || d.interviews > 0)

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] text-muted-foreground">Fig. 01 · Velocity</p>
          <CardTitle className="mt-1">Monthly Application Activity</CardTitle>
          <CardDescription>
            Applications submitted vs. interview-stage progression over 6 months
          </CardDescription>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            Applications
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--brand-teal)]" aria-hidden="true" />
            Interviews
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-5 sm:pt-5">
        {!hasAnyData ? (
          <EmptyState
            icon={BarChart3}
            title="No monthly activity yet"
            description="Submit or log an application to visualize your monthly cadence and interview conversion."
          />
        ) : (
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="ctAppsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--brand-primary)" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="ctInterviewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--brand-teal)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--brand-teal)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 4"
                  stroke="var(--border-color)"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-sm)',
                    color: 'var(--text-primary)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="var(--brand-primary)"
                  strokeWidth={2}
                  dot={{ r: 3.5, strokeWidth: 1.5, fill: 'var(--bg-card)' }}
                  activeDot={{ r: 5 }}
                  fill="url(#ctAppsGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="interviews"
                  name="Interviews"
                  stroke="var(--brand-teal)"
                  strokeWidth={2}
                  dot={{ r: 3.5, strokeWidth: 1.5, fill: 'var(--bg-card)' }}
                  activeDot={{ r: 5 }}
                  fill="url(#ctInterviewsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
