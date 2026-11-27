// Runs automatically after `npm run build`.
// Next.js leaves static assets out of the standalone folder (they are normally served by a CDN),
// so copy them in to make .next/standalone a complete, deployable app.
import { cpSync } from 'node:fs'

cpSync('.next/static', '.next/standalone/.next/static', { recursive: true })
cpSync('public', '.next/standalone/public', { recursive: true })
console.log('Standalone folder ready: .next/standalone')
