import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { PieChart as PieChartIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/dashboard/EmptyState'
import type { StatusDistributionPoint } from '@/types'
import { STATUS_CHART_COLORS } from '@/utils/statusStyles'

interface StatusDistributionChartProps {
  data: StatusDistributionPoint[]
}

export function StatusDistributionChart({ data }: StatusDistributionChartProps) {
  const total = data.reduce((sum, item) => sum + item.count, 0)

  return (
    <Card className="h-full">
      <CardHeader className="border-b border-border/70 pb-4">
        <p className="font-mono text-[11px] text-muted-foreground">Fig. 02 · Funnel Share</p>
        <CardTitle className="mt-1">Status Distribution</CardTitle>
        <CardDescription>Pipeline breakdown across all active and closed stages</CardDescription>
      </CardHeader>
      <CardContent className="pt-5 sm:pt-5">
        {total === 0 ? (
          <EmptyState
            icon={PieChartIcon}
            title="No pipeline statuses yet"
            description="Your application stages (Saved, Applied, Interview, Offer) will populate here automatically."
          />
        ) : (
          <div className="space-y-4">
            <div className="relative h-[168px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={48}
                    outerRadius={70}
                    paddingAngle={2.5}
                    strokeWidth={0}
                  >
                    {data.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_CHART_COLORS[entry.status]} />
                    ))}
                  </Pie>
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
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-medium tabular-nums text-foreground leading-none">
                  {total}
                </span>
                <span className="mt-1 font-mono text-[10px] text-muted-foreground">Total</span>
              </div>
            </div>

            <ul className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
              {data.map((item) => {
                const pct = Math.round((item.count / total) * 100)
                return (
                  <li
                    key={item.status}
                    className="flex items-center justify-between rounded-[var(--radius-control)] border border-border/70 bg-background/70 px-3 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: STATUS_CHART_COLORS[item.status] }}
                        aria-hidden="true"
                      />
                      {item.status}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {item.count} · {pct}%
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
