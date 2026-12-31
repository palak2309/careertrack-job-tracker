import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FilterX,
  FolderOpen,
  HardDrive,
  Link2,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { ResumeEditDialog } from '@/components/resumes/ResumeEditDialog'
import { ResumePreviewDialog } from '@/components/resumes/ResumePreviewDialog'
import { ConfirmDeleteDialog } from '@/components/workspace/ConfirmDeleteDialog'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/hooks/useAuth'
import {
  useDeleteResume,
  useResumesList,
  useSetDefaultResume,
  useUploadResume,
} from '@/hooks/useResumes'
import {
  deriveDefaultTitleFromFilename,
  formatResumeBytes,
  resumesService,
  validateResumeFile,
  type ResumeUploadStage,
} from '@/services/resumesService'
import type { ResumeRecord, ResumeWithApplications } from '@/types'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'

const STAGE_PROGRESS: Record<ResumeUploadStage, { percent: number; label: string }> = {
  idle: { percent: 0, label: 'Ready' },
  validating: { percent: 25, label: 'Validating file type and 10 MB size limit…' },
  uploading: { percent: 65, label: 'Uploading file to private Supabase Storage…' },
  saving: { percent: 90, label: 'Saving resume metadata to database…' },
  complete: { percent: 100, label: 'Upload complete' },
}

export function ResumesPage() {
  const { user } = useAuth()
  const { data: items = [], isLoading, isFetching, isError, error, refetch } = useResumesList()
  const uploadMutation = useUploadResume()
  const setDefaultMutation = useSetDefaultResume()
  const deleteMutation = useDeleteResume()

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadVersion, setUploadVersion] = useState('1')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadAsDefault, setUploadAsDefault] = useState(false)
  const [uploadStage, setUploadStage] = useState<ResumeUploadStage>('idle')
  const [uploadError, setUploadError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [formatFilter, setFormatFilter] = useState<'all' | 'PDF' | 'DOCX'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'version' | 'size'>('newest')
  const [page, setPage] = useState(1)
  const pageSize = 8

  const [editingResume, setEditingResume] = useState<ResumeRecord | null>(null)
  const [deletingTarget, setDeletingTarget] = useState<ResumeWithApplications | null>(null)

  const [previewTarget, setPreviewTarget] = useState<ResumeRecord | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const stats = useMemo(() => {
    const totalResumes = items.length
    const defaultItem = items.find((item) => item.resume.isDefault)?.resume ?? null
    const linkedAppsCount = items.reduce((sum, item) => sum + item.linkedApplications.length, 0)
    const totalBytes = items.reduce((sum, item) => sum + item.resume.fileSize, 0)
    return { totalResumes, defaultItem, linkedAppsCount, totalBytes }
  }, [items])

  const suggestedNextVersion = useMemo(() => {
    if (items.length === 0) return 1
    return items.reduce((max, item) => Math.max(max, item.resume.version), 0) + 1
  }, [items])

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = items.filter(({ resume }) => {
      if (formatFilter !== 'all' && resume.format !== formatFilter) return false
      if (!q) return true
      return (
        resume.title.toLowerCase().includes(q) ||
        resume.fileName.toLowerCase().includes(q) ||
        (resume.description ?? '').toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      if (a.resume.isDefault !== b.resume.isDefault && sortBy === 'newest') {
        return a.resume.isDefault ? -1 : 1
      }
      if (sortBy === 'title') {
        return a.resume.title.localeCompare(b.resume.title)
      }
      if (sortBy === 'version') {
        return b.resume.version - a.resume.version
      }
      if (sortBy === 'size') {
        return b.resume.fileSize - a.resume.fileSize
      }
      return b.resume.createdAt.localeCompare(a.resume.createdAt)
    })
  }, [items, formatFilter, searchQuery, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredAndSorted.slice(start, start + pageSize)
  }, [filteredAndSorted, safePage])

  const handleFileSelection = (file: File | null) => {
    setUploadError(null)
    if (!file) return

    try {
      validateResumeFile(file)
      setSelectedFile(file)
      setUploadTitle(deriveDefaultTitleFromFilename(file.name))
      setUploadVersion(String(suggestedNextVersion))
      setUploadAsDefault(items.length === 0)
    } catch (err) {
      setSelectedFile(null)
      setUploadError(err instanceof Error ? err.message : 'Invalid file selected.')
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    handleFileSelection(file)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const droppedFile = e.dataTransfer.files?.[0] ?? null
    handleFileSelection(droppedFile)
  }

  const clearSelectedFile = () => {
    setSelectedFile(null)
    setUploadTitle('')
    setUploadDescription('')
    setUploadError(null)
    setUploadStage('idle')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (uploadMutation.isPending) return
    if (!selectedFile) {
      setUploadError('Choose a valid PDF or DOCX resume file first.')
      return
    }

    const trimmedTitle = uploadTitle.trim()
    if (!trimmedTitle) {
      setUploadError('Enter a display title for this resume version.')
      return
    }

    const parsedVersion = Number(uploadVersion)
    if (!Number.isInteger(parsedVersion) || parsedVersion <= 0) {
      setUploadError('Version number must be a positive whole integer (e.g. 1, 2).')
      return
    }

    setUploadError(null)

    try {
      const saved = await uploadMutation.mutateAsync({
        input: {
          file: selectedFile,
          title: trimmedTitle,
          description: uploadDescription.trim() || undefined,
          version: parsedVersion,
          isDefault: uploadAsDefault,
        },
        onStageChange: (stage) => setUploadStage(stage),
      })

      setFeedback({
        type: 'success',
        text: `Uploaded "${saved.title}" (v${saved.version}) to your private resume vault.`,
      })
      clearSelectedFile()
    } catch (err) {
      setUploadStage('idle')
      setUploadError(err instanceof Error ? err.message : 'Unable to upload resume right now.')
    }
  }

  const handlePreview = async (resume: ResumeRecord) => {
    if (!user?.id) return
    setPreviewTarget(resume)
    setPreviewUrl(null)
    setPreviewError(null)

    if (resume.format === 'DOCX') {
      setPreviewLoading(false)
      return
    }

    setPreviewLoading(true)
    try {
      const { signedUrl } = await resumesService.getSignedAccessUrl(user.id, resume, 'preview')
      setPreviewUrl(signedUrl)
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : 'Unable to create preview link.')
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleDownload = async (resume: ResumeRecord) => {
    if (!user?.id) return
    setDownloadingId(resume.id)
    try {
      const { signedUrl } = await resumesService.getSignedAccessUrl(user.id, resume, 'download')
      const link = document.createElement('a')
      link.href = signedUrl
      link.download = resume.fileName
      link.rel = 'noopener noreferrer'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to generate download link.',
      })
    } finally {
      setDownloadingId(null)
    }
  }

  const handleSetDefault = async (resume: ResumeRecord) => {
    try {
      const updated = await setDefaultMutation.mutateAsync(resume.id)
      setFeedback({
        type: 'success',
        text: `"${updated.title}" (v${updated.version}) is now your default resume.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update default resume.',
      })
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return
    const targetTitle = deletingTarget.resume.title
    try {
      await deleteMutation.mutateAsync(deletingTarget.resume.id)
      setDeletingTarget(null)
      if (previewTarget?.id === deletingTarget.resume.id) {
        setPreviewTarget(null)
        setPreviewUrl(null)
      }
      setFeedback({
        type: 'success',
        text: `Deleted "${targetTitle}" and removed its file from private Storage.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete resume.',
      })
    }
  }

  const clearFilters = () => {
    setSearchQuery('')
    setFormatFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters = Boolean(searchQuery.trim() || formatFilter !== 'all')
  const stageInfo = STAGE_PROGRESS[uploadStage]

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Private Document Vault
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
            Resume Library
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Store versioned PDF and DOCX resumes inside your private 10 MB Supabase vault, manage
            your default version, and track linked applications.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadMutation.isPending}
            className="h-9"
          >
            <UploadCloud className="h-4 w-4" />
            Upload Resume
          </Button>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Saved Versions</span>
            <FileText className="h-4 w-4 text-[var(--brand-primary)]" strokeWidth={1.65} />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {stats.totalResumes}
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Default Resume</span>
            <Star className="h-4 w-4 text-[var(--brand-amber)]" strokeWidth={1.65} />
          </div>
          <p className="mt-2 truncate text-sm font-semibold text-foreground">
            {stats.defaultItem ? `${stats.defaultItem.title} (v${stats.defaultItem.version})` : 'None set'}
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Linked Applications</span>
            <Link2 className="h-4 w-4 text-[var(--brand-teal)]" strokeWidth={1.65} />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {stats.linkedAppsCount}
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Vault Storage Used</span>
            <HardDrive className="h-4 w-4 text-muted-foreground" strokeWidth={1.65} />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {formatResumeBytes(stats.totalBytes)}
          </p>
        </div>
      </section>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm',
            feedback.type === 'error'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-foreground'
          )}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Upload Dropzone & Metadata Card */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-[var(--shadow-xs)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border/70">
          <div>
            <h2 className="text-base font-semibold text-foreground">Upload New Resume</h2>
            <p className="text-xs text-muted-foreground">
              Private folder isolation under your account · PDF or DOCX · Max 10 MB per file
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
            Private Bucket RLS
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileInputChange}
          className="hidden"
          aria-label="Select resume PDF or DOCX file"
        />

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'mt-4 rounded-[var(--radius-control)] border-2 border-dashed p-6 transition-colors',
            isDragging
              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]/5'
              : 'border-border bg-secondary/20 hover:border-border/80'
          )}
        >
          {!selectedFile ? (
            <div className="flex flex-col items-center justify-center text-center py-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card shadow-[var(--shadow-xs)]">
                <UploadCloud className="h-5 w-5 text-[var(--brand-primary)]" strokeWidth={1.65} />
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">
                Drag and drop your resume here, or{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-semibold text-[var(--brand-primary)] underline underline-offset-4 hover:opacity-80 cursor-pointer"
                >
                  browse files
                </button>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Accepted formats: `.pdf` and `.docx` up to 10 MB
              </p>
            </div>
          ) : (
            <form onSubmit={handleUploadSubmit} className="space-y-4" noValidate>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border bg-card px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/60">
                    {selectedFile.name.toLowerCase().endsWith('.pdf') ? (
                      <FileText className="h-4 w-4 text-[var(--brand-primary)]" />
                    ) : (
                      <FileSpreadsheet className="h-4 w-4 text-[var(--brand-teal)]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {selectedFile.name}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-muted-foreground">
                      {formatResumeBytes(selectedFile.size)}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearSelectedFile}
                  disabled={uploadMutation.isPending}
                >
                  Change File
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-6 space-y-1.5">
                  <Label htmlFor="upload-resume-title">Display title *</Label>
                  <Input
                    id="upload-resume-title"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    maxLength={120}
                    disabled={uploadMutation.isPending}
                    placeholder="e.g. Full-Stack Engineer Resume"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="upload-resume-version">Version *</Label>
                  <Input
                    id="upload-resume-version"
                    type="number"
                    min={1}
                    step={1}
                    value={uploadVersion}
                    onChange={(e) => setUploadVersion(e.target.value)}
                    disabled={uploadMutation.isPending}
                  />
                </div>

                <div className="sm:col-span-4 flex items-end pb-1">
                  <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={uploadAsDefault}
                      onChange={(e) => setUploadAsDefault(e.target.checked)}
                      disabled={uploadMutation.isPending}
                      className="h-4 w-4 rounded border-border accent-[var(--brand-primary)]"
                    />
                    <span>Set as default resume</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="upload-resume-notes">Version notes (optional)</Label>
                <Textarea
                  id="upload-resume-notes"
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  maxLength={600}
                  disabled={uploadMutation.isPending}
                  placeholder="Describe target role, emphasized experience, or modifications in this version..."
                />
              </div>

              {uploadMutation.isPending && (
                <div className="space-y-1.5 rounded-[var(--radius-control)] border border-border bg-secondary/40 p-3">
                  <div className="flex items-center justify-between text-xs text-foreground">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-primary)]" />
                      {stageInfo.label}
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {stageInfo.percent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-[var(--brand-primary)] transition-all duration-300"
                      style={{ width: `${stageInfo.percent}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearSelectedFile}
                  disabled={uploadMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={uploadMutation.isPending}>
                  {uploadMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UploadCloud className="h-4 w-4" />
                  )}
                  Save to Resume Vault
                </Button>
              </div>
            </form>
          )}

          {uploadError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      </section>

      {/* Search, Filter & Sort Toolbar */}
      <section className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.65}
          />
          <Input
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Search by title, filename, or notes…"
            className="pl-9"
            aria-label="Search resumes"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={formatFilter}
            onValueChange={(value) => {
              setFormatFilter(value as 'all' | 'PDF' | 'DOCX')
              setPage(1)
            }}
          >
            <SelectTrigger className="w-[140px]" aria-label="Filter by format">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Formats</SelectItem>
              <SelectItem value="PDF">PDF Only</SelectItem>
              <SelectItem value="DOCX">DOCX Only</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(value) => setSortBy(value as 'newest' | 'title' | 'version' | 'size')}
          >
            <SelectTrigger className="w-[160px]" aria-label="Sort resumes">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Default &amp; Newest</SelectItem>
              <SelectItem value="title">Title (A–Z)</SelectItem>
              <SelectItem value="version">Highest Version</SelectItem>
              <SelectItem value="size">Largest File</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              <FilterX className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </section>

      {/* Content Area */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-24 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Unable to load Resume Library
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : 'An unexpected error occurred.'}
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No resumes saved yet"
          description="Upload your first PDF or DOCX resume above to keep tailored versions organized and ready to attach to job applications."
          action={
            <Button type="button" size="sm" onClick={() => fileInputRef.current?.click()}>
              <UploadCloud className="h-4 w-4" />
              Upload First Resume
            </Button>
          }
        />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching resumes"
          description="Try clearing your search filter or changing the file format selector."
          action={
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              Reset Filters
            </Button>
          }
        />
      ) : (
        <section className="space-y-4">
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-xs)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[11px] font-mono uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="py-3 px-4 font-medium">Document</th>
                  <th className="py-3 px-4 font-medium">Format &amp; Version</th>
                  <th className="py-3 px-4 font-medium">Size &amp; Uploaded</th>
                  <th className="py-3 px-4 font-medium">Linked Applications</th>
                  <th className="py-3 px-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-sm">
                {paginated.map(({ resume, linkedApplications }) => (
                  <tr key={resume.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="py-4 px-4 align-top max-w-xs">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/50">
                          {resume.format === 'PDF' ? (
                            <FileText className="h-4 w-4 text-[var(--brand-primary)]" />
                          ) : (
                            <FileSpreadsheet className="h-4 w-4 text-[var(--brand-teal)]" />
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-foreground">{resume.title}</span>
                            {resume.isDefault && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-amber)]/30 bg-[var(--brand-amber-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-foreground">
                                <Star className="h-3 w-3 fill-current text-[var(--brand-amber)]" />
                                Default
                              </span>
                            )}
                          </div>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {resume.fileName}
                          </p>
                          {resume.description && (
                            <p className="line-clamp-2 text-xs text-muted-foreground">
                              {resume.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 align-top">
                      <div className="flex flex-col gap-1">
                        <span className="w-fit rounded border border-border bg-secondary/60 px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                          {resume.format}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          Version {resume.version}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4 align-top">
                      <div className="flex flex-col gap-1 font-mono text-xs tabular-nums">
                        <span className="text-foreground">
                          {formatResumeBytes(resume.fileSize)}
                        </span>
                        <span className="text-muted-foreground">
                          {formatShortDate(resume.createdAt)}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4 align-top max-w-xs">
                      {linkedApplications.length === 0 ? (
                        <span className="text-xs text-muted-foreground">Not linked yet</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {linkedApplications.slice(0, 3).map((app) => (
                            <Link
                              key={app.id}
                              to={`/applications/${app.id}`}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/50 px-2 py-1 text-xs text-foreground hover:border-[var(--brand-primary)]/40 hover:text-[var(--brand-primary)] transition-colors"
                            >
                              <span className="truncate max-w-[150px] font-medium">
                                {app.companyName}
                              </span>
                              <span className="text-muted-foreground">· {app.jobTitle}</span>
                            </Link>
                          ))}
                          {linkedApplications.length > 3 && (
                            <span className="inline-flex items-center rounded-md border border-border px-2 py-1 font-mono text-[11px] text-muted-foreground">
                              +{linkedApplications.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 align-top text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {resume.format === 'PDF' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handlePreview(resume)}
                            title="Secure PDF preview"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Preview
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleDownload(resume)}
                          disabled={downloadingId === resume.id}
                          title="Generate temporary signed download"
                        >
                          {downloadingId === resume.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Download
                        </Button>
                        {!resume.isDefault && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleSetDefault(resume)}
                            disabled={setDefaultMutation.isPending}
                            title="Set as default resume"
                          >
                            <Star className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingResume(resume)}
                          aria-label={`Rename or edit ${resume.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => setDeletingTarget({ resume, linkedApplications })}
                          aria-label={`Delete ${resume.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 gap-3.5 lg:hidden">
            {paginated.map(({ resume, linkedApplications }) => (
              <article
                key={resume.id}
                className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)] space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">{resume.title}</span>
                      {resume.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-amber)]/30 bg-[var(--brand-amber-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-foreground">
                          <Star className="h-3 w-3 fill-current text-[var(--brand-amber)]" />
                          Default
                        </span>
                      )}
                    </div>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      {resume.fileName}
                    </p>
                  </div>
                  <span className="shrink-0 rounded border border-border bg-secondary/60 px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                    {resume.format} · v{resume.version}
                  </span>
                </div>

                {resume.description && (
                  <p className="text-xs text-muted-foreground">{resume.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs tabular-nums text-muted-foreground">
                  <span>{formatResumeBytes(resume.fileSize)}</span>
                  <span>Uploaded {formatShortDate(resume.createdAt)}</span>
                  <span>{linkedApplications.length} linked app(s)</span>
                </div>

                {linkedApplications.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {linkedApplications.map((app) => (
                      <Link
                        key={app.id}
                        to={`/applications/${app.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/40 px-2 py-1 text-xs text-foreground"
                      >
                        {app.companyName} · {app.jobTitle}
                      </Link>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/70">
                  {resume.format === 'PDF' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handlePreview(resume)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDownload(resume)}
                    disabled={downloadingId === resume.id}
                  >
                    {downloadingId === resume.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Download
                  </Button>
                  {!resume.isDefault && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSetDefault(resume)}
                      disabled={setDefaultMutation.isPending}
                    >
                      <Star className="h-3.5 w-3.5" />
                      Set Default
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingResume(resume)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Rename
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => setDeletingTarget({ resume, linkedApplications })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <p className="font-mono text-xs tabular-nums text-muted-foreground">
                Showing page {safePage} of {totalPages} ({filteredAndSorted.length} resumes)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Rename / Metadata Dialog */}
      <ResumeEditDialog
        open={Boolean(editingResume)}
        onOpenChange={(open) => {
          if (!open) setEditingResume(null)
        }}
        resume={editingResume}
        onSuccess={(updated) => {
          setFeedback({
            type: 'success',
            text: `Saved changes to "${updated.title}" (v${updated.version}).`,
          })
        }}
      />

      {/* Preview Dialog */}
      <ResumePreviewDialog
        open={Boolean(previewTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewTarget(null)
            setPreviewUrl(null)
            setPreviewError(null)
          }
        }}
        resume={previewTarget}
        signedUrl={previewUrl}
        isLoadingUrl={previewLoading}
        errorMessage={previewError}
        isDownloading={Boolean(previewTarget && downloadingId === previewTarget.id)}
        onDownload={(target) => void handleDownload(target)}
      />

      {/* Delete Confirmation */}
      <ConfirmDeleteDialog
        open={Boolean(deletingTarget)}
        onOpenChange={(open) => {
          if (!open) setDeletingTarget(null)
        }}
        title="Delete Resume"
        description={
          deletingTarget
            ? deletingTarget.linkedApplications.length > 0
              ? `Delete "${deletingTarget.resume.title}" (v${deletingTarget.resume.version})? It will unlink from ${deletingTarget.linkedApplications.length} application(s) and permanently remove the stored file from private Storage.`
              : `Delete "${deletingTarget.resume.title}" (v${deletingTarget.resume.version})? This permanently removes both the resume record and the stored file from private Storage.`
            : ''
        }
        isPending={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
