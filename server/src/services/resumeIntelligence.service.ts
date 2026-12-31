import { createUserSupabaseClient } from '../config/supabase.js'
import { AppError } from '../middleware/errorHandler.js'
import {
  checkAndConsumeAiRateLimit,
  GeminiResumeIntelligenceProvider,
  type ResumeIntelligenceProvider,
  type ResumeIntelligenceResult,
} from './aiProvider.js'
import { extractResumeTextFromBuffer } from './resumeDocumentExtractor.js'

export interface AnalyzeResumeResponse {
  resumeId: string
  resumeTitle: string
  fileName: string
  analyzedAt: string
  providerName: string
  modelName: string
  extractionMeta: {
    format: 'PDF' | 'DOCX'
    pageCount: number | null
    characterCount: number
    wasTruncated: boolean
  }
  result: ResumeIntelligenceResult
}

export async function analyzeUserResume(params: {
  accessToken: string
  userId: string
  resumeId: string
  consentGranted: boolean
  provider?: ResumeIntelligenceProvider
}): Promise<AnalyzeResumeResponse> {
  const { accessToken, userId, resumeId, consentGranted } = params
  const provider = params.provider ?? new GeminiResumeIntelligenceProvider()

  if (!consentGranted) {
    throw new AppError(
      'Explicit consent is required before sending resume content to an external AI provider.',
      400
    )
  }

  if (!provider.isConfigured()) {
    throw new AppError(
      'AI provider is not configured on the server. Set GEMINI_API_KEY in server/.env to enable Resume Intelligence.',
      503
    )
  }

  const userClient = createUserSupabaseClient(accessToken)

  const { data: resumeRow, error: lookupError } = await userClient
    .from('resumes')
    .select('id, user_id, title, file_name, storage_path, mime_type, file_size')
    .eq('id', resumeId)
    .eq('user_id', userId)
    .maybeSingle()

  if (lookupError) {
    throw new AppError(`Unable to verify resume record: ${lookupError.message}`, 500)
  }

  if (!resumeRow) {
    throw new AppError('Resume not found or access denied.', 404)
  }

  if (
    typeof resumeRow.storage_path !== 'string' ||
    !resumeRow.storage_path.startsWith(`${userId}/`) ||
    resumeRow.storage_path.includes('..')
  ) {
    throw new AppError('Access denied: resume storage path is outside your private folder.', 403)
  }

  checkAndConsumeAiRateLimit(userId)

  const { data: fileBlob, error: downloadError } = await userClient.storage
    .from('resumes')
    .download(resumeRow.storage_path)

  if (downloadError || !fileBlob) {
    throw new AppError(
      `Unable to download resume from private Storage: ${downloadError?.message || 'File missing.'}`,
      502
    )
  }

  const arrayBuffer = await fileBlob.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const extracted = await extractResumeTextFromBuffer({
    buffer,
    mimeType: resumeRow.mime_type,
    fileName: resumeRow.file_name,
  })

  const result = await provider.analyzeResume({
    resumeText: extracted.text,
    fileName: resumeRow.file_name,
  })

  return {
    resumeId: resumeRow.id,
    resumeTitle: resumeRow.title,
    fileName: resumeRow.file_name,
    analyzedAt: new Date().toISOString(),
    providerName: provider.providerName,
    modelName: provider.modelName,
    extractionMeta: {
      format: extracted.format,
      pageCount: extracted.pageCount,
      characterCount: extracted.characterCount,
      wasTruncated: extracted.wasTruncated,
    },
    result,
  }
}
