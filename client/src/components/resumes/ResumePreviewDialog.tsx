import { AlertCircle, Download, ExternalLink, FileText, Loader2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatResumeBytes } from '@/services/resumesService'
import type { ResumeRecord } from '@/types'
import { formatShortDate } from '@/utils/formatters'

interface ResumePreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  resume: ResumeRecord | null
  signedUrl: string | null
  isLoadingUrl: boolean
  errorMessage: string | null
  isDownloading: boolean
  onDownload: (resume: ResumeRecord) => void
}

export function ResumePreviewDialog({
  open,
  onOpenChange,
  resume,
  signedUrl,
  isLoadingUrl,
  errorMessage,
  isDownloading,
  onDownload,
}: ResumePreviewDialogProps) {
  if (!resume) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
            <span>{resume.title}</span>
            <span className="rounded border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
              v{resume.version} · {resume.format}
            </span>
          </DialogTitle>
          <DialogDescription>
            {resume.fileName} · {formatResumeBytes(resume.fileSize)} · Uploaded{' '}
            {formatShortDate(resume.createdAt)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
            <span>
              Served from private Supabase Storage using a temporary 5-minute signed URL scoped to
              your account.
            </span>
          </div>

          {resume.format === 'DOCX' ? (
            <div className="flex flex-col items-center justify-center rounded-[var(--radius-control)] border border-dashed border-border bg-secondary/20 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card">
                <FileText className="h-6 w-6 text-[var(--brand-primary)]" strokeWidth={1.6} />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-foreground">
                Word Document Ready for Secure Download
              </h3>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Browsers do not natively render inline `.docx` previews. Download this file via its
                temporary signed link to open it in Word or Google Docs.
              </p>
              <Button
                type="button"
                className="mt-4"
                onClick={() => onDownload(resume)}
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Download {resume.fileName}
              </Button>
            </div>
          ) : isLoadingUrl ? (
            <div className="flex h-[58vh] flex-col items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border bg-secondary/20 text-xs text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--brand-primary)]" />
              <span>Generating temporary signed preview link…</span>
            </div>
          ) : errorMessage ? (
            <div className="flex h-52 flex-col items-center justify-center gap-2 rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-6 text-center">
              <AlertCircle className="h-6 w-6 text-destructive" />
              <p className="text-sm font-medium text-foreground">Preview unavailable</p>
              <p className="text-xs text-muted-foreground">{errorMessage}</p>
            </div>
          ) : signedUrl ? (
            <div className="overflow-hidden rounded-[var(--radius-control)] border border-border bg-background">
              <iframe
                title={`Preview of ${resume.title}`}
                src={signedUrl}
                className="h-[58vh] w-full bg-white"
              />
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          {resume.format === 'PDF' && signedUrl && (
            <Button asChild variant="outline" size="sm">
              <a href={signedUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                Open in New Tab
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="soft"
            size="sm"
            onClick={() => onDownload(resume)}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Download File
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
