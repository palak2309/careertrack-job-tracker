import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  ExternalLink,
  Link2,
  MapPin,
  Pencil,
  RefreshCw,
  Trash2,
  Unlink,
  Users,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CompanyFormDialog } from '@/components/companies/CompanyFormDialog'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { EntityNotesPanel } from '@/components/notes/EntityNotesPanel'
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
  useCompanyDetail,
  useDeleteCompany,
  useLinkApplicationToCompany,
} from '@/hooks/useCompanies'
import { cn } from '@/utils/cn'
import { formatShortDate } from '@/utils/formatters'
import { STATUS_BADGE_STYLES } from '@/utils/statusStyles'

export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, isLoading, isError, error, refetch } = useCompanyDetail(id)
  const { data: allApplications = [] } = useApplicationsList()
  const linkMutation = useLinkApplicationToCompany()
  const deleteMutation = useDeleteCompany()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selectedLinkAppId, setSelectedLinkAppId] = useState('')

  const unlinkedApps = useMemo(
    () => allApplications.filter((a) => !a.companyId),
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
        <h2 className="mt-3 text-base font-semibold text-foreground">Unable to load company</h2>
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
        title="Company not found"
        description="This company may have been deleted or does not belong to your account."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/companies">Back to Companies</Link>
          </Button>
        }
      />
    )
  }

  const { company, applications, contacts, stats } = data

  const handleLinkApp = async () => {
    if (!selectedLinkAppId || linkMutation.isPending) return
    await linkMutation.mutateAsync({
      companyId: company.id,
      applicationId: selectedLinkAppId,
      ownerCompanyId: company.id,
    })
    setSelectedLinkAppId('')
  }

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/companies">
            <ArrowLeft className="h-4 w-4" />
            Back to Companies
          </Link>
        </Button>
      </div>

      {/* Header */}
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            {company.industry && (
              <p className="font-mono text-xs text-primary">{company.industry}</p>
            )}
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              {company.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
              {company.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  {company.location}
                </span>
              )}
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Website
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {company.linkedinUrl && (
                <a
                  href={company.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  LinkedIn
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            {company.description && (
              <p className="pt-1 text-sm leading-relaxed text-[var(--text-secondary)] max-w-3xl whitespace-pre-wrap">
                {company.description}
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

        {/* Company-level application stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 border-t border-border/75 pt-4">
          {[
            { label: 'Total Applications', val: stats.total },
            { label: 'Active Pipeline', val: stats.active },
            { label: 'Interview Stages', val: stats.interviews },
            { label: 'Offers', val: stats.offers },
            { label: 'Rejected', val: stats.rejected },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[var(--radius-control)] border border-border/70 bg-background/70 px-3 py-2.5"
            >
              <p className="text-[11px] text-muted-foreground">{stat.label}</p>
              <p className="mt-1 font-display text-xl font-medium tabular-nums text-foreground">
                {stat.val}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          {/* Related Job Applications */}
          <Card>
            <CardHeader className="border-b border-border/70 pb-4 space-y-3">
              <div>
                <CardTitle>Related Applications</CardTitle>
                <CardDescription>
                  Roles tracked under {company.name}
                </CardDescription>
              </div>
              {unlinkedApps.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={selectedLinkAppId} onValueChange={setSelectedLinkAppId}>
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
                    disabled={!selectedLinkAppId || linkMutation.isPending}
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
                  description="Link an existing application above or add one in Applications."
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
                        <p className="text-xs text-muted-foreground font-mono tabular-nums">
                          {app.workMode} · Applied {formatShortDate(app.applicationDate)}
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
                              companyId: null,
                              applicationId: app.id,
                              ownerCompanyId: company.id,
                            })
                          }
                          aria-label={`Unlink ${app.jobTitle}`}
                          title="Unlink from company"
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

          {/* Linked Contacts */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/70 pb-4">
              <div>
                <CardTitle>Company Contacts</CardTitle>
                <CardDescription>Recruiters and hiring contacts associated with {company.name}</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/recruiters">Manage</Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-5">
              {contacts.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No recruiters linked"
                  description="Associate contacts with this company from the Recruiters page."
                />
              ) : (
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <Link
                      key={contact.id}
                      to={`/recruiters/${contact.id}`}
                      className="flex items-center justify-between rounded-[var(--radius-control)] border border-border/80 bg-background/70 p-3 hover:bg-secondary/50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{contact.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {contact.designation || contact.email || 'Recruiter contact'}
                        </p>
                      </div>
                      <span className="text-xs text-primary font-medium">View</span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <EntityNotesPanel
            parentType="company"
            parentId={company.id}
            heading="Company Notes"
            description="Research insights, product notes, and interview preparation."
          />
        </div>
      </div>

      <CompanyFormDialog open={editOpen} onOpenChange={setEditOpen} company={company} />

      <ConfirmDeleteDialog
        open={deleteOpen}
        title="Delete company"
        description={`Delete "${company.name}"? Linked applications and contacts will remain with company reference cleared.`}
        isPending={deleteMutation.isPending}
        onOpenChange={setDeleteOpen}
        onConfirm={async () => {
          await deleteMutation.mutateAsync(company.id)
          navigate('/companies', { replace: true })
        }}
      />
    </div>
  )
}
