'use client'

import { useEffect } from 'react'

export default function OfflineSupport() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.error('No se pudo registrar el soporte offline:', error)
    })
  }, [])

  return null
}
