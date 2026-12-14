'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, BriefcaseBusiness, MapPin, Plus } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import BorrarTrabajoButton from '@/components/BorrarTrabajoButton'

interface Obra {
  id: string
  titulo: string
  estado: string
  tipo_tramite: string | null
  paso_tramite: string | null
  tramite_faltantes: string[] | null
  clientes: { nombre: string; direccion: string | null }[] | {
    nombre: string
    direccion: string | null
  } | null
}

const TIPOS_TRAMITE: Record<string, string> = {
  suministro_nuevo: 'Suministro nuevo',
  aumento_potencia: 'Aumento de potencia',
  reduccion_potencia: 'Reducción de potencia',
  rehabilitacion: 'Rehabilitación',
  modificacion_enlace: 'Modificación de enlace',
  provisorio_obra: 'Provisorio de obra',
}

export default function ObrasPage() {
  const [obras, setObras] = useState<Obra[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cargarObras = async () => {
      const supabase = createClient()
      const { data, error: consultaError } = await supabase
        .from('trabajos')
        .select('id, titulo, estado, tipo_tramite, paso_tramite, tramite_faltantes, clientes(nombre, direccion)')
        .order('created_at', { ascending: false })

      if (consultaError) {
        setError(consultaError.message)
      } else {
        setObras(data ?? [])
      }
      setCargando(false)
    }

    void cargarObras()
  }, [])

  return (
    <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-7 text-[var(--app-text)] sm:pt-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--app-text-muted)]">
              Trabajo en campo
            </p>
            <h1 className="mt-1 text-[26px] font-extrabold tracking-tight">Obras</h1>
          </div>
          <Link
            href="/trabajos"
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 text-sm font-bold text-white transition hover:bg-[var(--app-accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva</span>
          </Link>
        </header>

        {error && (
          <p role="alert" className="rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
            No se pudieron cargar las obras: {error}
          </p>
        )}

        {cargando ? (
          <div className="grid gap-3" role="status" aria-label="Cargando obras">
            <div className="h-32 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
            <div className="h-32 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          </div>
        ) : obras.length === 0 && !error ? (
          <section className="rounded-2xl border border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] px-5 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
              <BriefcaseBusiness className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-bold">Todavía no hay obras</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-5 text-[var(--app-text-secondary)]">
              Registra una obra para consultar aquí su avance y los datos del cliente.
            </p>
            <Link
              href="/trabajos"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--app-accent)] px-5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Crear primera obra
            </Link>
          </section>
        ) : (
          <div className="grid gap-3">
            {obras.map((obra) => {
              const cliente = Array.isArray(obra.clientes)
                ? obra.clientes[0]
                : obra.clientes
              const status =
                obra.estado === 'en_progreso'
                  ? { label: 'En curso', style: 'bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]' }
                  : obra.estado === 'finalizado'
                    ? { label: 'Finalizada', style: 'bg-[var(--app-success-soft)] text-[var(--app-success)]' }
                    : { label: 'Pendiente', style: 'bg-[var(--app-neutral)] text-[var(--app-neutral-text)]' }

              return (
                <article
                  key={obra.id}
                  className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 transition hover:border-[var(--app-accent-border)] sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <Link
                      href={`/trabajos/${obra.id}`}
                      className="group min-w-0 flex-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-accent)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className={`inline-flex rounded-md px-2 py-1 text-[11px] font-bold ${status.style}`}>
                            {status.label}
                          </span>
                          <h2 className="mt-3 break-words text-[17px] font-bold leading-snug">
                            {obra.titulo}
                          </h2>
                          {cliente && <p className="mt-1 text-sm text-[var(--app-text-secondary)]">{cliente.nombre}</p>}
                          <p className="mt-2 text-sm text-[var(--app-text-secondary)]">
                            {obra.tipo_tramite ? TIPOS_TRAMITE[obra.tipo_tramite] ?? obra.tipo_tramite : 'Trámite sin definir'}
                            {obra.paso_tramite ? ` · ${obra.paso_tramite}` : ''}
                          </p>
                        </div>
                        <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-[var(--app-text-muted)] group-hover:text-[var(--app-accent)]" />
                      </div>
                      {(obra.tramite_faltantes?.length ?? 0) > 0 && (
                        <p className="mt-3 text-sm text-[var(--app-text-secondary)]">
                          Falta: {obra.tramite_faltantes?.join(', ')}
                        </p>
                      )}
                      {cliente?.direccion && (
                        <p className="mt-4 flex items-center gap-2 border-t border-[var(--app-border-soft)] pt-3 text-xs text-[var(--app-text-secondary)]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--app-accent)]" />
                          <span className="line-clamp-1">{cliente.direccion}</span>
                        </p>
                      )}
                    </Link>
                    <BorrarTrabajoButton
                      trabajoId={obra.id}
                      titulo={obra.titulo}
                      onDeleted={() => setObras((actuales) => actuales.filter((actual) => actual.id !== obra.id))}
                    />
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
