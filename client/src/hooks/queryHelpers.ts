export function isNonRecoverableQueryError(error: unknown): boolean {
  const msg =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()
  return (
    msg.includes('jwt') ||
    msg.includes('permission denied') ||
    msg.includes('row-level security') ||
    msg.includes('authentication is required')
  )
}
