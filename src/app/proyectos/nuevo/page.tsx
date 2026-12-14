'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

export default function NuevoProyectoPage() {
  const router = useRouter()
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const crearProyecto = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setGuardando(true)
    setError(null)

    const supabase = createClient()
    const { data, error: insertError } = await supabase
      .from('proyectos')
      .insert({ nombre, descripcion: descripcion || null })
      .select('id')
      .single()

    if (insertError) {
      setError(insertError.message)
      setGuardando(false)
      return
    }

    router.push(`/proyectos/${data.id}`)
    router.refresh()
  }

  return (
    <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-5 text-[var(--app-text)]">
      <div className="mx-auto max-w-2xl">
        <header className="mb-5 flex items-center gap-3">
          <Link
            href="/proyectos"
            aria-label="Volver a proyectos"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--app-text-secondary)] hover:bg-[var(--app-surface)]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--app-text-muted)]">
              A pie de obra
            </p>
            <h1 className="font-extrabold tracking-tight">Nuevo proyecto</h1>
          </div>
        </header>

        <form
          onSubmit={crearProyecto}
          className="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-6"
        >
          <div>
            <label htmlFor="nombre-proyecto" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">
              Nombre del proyecto *
            </label>
            <input
              id="nombre-proyecto"
              required
              maxLength={120}
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
              placeholder="Ej: Reforma del local Centro"
              className="min-h-12 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 text-base"
            />
          </div>
          <div>
            <label htmlFor="descripcion" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">
              Descripción
            </label>
            <textarea
              id="descripcion"
              rows={4}
              maxLength={1000}
              value={descripcion}
              onChange={(event) => setDescripcion(event.target.value)}
              placeholder="Añade una nota para reconocer este proyecto."
              className="w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 py-3 text-base"
            />
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
              No se pudo crear el proyecto: {error}
            </p>
          )}
          <button
            type="submit"
            disabled={guardando}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 text-base font-bold text-white transition hover:bg-[var(--app-accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {guardando ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Creando proyecto...
              </>
            ) : (
              'Crear proyecto'
            )}
          </button>
        </form>
      </div>
    </main>
  )
}
