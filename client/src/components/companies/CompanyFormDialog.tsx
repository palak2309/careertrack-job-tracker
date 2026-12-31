import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateCompany, useUpdateCompany } from '@/hooks/useCompanies'
import type { CompanyRecord } from '@/types'

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || /^https?:\/\/.+/.test(val), {
    message: 'Enter a valid URL starting with http:// or https://',
  })

const companySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(120),
  website: optionalUrl,
  industry: z.string().trim().max(100).optional(),
  location: z.string().trim().max(120).optional(),
  linkedinUrl: optionalUrl,
  description: z.string().trim().max(2000).optional(),
})

interface CompanyFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  company?: CompanyRecord | null
  onSuccess?: (company: CompanyRecord, mode: 'create' | 'edit') => void
}

function CompanyFormInner({
  company,
  onClose,
  onSuccess,
}: {
  company?: CompanyRecord | null
  onClose: () => void
  onSuccess?: (company: CompanyRecord, mode: 'create' | 'edit') => void
}) {
  const createMutation = useCreateCompany()
  const updateMutation = useUpdateCompany()
  const isPending = createMutation.isPending || updateMutation.isPending

  const [name, setName] = useState(company?.name ?? '')
  const [website, setWebsite] = useState(company?.website ?? '')
  const [industry, setIndustry] = useState(company?.industry ?? '')
  const [location, setLocation] = useState(company?.location ?? '')
  const [linkedinUrl, setLinkedinUrl] = useState(company?.linkedinUrl ?? '')
  const [description, setDescription] = useState(company?.description ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isPending) return

    const parsed = companySchema.safeParse({
      name,
      website,
      industry,
      location,
      linkedinUrl,
      description,
    })

    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        if (!next[key]) next[key] = issue.message
      }
      setErrors(next)
      return
    }

    setErrors({})
    try {
      const saved = company
        ? await updateMutation.mutateAsync({ id: company.id, input: parsed.data })
        : await createMutation.mutateAsync(parsed.data)
      onClose()
      onSuccess?.(saved, company ? 'edit' : 'create')
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to save company.',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errors.form && (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {errors.form}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="company-name">Company name *</Label>
          <Input
            id="company-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Figma"
            disabled={isPending}
          />
          {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="company-industry">Industry</Label>
          <Input
            id="company-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g. Design Software"
            disabled={isPending}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="company-location">Headquarters / Location</Label>
          <Input
            id="company-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. San Francisco, CA"
            disabled={isPending}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="company-website">Website URL</Label>
          <Input
            id="company-website"
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://figma.com"
            disabled={isPending}
          />
          {errors.website && <p className="text-xs text-destructive">{errors.website}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="company-linkedin">Company LinkedIn URL</Label>
        <Input
          id="company-linkedin"
          type="url"
          value={linkedinUrl}
          onChange={(e) => setLinkedinUrl(e.target.value)}
          placeholder="https://linkedin.com/company/figma"
          disabled={isPending}
        />
        {errors.linkedinUrl && <p className="text-xs text-destructive">{errors.linkedinUrl}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="company-description">Overview &amp; Engineering Culture Notes</Label>
        <Textarea
          id="company-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Product focus, team size, hiring bar, or notes..."
          disabled={isPending}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {company ? 'Save Changes' : 'Add Company'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CompanyFormDialog({
  open,
  onOpenChange,
  company,
  onSuccess,
}: CompanyFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{company ? 'Edit Company' : 'Add Company'}</DialogTitle>
          <DialogDescription>
            {company
              ? `Update directory details for ${company.name}.`
              : 'Create a company profile to link job applications, contacts, and research notes.'}
          </DialogDescription>
        </DialogHeader>
        <CompanyFormInner
          key={open ? (company?.id ?? 'new') : 'closed'}
          company={company}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
