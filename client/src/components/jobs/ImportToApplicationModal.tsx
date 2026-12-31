import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useImportJobToApplication } from '@/hooks/useJobs'
import { APPLICATION_STATUSES, type ApplicationStatus, type JobApplication } from '@/types'
import { toApplicationWorkMode, type DiscoveredJob } from '@/types/jobs'

export function ImportToApplicationModal({
  open,
  onOpenChange,
  job,
  onImported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  job: DiscoveredJob | null
  onImported: (created: JobApplication) => void
}) {
  const importMutation = useImportJobToApplication()
  const [status, setStatus] = useState<ApplicationStatus>('Saved')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (!job) return null

  const handleConfirm = async () => {
    setErrorMsg(null)
    try {
      const created = await importMutation.mutateAsync({ job, status })
      onOpenChange(false)
      onImported(created)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to import into Applications.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Import to Applications</DialogTitle>
          <DialogDescription>
            Create a tracked job application prepopulated from this opportunity.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-destructive"
            >
              {errorMsg}
            </div>
          )}

          <div className="rounded-[var(--radius-control)] border border-border bg-secondary/35 p-3.5 space-y-1.5">
            <p className="text-sm font-semibold text-foreground">{job.jobTitle}</p>
            <p className="text-muted-foreground">
              {job.companyName} · {toApplicationWorkMode(job.workMode)} · {job.employmentType}
            </p>
            {job.location && <p className="text-muted-foreground">Location: {job.location}</p>}
            {job.salaryDisplay && (
              <p className="font-mono text-foreground">Compensation: {job.salaryDisplay}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Initial application status</Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as ApplicationStatus)}
              disabled={importMutation.isPending}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {APPLICATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={importMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={importMutation.isPending}
          >
            {importMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Application
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
