/**
 * The visitor's address, used only for rate limiting. Azure's front end adds the real address to the
 * END of X-Forwarded-For (sometimes with a port). Anything earlier was sent by the client and could
 * be made up.
 */
export function clientIp(headers: Headers) {
  const last = headers.get('x-forwarded-for')?.split(',').pop()?.trim()
  return last?.replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, '$1') || 'unknown'
}
