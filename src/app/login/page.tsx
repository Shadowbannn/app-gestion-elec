'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Zap } from 'lucide-react'
import { ThemeToggle } from '@/components/AppNavigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setError('Credenciales incorrectas. Revisa tu correo y contraseña.')
      setLoading(false)
    } else {
      router.push('/')
      router.refresh()
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5 py-10">
      <section className="w-full max-w-[420px] overflow-hidden rounded-[26px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[0_16px_50px_rgba(54,44,32,0.08)]">
        <div className="bg-[var(--app-surface-contrast)] px-6 pb-7 pt-8 text-white sm:px-8">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--app-accent)]">
              <Zap className="h-6 w-6 fill-current" />
            </div>
            <ThemeToggle />
          </div>
          <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.17em] text-[var(--app-accent-on-contrast)]">
            A pie de obra
          </p>
          <h1 className="mt-1 text-[28px] font-extrabold tracking-tight">Qué bueno verte.</h1>
          <p className="mt-1 text-sm text-[var(--app-text-on-contrast)]">Entra para revisar tus trabajos y planos.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5 px-6 py-7 sm:px-8">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-bold text-[var(--app-text-strong)]">Correo electrónico</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[52px] w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-4 text-base text-[var(--app-text)] transition focus:border-[var(--app-accent)] focus:outline-none"
              placeholder="tu@correo.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-bold text-[var(--app-text-strong)]">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[52px] w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-4 text-base text-[var(--app-text)] transition focus:border-[var(--app-accent)] focus:outline-none"
              placeholder="Contraseña"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[54px] w-full rounded-xl bg-[var(--app-accent)] px-4 text-base font-bold text-white transition hover:bg-[var(--app-accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Ingresando...' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  )
}