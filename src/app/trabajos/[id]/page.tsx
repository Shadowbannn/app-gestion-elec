import { createClient } from '@/utils/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'
import DetalleTrabajoClient from '@/components/DetalleTrabajoClient'
import { Suspense } from 'react'

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function normalizarCircuitos(valor: unknown) {
  if (!Array.isArray(valor)) return []
  return valor.flatMap((circuito) => {
    if (!esRegistro(circuito)) return []
    return [{
      llave: typeof circuito.llave === 'string' ? circuito.llave : '',
      queCorta: typeof circuito.queCorta === 'string' ? circuito.queCorta : '',
      amperes: typeof circuito.amperes === 'string' || typeof circuito.amperes === 'number'
        ? String(circuito.amperes)
        : '',
      cable: typeof circuito.cable === 'string' ? circuito.cable : '',
    }]
  })
}

export default function TrabajoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen bg-[var(--app-bg)] px-5 pb-10"
          role="status"
          aria-label="Cargando el detalle de la obra"
        >
          <header className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 border-b border-[var(--app-border)]">
            <span className="h-10 w-10 rounded-full bg-[var(--app-border)]" />
            <span className="h-5 w-40 rounded bg-[var(--app-border)]" />
          </header>
          <main className="mx-auto max-w-7xl space-y-4 py-5">
            <div className="h-20 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
            <div className="h-40 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
            <div className="h-32 animate-pulse rounded-2xl bg-[var(--app-surface)]" />
          </main>
        </div>
      }
    >
      <TrabajoDetalle params={params} />
    </Suspense>
  )
}

async function TrabajoDetalle({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  await connection()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: trabajo, error } = await supabase
    .from('trabajos')
    .select(`
      id,
      titulo,
      estado,
      descripcion_tecnica,
      materiales,
      tipo_tramite,
      paso_tramite,
      tramite_faltantes,
      dar_enviado_cliente_at,
      dar_firmado_cliente_at,
      dar_firmado_empresa_at,
      dar_firmado_tecnico_at,
      dar_enviado_ute_at,
      suministro_fases,
      suministro_tarifa,
      suministro_tension,
      suministro_potencia,
      circuitos_tablero,
      revision_entrega,
      clientes (
        nombre,
        telefono,
        direccion,
        notas
      )
    `)
    .eq('id', id)
    .single()

  if (error || !trabajo) {
    notFound()
  }

  const { data: archivosRaw } = await supabase
    .from('archivos_trabajo')
    .select('id, nombre_archivo, ruta_storage, tipo, categoria')
    .eq('trabajo_id', id)
    .order('created_at', { ascending: false })

  const archivosConUrl = await Promise.all(
    (archivosRaw || []).map(async (arc) => {
      const { data: signed } = await supabase.storage
        .from('planos')
        .createSignedUrl(arc.ruta_storage, 3600,
          arc.categoria === 'dar' || arc.categoria === 'plano'
            ? { download: arc.nombre_archivo }
            : undefined
        )

      return {
        ...arc,
        signedUrl: signed?.signedUrl || null,
      }
    })
  )

  const clienteNormalizado = Array.isArray(trabajo.clientes)
    ? trabajo.clientes[0] || null
    : trabajo.clientes

  return (
    <DetalleTrabajoClient
      trabajo={{
        ...trabajo,
        clientes: clienteNormalizado,
      }}
      archivos={archivosConUrl}
      gestion={{
        tipo: trabajo.tipo_tramite,
        paso: trabajo.paso_tramite,
        faltantes: trabajo.tramite_faltantes,
        dar: [
          trabajo.dar_enviado_cliente_at,
          trabajo.dar_firmado_cliente_at,
          trabajo.dar_firmado_empresa_at,
          trabajo.dar_firmado_tecnico_at,
          trabajo.dar_enviado_ute_at,
        ],
        fases: trabajo.suministro_fases,
        tarifa: trabajo.suministro_tarifa,
        tension: trabajo.suministro_tension,
        potencia: trabajo.suministro_potencia,
        revision: trabajo.revision_entrega,
        circuitos: normalizarCircuitos(trabajo.circuitos_tablero),
      }}
    />
  )
}