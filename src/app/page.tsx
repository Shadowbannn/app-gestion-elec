import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Suspense } from 'react'
import { connection } from 'next/server'
import {
  ArrowUpRight,
  AlertTriangle,
  ClipboardList,
  MapPin,
  Phone,
  Plus,
} from 'lucide-react'
import BorrarTrabajoButton from '@/components/BorrarTrabajoButton'

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  )
}

function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[var(--app-bg)] px-5 pb-10" role="status" aria-label="Cargando tus obras">
      <header className="mx-auto flex h-[68px] max-w-5xl items-center gap-3 border-b border-[var(--app-border)]">
        <span className="h-10 w-10 rounded-xl bg-[var(--app-accent)]" />
        <span className="h-5 w-28 rounded bg-[var(--app-border)]" />
      </header>
      <main className="mx-auto max-w-5xl pt-7 sm:pt-10">
        <div className="h-52 animate-pulse rounded-[26px] bg-[var(--app-surface-contrast)]" />
        <div className="mt-8 h-7 w-40 animate-pulse rounded bg-[var(--app-border)]" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="h-36 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          <div className="h-36 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
        </div>
      </main>
    </div>
  )
}

async function DashboardContent() {
  await connection()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: trabajos } = await supabase
    .from('trabajos')
    .select(`
      id,
      titulo,
      estado,
      fecha_visita,
      clientes (
        nombre,
        telefono,
        direccion
      )
    `)
    .order('created_at', { ascending: false })

  const limiteVencimiento = new Date()
  limiteVencimiento.setDate(limiteVencimiento.getDate() + 30)
  const { data: documentosPorVencer, error: vencimientosError } = await supabase
    .from('archivos_trabajo')
    .select('id, nombre_archivo, categoria, fecha_vencimiento, trabajos(id, titulo)')
    .not('fecha_vencimiento', 'is', null)
    .lte('fecha_vencimiento', limiteVencimiento.toISOString().slice(0, 10))
    .order('fecha_vencimiento', { ascending: true })
    .limit(10)

  const total = trabajos?.length ?? 0
  const enCurso = trabajos?.filter((trabajo) => trabajo.estado === 'en_progreso').length ?? 0
  const pendientes = trabajos?.filter((trabajo) => trabajo.estado === 'pendiente').length ?? 0

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] pb-32">
      <main className="mx-auto max-w-5xl px-5 pt-7 sm:pt-10">
        <section className="relative overflow-hidden rounded-[26px] bg-[var(--app-surface-contrast)] px-5 py-6 text-white sm:px-8 sm:py-8">
          <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[30px] border-white/[0.04]" />
          <div className="relative">
            <h1 className="max-w-md text-[30px] font-extrabold leading-[1.05] tracking-tight sm:text-4xl">
              Gestión.
            </h1>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--app-text-on-contrast)]">
              Obras, clientes y planos.
            </p>
            <div className="mt-6 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4">
              <div className="pr-3">
                <p className="text-2xl font-bold tabular-nums">{total}</p>
                <p className="mt-0.5 text-[11px] text-[var(--app-text-on-contrast)]">En total</p>
              </div>
              <div className="px-3">
                <p className="text-2xl font-bold tabular-nums text-[var(--app-accent-on-contrast)]">{enCurso}</p>
                <p className="mt-0.5 text-[11px] text-[var(--app-text-on-contrast)]">En curso</p>
              </div>
              <div className="pl-3">
                <p className="text-2xl font-bold tabular-nums">{pendientes}</p>
                <p className="mt-0.5 text-[11px] text-[var(--app-text-on-contrast)]">Pendientes</p>
              </div>
            </div>
          </div>
        </section>

        {(vencimientosError || (documentosPorVencer && documentosPorVencer.length > 0)) && (
          <section className="mt-5 rounded-2xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-4">
            <h2 className="flex items-center gap-2 font-bold text-[var(--app-danger-text)]">
              <AlertTriangle className="h-5 w-5" />
              {vencimientosError ? 'No se pudieron consultar los vencimientos' : 'Documentos vencidos o por vencer'}
            </h2>
            {vencimientosError ? (
              <p className="mt-1 text-sm leading-5 text-[var(--app-danger-text)]">
                Aplica la migración de gestión integral en Supabase para activar avisos de vencimiento.
                {' '}Detalle: {vencimientosError.message}
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {(documentosPorVencer ?? []).map((documento) => {
                  const trabajo = Array.isArray(documento.trabajos) ? documento.trabajos[0] : documento.trabajos
                  return (
                    <li key={documento.id} className="text-sm text-[var(--app-danger-text)]">
                      <span className="font-semibold">{documento.categoria.replaceAll('_', ' ')}</span>
                      {' · '}{documento.fecha_vencimiento}{' · '}
                      {trabajo ? (
                        <Link className="font-bold underline underline-offset-2" href={`/trabajos/${trabajo.id}`}>
                          {trabajo.titulo}
                        </Link>
                      ) : documento.nombre_archivo}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}

        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--app-text-muted)]">
                Seguimiento
              </p>
              <h2 className="mt-1 text-[22px] font-extrabold tracking-tight">Tus trabajos</h2>
            </div>
            {total > 0 && (
              <span className="pb-1 text-sm font-medium text-[var(--app-text-secondary)]">
                {total} {total === 1 ? 'obra' : 'obras'}
              </span>
            )}
          </div>

          {!trabajos || trabajos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] px-5 py-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
                <ClipboardList className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-bold">Todavía no hay trabajos</h3>
              <p className="mx-auto mt-1 max-w-xs text-sm leading-5 text-[var(--app-text-secondary)]">
                Carga tu primera obra para tener a mano los datos del cliente y sus planos.
              </p>
              <Link
                href="/trabajos"
                className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--app-accent)] px-5 text-sm font-bold text-white transition hover:bg-[var(--app-accent-hover)]"
              >
                <Plus className="h-4 w-4" />
                Crear primera obra
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {trabajos.map((trabajo) => {
                const cliente = Array.isArray(trabajo.clientes)
                  ? trabajo.clientes[0]
                  : trabajo.clientes
                const estado = trabajo.estado
                const estadoLabel =
                  estado === 'en_progreso'
                    ? 'En curso'
                    : estado === 'finalizado'
                      ? 'Finalizada'
                      : 'Pendiente'
                const estadoStyle =
                  estado === 'finalizado'
                    ? 'bg-[var(--app-success-soft)] text-[var(--app-success)]'
                    : estado === 'en_progreso'
                      ? 'bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]'
                      : 'bg-[var(--app-neutral)] text-[var(--app-neutral-text)]'

                return (
                  <article
                    key={trabajo.id}
                    className="group rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 transition hover:border-[var(--app-accent-border)] hover:shadow-[0_8px_24px_rgba(54,44,32,0.07)] sm:p-5"
                  >
                    <div className="flex items-start gap-3">
                      <Link
                        href={`/trabajos/${trabajo.id}`}
                        className="group min-w-0 flex-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-accent)]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className={`inline-flex rounded-md px-2 py-1 text-[11px] font-bold ${estadoStyle}`}>
                              {estadoLabel}
                            </span>
                            <h3 className="mt-3 break-words text-[17px] font-bold leading-snug tracking-tight">
                              {trabajo.titulo}
                            </h3>
                            {cliente && (
                              <p className="mt-1 text-sm text-[var(--app-text-secondary)]">{cliente.nombre}</p>
                            )}
                          </div>
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--app-bg)] text-[var(--app-text-secondary)] transition group-hover:bg-[var(--app-accent-soft)] group-hover:text-[var(--app-accent-text)]">
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </div>
                        {(cliente?.direccion || cliente?.telefono) && (
                          <div className="mt-4 space-y-2 border-t border-[var(--app-border-soft)] pt-3">
                            {cliente.direccion && (
                              <p className="flex items-center gap-2 text-xs leading-5 text-[var(--app-text-secondary)]">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--app-accent)]" />
                                <span className="line-clamp-1">{cliente.direccion}</span>
                              </p>
                            )}
                            {cliente.telefono && (
                              <p className="flex items-center gap-2 text-xs text-[var(--app-text-secondary)]">
                                <Phone className="h-3.5 w-3.5 shrink-0" />
                                {cliente.telefono}
                              </p>
                            )}
                          </div>
                        )}
                      </Link>
                      <BorrarTrabajoButton trabajoId={trabajo.id} titulo={trabajo.titulo} />
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </main>

      <Link
        href="/trabajos"
        className="mobile-action fixed z-20 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[var(--app-accent)] px-6 text-[15px] font-bold text-white shadow-[0_8px_24px_rgba(170,62,31,0.28)] transition hover:bg-[var(--app-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-surface-contrast)]"
      >
        <Plus className="h-5 w-5" />
        Nueva obra
      </Link>
    </div>
  )
}
