import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  ExternalLink,
  Link2,
  Mail,
  Pencil,
  Phone,
  RefreshCw,
  Trash2,
  Unlink,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { EntityNotesPanel } from '@/components/notes/EntityNotesPanel'
import { RecruiterFormDialog } from '@/components/recruiters/RecruiterFormDialog'
import { ConfirmDeleteDialog } from '@/components/workspace/ConfirmDeleteDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApplicationsList } from '@/hooks/useApplications'
import {
  useDeleteRecruiter,
  useLinkApplicationToRecruiter,
  useRecruiterDetail,
} from '@/hooks/useRecruiters'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'
import { STATUS_BADGE_STYLES } from '@/utils/statusStyles'

export function RecruiterDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, isLoading, isError, error, refetch } = useRecruiterDetail(id)
  const { data: allApplications = [] } = useApplicationsList()
  const linkMutation = useLinkApplicationToRecruiter()
  const deleteMutation = useDeleteRecruiter()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selectedAppId, setSelectedAppId] = useState('')

  const unlinkedApps = useMemo(
    () => allApplications.filter((a) => !a.recruiterId),
    [allApplications]
  )

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="h-80 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/10 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
        <h2 className="mt-3 text-base font-semibold text-foreground">Unable to load contact</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'Unexpected database error.'}
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    )
  }

  if (!data) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Recruiter contact not found"
        description="This contact may have been deleted or does not belong to your account."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/recruiters">Back to Recruiters</Link>
          </Button>
        }
      />
    )
  }

  const { contact, applications } = data

  const handleLinkApp = async () => {
    if (!selectedAppId || linkMutation.isPending) return
    await linkMutation.mutateAsync({
      contactId: contact.id,
      applicationId: selectedAppId,
      ownerContactId: contact.id,
    })
    setSelectedAppId('')
  }

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/recruiters">
            <ArrowLeft className="h-4 w-4" />
            Back to Recruiters
          </Link>
        </Button>
      </div>

      {/* Header */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            {contact.designation && (
              <p className="font-mono text-xs text-primary">{contact.designation}</p>
            )}
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              {contact.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
              {contact.companyId && contact.companyName && (
                <Link
                  to={`/companies/${contact.companyId}`}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  {contact.companyName}
                </Link>
              )}
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1 hover:text-foreground">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  {contact.email}
                </a>
              )}
              {contact.phone && (
                <a href={`tel:${contact.phone}`} className="inline-flex items-center gap-1 hover:text-foreground">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  {contact.phone}
                </a>
              )}
              {contact.linkedinUrl && (
                <a
                  href={contact.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  LinkedIn
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            {contact.lastContactedAt && (
              <p className="font-mono text-xs text-muted-foreground">
                Last contacted {formatShortDate(contact.lastContactedAt)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>

        {contact.notes && (
          <div className="border-t border-border/75 pt-4">
            <h2 className="text-xs font-medium text-muted-foreground mb-1">Conversation Summary</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
              {contact.notes}
            </p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader className="border-b border-border/70 pb-4 space-y-3">
              <div>
                <CardTitle>Associated Applications</CardTitle>
                <CardDescription>
                  Roles managed with {contact.name}
                </CardDescription>
              </div>
              {unlinkedApps.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={selectedAppId} onValueChange={setSelectedAppId}>
                    <SelectTrigger className="h-8 flex-1 text-xs" aria-label="Select application to link">
                      <SelectValue placeholder="Link an existing application..." />
                    </SelectTrigger>
                    <SelectContent>
                      {unlinkedApps.map((app) => (
                        <SelectItem key={app.id} value={app.id} className="text-xs">
                          {app.jobTitle} ({app.companyName})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    disabled={!selectedAppId || linkMutation.isPending}
                    onClick={() => void handleLinkApp()}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Link
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5">
              {applications.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No applications linked yet"
                  description="Link applications above to track which roles this recruiter oversees."
                />
              ) : (
                <div className="space-y-2.5">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3.5"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/applications/${app.id}`}
                          className="text-sm font-medium text-foreground hover:text-primary hover:underline truncate block"
                        >
                          {app.jobTitle}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {app.companyName} · Applied {formatShortDate(app.applicationDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                            STATUS_BADGE_STYLES[app.status]
                          )}
                        >
                          {app.status}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={() =>
                            void linkMutation.mutateAsync({
                              contactId: null,
                              applicationId: app.id,
                              ownerContactId: contact.id,
                            })
                          }
                          aria-label={`Unlink ${app.jobTitle}`}
                          title="Unlink contact"
                        >
                          <Unlink className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <EntityNotesPanel
            parentType="contact"
            parentId={contact.id}
            heading="Contact Notes"
            description="Call logs, follow-up reminders, and outreach notes."
          />
        </div>
      </div>

      <RecruiterFormDialog open={editOpen} onOpenChange={setEditOpen} contact={contact} />

      <ConfirmDeleteDialog
        open={deleteOpen}
        title="Delete recruiter contact"
        description={`Delete "${contact.name}"? Associated applications will keep their records with contact reference cleared.`}
        isPending={deleteMutation.isPending}
        onOpenChange={setDeleteOpen}
        onConfirm={async () => {
          await deleteMutation.mutateAsync(contact.id)
          navigate('/recruiters', { replace: true })
        }}
      />
    </div>
  )
}
