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
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle>Upcoming Interviews</CardTitle>
          <CardDescription>Scheduled rounds &amp; preparation links</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/interviews">
            Schedule <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {interviews.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No upcoming interviews"
            description="Scheduled technical, screening, and HR rounds will appear here with meeting links."
          />
        ) : (
          <div className="space-y-3">
            {interviews.map((round) => (
              <div
                key={round.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-border/80 bg-secondary/25 p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {round.roundName} · {round.companyName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {round.jobTitle} ({round.interviewType})
                  </p>
                  <p className="text-xs font-medium text-purple-600 dark:text-purple-400">
                    {formatShortDate(round.interviewDate)} at {round.interviewTime}
                  </p>
                </div>
                {round.meetingLink && (
                  <Button asChild variant="soft" size="sm">
                    <a href={round.meetingLink} target="_blank" rel="noreferrer">
                      <Video className="h-3.5 w-3.5" />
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
