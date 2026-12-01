/**
 * Logs a failure without dumping the whole error object. Library errors (Stripe, the database) can
 * carry request details, so only the kind of error and its message are written. Never pass secrets,
 * payment ids or personal data in `context`.
 */
export function logError(context: string, error: unknown) {
  const kind = error instanceof Error ? error.name : typeof error
  const message = error instanceof Error ? error.message : String(error)
  const code = (error as { code?: unknown } | null)?.code
  console.error(`${context}: ${kind}${typeof code === 'string' ? ` [${code}]` : ''}: ${message}`)
}
