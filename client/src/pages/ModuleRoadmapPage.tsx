import type { LucideIcon } from 'lucide-react'
import { ArrowLeft, Plus } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { AppLayoutOutletContext } from '@/layouts/AppLayout'

interface ModuleRoadmapPageProps {
  title: string
  description: string
  phase: string
  icon: LucideIcon
  plannedFeatures: string[]
}

export function ModuleRoadmapPage({
  title,
  description,
  phase,
  icon: Icon,
  plannedFeatures,
}: ModuleRoadmapPageProps) {
  const { openQuickAdd } = useOutletContext<AppLayoutOutletContext>()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600/15 to-pink-500/15 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-800/60">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-flex items-center rounded-full bg-purple-100 dark:bg-purple-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
              Scheduled for {phase}
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
          <Button type="button" onClick={openQuickAdd}>
            <Plus className="h-4 w-4" />
            Quick Add
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Module Architecture &amp; Scope</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {plannedFeatures.map((feature) => (
              <div
                key={feature}
                className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/30 p-3.5 text-sm text-foreground"
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-purple-600 to-pink-500" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
