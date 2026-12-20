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
      <CardHeader className="pb-3">
        <CardTitle>Status Distribution</CardTitle>
        <CardDescription>Pipeline breakdown across all tracked stages</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <EmptyState
            icon={PieChartIcon}
            title="No pipeline statuses yet"
            description="Your application stages (Saved, Applied, Interview, Offer) will populate here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={3}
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
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {data.map((item) => {
                const pct = Math.round((item.count / total) * 100)
                return (
                  <li
                    key={item.status}
                    className="flex items-center justify-between rounded-xl bg-secondary/45 px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: STATUS_CHART_COLORS[item.status] }}
                      />
                      {item.status}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {item.count} ({pct}%)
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
