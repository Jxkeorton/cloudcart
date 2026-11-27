const isDev = process.env.NODE_ENV === 'development'

// Content Security Policy: the browser may only load things from this site, which limits what an
// injected script could do. Next.js writes small inline scripts and styles into each page, so
// 'unsafe-inline' is needed unless every response carries a one-off nonce (a future improvement).
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  // Forms may only submit here; the Google button's form then redirects to Google.
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  // Browsers that have visited over HTTPS refuse plain HTTP for the next two years.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  // Do not guess file types.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Stops other sites showing this one in a frame (clickjacking).
  { key: 'X-Frame-Options', value: 'DENY' },
  // Other sites see only our address, never the full page URL (which can contain order ids).
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Builds a self-contained server (.next/standalone/server.js) with only the files it needs,
  // which keeps the Azure App Service deployment small and lets it start with `node server.js`.
  output: 'standalone',
  // Treat this folder as the project root, so server.js is always at the top of the standalone folder.
  outputFileTracingRoot: __dirname,
  poweredByHeader: false,
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
}

module.exports = nextConfig
