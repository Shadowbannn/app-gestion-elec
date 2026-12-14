'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, FolderKanban, Plus } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

interface Proyecto {
  id: string
  nombre: string
  descripcion: string | null
  trabajos: { id: string }[] | null
}

export default function ProyectosPage() {
  const [proyectos, setProyectos] = useState<Proyecto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cargarProyectos = async () => {
      const supabase = createClient()
      const { data, error: consultaError } = await supabase
        .from('proyectos')
        .select('id, nombre, descripcion, trabajos(id)')
        .order('created_at', { ascending: false })

      if (consultaError) {
        setError(consultaError.message)
      } else {
        setProyectos(data ?? [])
      }
      setCargando(false)
    }

    void cargarProyectos()
  }, [])

  return (
    <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-7 text-[var(--app-text)] sm:pt-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--app-text-muted)]">
              Organiza tu trabajo
            </p>
            <h1 className="mt-1 text-[26px] font-extrabold tracking-tight">Proyectos</h1>
          </div>
          <Link
            href="/proyectos/nuevo"
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 text-sm font-bold text-white transition hover:bg-[var(--app-accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Nuevo proyecto</span>
            <span className="sm:hidden">Nuevo</span>
          </Link>
        </header>

        {error && (
          <p role="alert" className="rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
            No se pudieron cargar los proyectos: {error}
          </p>
        )}

        {cargando ? (
          <div className="grid gap-3 sm:grid-cols-2" role="status" aria-label="Cargando proyectos">
            <div className="h-36 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
            <div className="h-36 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          </div>
        ) : proyectos.length === 0 && !error ? (
          <section className="rounded-2xl border border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] px-5 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
              <FolderKanban className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-bold">Todavía no hay proyectos</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-5 text-[var(--app-text-secondary)]">
              Crea un proyecto y agrupa dentro las obras relacionadas.
            </p>
            <Link
              href="/proyectos/nuevo"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--app-accent)] px-5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Crear proyecto
            </Link>
          </section>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {proyectos.map((proyecto) => (
              <Link
                key={proyecto.id}
                href={`/proyectos/${proyecto.id}`}
                className="group rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 transition hover:border-[var(--app-accent-border)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
                      <FolderKanban className="h-5 w-5" />
                    </span>
                    <h2 className="mt-4 break-words text-lg font-bold">{proyecto.nombre}</h2>
                    {proyecto.descripcion && (
                      <p className="mt-1 line-clamp-2 text-sm leading-5 text-[var(--app-text-secondary)]">
                        {proyecto.descripcion}
                      </p>
                    )}
                    <p className="mt-3 text-xs font-semibold text-[var(--app-text-muted)]">
                      {proyecto.trabajos?.length ?? 0}{' '}
                      {(proyecto.trabajos?.length ?? 0) === 1 ? 'obra' : 'obras'}
                    </p>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-[var(--app-text-muted)] transition group-hover:text-[var(--app-accent)]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
