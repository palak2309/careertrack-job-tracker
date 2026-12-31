import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Loader2,
  Pencil,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { ConfirmDeleteDialog } from '@/components/workspace/ConfirmDeleteDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  useCreateNote,
  useDeleteNote,
  useNotesByParent,
  useUpdateNote,
} from '@/hooks/useNotes'
import type { NoteParentType, NoteRecord } from '@/types'
import { cn } from '@/utils/cn'
import { formatRelativeTime } from '@/utils/formatters'

interface EntityNotesPanelProps {
  parentType: NoteParentType
  parentId: string
  heading?: string
  description?: string
}

export function EntityNotesPanel({
  parentType,
  parentId,
  heading = 'Research & Notes',
  description = 'Pinned observations, preparation summaries, and follow-up details.',
}: EntityNotesPanelProps) {
  const { data: notes = [], isLoading, isError, error } = useNotesByParent(parentType, parentId)
  const createMutation = useCreateNote(parentType, parentId)
  const updateMutation = useUpdateNote(parentType, parentId)
  const deleteMutation = useDeleteNote(parentType, parentId)

  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'updatedAt' | 'createdAt'>('updatedAt')
  const [composerOpen, setComposerOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<NoteRecord | null>(null)
  const [deletingNote, setDeletingNote] = useState<NoteRecord | null>(null)

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isPinned, setIsPinned] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const isMutating = createMutation.isPending || updateMutation.isPending

  const openCreate = () => {
    setEditingNote(null)
    setTitle('')
    setContent('')
    setIsPinned(false)
    setFormError(null)
    setComposerOpen(true)
  }

  const openEdit = (note: NoteRecord) => {
    setEditingNote(note)
    setTitle(note.title)
    setContent(note.content)
    setIsPinned(note.isPinned)
    setFormError(null)
    setComposerOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (isMutating) return

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setFormError('Note title is required.')
      return
    }

    setFormError(null)
    try {
      if (editingNote) {
        await updateMutation.mutateAsync({
          id: editingNote.id,
          title: trimmedTitle,
          content,
          isPinned,
        })
      } else {
        await createMutation.mutateAsync({
          title: trimmedTitle,
          content,
          isPinned,
        })
      }
      setComposerOpen(false)
      setEditingNote(null)
      setTitle('')
      setContent('')
      setIsPinned(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save note.')
    }
  }

  const handleTogglePin = async (note: NoteRecord) => {
    await updateMutation.mutateAsync({
      id: note.id,
      title: note.title,
      content: note.content,
      isPinned: !note.isPinned,
    })
  }

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matching = q
      ? notes.filter(
          (n) =>
            n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
        )
      : notes

    return [...matching].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
      return b[sortBy].localeCompare(a[sortBy])
    })
  }, [notes, searchQuery, sortBy])

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border/70 pb-4">
        <div>
          <CardTitle>{heading}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          Add Note
        </Button>
      </CardHeader>

      <CardContent className="pt-5 sm:pt-5 space-y-4">
        {composerOpen && (
          <form
            onSubmit={handleSave}
            className="rounded-[var(--radius-control)] border border-border bg-secondary/45 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                {editingNote ? 'Edit note' : 'New note'}
              </p>
              <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-input"
                />
                Pin note
              </label>
            </div>

            {formError && (
              <p className="text-xs text-destructive" role="alert">
                {formError}
              </p>
            )}

            <div className="space-y-1">
              <Label htmlFor={`note-title-${parentId}`}>Title *</Label>
              <Input
                id={`note-title-${parentId}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. System design prep topics"
                disabled={isMutating}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor={`note-content-${parentId}`}>Content</Label>
              <Textarea
                id={`note-content-${parentId}`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Capture details, links, or questions..."
                disabled={isMutating}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setComposerOpen(false)}
                disabled={isMutating}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isMutating}>
                {isMutating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editingNote ? 'Save Note' : 'Create Note'}
              </Button>
            </div>
          </form>
        )}

        {notes.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.65}
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes"
                className="h-8 pl-8 text-xs"
                aria-label="Search notes"
              />
            </div>
            <Select
              value={sortBy}
              onValueChange={(v) => setSortBy(v as 'updatedAt' | 'createdAt')}
            >
              <SelectTrigger className="h-8 w-full sm:w-[146px] text-xs" aria-label="Sort notes">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updatedAt">Recently edited</SelectItem>
                <SelectItem value="createdAt">Recently created</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {isLoading ? (
          <div className="h-24 rounded-[var(--radius-control)] border border-border bg-secondary/40" />
        ) : isError ? (
          <div className="flex items-center gap-2 text-xs text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span>{error instanceof Error ? error.message : 'Unable to load notes.'}</span>
          </div>
        ) : filteredNotes.length === 0 ? (
          <EmptyState
            icon={StickyNote}
            title={notes.length === 0 ? 'No notes added yet' : 'No matching notes'}
            description={
              notes.length === 0
                ? 'Save research, questions, or conversation notes linked directly to this record.'
                : 'Try adjusting your search phrase.'
            }
          />
        ) : (
          <div className="space-y-2.5">
            {filteredNotes.map((note) => (
              <article
                key={note.id}
                className={cn(
                  'rounded-[var(--radius-control)] border p-3.5 space-y-1.5',
                  note.isPinned
                    ? 'border-primary/35 bg-accent/35'
                    : 'border-border/80 bg-background/70'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-medium text-foreground flex items-center gap-1.5">
                      {note.isPinned && (
                        <Pin className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Pinned" />
                      )}
                      <span className="truncate">{note.title}</span>
                    </h4>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => void handleTogglePin(note)}
                      aria-label={note.isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                      title={note.isPinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin
                        className={cn(
                          'h-3.5 w-3.5',
                          note.isPinned ? 'text-primary' : 'text-muted-foreground'
                        )}
                      />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(note)}
                      aria-label={`Edit ${note.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeletingNote(note)}
                      aria-label={`Delete ${note.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {note.content && (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                    {note.content}
                  </p>
                )}

                <p className="font-mono text-[10px] text-muted-foreground">
                  {sortBy === 'createdAt'
                    ? `Created ${formatRelativeTime(note.createdAt)}`
                    : `Updated ${formatRelativeTime(note.updatedAt)}`}
                </p>
              </article>
            ))}
          </div>
        )}
      </CardContent>

      <ConfirmDeleteDialog
        open={Boolean(deletingNote)}
        title="Delete note"
        description={`Remove "${deletingNote?.title}"? This action cannot be undone.`}
        isPending={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeletingNote(null)
        }}
        onConfirm={async () => {
          if (deletingNote) {
            await deleteMutation.mutateAsync(deletingNote.id)
          }
        }}
      />
    </Card>
  )
}
