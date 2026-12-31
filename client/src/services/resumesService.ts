import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type {
  ApplicationStatus,
  ResumeLinkedApplication,
  ResumeRecord,
  ResumeWithApplications,
} from '@/types'
import {
  assertOwnedStoragePath,
  buildUserStoragePath,
  deriveDefaultTitleFromFilename,
  DOCX_MIME_TYPE,
  formatResumeBytes,
  MAX_RESUME_FILE_SIZE_BYTES,
  PDF_MIME_TYPE,
  RESUME_BUCKET,
  validateResumeFile,
  type ValidatedResumeFile,
} from '@/utils/resumeValidation'
import { fromDbResumeRow, type DbResumeRow } from '@/utils/schemaAdapters'

export {
  assertOwnedStoragePath,
  buildUserStoragePath,
  deriveDefaultTitleFromFilename,
  DOCX_MIME_TYPE,
  formatResumeBytes,
  MAX_RESUME_FILE_SIZE_BYTES,
  PDF_MIME_TYPE,
  RESUME_BUCKET,
  validateResumeFile,
  type ValidatedResumeFile,
}

const RESUME_SELECT =
  'id, user_id, title, file_name, storage_path, file_size, mime_type, description, version, is_default, created_at, updated_at'

export type ResumeUploadStage = 'idle' | 'validating' | 'uploading' | 'saving' | 'complete'

export interface UploadResumeInput {
  file: File
  title: string
  description?: string
  version: number
  isDefault: boolean
}

export interface UpdateResumeMetadataInput {
  title: string
  description?: string
  version: number
  isDefault: boolean
}

export interface SignedResumeAccess {
  signedUrl: string
  expiresInSeconds: number
}

interface DbLinkedApplicationRow {
  id: string
  company_name: string
  job_title: string
  status: ApplicationStatus
  resume_id: string | null
  company?: { name: string } | { name: string }[] | null
}

function unwrapCompanyName(rel: DbLinkedApplicationRow['company'], fallback: string): string {
  if (!rel) return fallback
  const item = Array.isArray(rel) ? rel[0] : rel
  return item?.name || fallback
}

async function clearExistingDefault(verifiedUserId: string, exceptId?: string): Promise<void> {
  let query = supabase
    .from('resumes')
    .update({ is_default: false })
    .eq('user_id', verifiedUserId)
    .eq('is_default', true)

  if (exceptId) {
    query = query.neq('id', exceptId)
  }

  const { error } = await query
  if (error) {
    throw new Error(`Failed to clear previous default resume: ${error.message}`)
  }
}

export const resumesService = {
  async list(userId: string): Promise<ResumeWithApplications[]> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const [resumesRes, appsRes] = await Promise.all([
      supabase
        .from('resumes')
        .select(RESUME_SELECT)
        .eq('user_id', verifiedUserId)
        .order('is_default', { ascending: false })
        .order('updated_at', { ascending: false }),
      supabase
        .from('job_applications')
        .select('id, company_name, job_title, status, resume_id, company:companies(name)')
        .eq('user_id', verifiedUserId)
        .not('resume_id', 'is', null)
        .order('created_at', { ascending: false }),
    ])

    if (resumesRes.error) {
      throw new Error(`Failed to load resumes: ${resumesRes.error.message}`)
    }
    if (appsRes.error) {
      throw new Error(`Failed to load linked applications: ${appsRes.error.message}`)
    }

    const appsByResumeId = new Map<string, ResumeLinkedApplication[]>()
    for (const row of (appsRes.data ?? []) as DbLinkedApplicationRow[]) {
      if (!row.resume_id) continue
      const list = appsByResumeId.get(row.resume_id) ?? []
      list.push({
        id: row.id,
        companyName: unwrapCompanyName(row.company, row.company_name),
        jobTitle: row.job_title,
        status: row.status,
      })
      appsByResumeId.set(row.resume_id, list)
    }

    return ((resumesRes.data ?? []) as DbResumeRow[]).map((row) => {
      const resume = fromDbResumeRow(row)
      return {
        resume,
        linkedApplications: appsByResumeId.get(resume.id) ?? [],
      }
    })
  },

  async upload(
    userId: string,
    input: UploadResumeInput,
    onStageChange?: (stage: ResumeUploadStage) => void
  ): Promise<ResumeRecord> {
    onStageChange?.('validating')
    const validated = validateResumeFile(input.file)
    const trimmedTitle = input.title.trim()
    if (!trimmedTitle) {
      throw new Error('Resume title is required.')
    }

    const version = Number.isInteger(input.version) && input.version > 0 ? input.version : 1
    const verifiedUserId = await requireVerifiedUserId(userId)
    const storagePath = buildUserStoragePath(
      verifiedUserId,
      validated.file.name,
      validated.extension
    )
    assertOwnedStoragePath(storagePath, verifiedUserId)

    onStageChange?.('uploading')
    const { error: uploadError } = await supabase.storage
      .from(RESUME_BUCKET)
      .upload(storagePath, validated.file, {
        contentType: validated.mimeType,
        upsert: false,
      })

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`)
    }

    onStageChange?.('saving')
    const { data: insertedRow, error: insertError } = await supabase
      .from('resumes')
      .insert({
        user_id: verifiedUserId,
        title: trimmedTitle,
        file_name: validated.file.name,
        storage_path: storagePath,
        file_size: validated.file.size,
        mime_type: validated.mimeType,
        description: input.description?.trim() || null,
        version,
        is_default: false,
      })
      .select(RESUME_SELECT)
      .single()

    if (insertError || !insertedRow) {
      // Partial-upload cleanup: never leave an orphaned Storage object if DB insert fails
      try {
        await supabase.storage.from(RESUME_BUCKET).remove([storagePath])
      } catch {
        // Primary error below still surfaces clearly to the user
      }
      throw new Error(insertError?.message || 'Unable to register resume metadata in database.')
    }

    let finalRecord = fromDbResumeRow(insertedRow as DbResumeRow)

    if (input.isDefault) {
      finalRecord = await this.setDefault(verifiedUserId, finalRecord.id)
    }

    onStageChange?.('complete')
    return finalRecord
  },

  async updateMetadata(
    userId: string,
    resumeId: string,
    input: UpdateResumeMetadataInput
  ): Promise<ResumeRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const trimmedTitle = input.title.trim()
    if (!trimmedTitle) {
      throw new Error('Resume title is required.')
    }

    const version = Number.isInteger(input.version) && input.version > 0 ? input.version : 1

    if (input.isDefault) {
      await clearExistingDefault(verifiedUserId, resumeId)
    }

    const { data, error } = await supabase
      .from('resumes')
      .update({
        title: trimmedTitle,
        description: input.description?.trim() || null,
        version,
        is_default: input.isDefault,
      })
      .eq('id', resumeId)
      .eq('user_id', verifiedUserId)
      .select(RESUME_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update resume details.')
    }

    return fromDbResumeRow(data as DbResumeRow)
  },

  async setDefault(userId: string, resumeId: string): Promise<ResumeRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data: existing, error: fetchError } = await supabase
      .from('resumes')
      .select(RESUME_SELECT)
      .eq('id', resumeId)
      .eq('user_id', verifiedUserId)
      .single()

    if (fetchError || !existing) {
      throw new Error(fetchError?.message || 'Resume record not found.')
    }

    if (existing.is_default) {
      return fromDbResumeRow(existing as DbResumeRow)
    }

    await clearExistingDefault(verifiedUserId, resumeId)

    const { data, error } = await supabase
      .from('resumes')
      .update({ is_default: true })
      .eq('id', resumeId)
      .eq('user_id', verifiedUserId)
      .select(RESUME_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to set default resume.')
    }

    return fromDbResumeRow(data as DbResumeRow)
  },

  async getSignedAccessUrl(
    userId: string,
    resume: Pick<ResumeRecord, 'id' | 'storagePath' | 'fileName'>,
    mode: 'preview' | 'download'
  ): Promise<SignedResumeAccess> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    assertOwnedStoragePath(resume.storagePath, verifiedUserId)

    const expiresInSeconds = mode === 'preview' ? 300 : 120
    const options = mode === 'download' ? { download: resume.fileName } : undefined

    const { data, error } = await supabase.storage
      .from(RESUME_BUCKET)
      .createSignedUrl(resume.storagePath, expiresInSeconds, options)

    if (error || !data?.signedUrl) {
      throw new Error(error?.message || 'Unable to generate temporary secure link.')
    }

    return {
      signedUrl: data.signedUrl,
      expiresInSeconds,
    }
  },

  async remove(userId: string, resumeId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const { data: record, error: lookupError } = await supabase
      .from('resumes')
      .select('id, storage_path')
      .eq('id', resumeId)
      .eq('user_id', verifiedUserId)
      .single()

    if (lookupError || !record) {
      throw new Error(lookupError?.message || 'Resume not found or access denied.')
    }

    assertOwnedStoragePath(record.storage_path, verifiedUserId)

    const { error: deleteError } = await supabase
      .from('resumes')
      .delete()
      .eq('id', resumeId)
      .eq('user_id', verifiedUserId)

    if (deleteError) {
      throw new Error(`Failed to delete resume record: ${deleteError.message}`)
    }

    const { error: storageError } = await supabase.storage
      .from(RESUME_BUCKET)
      .remove([record.storage_path])

    if (storageError) {
      throw new Error(
        `Resume record deleted, but private storage cleanup reported an error: ${storageError.message}`
      )
    }
  },
}
