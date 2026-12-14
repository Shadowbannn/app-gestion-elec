'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  MapPin,
  Phone,
  FileText,
  ExternalLink,
  CheckSquare,
  Square,
  Save,
  Check,
} from 'lucide-react'
import MapaOpenStreetMap from '@/components/MapaOpenStreetMap'
import GestionObraClient from '@/components/GestionObraClient'

interface MaterialItem {
  item: string
  listo: boolean
  cantidad?: string
}

interface CircuitoTablero {
  llave: string
  queCorta: string
  amperes: string
  cable: string
}

interface ArchivoItem {
  id: string
  nombre_archivo: string
  ruta_storage: string
  tipo: string | null
  categoria: string | null
  signedUrl: string | null
}

interface DetalleTrabajoClientProps {
  trabajo: {
    id: string
    titulo: string
    estado: string
    descripcion_tecnica: string | null
    materiales: MaterialItem[] | null
    circuitos_tablero: CircuitoTablero[] | null
    clientes: {
      nombre: string
      telefono: string | null
      direccion: string | null
      notas: string | null
    } | null
  }
  archivos: ArchivoItem[]
  gestion: {
    tipo: string
    paso: string
    faltantes: string[]
    dar: (string | null)[]
    fases: number | null
    tarifa: string | null
    tension: string | null
    potencia: number | null
    revision: Array<{ item: string; listo: boolean }>
    circuitos: CircuitoTablero[]
  }
}

export default function DetalleTrabajoClient({
  trabajo,
  archivos,
  gestion,
}: DetalleTrabajoClientProps) {
  const supabase = createClient()

  const [estado, setEstado] = useState(trabajo.estado)
  const [materiales, setMateriales] = useState<MaterialItem[]>(
    Array.isArray(trabajo.materiales) ? trabajo.materiales : []
  )
  const [guardando, setGuardando] = useState(false)
  const [guardadoOk, setGuardadoOk] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState('')

  const toggleMaterial = (index: number) => {
    setMateriales((prev) =>
      prev.map((m, i) => (i === index ? { ...m, listo: !m.listo } : m))
    )
    setGuardadoOk(false)
  }

  const cambiarCantidad = (index: number, cantidad: string) => {
    setMateriales((prev) =>
      prev.map((material, i) => (i === index ? { ...material, cantidad } : material))
    )
    setGuardadoOk(false)
  }

  const imprimirListaMateriales = () => {
    const tituloAnterior = document.title
    document.title = `Lista de materiales - ${trabajo.titulo}`
    document.body.dataset.printTarget = 'lista-materiales'
    window.print()
    window.setTimeout(() => {
      delete document.body.dataset.printTarget
      document.title = tituloAnterior
    }, 500)
  }

  const guardarCambios = async () => {
    setGuardando(true)
    setGuardadoOk(false)
    setErrorGuardar('')

    try {
      const { error } = await supabase
        .from('trabajos')
        .update({
          estado,
          materiales,
        })
        .eq('id', trabajo.id)
      if (error) throw error
      setGuardadoOk(true)
      setTimeout(() => setGuardadoOk(false), 2500)
    } catch (saveError) {
      setErrorGuardar(saveError instanceof Error ? saveError.message : 'No se pudieron guardar los cambios.')
    } finally {
      setGuardando(false)
    }
  }

  const telefonoLimpio = trabajo.clientes?.telefono?.replace(/\D/g, '') || ''
  return (
    <div className="min-h-screen bg-[var(--app-bg)] pb-32 text-[var(--app-text)]">
      <header className="sticky top-16 z-30 border-b border-[var(--app-border)] bg-[var(--app-bg)]/95 px-4 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-3xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/obras" aria-label="Volver a obras" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--app-text-secondary)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--app-text-muted)]">Detalle de obra</p>
            <h1 className="truncate text-base font-extrabold tracking-tight">{trabajo.titulo}</h1>
          </div>
        </div>

        <button
          onClick={guardarCambios}
          disabled={guardando}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-3 text-sm font-bold text-white transition hover:bg-[var(--app-accent-hover)] disabled:opacity-60"
        >
          {guardadoOk ? (
            <>
              <Check className="w-4 h-4" />
              Guardado
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              {guardando ? 'Guardando...' : 'Guardar'}
            </>
          )}
        </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-5 py-5 sm:space-y-5 sm:py-8">
        {errorGuardar && <p role="alert" className="rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">{errorGuardar}</p>}
        {/* Estado de la obra */}
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.13em] text-[var(--app-text-muted)]">Seguimiento</p>
            <span className="mt-1 block text-sm font-bold">Estado de la obra</span>
          </div>
          <select
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value)
              setGuardadoOk(false)
            }}
            className="min-h-11 max-w-[150px] rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3 text-sm font-semibold text-[var(--app-text-strong)]"
          >
            <option value="pendiente">Pendiente</option>
            <option value="en_progreso">En progreso</option>
            <option value="finalizado">Finalizado</option>
          </select>
        </section>

        {/* Cliente y accesos rápidos */}
        {trabajo.clientes && (
          <section className="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--app-text-muted)]">Contacto</p>
              <h2 className="mt-1 text-lg font-extrabold tracking-tight">{trabajo.clientes.nombre}</h2>
            </div>

            {trabajo.clientes.direccion && (
              <div className="flex items-center justify-between gap-2 border-t border-[var(--app-border-soft)] pt-3 text-sm text-[var(--app-text-secondary)]">
                <span className="flex min-w-0 items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--app-accent)]" />
                  {trabajo.clientes.direccion}
                </span>
              </div>
            )}
            {trabajo.clientes.direccion && <MapaOpenStreetMap direccion={trabajo.clientes.direccion} />}

            {trabajo.clientes.telefono && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-border-soft)] pt-3 text-sm text-[var(--app-text-secondary)]">
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--app-text-secondary)]" />
                  {trabajo.clientes.telefono}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`tel:${telefonoLimpio}`}
                    className="flex min-h-10 items-center rounded-lg bg-[var(--app-neutral)] px-3 text-xs font-bold text-[var(--app-text-strong)]"
                  >
                    Llamar
                  </a>
                  <a
                    href={`https://wa.me/${telefonoLimpio}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-10 items-center rounded-lg bg-[var(--app-success-soft)] px-3 text-xs font-bold text-[var(--app-success)]"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Notas técnicas */}
        <section className="space-y-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--app-text-muted)]">
            Notas técnicas
          </h2>
          {trabajo.descripcion_tecnica ? (
            <p className="whitespace-pre-line text-sm leading-6 text-[var(--app-text-strong)]">
              {trabajo.descripcion_tecnica}
            </p>
          ) : (
            <p className="text-sm text-[var(--app-text-muted)]">Sin notas técnicas registradas.</p>
          )}
        </section>

        {/* Lista de materiales */}
        <section className="lista-materiales-print space-y-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--app-text-muted)]">Lista de materiales</p>
              <h2 className="mt-1 text-lg font-extrabold">{trabajo.titulo}</h2>
            </div>
            <button
              type="button"
              onClick={imprimirListaMateriales}
              disabled={materiales.length === 0}
              className="no-print inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--app-neutral)] px-4 text-sm font-bold text-[var(--app-text-strong)] disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> Descargar lista PDF
            </button>
          </div>
          {materiales.length === 0 ? (
            <p className="text-sm text-[var(--app-text-muted)]">No hay materiales cargados.</p>
          ) : (
            <ul className="space-y-2">
              {materiales.map((mat, idx) => (
                <li key={idx} className="rounded-xl border border-[var(--app-border-soft)] bg-[var(--app-surface-muted)] p-3">
                  <button
                    type="button"
                    onClick={() => toggleMaterial(idx)}
                    className="flex min-h-11 w-full items-center gap-3 text-left transition"
                  >
                    {mat.listo ? (
                      <CheckSquare className="h-5 w-5 shrink-0 text-[var(--app-success)]" />
                    ) : (
                      <Square className="h-5 w-5 shrink-0 text-[var(--app-text-dim)]" />
                    )}
                    <span
                      className={`min-w-0 flex-1 break-words text-sm ${
                        mat.listo ? 'text-[var(--app-text-dim)] line-through' : 'text-[var(--app-text-strong)]'
                      }`}
                    >
                      {mat.item}
                    </span>
                  </button>
                  <label className="mt-2 flex min-h-11 items-center gap-3 border-t border-[var(--app-border-soft)] pt-2 text-sm font-semibold text-[var(--app-text-secondary)]">
                    Cantidad
                    <input
                      aria-label={`Cantidad de ${mat.item}`}
                      value={mat.cantidad ?? ''}
                      onChange={(event) => cambiarCantidad(idx, event.target.value)}
                      placeholder="Sin definir"
                      className="min-h-10 min-w-0 flex-1 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3 text-[var(--app-text)]"
                    />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Planos y fotos */}
        <section className="space-y-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--app-text-muted)]">
            Planos y fotos
          </h2>
          {archivos.length === 0 ? (
            <p className="text-sm text-[var(--app-text-muted)]">No hay planos ni fotos subidas.</p>
          ) : (
            <div className="space-y-3">
              {archivos.map((arc) => {
                const esImagen =
                  arc.tipo === 'imagen' ||
                  /\.(jpg|jpeg|png|webp|gif)$/i.test(arc.nombre_archivo)

                return (
                  <div
                    key={arc.id}
                    className="space-y-2 rounded-xl border border-[var(--app-border-soft)] bg-[var(--app-surface-muted)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 truncate text-sm font-semibold text-[var(--app-text-strong)]">
                        <FileText className="h-4 w-4 shrink-0 text-[var(--app-accent)]" />
                        <span className="truncate">{arc.nombre_archivo}</span>
                      </span>
                      {arc.signedUrl && (
                        <a
                          href={arc.signedUrl}
                          {...(arc.categoria === 'dar' || arc.categoria === 'plano'
                            ? { download: arc.nombre_archivo }
                            : { target: '_blank', rel: 'noopener noreferrer' })}
                          className="flex min-h-10 shrink-0 items-center gap-1 rounded-lg bg-[var(--app-accent-soft)] px-3 text-xs font-bold text-[var(--app-accent-text)]"
                        >
                          {arc.categoria === 'dar' ? 'Descargar DAR original' : arc.categoria === 'plano' ? 'Descargar plano' : 'Abrir'}
                          {arc.categoria !== 'dar' && arc.categoria !== 'plano' && <ExternalLink className="w-3.5 h-3.5" />}
                        </a>
                      )}
                    </div>

                    {esImagen && arc.signedUrl && (
                      <a href={arc.signedUrl} target="_blank" rel="noopener noreferrer">
                        <Image
                          src={arc.signedUrl}
                          alt={arc.nombre_archivo}
                          width={1000}
                          height={750}
                          unoptimized
                          className="max-h-80 w-full rounded-lg bg-[var(--app-neutral)] object-contain"
                        />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <GestionObraClient
          trabajoId={trabajo.id}
          titulo={trabajo.titulo}
          cliente={trabajo.clientes?.nombre ?? 'Cliente'}
          direccion={trabajo.clientes?.direccion ?? null}
          tramiteInicial={{
            tipo: gestion.tipo,
            paso: gestion.paso,
            faltantes: gestion.faltantes ?? [],
            dar: gestion.dar,
            fases: gestion.fases,
            tarifa: gestion.tarifa,
            tension: gestion.tension,
            potencia: gestion.potencia,
            revision: gestion.revision ?? [],
            circuitos: gestion.circuitos,
          }}
        />
      </main>
    </div>
  )
}