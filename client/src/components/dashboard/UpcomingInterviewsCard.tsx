import { ArrowRight, CalendarClock, Video } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/dashboard/EmptyState'
import type { InterviewRound } from '@/types'
import { formatShortDate } from '@/utils/formatters'

interface UpcomingInterviewsCardProps {
  interviews: InterviewRound[]
}

export function UpcomingInterviewsCard({ interviews }: UpcomingInterviewsCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 pb-4">
        <div>
          <p className="font-mono text-[11px] text-muted-foreground">02 · Conversations</p>
          <CardTitle className="mt-1">Upcoming Interviews</CardTitle>
          <CardDescription>Scheduled rounds &amp; preparation links</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/interviews">
            Schedule <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.65} />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-5 sm:pt-5">
        {interviews.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No upcoming interviews"
            description="Scheduled technical, screening, and HR rounds will appear here with meeting links."
          />
        ) : (
          <div className="space-y-2.5">
            {interviews.map((round) => (
              <div
                key={round.id}
                className="flex items-start justify-between gap-3 rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <Link
                    to={`/interviews/${round.id}`}
                    className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-[var(--brand-primary)]"
                  >
                    {round.roundName} · {round.companyName}
                  </Link>
                  <p className="text-xs text-muted-foreground truncate">
                    {round.jobTitle} ({round.interviewType})
                  </p>
                  <p className="font-mono text-xs font-medium tabular-nums text-[var(--brand-teal)]">
                    {formatShortDate(round.interviewDate)} · {round.interviewTime}
                  </p>
                </div>
                {round.meetingLink && (
                  <Button asChild variant="soft" size="sm">
                    <a href={round.meetingLink} target="_blank" rel="noreferrer">
                      <Video className="h-3.5 w-3.5" strokeWidth={1.65} />
                      Join
                    </a>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
