'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ExternalLink, FileText, Ruler } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

interface Plano {
  id: string
  nombre_archivo: string
  tipo: string | null
  signedUrl: string
  trabajos: {
    id: string
    titulo: string
  }[] | {
    id: string
    titulo: string
  } | null
}

function firstRelation<T>(relation: T | T[] | null | undefined): T | null {
  return Array.isArray(relation) ? relation[0] ?? null : relation ?? null
}

export default function PlanosPage() {
  const [planos, setPlanos] = useState<Plano[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cargarPlanos = async () => {
      const supabase = createClient()
      const { data, error: consultaError } = await supabase
        .from('archivos_trabajo')
        .select('id, nombre_archivo, tipo, ruta_storage, trabajos(id, titulo)')
        .order('created_at', { ascending: false })

      if (consultaError) {
        setError(consultaError.message)
        setCargando(false)
        return
      }

      const resultado = await Promise.all(
        (data ?? []).map(async (archivo) => {
          const { data: signed, error: signedError } = await supabase.storage
            .from('planos')
            .createSignedUrl(archivo.ruta_storage, 3600)

          return {
            error: signedError ? `${archivo.nombre_archivo}: ${signedError.message}` : null,
            plano: signedError
              ? null
              : {
                  id: archivo.id,
                  nombre_archivo: archivo.nombre_archivo,
                  tipo: archivo.tipo,
                  signedUrl: signed.signedUrl,
                  trabajos: archivo.trabajos,
                } satisfies Plano,
          }
        })
      )

      const erroresFirmado = resultado.flatMap((item) => item.error ? [item.error] : [])
      if (erroresFirmado.length > 0) {
        setError(`No se pudieron abrir algunos archivos: ${erroresFirmado.join('; ')}`)
      }
      setPlanos(resultado.flatMap((item) => item.plano ? [item.plano] : []))
      setCargando(false)
    }

    void cargarPlanos()
  }, [])

  return (
    <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-7 text-[var(--app-text)] sm:pt-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--app-text-muted)]">
            Archivos de tus obras
          </p>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-tight">Planos y fotos</h1>
        </header>

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
            {error}
          </p>
        )}

        {cargando ? (
          <div className="space-y-3" role="status" aria-label="Cargando planos">
            <div className="h-20 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
            <div className="h-20 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          </div>
        ) : planos.length === 0 && !error ? (
          <section className="rounded-2xl border border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] px-5 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
              <Ruler className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-bold">Todavía no hay archivos</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-5 text-[var(--app-text-secondary)]">
              Los planos y fotos que adjuntes a una obra aparecerán aquí.
            </p>
            <Link href="/obras" className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-[var(--app-accent)]">
              Ir a obras
            </Link>
          </section>
        ) : (
          <div className="space-y-3">
            {planos.map((plano) => {
              const trabajo = firstRelation(plano.trabajos)

              return (
                <article
                  key={plano.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
                      <FileText className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold">{plano.nombre_archivo}</h2>
                      <p className="mt-1 truncate text-xs text-[var(--app-text-secondary)]">
                        {plano.tipo === 'plano_pdf' ? 'PDF · ' : 'Imagen · '}
                        {trabajo ? (
                          <Link href={`/trabajos/${trabajo.id}`} className="underline decoration-[var(--app-border-muted)] underline-offset-2">
                            {trabajo.titulo}
                          </Link>
                        ) : (
                          'Obra'
                        )}
                      </p>
                    </div>
                  </div>
                  <a
                    href={plano.signedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Abrir ${plano.nombre_archivo}`}
                    className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
