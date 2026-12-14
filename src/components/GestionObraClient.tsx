'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import {
  AlertTriangle,
  CalendarDays,
  Download,
  FileCheck2,
  FileText,
  HardHat,
  Loader2,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

const ETAPAS = [
  'Ingreso',
  'Reunir documentación',
  'Revisión técnica',
  'Enviado a UTE',
  'Observaciones',
  'Aprobado',
  'Ejecución',
  'Cierre',
] as const

const TIPOS_TRAMITE = [
  ['suministro_nuevo', 'Suministro nuevo'],
  ['aumento_potencia', 'Aumento de potencia'],
  ['reduccion_potencia', 'Reducción de potencia'],
  ['rehabilitacion', 'Rehabilitación'],
  ['modificacion_enlace', 'Modificación de enlace'],
  ['provisorio_obra', 'Provisorio de obra'],
] as const

const DOCUMENTOS = [
  ['dar', 'DAR'],
  ['cedula_cliente', 'Cédula del cliente'],
  ['carta_poder', 'Carta poder'],
  ['papeles_empresa', 'Papeles de la empresa'],
  ['certificado_bps', 'Certificado BPS'],
  ['certificado_dgi', 'Certificado DGI'],
  ['plano', 'Plano'],
  ['foto_obra', 'Foto de obra'],
  ['otro', 'Otro'],
] as const

const REVISION_INICIAL = [
  'Circuitos probados',
  'Puesta a tierra verificada',
  'Diferencial probado',
  'Tablero identificado',
  'Área de trabajo limpia',
  'Informe entregado al cliente',
]

interface ArchivoObra {
  id: string
  nombre_archivo: string
  ruta_storage: string
  tipo: string | null
  categoria: string
  fecha_documento: string | null
  fecha_vencimiento: string | null
  ambiente: string | null
  signedUrl: string | null
}

interface Medicion {
  id: string
  tipo: string
  valor: string
  unidad: string | null
  lugar: string | null
  resultado: string
  medido_at: string
  foto_archivo_id: string | null
}

interface CircuitoTablero {
  llave: string
  queCorta: string
  amperes: string
  cable: string
}

interface Visita {
  id: string
  titulo: string
  notas: string | null
  inicio: string
}

interface Movimiento {
  id: string
  tipo: string
  concepto: string
  importe: number
  moneda: 'UYU' | 'USD'
  fecha: string
}

interface ItemPresupuesto {
  concepto: string
  cantidad: number
  precio: number
}

interface Presupuesto {
  id: string
  numero: number
  moneda: 'UYU' | 'USD'
  items: ItemPresupuesto[]
  validez_hasta: string | null
  notas: string | null
  created_at: string
}

interface GestionObraProps {
  trabajoId: string
  titulo: string
  cliente: string
  direccion: string | null
  tramiteInicial: {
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

function fechaLocal(fecha = new Date()) {
  const ajuste = fecha.getTimezoneOffset() * 60_000
  return new Date(fecha.getTime() - ajuste).toISOString().slice(0, 16)
}

function isoHoy() {
  return fechaLocal().slice(0, 10)
}

function nombreCategoria(categoria: string) {
  return DOCUMENTOS.find(([valor]) => valor === categoria)?.[1] ?? categoria
}

function nombrePrueba(tipo: string) {
  const pruebas: Record<string, string> = {
    puesta_tierra: 'Puesta a tierra',
    aislacion: 'Aislación',
    disparo_diferencial: 'Disparo del diferencial',
  }
  return pruebas[tipo] ?? tipo.replaceAll('_', ' ')
}

function nombreResultado(resultado: string) {
  const resultados: Record<string, string> = {
    sin_resultado: 'Sin evaluar',
    correcto: 'Correcto',
    observacion: 'Con observaciones',
    no_correcto: 'No correcto',
  }
  return resultados[resultado] ?? resultado.replaceAll('_', ' ')
}

function vencimientoProximo(fecha: string | null, ahora: number | null) {
  if (!fecha || ahora === null) return false
  const dias = (new Date(`${fecha}T00:00:00`).getTime() - ahora) / 86_400_000
  return dias <= 30
}

export default function GestionObraClient({
  trabajoId,
  titulo,
  cliente,
  direccion,
  tramiteInicial,
}: GestionObraProps) {
  const supabase = createClient()
  const [ahora, setAhora] = useState<number | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const [tipoTramite, setTipoTramite] = useState(tramiteInicial.tipo)
  const [pasoTramite, setPasoTramite] = useState(tramiteInicial.paso)
  const [faltantesTexto, setFaltantesTexto] = useState(tramiteInicial.faltantes.join('\n'))
  const [dar, setDar] = useState(tramiteInicial.dar)
  const [fases, setFases] = useState(tramiteInicial.fases?.toString() ?? '')
  const [tarifa, setTarifa] = useState(tramiteInicial.tarifa ?? '')
  const [tension, setTension] = useState(tramiteInicial.tension ?? '')
  const [potencia, setPotencia] = useState(tramiteInicial.potencia?.toString() ?? '')
  const [circuitos, setCircuitos] = useState<CircuitoTablero[]>(tramiteInicial.circuitos)
  const [revision, setRevision] = useState(
    tramiteInicial.revision.length > 0
      ? tramiteInicial.revision
      : REVISION_INICIAL.map((item) => ({ item, listo: false }))
  )
  const [nuevoItemRevision, setNuevoItemRevision] = useState('')

  const [archivos, setArchivos] = useState<ArchivoObra[]>([])
  const [mediciones, setMediciones] = useState<Medicion[]>([])
  const [visitas, setVisitas] = useState<Visita[]>([])
  const [movimientos, setMovimientos] = useState<Movimiento[]>([])
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([])
  const [categoriaArchivo, setCategoriaArchivo] = useState('dar')
  const [fechaDocumento, setFechaDocumento] = useState('')
  const [fechaVencimiento, setFechaVencimiento] = useState('')
  const [ambiente, setAmbiente] = useState('')
  const [medicionTipo, setMedicionTipo] = useState('puesta_tierra')
  const [medicionValor, setMedicionValor] = useState('')
  const [medicionUnidad, setMedicionUnidad] = useState('')
  const [medicionLugar, setMedicionLugar] = useState('')
  const [medicionResultado, setMedicionResultado] = useState('sin_resultado')
  const [medicionFecha, setMedicionFecha] = useState('')
  const [medicionFoto, setMedicionFoto] = useState<File | null>(null)
  const [visitaTitulo, setVisitaTitulo] = useState('')
  const [visitaInicio, setVisitaInicio] = useState('')
  const [visitaNotas, setVisitaNotas] = useState('')
  const [movimientoTipo, setMovimientoTipo] = useState('sena')
  const [movimientoConcepto, setMovimientoConcepto] = useState('')
  const [movimientoImporte, setMovimientoImporte] = useState('')
  const [monedaMovimiento, setMonedaMovimiento] = useState<'UYU' | 'USD'>('UYU')
  const [moneda, setMoneda] = useState<'UYU' | 'USD'>('UYU')
  const [lineasTexto, setLineasTexto] = useState('')
  const [validez, setValidez] = useState('')
  const [notasPresupuesto, setNotasPresupuesto] = useState('')
  const [presupuestoActivo, setPresupuestoActivo] = useState<string | null>(null)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setAhora(Date.now()))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const recargarDatos = useCallback(async () => {
    const [archivosResult, medicionesResult, visitasResult, movimientosResult, presupuestosResult] =
      await Promise.all([
        supabase
          .from('archivos_trabajo')
          .select('id, nombre_archivo, ruta_storage, tipo, categoria, fecha_documento, fecha_vencimiento, ambiente')
          .eq('trabajo_id', trabajoId)
          .order('created_at', { ascending: false }),
        supabase
          .from('mediciones_trabajo')
          .select('id, tipo, valor, unidad, lugar, resultado, medido_at, foto_archivo_id')
          .eq('trabajo_id', trabajoId)
          .order('medido_at', { ascending: false }),
        supabase
          .from('visitas_trabajo')
          .select('id, titulo, notas, inicio')
          .eq('trabajo_id', trabajoId)
          .order('inicio', { ascending: true }),
        supabase
          .from('movimientos_obra')
          .select('id, tipo, concepto, importe, moneda, fecha')
          .eq('trabajo_id', trabajoId)
          .order('fecha', { ascending: false }),
        supabase
          .from('presupuestos_obra')
          .select('id, numero, moneda, items, validez_hasta, notas, created_at')
          .eq('trabajo_id', trabajoId)
          .order('numero', { ascending: false }),
      ])

    const failed = [
      archivosResult.error,
      medicionesResult.error,
      visitasResult.error,
      movimientosResult.error,
      presupuestosResult.error,
    ].find(Boolean)
    if (failed) throw failed

    const archivosConUrl = await Promise.all((archivosResult.data ?? []).map(async (archivo) => {
      const { data: signed, error: signedError } = await supabase.storage
        .from('planos')
        .createSignedUrl(archivo.ruta_storage, 3600,
          archivo.categoria === 'dar' || archivo.categoria === 'plano'
            ? { download: archivo.nombre_archivo }
            : undefined
        )
      if (signedError) throw new Error(`No se pudo abrir ${archivo.nombre_archivo}: ${signedError.message}`)
      return { ...archivo, signedUrl: signed.signedUrl }
    }))
    setArchivos(archivosConUrl)
    setMediciones((medicionesResult.data ?? []) as Medicion[])
    setVisitas(visitasResult.data ?? [])
    setMovimientos((movimientosResult.data ?? []) as Movimiento[])
    setPresupuestos((presupuestosResult.data ?? []) as Presupuesto[])
  }, [supabase, trabajoId])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFechaDocumento((fecha) => fecha || isoHoy())
      setVisitaInicio((inicio) => inicio || fechaLocal())
      setMedicionFecha((fecha) => fecha || fechaLocal())
      void recargarDatos().catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos de obra.')
      })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [recargarDatos])

  const vencimientos = useMemo(
    () => archivos
      .filter((archivo) => vencimientoProximo(archivo.fecha_vencimiento, ahora))
      .sort((a, b) => (a.fecha_vencimiento ?? '').localeCompare(b.fecha_vencimiento ?? '')),
    [archivos, ahora]
  )
  const movimientosConSaldo = useMemo(() => {
    const saldo: Record<'UYU' | 'USD', number> = { UYU: 0, USD: 0 }
    return [...movimientos]
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id))
      .map((movimiento) => {
        const esCobro = movimiento.tipo === 'sena' || movimiento.tipo === 'cobro_saldo'
        saldo[movimiento.moneda] += (esCobro ? 1 : -1) * Number(movimiento.importe)
        return { ...movimiento, esCobro, saldo: saldo[movimiento.moneda] }
      })
  }, [movimientos])
  const resumenFinanciero = (['UYU', 'USD'] as const)
    .map((divisa) => {
      const cobrado = movimientos
        .filter((movimiento) => movimiento.moneda === divisa && (movimiento.tipo === 'sena' || movimiento.tipo === 'cobro_saldo'))
        .reduce((total, movimiento) => total + Number(movimiento.importe), 0)
      const gastos = movimientos
        .filter((movimiento) => movimiento.moneda === divisa && (movimiento.tipo === 'gasto_materiales' || movimiento.tipo === 'gasto_otro'))
        .reduce((total, movimiento) => total + Number(movimiento.importe), 0)
      const presupuesto = presupuestos.find((item) => item.moneda === divisa)
      const totalPresupuestado = presupuesto
        ? (presupuesto.items as ItemPresupuesto[]).reduce((total, item) => total + item.cantidad * item.precio, 0)
        : null
      return {
        divisa,
        cobrado,
        gastos,
        saldo: totalPresupuestado === null ? null : totalPresupuestado - cobrado,
      }
    })
    .filter((resumen) => resumen.cobrado > 0 || resumen.gastos > 0 || resumen.saldo !== null)
  const presupuestoSeleccionado = presupuestos.find((item) => item.id === presupuestoActivo)
  const fotosInforme = archivos.filter(
    (archivo) =>
      archivo.tipo === 'imagen' &&
      (archivo.categoria === 'foto_obra' || archivo.categoria === 'plano')
  )
  const itemsPresupuesto = (presupuestoSeleccionado?.items ?? []) as ItemPresupuesto[]
  const totalPresupuesto = itemsPresupuesto.reduce(
    (total, item) => total + item.cantidad * item.precio,
    0
  )

  function actualizarCircuito(
    index: number,
    campo: keyof CircuitoTablero,
    valor: string
  ) {
    setCircuitos((actuales) =>
      actuales.map((circuito, posicion) =>
        posicion === index ? { ...circuito, [campo]: valor } : circuito
      )
    )
  }

  function agregarCircuito() {
    setCircuitos((actuales) => [...actuales, { llave: '', queCorta: '', amperes: '', cable: '' }])
  }

  async function guardarTramite() {
    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      const { error: updateError } = await supabase.from('trabajos').update({
        tipo_tramite: tipoTramite,
        paso_tramite: pasoTramite,
        tramite_faltantes: faltantesTexto.split('\n').map((item) => item.trim()).filter(Boolean),
        circuitos_tablero: circuitos,
        suministro_fases: fases ? Number(fases) : null,
        suministro_tarifa: tarifa || null,
        suministro_tension: tension || null,
        suministro_potencia: potencia ? Number(potencia) : null,
        revision_entrega: revision,
      }).eq('id', trabajoId)
      if (updateError) throw updateError
      setMensaje('Trámite actualizado.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el trámite.')
    } finally {
      setGuardando(false)
    }
  }

  async function copiarFichaTecnica() {
    const texto = [
      `Fases: ${fases || 'sin especificar'}`,
      `Tarifa: ${tarifa || 'sin especificar'}`,
      `Tensión: ${tension || 'sin especificar'}`,
      `Potencia contratada: ${potencia ? `${potencia} kW` : 'sin especificar'}`,
    ].join('\n')
    try {
      if (!navigator.clipboard) throw new Error('El navegador no permite copiar al portapapeles en este contexto.')
      await navigator.clipboard.writeText(texto)
      setMensaje('Ficha técnica copiada. Ya puedes pegarla en el formulario de UTE.')
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo copiar la ficha técnica.')
    }
  }

  async function guardarEstadoDar(indice: number, activado: boolean) {
    const nombres = [
      'dar_enviado_cliente_at',
      'dar_firmado_cliente_at',
      'dar_firmado_empresa_at',
      'dar_firmado_tecnico_at',
      'dar_enviado_ute_at',
    ]
    const actualizados = [...dar]
    actualizados[indice] = activado ? new Date().toISOString() : null
    setDar(actualizados)
    try {
      const { error: updateError } = await supabase
        .from('trabajos')
        .update({ [nombres[indice]]: actualizados[indice] })
        .eq('id', trabajoId)
      if (updateError) throw updateError
      setMensaje('Seguimiento del DAR actualizado.')
      setError('')
    } catch (e) {
      setDar(dar)
      setError(e instanceof Error ? e.message : 'No se pudo guardar el estado del DAR.')
    }
  }

  async function guardarArchivo(file: File, categoria = categoriaArchivo, ambienteFoto = ambiente): Promise<string> {
    const ruta = `${trabajoId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`
    const { error: uploadError } = await supabase.storage
      .from('planos')
      .upload(ruta, file, { contentType: file.type || undefined, upsert: false })
    if (uploadError) throw uploadError

    const { data: archivo, error: insertError } = await supabase
      .from('archivos_trabajo')
      .insert({
        trabajo_id: trabajoId,
        nombre_archivo: file.name,
        ruta_storage: ruta,
        tipo: file.type.includes('pdf')
          ? 'plano_pdf'
          : file.type.startsWith('image/')
            ? 'imagen'
            : 'documento',
        categoria,
        fecha_documento: categoria === 'carta_poder' ? fechaDocumento : null,
        fecha_vencimiento: categoria === 'carta_poder'
          ? null
          : fechaVencimiento || null,
        ambiente: ambienteFoto || null,
      })
      .select('id')
      .single()

    if (insertError) {
      await supabase.storage.from('planos').remove([ruta])
      throw insertError
    }

    await recargarDatos()
    return archivo.id
  }

  async function guardarMedicion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGuardando(true)
    setError('')
    try {
      let fotoId: string | null = null
      if (medicionFoto) {
        fotoId = await guardarArchivo(medicionFoto, 'foto_obra', 'Medición')
      }
      const { error: insertError } = await supabase.from('mediciones_trabajo').insert({
        trabajo_id: trabajoId,
        tipo: medicionTipo,
        valor: medicionValor.trim(),
        unidad: medicionUnidad.trim() || null,
        lugar: medicionLugar.trim() || null,
        resultado: medicionResultado,
        medido_at: medicionFecha ? new Date(medicionFecha).toISOString() : new Date().toISOString(),
        foto_archivo_id: fotoId,
      })
      if (insertError) throw insertError
      await recargarDatos()
      setMedicionValor('')
      setMedicionUnidad('')
      setMedicionLugar('')
      setMedicionResultado('sin_resultado')
      setMedicionFecha(fechaLocal())
      setMedicionFoto(null)
      setMensaje('Medición guardada.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar la medición.')
    } finally {
      setGuardando(false)
    }
  }

  async function guardarVisita(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGuardando(true)
    setError('')
    try {
      const { error: insertError } = await supabase.from('visitas_trabajo').insert({
        trabajo_id: trabajoId,
        titulo: visitaTitulo.trim(),
        notas: visitaNotas.trim() || null,
        inicio: new Date(visitaInicio).toISOString(),
      })
      if (insertError) throw insertError
      await recargarDatos()
      setVisitaTitulo('')
      setVisitaNotas('')
      setMensaje('Visita agendada.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo agendar la visita.')
    } finally {
      setGuardando(false)
    }
  }

  async function guardarMovimiento(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGuardando(true)
    setError('')
    try {
      const { error: insertError } = await supabase.from('movimientos_obra').insert({
        trabajo_id: trabajoId,
        tipo: movimientoTipo,
        concepto: movimientoConcepto.trim(),
        importe: Number(movimientoImporte),
        moneda: monedaMovimiento,
        fecha: isoHoy(),
      })
      if (insertError) throw insertError
      await recargarDatos()
      setMovimientoConcepto('')
      setMovimientoImporte('')
      setMensaje('Movimiento registrado.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar el movimiento.')
    } finally {
      setGuardando(false)
    }
  }

  async function guardarPresupuesto(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGuardando(true)
    setError('')
    try {
      const items = lineasTexto.split('\n').map((linea) => {
        const [concepto, cantidadTexto, precioTexto] = linea.split('|').map((parte) => parte.trim())
        const cantidad = Number(cantidadTexto)
        const precio = Number(precioTexto)
        if (!concepto || !Number.isFinite(cantidad) || cantidad <= 0 || !Number.isFinite(precio) || precio < 0) {
          throw new Error('Usa una línea por ítem: concepto | cantidad | precio unitario.')
        }
        return { concepto, cantidad, precio }
      }).filter(Boolean)
      if (items.length === 0) throw new Error('Agrega al menos un ítem al presupuesto.')

      const { error: insertError } = await supabase.from('presupuestos_obra').insert({
        trabajo_id: trabajoId,
        numero: (presupuestos[0]?.numero ?? 0) + 1,
        moneda,
        items,
        validez_hasta: validez || null,
        notas: notasPresupuesto.trim() || null,
      })
      if (insertError) throw insertError
      await recargarDatos()
      setLineasTexto('')
      setNotasPresupuesto('')
      setMensaje('Presupuesto creado.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear el presupuesto.')
    } finally {
      setGuardando(false)
    }
  }

  async function imprimir(selector: string) {
    const tituloAnterior = document.title
    const nombreDocumento: Record<string, string> = {
      'presupuesto-imprimible': `Presupuesto - ${titulo}`,
      'informe-entrega': `Informe de entrega - ${titulo}`,
      'etiqueta-tablero': `Etiqueta del tablero - ${titulo}`,
      'lista-materiales': `Materiales - ${titulo}`,
      'estado-cuenta': `Estado de cuenta - ${titulo}`,
    }
    document.title = nombreDocumento[selector] ?? titulo
    document.body.dataset.printTarget = selector
    if (selector === 'informe-entrega') {
      const imagenes = Array.from(document.querySelectorAll<HTMLImageElement>('.informe-entrega img'))
      const resultados = await Promise.all(imagenes.map((imagen) => new Promise<boolean>((resolve) => {
        imagen.loading = 'eager'
        if (imagen.complete) {
          resolve(imagen.naturalWidth > 0)
          return
        }

        const timeout = window.setTimeout(() => resolve(false), 10_000)
        const completar = () => {
          window.clearTimeout(timeout)
          resolve(imagen.naturalWidth > 0)
        }
        imagen.addEventListener('load', completar, { once: true })
        imagen.addEventListener('error', completar, { once: true })
      })))
      const fallidas = resultados.filter((cargada) => !cargada).length
      if (fallidas > 0) {
        setError(`No se pudieron cargar ${fallidas} imagen(es) para el informe. Comprueba la conexión e inténtalo de nuevo.`)
      }
    }
    window.print()
    window.setTimeout(() => {
      delete document.body.dataset.printTarget
      document.title = tituloAnterior
    }, 500)
  }

  function formatoImporte(valor: number, divisa: string) {
    return new Intl.NumberFormat('es-UY', {
      style: 'currency',
      currency: divisa,
      maximumFractionDigits: 2,
    }).format(valor)
  }

  const claseInput = 'min-h-11 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3 text-sm'
  const claseBoton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 text-sm font-bold text-white disabled:opacity-60'
  const claseSeccion = 'space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5'

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-xl bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
          {error}
        </p>
      )}
      {mensaje && (
        <p role="status" className="rounded-xl bg-[var(--app-success-soft)] p-3 text-sm text-[var(--app-success)]">
          {mensaje}
        </p>
      )}

      {vencimientos.length > 0 && (
        <section className="rounded-2xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-4">
          <h2 className="flex items-center gap-2 font-bold text-[var(--app-danger-text)]">
            <AlertTriangle className="h-5 w-5" /> Documentos por vencer
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-[var(--app-danger-text)]">
            {vencimientos.map((archivo) => (
              <li key={archivo.id}>{nombreCategoria(archivo.categoria)} · {archivo.nombre_archivo} · vence {archivo.fecha_vencimiento}</li>
            ))}
          </ul>
        </section>
      )}

      <details className={claseSeccion} open>
        <summary className="flex cursor-pointer list-none items-center gap-3 font-bold">
          <HardHat className="h-5 w-5 text-[var(--app-accent)]" /> Trámite UTE y ficha técnica
        </summary>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-semibold">Tipo de trámite
            <select className={claseInput} value={tipoTramite} onChange={(e) => setTipoTramite(e.target.value)}>
              {TIPOS_TRAMITE.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Etapa
            <select className={claseInput} value={pasoTramite} onChange={(e) => setPasoTramite(e.target.value)}>
              {ETAPAS.map((etapa) => <option key={etapa}>{etapa}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">Qué falta (un pendiente por línea)
            <textarea className="min-h-24 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] p-3 text-sm" value={faltantesTexto} onChange={(e) => setFaltantesTexto(e.target.value)} />
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Fases
            <select className={claseInput} value={fases} onChange={(e) => setFases(e.target.value)}>
              <option value="">Sin especificar</option><option value="1">Monofásica</option><option value="2">Bifásica</option><option value="3">Trifásica</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Tarifa
            <input className={claseInput} value={tarifa} onChange={(e) => setTarifa(e.target.value)} placeholder="Ej. residencial" />
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Tensión
            <input className={claseInput} value={tension} onChange={(e) => setTension(e.target.value)} placeholder="Ej. 230 V" />
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Potencia contratada (kW)
            <input className={claseInput} min="0" step="0.01" type="number" value={potencia} onChange={(e) => setPotencia(e.target.value)} />
          </label>
          <button type="button" className="min-h-11 rounded-xl bg-[var(--app-neutral)] px-4 text-sm font-bold text-[var(--app-text-strong)] sm:col-span-2" onClick={() => void copiarFichaTecnica()}>
            Copiar ficha técnica para UTE
          </button>
        </div>

        <section className="space-y-3 rounded-xl bg-[var(--app-surface-muted)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Circuitos del tablero</h3>
              <p className="mt-1 text-xs text-[var(--app-text-muted)]">Llave, circuito que corta y cable instalado.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={agregarCircuito} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--app-neutral)] px-3 text-sm font-bold">
                <Plus className="h-4 w-4" /> Agregar circuito
              </button>
              <button
                type="button"
                disabled={circuitos.length === 0}
                onClick={() => void imprimir('etiqueta-tablero')}
                className="no-print inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--app-accent)] px-3 text-sm font-bold text-white disabled:opacity-50"
              >
                <Printer className="h-4 w-4" /> Descargar etiqueta PDF
              </button>
            </div>
          </div>
          {circuitos.length === 0 ? (
            <p className="text-sm text-[var(--app-text-muted)]">Todavía no hay circuitos. Agrégalos para preparar la etiqueta del tablero.</p>
          ) : (
            <>
              <div className="space-y-3">
                {circuitos.map((circuito, index) => (
                  <article key={index} className="space-y-2 rounded-lg border border-[var(--app-border-soft)] p-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold">Circuito {index + 1}</h4>
                      <button type="button" aria-label={`Quitar circuito ${index + 1}`} onClick={() => setCircuitos((actuales) => actuales.filter((_, posicion) => posicion !== index))} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-[var(--app-danger-soft)] text-[var(--app-danger-text)]">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1 text-xs font-semibold">Llave
                        <input aria-label={`Llave del circuito ${index + 1}`} className={claseInput} value={circuito.llave} onChange={(e) => actualizarCircuito(index, 'llave', e.target.value)} />
                      </label>
                      <label className="space-y-1 text-xs font-semibold">Amperes
                        <input aria-label={`Amperes del circuito ${index + 1}`} className={claseInput} value={circuito.amperes} onChange={(e) => actualizarCircuito(index, 'amperes', e.target.value)} />
                      </label>
                      <label className="col-span-2 space-y-1 text-xs font-semibold">Qué corta
                        <input aria-label={`Qué corta el circuito ${index + 1}`} className={claseInput} value={circuito.queCorta} onChange={(e) => actualizarCircuito(index, 'queCorta', e.target.value)} />
                      </label>
                      <label className="col-span-2 space-y-1 text-xs font-semibold">Cable
                        <input aria-label={`Cable del circuito ${index + 1}`} className={claseInput} value={circuito.cable} onChange={(e) => actualizarCircuito(index, 'cable', e.target.value)} />
                      </label>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <div className="print-document etiqueta-tablero-print">
          <h1 className="text-xl font-extrabold">{titulo}</h1>
          <p className="mt-1 text-sm">{cliente} · Etiqueta del tablero</p>
          <table className="mt-4 w-full border-collapse text-left text-sm">
            <thead>
              <tr><th className="border-b border-black py-2 pr-2">Llave</th><th className="border-b border-black px-2 py-2">Qué corta</th><th className="border-b border-black px-2 py-2">Amperes</th><th className="border-b border-black px-2 py-2">Cable</th></tr>
            </thead>
            <tbody>
              {circuitos.map((circuito, index) => (
                <tr key={index}><td className="border-b border-gray-300 py-2 pr-2">{circuito.llave || '—'}</td><td className="border-b border-gray-300 px-2 py-2">{circuito.queCorta || '—'}</td><td className="border-b border-gray-300 px-2 py-2">{circuito.amperes ? `${circuito.amperes} A` : '—'}</td><td className="border-b border-gray-300 px-2 py-2">{circuito.cable || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-2 rounded-xl bg-[var(--app-surface-muted)] p-3">
          <h3 className="text-sm font-bold">Seguimiento del DAR</h3>
          {[
            'Enviado al cliente',
            'Firmado por el cliente',
            'Firmado por la firma',
            'Firmado por el técnico',
            'Enviado a UTE',
          ].map((label, index) => (
            <label key={label} className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={Boolean(dar[index])}
                onChange={(event) => void guardarEstadoDar(index, event.target.checked)}
                className="h-5 w-5 accent-[var(--app-accent)]"
              />
              <span className="flex-1">{label}</span>
              {dar[index] && <span className="text-xs text-[var(--app-text-muted)]">{new Date(dar[index]!).toLocaleDateString('es-UY')}</span>}
            </label>
          ))}
        </div>

        <div className="space-y-2 rounded-xl bg-[var(--app-surface-muted)] p-3">
          <h3 className="text-sm font-bold">Revisión antes de entregar</h3>
          {revision.map((item, index) => (
            <label key={`${item.item}-${index}`} className="flex min-h-10 items-center gap-3 text-sm">
              <input type="checkbox" checked={item.listo} onChange={(e) => setRevision((prev) => prev.map((entry, i) => i === index ? { ...entry, listo: e.target.checked } : entry))} className="h-5 w-5 accent-[var(--app-accent)]" />
              <span className={item.listo ? 'text-[var(--app-text-muted)] line-through' : ''}>{item.item}</span>
            </label>
          ))}
          <div className="flex gap-2">
            <input aria-label="Nuevo elemento de revisión" className={claseInput} value={nuevoItemRevision} onChange={(e) => setNuevoItemRevision(e.target.value)} placeholder="Agregar comprobación" />
            <button type="button" aria-label="Agregar a la lista" className="min-h-11 min-w-11 rounded-xl bg-[var(--app-neutral)]" onClick={() => {
              const item = nuevoItemRevision.trim()
              if (!item) return
              setRevision((prev) => [...prev, { item, listo: false }])
              setNuevoItemRevision('')
            }}><Plus className="mx-auto h-4 w-4" /></button>
          </div>
        </div>
        <button type="button" className={claseBoton} disabled={guardando} onClick={() => void guardarTramite()}>
          {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Guardar trámite y revisión
        </button>
      </details>

      <details className={claseSeccion}>
        <summary className="flex cursor-pointer list-none items-center gap-3 font-bold">
          <FileText className="h-5 w-5 text-[var(--app-accent)]" /> Documentos de la obra
        </summary>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-semibold">Tipo de documento
            <select className={claseInput} value={categoriaArchivo} onChange={(e) => setCategoriaArchivo(e.target.value)}>
              {DOCUMENTOS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {categoriaArchivo === 'carta_poder' && (
            <label className="space-y-1.5 text-sm font-semibold">Fecha de emisión (vigencia máxima: 180 días)
              <input className={claseInput} type="date" value={fechaDocumento} onChange={(e) => setFechaDocumento(e.target.value)} />
            </label>
          )}
          {(categoriaArchivo === 'certificado_bps' || categoriaArchivo === 'certificado_dgi') && (
            <label className="space-y-1.5 text-sm font-semibold">Fecha de vencimiento
              <input className={claseInput} type="date" value={fechaVencimiento} onChange={(e) => setFechaVencimiento(e.target.value)} />
            </label>
          )}
          {categoriaArchivo === 'foto_obra' && (
            <label className="space-y-1.5 text-sm font-semibold">Ambiente / ubicación
              <input className={claseInput} value={ambiente} onChange={(e) => setAmbiente(e.target.value)} placeholder="Ej. cocina, tablero, cañería" />
            </label>
          )}
          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] px-3 text-sm font-bold sm:col-span-2">
            <Plus className="h-4 w-4 text-[var(--app-accent)]" /> Adjuntar documento o tomar foto
            <input type="file" accept="image/*,.pdf,.doc,.docx" capture={categoriaArchivo === 'foto_obra' ? 'environment' : undefined} className="sr-only" onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              setGuardando(true)
              setError('')
              try {
                await guardarArchivo(file)
              } catch (uploadError) {
                setError(uploadError instanceof Error ? uploadError.message : 'No se pudo guardar el archivo.')
              } finally {
                setGuardando(false)
                e.target.value = ''
              }
            }} />
          </label>
        </div>
        <div className="space-y-2">
          {archivos.map((archivo) => (
            <article key={archivo.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--app-border-soft)] p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{archivo.nombre_archivo}</p>
                <p className="text-xs text-[var(--app-text-muted)]">
                  {nombreCategoria(archivo.categoria)}
                  {archivo.ambiente ? ` · ${archivo.ambiente}` : ''}
                  {archivo.fecha_vencimiento ? ` · vence ${archivo.fecha_vencimiento}` : ''}
                </p>
              </div>
              {(archivo.categoria === 'dar' || archivo.categoria === 'plano') && archivo.signedUrl && (
                <a
                  href={archivo.signedUrl}
                  download={archivo.nombre_archivo}
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-[var(--app-accent-soft)] px-3 text-xs font-bold text-[var(--app-accent-text)]"
                >
                  <Download className="h-4 w-4" />
                  {archivo.categoria === 'dar' ? 'DAR original' : 'Descargar plano'}
                </a>
              )}
            </article>
          ))}
        </div>
      </details>

      <details className={claseSeccion}>
        <summary className="flex cursor-pointer list-none items-center gap-3 font-bold">
          <FileCheck2 className="h-5 w-5 text-[var(--app-accent)]" /> Mediciones eléctricas
        </summary>
        <form onSubmit={(e) => void guardarMedicion(e)} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-semibold">Prueba
            <select className={claseInput} value={medicionTipo} onChange={(e) => setMedicionTipo(e.target.value)}>
              <option value="puesta_tierra">Puesta a tierra</option>
              <option value="aislacion">Aislación</option>
              <option value="disparo_diferencial">Disparo del diferencial</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Valor medido
            <input required className={claseInput} value={medicionValor} onChange={(e) => setMedicionValor(e.target.value)} placeholder="Valor medido" />
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Unidad
            <input className={claseInput} value={medicionUnidad} onChange={(e) => setMedicionUnidad(e.target.value)} placeholder="Ω, MΩ, ms…" />
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Lugar
            <input className={claseInput} value={medicionLugar} onChange={(e) => setMedicionLugar(e.target.value)} placeholder="Ej. tablero principal" />
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Resultado de la prueba
            <select className={claseInput} value={medicionResultado} onChange={(e) => setMedicionResultado(e.target.value)}>
              <option value="sin_resultado">Sin evaluar</option>
              <option value="correcto">Correcto</option>
              <option value="observacion">Con observaciones</option>
              <option value="no_correcto">No correcto</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Fecha y hora
            <input required className={claseInput} type="datetime-local" value={medicionFecha} onChange={(e) => setMedicionFecha(e.target.value)} />
          </label>
          <label className="flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-[var(--app-border-muted)] px-3 text-sm font-semibold">
            {medicionFoto ? medicionFoto.name : 'Foto de la medición'}
            <input className="sr-only" type="file" accept="image/*" capture="environment" onChange={(e) => setMedicionFoto(e.target.files?.[0] ?? null)} />
          </label>
          <button type="submit" disabled={guardando} className={`${claseBoton} sm:col-span-2`}>{guardando ? 'Guardando…' : 'Guardar medición'}</button>
        </form>
        <ul className="divide-y divide-[var(--app-border-soft)]">
          {mediciones.map((medicion) => (
            <li key={medicion.id} className="flex justify-between gap-3 py-2 text-sm">
              <span>{nombrePrueba(medicion.tipo)} · <b>{medicion.valor} {medicion.unidad}</b><small className="block text-xs text-[var(--app-text-muted)]">{medicion.lugar || 'Sin lugar'} · {nombreResultado(medicion.resultado)}</small></span>
              <time className="shrink-0 text-xs text-[var(--app-text-muted)]">{new Date(medicion.medido_at).toLocaleDateString('es-UY')}</time>
            </li>
          ))}
        </ul>
      </details>

      <details className={claseSeccion}>
        <summary className="flex cursor-pointer list-none items-center gap-3 font-bold">
          <CalendarDays className="h-5 w-5 text-[var(--app-accent)]" /> Agenda de visitas
        </summary>
        <form onSubmit={(e) => void guardarVisita(e)} className="grid gap-3 sm:grid-cols-2">
          <input required aria-label="Motivo de la visita" className={claseInput} value={visitaTitulo} onChange={(e) => setVisitaTitulo(e.target.value)} placeholder="Motivo de la visita" />
          <input required aria-label="Fecha y hora" className={claseInput} type="datetime-local" value={visitaInicio} onChange={(e) => setVisitaInicio(e.target.value)} />
          <textarea aria-label="Notas para la visita" className="min-h-20 rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] p-3 text-sm sm:col-span-2" value={visitaNotas} onChange={(e) => setVisitaNotas(e.target.value)} placeholder="Notas" />
          {direccion && <a className="text-sm font-bold text-[var(--app-accent)] sm:col-span-2" href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(direccion)}`} target="_blank" rel="noreferrer">Dirección: {direccion}</a>}
          <button type="submit" disabled={guardando} className={`${claseBoton} sm:col-span-2`}>Agendar visita</button>
        </form>
        <div className="space-y-2">
          {visitas.map((visita) => (
            <article key={visita.id} className="rounded-xl bg-[var(--app-surface-muted)] p-3">
              <p className="text-sm font-bold">{visita.titulo}</p>
              <p className="mt-1 text-xs text-[var(--app-text-secondary)]">{new Date(visita.inicio).toLocaleString('es-UY')}</p>
              {visita.notas && <p className="mt-1 text-sm">{visita.notas}</p>}
            </article>
          ))}
        </div>
      </details>

      <details className={claseSeccion}>
        <summary className="flex cursor-pointer list-none items-center gap-3 font-bold">
          <Save className="h-5 w-5 text-[var(--app-accent)]" /> Presupuestos y cobros
        </summary>
        <div className="grid gap-3 sm:grid-cols-2">
          {resumenFinanciero.length === 0 ? (
            <p className="col-span-full text-sm text-[var(--app-text-muted)]">Todavía no hay cobros ni gastos registrados.</p>
          ) : resumenFinanciero.map((resumen) => (
            <div key={resumen.divisa} className="rounded-xl bg-[var(--app-surface-muted)] p-3">
              <p className="text-xs font-bold text-[var(--app-text-muted)]">{resumen.divisa}</p>
              <p className="mt-1 text-sm"><span className="text-[var(--app-text-muted)]">Cobrado </span><b>{formatoImporte(resumen.cobrado, resumen.divisa)}</b></p>
              <p className="mt-1 text-sm"><span className="text-[var(--app-text-muted)]">Gastos </span><b>{formatoImporte(resumen.gastos, resumen.divisa)}</b></p>
              {resumen.saldo !== null && <p className="mt-1 text-sm"><span className="text-[var(--app-text-muted)]">Saldo pendiente </span><b>{formatoImporte(resumen.saldo, resumen.divisa)}</b></p>}
            </div>
          ))}
        </div>
        {resumenFinanciero.length > 0 && (
          <button type="button" onClick={() => void imprimir('estado-cuenta')} className="no-print inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--app-neutral)] px-4 text-sm font-bold text-[var(--app-text-strong)]">
            <Printer className="h-4 w-4" /> Descargar estado de cuenta PDF
          </button>
        )}
        <form onSubmit={(e) => void guardarMovimiento(e)} className="grid gap-2 sm:grid-cols-2">
          <select aria-label="Tipo de movimiento" className={claseInput} value={movimientoTipo} onChange={(e) => setMovimientoTipo(e.target.value)}>
            <option value="sena">Seña</option><option value="cobro_saldo">Cobro de saldo</option><option value="gasto_materiales">Gasto en materiales</option><option value="gasto_otro">Otro gasto</option>
          </select>
          <label className="space-y-1 text-xs font-bold">Moneda
            <select aria-label="Moneda del movimiento" className={claseInput} value={monedaMovimiento} onChange={(e) => setMonedaMovimiento(e.target.value as 'UYU' | 'USD')}><option value="UYU">UYU</option><option value="USD">USD</option></select>
          </label>
          <input required aria-label="Importe" className={claseInput} min="0.01" step="0.01" type="number" value={movimientoImporte} onChange={(e) => setMovimientoImporte(e.target.value)} placeholder={`Importe (${monedaMovimiento})`} />
          <input required aria-label="Concepto" className={`${claseInput} sm:col-span-2`} value={movimientoConcepto} onChange={(e) => setMovimientoConcepto(e.target.value)} placeholder="Concepto" />
          <button type="submit" disabled={guardando} className={`${claseBoton} sm:col-span-2`}>Registrar movimiento</button>
        </form>
        <form onSubmit={(e) => void guardarPresupuesto(e)} className="space-y-3 rounded-xl border border-[var(--app-border-soft)] p-3">
          <h3 className="text-sm font-bold">Nuevo presupuesto</h3>
          <label className="space-y-1 text-xs font-bold">Moneda
            <select className={claseInput} value={moneda} onChange={(e) => setMoneda(e.target.value as 'UYU' | 'USD')}><option value="UYU">Peso uruguayo (UYU)</option><option value="USD">Dólar (USD)</option></select>
          </label>
          <textarea required aria-label="Ítems del presupuesto" className="min-h-28 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] p-3 text-sm" value={lineasTexto} onChange={(e) => setLineasTexto(e.target.value)} placeholder={'Un concepto por línea: concepto | cantidad | precio unitario\nCable 2.5 mm | 2 | 850'} />
          <input aria-label="Validez del presupuesto" className={claseInput} type="date" value={validez} onChange={(e) => setValidez(e.target.value)} />
          <textarea aria-label="Notas del presupuesto" className="min-h-16 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] p-3 text-sm" value={notasPresupuesto} onChange={(e) => setNotasPresupuesto(e.target.value)} placeholder="Condiciones o notas" />
          <button type="submit" disabled={guardando} className={claseBoton}>Crear presupuesto</button>
        </form>
        <div className="space-y-2">
          {presupuestos.map((presupuesto) => (
            <button key={presupuesto.id} type="button" onClick={() => setPresupuestoActivo(presupuesto.id)} className={`flex min-h-11 w-full justify-between rounded-xl p-3 text-left text-sm ${presupuestoActivo === presupuesto.id ? 'bg-[var(--app-accent-soft)]' : 'bg-[var(--app-surface-muted)]'}`}>
              <span className="font-bold">Presupuesto #{presupuesto.numero}</span><span>{formatoImporte((presupuesto.items as ItemPresupuesto[]).reduce((s, item) => s + item.cantidad * item.precio, 0), presupuesto.moneda)}</span>
            </button>
          ))}
        </div>
        {presupuestoSeleccionado && (
          <article className="presupuesto-imprimible rounded-xl border border-[var(--app-border-soft)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-bold uppercase text-[var(--app-text-muted)]">Presupuesto #{presupuestoSeleccionado.numero}</p><h3 className="mt-1 text-lg font-extrabold">{titulo}</h3><p className="text-sm">{cliente}</p></div>
              <button type="button" aria-label="Imprimir o guardar presupuesto como PDF" className="no-print inline-flex min-h-11 items-center gap-1 rounded-lg bg-[var(--app-neutral)] px-3 text-xs font-bold" onClick={() => void imprimir('presupuesto-imprimible')}><Printer className="h-4 w-4" /> PDF</button>
            </div>
            <table className="mt-4 w-full text-left text-base">
              <thead><tr><th className="py-2">Concepto</th><th>Cant.</th><th>Unitario</th><th>Total</th></tr></thead>
              <tbody>{itemsPresupuesto.map((item, index) => <tr key={`${item.concepto}-${index}`}><td className="py-2">{item.concepto}</td><td>{item.cantidad}</td><td>{formatoImporte(item.precio, presupuestoSeleccionado.moneda)}</td><td>{formatoImporte(item.precio * item.cantidad, presupuestoSeleccionado.moneda)}</td></tr>)}</tbody>
              <tfoot><tr><th className="py-3" colSpan={3}>Total</th><th>{formatoImporte(totalPresupuesto, presupuestoSeleccionado.moneda)}</th></tr></tfoot>
            </table>
            {presupuestoSeleccionado.validez_hasta && <p className="mt-2 text-xs">Válido hasta {presupuestoSeleccionado.validez_hasta}</p>}
            {presupuestoSeleccionado.notas && <p className="mt-2 text-sm">{presupuestoSeleccionado.notas}</p>}
          </article>
        )}
        {movimientos.length > 0 && (
          <ul className="divide-y divide-[var(--app-border-soft)]">
            {movimientosConSaldo.slice().reverse().map((movimiento) => (
              <li key={movimiento.id} className="flex justify-between gap-3 py-3 text-sm">
                <span>
                  {movimiento.concepto}
                  <small className="ml-2 text-xs text-[var(--app-text-muted)]">{movimiento.tipo.replaceAll('_', ' ')}</small>
                  <small className="mt-1 block text-xs text-[var(--app-text-muted)]">
                    {new Date(`${movimiento.fecha}T00:00:00`).toLocaleDateString('es-UY')} · Saldo {formatoImporte(movimiento.saldo, movimiento.moneda)}
                  </small>
                </span>
                <b className="shrink-0">{movimiento.esCobro ? '' : '−'}{formatoImporte(Number(movimiento.importe), movimiento.moneda)}</b>
              </li>
            ))}
          </ul>
        )}
        <div className="print-document estado-cuenta-print">
          <h1 className="text-xl font-extrabold">Estado de cuenta · {titulo}</h1>
          <p className="mt-1 text-sm">{cliente}{direccion ? ` · ${direccion}` : ''}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {resumenFinanciero.map((resumen) => (
              <div key={resumen.divisa} className="rounded border border-gray-300 p-3">
                <h2 className="font-bold">{resumen.divisa}</h2>
                <p className="mt-1 text-sm">Cobrado: {formatoImporte(resumen.cobrado, resumen.divisa)}</p>
                <p className="text-sm">Gastos: {formatoImporte(resumen.gastos, resumen.divisa)}</p>
                {resumen.saldo !== null && <p className="text-sm">Saldo pendiente: {formatoImporte(resumen.saldo, resumen.divisa)}</p>}
              </div>
            ))}
          </div>
          <table className="mt-4 w-full border-collapse text-left text-sm">
            <thead>
              <tr><th className="border-b border-black py-2 pr-2">Fecha</th><th className="border-b border-black px-2 py-2">Concepto</th><th className="border-b border-black px-2 py-2">Monto</th><th className="border-b border-black px-2 py-2">Saldo</th></tr>
            </thead>
            <tbody>
              {movimientosConSaldo.slice().reverse().map((movimiento) => (
                <tr key={movimiento.id}>
                  <td className="border-b border-gray-300 py-2 pr-2">{new Date(`${movimiento.fecha}T00:00:00`).toLocaleDateString('es-UY')}</td>
                  <td className="border-b border-gray-300 px-2 py-2">{movimiento.concepto}</td>
                  <td className="border-b border-gray-300 px-2 py-2">{movimiento.esCobro ? '' : '−'}{formatoImporte(Number(movimiento.importe), movimiento.moneda)}</td>
                  <td className="border-b border-gray-300 px-2 py-2">{formatoImporte(movimiento.saldo, movimiento.moneda)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <details className={claseSeccion}>
        <summary className="flex cursor-pointer list-none items-center gap-3 font-bold">
          <Printer className="h-5 w-5 text-[var(--app-accent)]" /> Informe de entrega
        </summary>
        <div className="informe-entrega rounded-xl border border-[var(--app-border-soft)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase text-[var(--app-text-muted)]">Informe de entrega</p><h2 className="mt-1 text-lg font-extrabold">{titulo}</h2><p className="text-sm">{cliente}{direccion ? ` · ${direccion}` : ''}</p></div>
            <button type="button" aria-label="Imprimir o guardar informe como PDF" className="no-print inline-flex min-h-11 items-center gap-1 rounded-lg bg-[var(--app-neutral)] px-3 text-xs font-bold" onClick={() => void imprimir('informe-entrega')}><Printer className="h-4 w-4" /> PDF</button>
          </div>
          <p className="mt-4 text-sm font-bold">Revisión de entrega</p>
          <ul className="mt-2 space-y-1 text-sm">{revision.map((item) => <li key={item.item}>{item.listo ? '☑' : '☐'} {item.item}</li>)}</ul>
          <p className="mt-4 text-sm font-bold">Mediciones registradas</p>
          <table className="mt-2 w-full border-collapse text-left text-sm">
            <thead>
              <tr><th className="border-b border-gray-400 py-2 pr-2">Fecha</th><th className="border-b border-gray-400 px-2 py-2">Prueba</th><th className="border-b border-gray-400 px-2 py-2">Lugar</th><th className="border-b border-gray-400 px-2 py-2">Valor</th><th className="border-b border-gray-400 px-2 py-2">Resultado</th><th className="border-b border-gray-400 px-2 py-2">Foto</th></tr>
            </thead>
            <tbody>
              {mediciones.map((item) => {
                const foto = archivos.find((archivo) => archivo.id === item.foto_archivo_id)
                return (
                  <tr key={item.id} className="break-inside-avoid">
                    <td className="border-b border-gray-300 py-2 pr-2">{new Date(item.medido_at).toLocaleDateString('es-UY')}</td>
                    <td className="border-b border-gray-300 px-2 py-2">{nombrePrueba(item.tipo)}</td>
                    <td className="border-b border-gray-300 px-2 py-2">{item.lugar || '—'}</td>
                    <td className="border-b border-gray-300 px-2 py-2">{item.valor}{item.unidad ? ` ${item.unidad}` : ''}</td>
                    <td className="border-b border-gray-300 px-2 py-2">{nombreResultado(item.resultado)}</td>
                    <td className="border-b border-gray-300 px-2 py-2">{foto?.signedUrl && <Image src={foto.signedUrl} alt={`Foto de ${nombrePrueba(item.tipo)}`} width={400} height={300} unoptimized loading="eager" className="max-h-32 rounded object-contain" />}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mt-4 text-sm font-bold">Fotografías</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {fotosInforme.map((item) => item.signedUrl ? (
              <figure key={item.id} className="break-inside-avoid">
                <Image src={item.signedUrl} alt={item.ambiente || item.nombre_archivo} width={600} height={400} unoptimized loading="eager" className="max-h-48 w-full rounded-lg object-contain" />
                <figcaption className="mt-1 text-xs">{item.ambiente || item.nombre_archivo}</figcaption>
              </figure>
            ) : null)}
            {fotosInforme.length === 0 && (
              <p className="text-sm text-[var(--app-text-muted)]">No hay fotografías cargadas para el informe.</p>
            )}
          </div>
        </div>
      </details>
    </div>
  )
}
