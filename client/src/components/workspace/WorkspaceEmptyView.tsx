import type { LucideIcon } from 'lucide-react'
import { ArrowLeft, Briefcase } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

interface WorkspaceEmptyViewProps {
  title: string
  subtitle: string
  emptyHeading: string
  emptyDetail: string
  icon: LucideIcon
}

/**
 * Restrained, honest workspace view for domain modules whose full CRUD workflows
 * are not active yet. Contains zero roadmap badges, phase schedules, or mock data.
 */
export function WorkspaceEmptyView({
  title,
  subtitle,
  emptyHeading,
  emptyDetail,
  icon: Icon,
}: WorkspaceEmptyViewProps) {
  return (
    <div className="space-y-6">
      <header className="border-b border-border/80 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              {title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">{subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button asChild variant="outline" size="sm">
              <Link to="/applications">
                <Briefcase className="h-4 w-4" strokeWidth={1.65} />
                Applications
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.65} />
                Dashboard
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-card/60 px-6 py-16 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-secondary text-muted-foreground">
          <Icon className="h-5 w-5" strokeWidth={1.65} aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-foreground">{emptyHeading}</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {emptyDetail}
        </p>
      </section>
    </div>
  )
}
