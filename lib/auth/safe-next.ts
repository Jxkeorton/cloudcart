/**
 * Where to send someone after signing in. Only paths on this site are allowed, so a crafted link
 * cannot bounce a person to another website.
 */
export function safeNext(value: unknown, fallback = '/account') {
  return typeof value === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(value) ? value : fallback
}
