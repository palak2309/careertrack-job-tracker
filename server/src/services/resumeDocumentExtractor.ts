import mammoth from 'mammoth'
import { extractText, getDocumentProxy } from 'unpdf'
import { env } from '../config/env.js'
import { AppError } from '../middleware/errorHandler.js'

export const MAX_RESUME_BYTES = 10 * 1024 * 1024 // 10 MB
export const PDF_MIME = 'application/pdf'
export const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export interface ExtractedResumeDocument {
  text: string
  format: 'PDF' | 'DOCX'
  pageCount: number | null
  characterCount: number
  wasTruncated: boolean
}

function hasPdfSignature(buffer: Buffer): boolean {
  if (buffer.length < 5) return false
  const headerSlice = buffer.subarray(0, Math.min(1024, buffer.length)).toString('latin1')
  return headerSlice.includes('%PDF-')
}

function hasZipSignature(buffer: Buffer): boolean {
  if (buffer.length < 4) return false
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06 || buffer[3] === 0x08)
  )
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export async function extractResumeTextFromBuffer(params: {
  buffer: Buffer
  mimeType: string
  fileName: string
  maxChars?: number
}): Promise<ExtractedResumeDocument> {
  const { buffer, mimeType, fileName } = params
  const maxChars = params.maxChars ?? env.AI_MAX_INPUT_CHARS

  if (!buffer || buffer.length === 0) {
    throw new AppError('The resume file is empty and cannot be analysed.', 422)
  }

  if (buffer.length > MAX_RESUME_BYTES) {
    throw new AppError('The resume file exceeds the 10 MB maximum limit.', 413)
  }

  const lowerName = fileName.toLowerCase()
  const isPdf = mimeType === PDF_MIME || lowerName.endsWith('.pdf')
  const isDocx = mimeType === DOCX_MIME || lowerName.endsWith('.docx')

  if (!isPdf && !isDocx) {
    throw new AppError('Unsupported file format. Only PDF and DOCX resumes are supported.', 415)
  }

  if (isPdf) {
    if (!hasPdfSignature(buffer)) {
      throw new AppError(
        'File signature verification failed: the uploaded file is not a valid PDF document.',
        422
      )
    }

    let pdfProxy: Awaited<ReturnType<typeof getDocumentProxy>> | null = null
    try {
      pdfProxy = await getDocumentProxy(new Uint8Array(buffer))
      const { totalPages, text } = await extractText(pdfProxy, { mergePages: true })
      const normalized = normalizeExtractedText(typeof text === 'string' ? text : '')
      const readableChars = normalized.replace(/[^a-zA-Z0-9]/g, '').length

      if (totalPages > 0 && readableChars < 50) {
        throw new AppError(
          'This PDF appears to be scanned or image-only. Text extraction is unavailable unless an OCR capability is explicitly configured. Please upload a text-based PDF or DOCX resume.',
          422
        )
      }

      if (normalized.length < 20) {
        throw new AppError('No readable resume text could be extracted from this PDF.', 422)
      }

      const wasTruncated = normalized.length > maxChars
      const bounded = wasTruncated ? normalized.slice(0, maxChars) : normalized

      return {
        text: bounded,
        format: 'PDF',
        pageCount: totalPages,
        characterCount: bounded.length,
        wasTruncated,
      }
    } catch (err) {
      if (err instanceof AppError) throw err
      throw new AppError(
        'Unable to read this PDF document. The file may be corrupted or password-protected.',
        422
      )
    } finally {
      if (pdfProxy) {
        try {
          await pdfProxy.loadingTask.destroy()
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  }

  // DOCX extraction
  if (!hasZipSignature(buffer)) {
    throw new AppError(
      'File signature verification failed: the uploaded file is not a valid DOCX document.',
      422
    )
  }

  try {
    const result = await mammoth.extractRawText({ buffer })
    const normalized = normalizeExtractedText(result.value ?? '')
    const readableChars = normalized.replace(/[^a-zA-Z0-9]/g, '').length

    if (readableChars < 20) {
      throw new AppError(
        'No readable resume text could be extracted from this DOCX document.',
        422
      )
    }

    const wasTruncated = normalized.length > maxChars
    const bounded = wasTruncated ? normalized.slice(0, maxChars) : normalized

    return {
      text: bounded,
      format: 'DOCX',
      pageCount: null,
      characterCount: bounded.length,
      wasTruncated,
    }
  } catch (err) {
    if (err instanceof AppError) throw err
    throw new AppError(
      'Unable to parse this DOCX document. The file may be corrupted or malformed.',
      422
    )
  }
}
