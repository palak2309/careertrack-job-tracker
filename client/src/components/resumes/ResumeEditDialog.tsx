import { useState, type FormEvent } from 'react'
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
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useUpdateResumeMetadata } from '@/hooks/useResumes'
import type { ResumeRecord } from '@/types'

interface ResumeEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  resume: ResumeRecord | null
  onSuccess?: (updated: ResumeRecord) => void
}

interface InnerProps {
  resume: ResumeRecord
  onClose: () => void
  onSuccess?: (updated: ResumeRecord) => void
}

function ResumeEditInner({ resume, onClose, onSuccess }: InnerProps) {
  const updateMutation = useUpdateResumeMetadata()
  const [title, setTitle] = useState(resume.title)
  const [version, setVersion] = useState(String(resume.version))
  const [description, setDescription] = useState(resume.description ?? '')
  const [isDefault, setIsDefault] = useState(resume.isDefault)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (updateMutation.isPending) return

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setErrorMsg('Resume title is required.')
      return
    }

    const parsedVersion = Number(version)
    if (!Number.isInteger(parsedVersion) || parsedVersion <= 0) {
      setErrorMsg('Version must be a positive whole number (e.g. 1, 2, 3).')
      return
    }

    setErrorMsg(null)

    try {
      const updated = await updateMutation.mutateAsync({
        id: resume.id,
        input: {
          title: trimmedTitle,
          version: parsedVersion,
          description: description.trim() || undefined,
          isDefault,
        },
      })
      onClose()
      onSuccess?.(updated)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update resume details.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="edit-resume-title">Display title *</Label>
        <Input
          id="edit-resume-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          disabled={updateMutation.isPending}
          placeholder="e.g. Backend Engineering Resume"
        />
        <p className="text-[11px] text-muted-foreground truncate">
          Stored file: <span className="font-mono">{resume.fileName}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="edit-resume-version">Version number *</Label>
          <Input
            id="edit-resume-version"
            type="number"
            min={1}
            step={1}
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            disabled={updateMutation.isPending}
          />
        </div>

        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2.5 text-sm text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              disabled={updateMutation.isPending}
              className="h-4 w-4 rounded border-border accent-[var(--brand-primary)]"
            />
            <span>Set as default resume</span>
          </label>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="edit-resume-desc">Notes / description</Label>
        <Textarea
          id="edit-resume-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={600}
          disabled={updateMutation.isPending}
          placeholder="Role focus, tailored projects, or target tracks for this version..."
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={updateMutation.isPending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={updateMutation.isPending}>
          {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ResumeEditDialog({
  open,
  onOpenChange,
  resume,
  onSuccess,
}: ResumeEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename &amp; Edit Resume</DialogTitle>
          <DialogDescription>
            Update the label, version number, notes, or default status for this saved document.
          </DialogDescription>
        </DialogHeader>
        {resume && (
          <ResumeEditInner
            key={open ? resume.id : 'closed'}
            resume={resume}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
