import { NextResponse } from 'next/server'

// Pinged by the App Service health check (and later the Front Door probe) to decide whether an
// instance should receive traffic. It deliberately checks nothing else, so a slow dependency
// cannot cause every instance to be taken out of service at once.
export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({ ok: true })
}
