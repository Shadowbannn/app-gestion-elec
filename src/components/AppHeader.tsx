'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut, Zap } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

export default function AppHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const [cerrandoSesion, setCerrandoSesion] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (pathname === '/login') return null

  async function cerrarSesion() {
    setCerrandoSesion(true)
    setError(null)
    try {
      const { error: signOutError } = await createClient().auth.signOut()
      if (signOutError) throw signOutError
      router.replace('/login')
      router.refresh()
    } catch (logoutError: unknown) {
      setError(logoutError instanceof Error ? logoutError.message : 'No se pudo cerrar la sesión.')
      setCerrandoSesion(false)
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--app-border)] bg-[var(--app-bg)]/95 px-4 backdrop-blur sm:px-5">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Ir al inicio">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--app-accent)] text-white">
            <Zap className="h-5 w-5 fill-current" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[15px] font-extrabold tracking-tight text-[var(--app-text-strong)]">
              Inicio
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => void cerrarSesion()}
          disabled={cerrandoSesion}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--app-text-secondary)] transition hover:bg-[var(--app-surface)] hover:text-[var(--app-text)] disabled:opacity-60"
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
        >
          <LogOut className="h-[18px] w-[18px]" />
        </button>
      </div>
      {error && (
        <p role="alert" className="mx-auto max-w-5xl pb-3 text-sm text-[var(--app-danger-text)]">
          No se pudo cerrar la sesión: {error}
        </p>
      )}
    </header>
  )
}
