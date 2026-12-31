import { useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useDeleteApplication } from '@/hooks/useApplications'
import type { JobApplication } from '@/types'

interface DeleteApplicationDialogProps {
  application: JobApplication | null
  onOpenChange: (open: boolean) => void
  onDeleted?: (application: JobApplication) => void
}

export function DeleteApplicationDialog({
  application,
  onOpenChange,
  onDeleted,
}: DeleteApplicationDialogProps) {
  const deleteMutation = useDeleteApplication()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleConfirmDelete = async () => {
    if (!application || deleteMutation.isPending) return
    setErrorMessage(null)

    try {
      await deleteMutation.mutateAsync(application.id)
      const deleted = application
      onOpenChange(false)
      onDeleted?.(deleted)
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to delete application.')
    }
  }

  return (
    <Dialog
      open={Boolean(application)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setErrorMessage(null)
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <DialogTitle>Delete application</DialogTitle>
          <DialogDescription>
            Are you sure you want to permanently remove{' '}
            <span className="font-medium text-foreground">{application?.jobTitle}</span> at{' '}
            <span className="font-medium text-foreground">{application?.companyName}</span>? This
            also removes its status history and any linked interview rounds.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deleteMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Delete Application
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
