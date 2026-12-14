'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, ClipboardList, Square } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

interface Material {
  item: string
  listo: boolean
}

interface ObraConMateriales {
  id: string
  titulo: string
  materiales: Material[]
}

function parseMateriales(value: unknown): Material[] {
  if (!Array.isArray(value)) return []

  return value.filter(
    (material): material is Material =>
      typeof material === 'object' &&
      material !== null &&
      'item' in material &&
      typeof material.item === 'string' &&
      'listo' in material &&
      typeof material.listo === 'boolean'
  )
}

export default function MaterialesPage() {
  const [obras, setObras] = useState<ObraConMateriales[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cargarMateriales = async () => {
      const supabase = createClient()
      const { data, error: consultaError } = await supabase
        .from('trabajos')
        .select('id, titulo, materiales')
        .order('created_at', { ascending: false })

      if (consultaError) {
        setError(consultaError.message)
      } else {
        setObras(
          (data ?? [])
            .map((obra) => ({
              id: obra.id,
              titulo: obra.titulo,
              materiales: parseMateriales(obra.materiales),
            }))
            .filter((obra) => obra.materiales.length > 0)
        )
      }
      setCargando(false)
    }

    void cargarMateriales()
  }, [])

  const totalMateriales = obras.reduce((total, obra) => total + obra.materiales.length, 0)
  const materialesListos = obras.reduce(
    (total, obra) => total + obra.materiales.filter((material) => material.listo).length,
    0
  )

  return (
    <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-7 text-[var(--app-text)] sm:pt-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--app-text-muted)]">
            Lista general
          </p>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-tight">Materiales</h1>
          {!cargando && !error && totalMateriales > 0 && (
            <p className="mt-2 text-sm text-[var(--app-text-secondary)]">
              {materialesListos} de {totalMateriales} marcados como listos
            </p>
          )}
        </header>

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
            No se pudieron cargar los materiales: {error}
          </p>
        )}

        {cargando ? (
          <div className="space-y-3" role="status" aria-label="Cargando materiales">
            <div className="h-40 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
            <div className="h-40 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          </div>
        ) : obras.length === 0 && !error ? (
          <section className="rounded-2xl border border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] px-5 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
              <ClipboardList className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-bold">Todavía no hay materiales</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-5 text-[var(--app-text-secondary)]">
              Las listas cargadas en cada obra se reúnen aquí.
            </p>
            <Link href="/obras" className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-[var(--app-accent)]">
              Ir a obras
            </Link>
          </section>
        ) : (
          <div className="space-y-4">
            {obras.map((obra) => {
              const listos = obra.materiales.filter((material) => material.listo).length
              return (
                <section
                  key={obra.id}
                  className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <Link href={`/trabajos/${obra.id}`} className="min-w-0">
                      <h2 className="break-words font-bold">{obra.titulo}</h2>
                      <span className="mt-1 block text-xs text-[var(--app-text-muted)]">
                        Ver obra
                      </span>
                    </Link>
                    <span className="shrink-0 rounded-md bg-[var(--app-neutral)] px-2 py-1 text-[11px] font-bold text-[var(--app-neutral-text)]">
                      {listos}/{obra.materiales.length}
                    </span>
                  </div>
                  <ul className="space-y-2 border-t border-[var(--app-border-soft)] pt-3">
                    {obra.materiales.map((material, index) => (
                      <li key={`${material.item}-${index}`} className="flex items-start gap-2.5 text-sm">
                        {material.listo ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--app-success)]" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--app-text-dim)]" />
                        )}
                        <span className={material.listo ? 'text-[var(--app-text-dim)] line-through' : 'text-[var(--app-text-strong)]'}>
                          {material.item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
