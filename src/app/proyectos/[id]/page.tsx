'use client'

import { useEffect, useState } from 'react'
import { Suspense } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, BriefcaseBusiness, Loader2, Plus } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

interface Proyecto {
  id: string
  nombre: string
  descripcion: string | null
}

interface Obra {
  id: string
  titulo: string
  estado: string
}

export default function ProyectoDetallePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-8" role="status" aria-label="Cargando proyecto">
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="h-36 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
            <div className="h-24 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          </div>
        </main>
      }
    >
      <ProyectoDetalleContenido />
    </Suspense>
  )
}

function ProyectoDetalleContenido() {
  const { id } = useParams<{ id: string }>()
  const [proyecto, setProyecto] = useState<Proyecto | null>(null)
  const [obras, setObras] = useState<Obra[]>([])
  const [obrasSinProyecto, setObrasSinProyecto] = useState<Obra[]>([])
  const [agregandoId, setAgregandoId] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cargarProyecto = async () => {
      const supabase = createClient()
      const [proyectoResult, obrasResult, disponiblesResult] = await Promise.all([
        supabase
          .from('proyectos')
          .select('id, nombre, descripcion')
          .eq('id', id)
          .single(),
        supabase
          .from('trabajos')
          .select('id, titulo, estado')
          .eq('proyecto_id', id)
          .order('created_at', { ascending: false }),
        supabase
          .from('trabajos')
          .select('id, titulo, estado')
          .is('proyecto_id', null)
          .order('created_at', { ascending: false }),
      ])

      const consultaError =
        proyectoResult.error || obrasResult.error || disponiblesResult.error

      if (consultaError) {
        setError(consultaError.message)
      } else {
        setProyecto(proyectoResult.data)
        setObras(obrasResult.data ?? [])
        setObrasSinProyecto(disponiblesResult.data ?? [])
      }
      setCargando(false)
    }

    void cargarProyecto()
  }, [id])

  const agregarObra = async (obraId: string) => {
    setAgregandoId(obraId)
    setError(null)
    const supabase = createClient()
    const { error: updateError } = await supabase
      .from('trabajos')
      .update({ proyecto_id: id })
      .eq('id', obraId)

    if (updateError) {
      setError(updateError.message)
    } else {
      const obra = obrasSinProyecto.find((item) => item.id === obraId)
      if (obra) {
        setObras((actuales) => [obra, ...actuales])
        setObrasSinProyecto((actuales) => actuales.filter((item) => item.id !== obraId))
      }
    }
    setAgregandoId(null)
  }

  if (cargando) {
    return (
      <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-8" role="status" aria-label="Cargando proyecto">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-36 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          <div className="h-24 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
        </div>
      </main>
    )
  }

  if (error && !proyecto) {
    return (
      <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-8">
        <div className="mx-auto max-w-3xl">
          <p role="alert" className="rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
            No se pudo cargar el proyecto: {error}
          </p>
          <Link href="/proyectos" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--app-accent)]">
            <ArrowLeft className="h-4 w-4" />
            Volver a proyectos
          </Link>
        </div>
      </main>
    )
  }

  if (!proyecto) return null

  return (
    <main className="min-h-screen bg-[var(--app-bg)] px-5 pb-32 pt-5 text-[var(--app-text)] sm:pt-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-5 flex items-center justify-between gap-3">
          <Link
            href="/proyectos"
            aria-label="Volver a proyectos"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--app-text-secondary)] hover:bg-[var(--app-surface)]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <Link
            href={`/trabajos?proyecto=${encodeURIComponent(proyecto.id)}`}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Nueva obra
          </Link>
        </header>

        <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--app-text-muted)]">
            Proyecto
          </p>
          <h1 className="mt-1 break-words text-[26px] font-extrabold tracking-tight">{proyecto.nombre}</h1>
          {proyecto.descripcion && (
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[var(--app-text-secondary)]">
              {proyecto.descripcion}
            </p>
          )}
          <p className="mt-4 text-xs font-semibold text-[var(--app-text-muted)]">
            {obras.length} {obras.length === 1 ? 'obra vinculada' : 'obras vinculadas'}
          </p>
        </section>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
            No se pudo vincular la obra: {error}
          </p>
        )}

        <section className="mt-7">
          <h2 className="mb-3 text-lg font-extrabold tracking-tight">Obras del proyecto</h2>
          {obras.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] p-5 text-sm text-[var(--app-text-secondary)]">
              Todavía no hay obras vinculadas. Puedes crear una o añadir una existente.
            </p>
          ) : (
            <div className="space-y-2">
              {obras.map((obra) => (
                <Link
                  key={obra.id}
                  href={`/trabajos/${obra.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 hover:border-[var(--app-accent-border)]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <BriefcaseBusiness className="h-4 w-4 shrink-0 text-[var(--app-accent)]" />
                    <span className="truncate text-sm font-semibold">{obra.titulo}</span>
                  </span>
                  <span className="shrink-0 text-xs text-[var(--app-text-muted)]">
                    {obra.estado === 'en_progreso' ? 'En curso' : obra.estado === 'finalizado' ? 'Finalizada' : 'Pendiente'}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {obrasSinProyecto.length > 0 && (
          <section className="mt-7">
            <h2 className="mb-1 text-lg font-extrabold tracking-tight">Añadir obras existentes</h2>
            <p className="mb-3 text-sm text-[var(--app-text-secondary)]">
              Solo aparecen obras que aún no pertenecen a un proyecto.
            </p>
            <div className="space-y-2">
              {obrasSinProyecto.map((obra) => (
                <div
                  key={obra.id}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2"
                >
                  <span className="min-w-0 truncate text-sm font-semibold">{obra.titulo}</span>
                  <button
                    type="button"
                    onClick={() => agregarObra(obra.id)}
                    disabled={agregandoId !== null}
                    className="flex min-h-10 shrink-0 items-center gap-1 rounded-lg bg-[var(--app-accent-soft)] px-3 text-xs font-bold text-[var(--app-accent-text)] disabled:opacity-60"
                  >
                    {agregandoId === obra.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Añadir
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
