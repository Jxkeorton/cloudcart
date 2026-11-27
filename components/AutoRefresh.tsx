'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Re-fetches the current page every few seconds, so order progress appears without reloading.
 * Polling is simpler than a live connection and works with any number of server instances.
 * It pauses while the tab is hidden. Renders nothing.
 */
export default function AutoRefresh({ seconds = 5 }: { seconds?: number }) {
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh()
    }, seconds * 1000)
    return () => clearInterval(timer)
  }, [router, seconds])

  return null
}
