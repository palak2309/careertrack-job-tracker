import { useState } from 'react'
import { AlertCircle, CheckCircle2, Info, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { LinkedInImportPreview, LinkedInOAuthStatus } from '@/types/careerProfile'
import { formatDateTime } from '@/utils/formatters'

interface LinkedInImportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  status?: LinkedInOAuthStatus
  preview: LinkedInImportPreview | null
  currentFullName: string
  currentAvatarUrl?: string
  onApproveImport: (selection: { applyName: boolean; applyPicture: boolean }) => void
}

function LinkedInPreviewInner({
  preview,
  currentFullName,
  currentAvatarUrl,
  onApprove,
  onClose,
}: {
  preview: LinkedInImportPreview
  currentFullName: string
  currentAvatarUrl?: string
  onApprove: (selection: { applyName: boolean; applyPicture: boolean }) => void
  onClose: () => void
}) {
  const hasReturnedName = Boolean(preview.claims.name?.trim())
  const hasReturnedPicture = Boolean(preview.claims.pictureUrl?.trim())

  const [applyName, setApplyName] = useState(
    hasReturnedName && (!currentFullName.trim() || currentFullName.trim() === preview.claims.name)
  )
  const [applyPicture, setApplyPicture] = useState(
    hasReturnedPicture && !currentAvatarUrl?.trim()
  )

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-control)] border border-border bg-secondary/40 p-3.5 text-xs space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <ShieldCheck className="h-4 w-4 text-[var(--brand-teal)]" />
            Source: {preview.source}
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            {formatDateTime(preview.importedAt)}
          </span>
        </div>
        <p className="text-muted-foreground">
          Granted OIDC scopes:{' '}
          <span className="font-mono text-foreground">{preview.scopesGranted.join(', ')}</span>.
          One-time profile import only (no background sync or stored OAuth tokens).
        </p>
      </div>

      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Permitted Fields Returned — Approve Before Saving
        </h3>

        <label className="flex items-start gap-3 rounded-[var(--radius-control)] border border-border bg-card p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={applyName}
            disabled={!hasReturnedName}
            onChange={(e) => setApplyName(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
          />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-medium text-foreground">Full Name</p>
            <p className="mt-0.5 text-muted-foreground">
              LinkedIn returned:{' '}
              <span className="font-medium text-foreground">
                {preview.claims.name || 'Not returned'}
              </span>
            </p>
            {currentFullName.trim() &&
              preview.claims.name &&
              currentFullName.trim() !== preview.claims.name && (
                <p className="mt-1 text-[11px] text-[var(--brand-amber)]">
                  Existing value &ldquo;{currentFullName}&rdquo; will be replaced only if checked.
                </p>
              )}
          </div>
        </label>

        <label className="flex items-start gap-3 rounded-[var(--radius-control)] border border-border bg-card p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={applyPicture}
            disabled={!hasReturnedPicture}
            onChange={(e) => setApplyPicture(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
          />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-medium text-foreground">Profile Photograph</p>
            <p className="mt-0.5 truncate text-muted-foreground">
              {preview.claims.pictureUrl || 'No profile photo URL returned'}
            </p>
            {currentAvatarUrl?.trim() && preview.claims.pictureUrl && (
              <p className="mt-1 text-[11px] text-[var(--brand-amber)]">
                An existing photo URL is already saved; check to replace it.
              </p>
            )}
          </div>
        </label>

        {preview.claims.email && (
          <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-border/70 bg-background/60 px-3 py-2 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-teal)] shrink-0" />
            <span>
              LinkedIn email claim ({preview.claims.email}) verified:{' '}
              {preview.claims.emailVerified ? 'Yes' : 'No'}. Your CareerTrack login email remains
              unchanged.
            </span>
          </div>
        )}
      </div>

      <div className="rounded-[var(--radius-control)] border border-border bg-secondary/30 p-3.5 text-xs space-y-1.5">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Info className="h-4 w-4 text-muted-foreground shrink-0" />
          Fields Requiring Manual Completion
        </div>
        <p className="text-muted-foreground leading-relaxed">
          LinkedIn&apos;s OpenID Connect scopes (<span className="font-mono">openid profile email</span>) do
          not grant API access to your headline, public profile URL, work experience, education,
          skills, or certifications. Complete those sections directly in your Career Profile.
        </p>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() => onApprove({ applyName, applyPicture })}
          disabled={!applyName && !applyPicture}
        >
          Apply Approved Fields
        </Button>
      </DialogFooter>
    </div>
  )
}

export function LinkedInImportModal({
  open,
  onOpenChange,
  status,
  preview,
  currentFullName,
  currentAvatarUrl,
  onApproveImport,
}: LinkedInImportModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {preview ? 'Review LinkedIn Import' : 'LinkedIn OpenID Connect Setup'}
          </DialogTitle>
          <DialogDescription>
            {preview
              ? 'Approve which permitted OIDC claims should be applied to your Career Profile.'
              : 'Configure official LinkedIn OpenID Connect credentials on the backend server.'}
          </DialogDescription>
        </DialogHeader>

        {preview ? (
          <LinkedInPreviewInner
            key={preview.importedAt}
            preview={preview}
            currentFullName={currentFullName}
            currentAvatarUrl={currentAvatarUrl}
            onApprove={(sel) => {
              onApproveImport(sel)
              onOpenChange(false)
            }}
            onClose={() => onOpenChange(false)}
          />
        ) : (
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--brand-amber)]/30 bg-[var(--brand-amber-soft)] p-3.5 text-foreground">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[var(--brand-amber)]" />
              <div className="space-y-1">
                <p className="font-semibold">LinkedIn OAuth is not configured yet</p>
                <p className="text-muted-foreground leading-relaxed">
                  Missing server environment variables:{' '}
                  <span className="font-mono text-foreground">
                    {status?.missingEnvVars.length
                      ? status.missingEnvVars.join(', ')
                      : 'LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_REDIRECT_URI'}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-[var(--radius-control)] border border-border bg-secondary/30 p-3.5 text-muted-foreground leading-relaxed">
              <p className="font-medium text-foreground">Setup steps (Sign In with LinkedIn OIDC):</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Create an app in the LinkedIn Developer Portal.</li>
                <li>
                  Enable the <strong className="text-foreground">Sign In with LinkedIn using OpenID Connect</strong> product
                  (<span className="font-mono">openid</span>, <span className="font-mono">profile</span>,{' '}
                  <span className="font-mono">email</span>).
                </li>
                <li>
                  Add authorized redirect URL:{' '}
                  <span className="font-mono text-foreground">
                    http://localhost:5000/api/auth/linkedin/callback
                  </span>
                </li>
                <li>
                  Add <span className="font-mono text-foreground">LINKEDIN_CLIENT_ID</span>,{' '}
                  <span className="font-mono text-foreground">LINKEDIN_CLIENT_SECRET</span>, and{' '}
                  <span className="font-mono text-foreground">LINKEDIN_REDIRECT_URI</span> to{' '}
                  <span className="font-mono">server/.env</span> and restart the server.
                </li>
              </ol>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
