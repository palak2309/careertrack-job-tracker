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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCompaniesList } from '@/hooks/useCompanies'
import { useCreateRecruiter, useUpdateRecruiter } from '@/hooks/useRecruiters'
import type { RecruiterContact } from '@/types'

const recruiterSchema = z.object({
  name: z.string().trim().min(1, 'Contact name is required').max(120),
  companyId: z.string().nullable().optional(),
  designation: z.string().trim().max(120).optional(),
  email: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'Enter a valid email address',
    }),
  phone: z.string().trim().max(40).optional(),
  linkedinUrl: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^https?:\/\/.+/.test(val), {
      message: 'Enter a valid URL starting with http:// or https://',
    }),
  lastContactedAt: z.string().optional(),
  notes: z.string().trim().max(2000).optional(),
})

interface RecruiterFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contact?: RecruiterContact | null
  onSuccess?: (contact: RecruiterContact, mode: 'create' | 'edit') => void
}

function RecruiterFormInner({
  contact,
  onClose,
  onSuccess,
}: {
  contact?: RecruiterContact | null
  onClose: () => void
  onSuccess?: (contact: RecruiterContact, mode: 'create' | 'edit') => void
}) {
  const { data: companies = [] } = useCompaniesList()
  const createMutation = useCreateRecruiter()
  const updateMutation = useUpdateRecruiter()
  const isPending = createMutation.isPending || updateMutation.isPending

  const [name, setName] = useState(contact?.name ?? '')
  const [companyId, setCompanyId] = useState<string>(contact?.companyId ?? 'none')
  const [designation, setDesignation] = useState(contact?.designation ?? '')
  const [email, setEmail] = useState(contact?.email ?? '')
  const [phone, setPhone] = useState(contact?.phone ?? '')
  const [linkedinUrl, setLinkedinUrl] = useState(contact?.linkedinUrl ?? '')
  const [lastContactedAt, setLastContactedAt] = useState(
    contact?.lastContactedAt ? contact.lastContactedAt.slice(0, 10) : ''
  )
  const [notes, setNotes] = useState(contact?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isPending) return

    const parsed = recruiterSchema.safeParse({
      name,
      companyId: companyId === 'none' ? null : companyId,
      designation,
      email,
      phone,
      linkedinUrl,
      lastContactedAt,
      notes,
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
      const saved = contact
        ? await updateMutation.mutateAsync({ id: contact.id, input: parsed.data })
        : await createMutation.mutateAsync(parsed.data)
      onClose()
      onSuccess?.(saved, contact ? 'edit' : 'create')
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to save recruiter contact.',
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
          <Label htmlFor="recruiter-name">Full name *</Label>
          <Input
            id="recruiter-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Priya Sharma"
            disabled={isPending}
          />
          {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Company</Label>
          <Select value={companyId} onValueChange={setCompanyId} disabled={isPending}>
            <SelectTrigger>
              <SelectValue placeholder="No company linked" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No company linked</SelectItem>
              {companies.map(({ company }) => (
                <SelectItem key={company.id} value={company.id}>
                  {company.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="recruiter-designation">Designation / Role</Label>
          <Input
            id="recruiter-designation"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="e.g. Technical Recruiter"
            disabled={isPending}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="recruiter-last-contact">Last contact date</Label>
          <Input
            id="recruiter-last-contact"
            type="date"
            value={lastContactedAt}
            onChange={(e) => setLastContactedAt(e.target.value)}
            disabled={isPending}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="recruiter-email">Email</Label>
          <Input
            id="recruiter-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="recruiter@company.com"
            disabled={isPending}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="recruiter-phone">Phone</Label>
          <Input
            id="recruiter-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98..."
            disabled={isPending}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="recruiter-linkedin">LinkedIn profile URL</Label>
        <Input
          id="recruiter-linkedin"
          type="url"
          value={linkedinUrl}
          onChange={(e) => setLinkedinUrl(e.target.value)}
          placeholder="https://linkedin.com/in/..."
          disabled={isPending}
        />
        {errors.linkedinUrl && <p className="text-xs text-destructive">{errors.linkedinUrl}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="recruiter-notes">Conversation notes</Label>
        <Textarea
          id="recruiter-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Outreach summary, preferred follow-up cadence, or call notes..."
          disabled={isPending}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {contact ? 'Save Changes' : 'Add Contact'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function RecruiterFormDialog({
  open,
  onOpenChange,
  contact,
  onSuccess,
}: RecruiterFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{contact ? 'Edit Recruiter Contact' : 'Add Recruiter Contact'}</DialogTitle>
          <DialogDescription>
            {contact
              ? `Update details for ${contact.name}.`
              : 'Save recruiter details and associate them with companies and roles.'}
          </DialogDescription>
        </DialogHeader>
        <RecruiterFormInner
          key={open ? (contact?.id ?? 'new') : 'closed'}
          contact={contact}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
