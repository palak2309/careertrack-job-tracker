export const RESUME_BUCKET = 'resumes'
export const MAX_RESUME_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB bucket limit
export const PDF_MIME_TYPE = 'application/pdf'
export const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export interface ValidatedResumeFile {
  file: File
  mimeType: typeof PDF_MIME_TYPE | typeof DOCX_MIME_TYPE
  extension: 'pdf' | 'docx'
}

export function formatResumeBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Validates file type (PDF or DOCX) and file size (1 byte to 10 MB)
 * matching the `public.resumes` CHECK constraints and `resumes` Storage bucket config.
 */
export function validateResumeFile(file: File): ValidatedResumeFile {
  if (!file) {
    throw new Error('Select a PDF or DOCX file to upload.')
  }

  if (file.size <= 0) {
    throw new Error('The selected file is empty (0 bytes) and cannot be uploaded.')
  }

  if (file.size > MAX_RESUME_FILE_SIZE_BYTES) {
    throw new Error(
      `File exceeds the 10 MB maximum limit (${formatResumeBytes(file.size)} selected).`
    )
  }

  const lowerName = file.name.toLowerCase()
  const mime = file.type.toLowerCase()

  if (lowerName.endsWith('.pdf') && (mime === PDF_MIME_TYPE || mime === '')) {
    return {
      file,
      mimeType: PDF_MIME_TYPE,
      extension: 'pdf',
    }
  }

  if (
    lowerName.endsWith('.docx') &&
    (mime === DOCX_MIME_TYPE || mime === '' || mime === 'application/octet-stream')
  ) {
    return {
      file,
      mimeType: DOCX_MIME_TYPE,
      extension: 'docx',
    }
  }

  throw new Error('Only PDF (.pdf) and Word (.docx) resume files are accepted.')
}

export function deriveDefaultTitleFromFilename(fileName: string): string {
  const withoutExt = fileName.replace(/\.(pdf|docx)$/i, '')
  const cleaned = withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  return (cleaned || 'Resume').slice(0, 120)
}

export function buildUserStoragePath(
  verifiedUserId: string,
  originalFileName: string,
  extension: 'pdf' | 'docx'
): string {
  const rawBase =
    originalFileName
      .split(/[\\/]/)
      .pop()
      ?.replace(/\.[^.]+$/, '') ?? 'resume'
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'resume'

  const uniqueSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)

  return `${verifiedUserId}/${Date.now()}-${uniqueSuffix}-${safeBase}.${extension}`
}

export function assertOwnedStoragePath(storagePath: string, verifiedUserId: string): void {
  if (
    !storagePath ||
    !storagePath.startsWith(`${verifiedUserId}/`) ||
    storagePath.includes('..')
  ) {
    throw new Error('Access denied: resume object path is outside your private folder.')
  }
}
