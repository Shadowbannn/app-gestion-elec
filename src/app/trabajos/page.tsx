'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Upload, Loader2 } from 'lucide-react'

export default function NuevoTrabajoPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Datos cliente
  const [nombreCliente, setNombreCliente] = useState('')
  const [telefono, setTelefono] = useState('')
  const [direccion, setDireccion] = useState('')

  // Datos obra
  const [titulo, setTitulo] = useState('')
  const [estado, setEstado] = useState('pendiente')
  const [descripcionTecnica, setDescripcionTecnica] = useState('')
  const [materialesTexto, setMaterialesTexto] = useState('')
  const [archivos, setArchivos] = useState<FileList | null>(null)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const proyectoId = new URLSearchParams(window.location.search).get('proyecto')

    try {
      // 1. Insertar cliente
      const { data: cliente, error: clienteError } = await supabase
        .from('clientes')
        .insert({
          nombre: nombreCliente,
          telefono,
          direccion,
        })
        .select()
        .single()

      if (clienteError) throw clienteError

      // Convertir líneas de materiales a JSON
      const materialesArray = materialesTexto
        .split('\n')
        .map((linea) => linea.trim())
        .filter(Boolean)
        .map((linea) => {
          const [item, ...cantidad] = linea.split('|')
          return { item: item.trim(), cantidad: cantidad.join('|').trim(), listo: false }
        })

      // 2. Insertar trabajo
      const { data: trabajo, error: trabajoError } = await supabase
        .from('trabajos')
        .insert({
          cliente_id: cliente.id,
          ...(proyectoId ? { proyecto_id: proyectoId } : {}),
          titulo,
          estado,
          descripcion_tecnica: descripcionTecnica,
          materiales: materialesArray,
        })
        .select()
        .single()

      if (trabajoError) throw trabajoError

      // 3. Subir planos/fotos al bucket privado 'planos'
      if (archivos && archivos.length > 0) {
        for (let i = 0; i < archivos.length; i++) {
          const file = archivos[i]
          const esPdf = file.type.includes('pdf')
          const esImagen = file.type.startsWith('image/')
          const ext = file.name.split('.').pop()
          const rutaStorage = `${trabajo.id}/${Date.now()}-${i}.${ext}`

          const { error: uploadError } = await supabase.storage
            .from('planos')
            .upload(rutaStorage, file)

          if (uploadError) throw uploadError

          await supabase.from('archivos_trabajo').insert({
            trabajo_id: trabajo.id,
            nombre_archivo: file.name,
            ruta_storage: rutaStorage,
            tipo: esPdf ? 'plano_pdf' : esImagen ? 'imagen' : 'documento',
            categoria: esImagen ? 'foto_obra' : esPdf ? 'plano' : 'otro',
          })
        }
      }

      router.push(proyectoId ? `/proyectos/${proyectoId}` : '/obras')
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar la obra')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--app-bg)] pb-32 text-[var(--app-text)]">
      <header className="sticky top-16 z-30 border-b border-[var(--app-border)] bg-[var(--app-bg)]/95 px-5 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-3xl items-center gap-3">
        <Link href="/obras" aria-label="Volver a obras" className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--app-text-secondary)] transition hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--app-text-muted)]">A pie de obra</p>
          <h1 className="font-extrabold tracking-tight">Nueva obra</h1>
        </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-4 px-5 py-5 sm:space-y-5 sm:py-8">
        {/* Sección Cliente */}
        <section className="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-6">
          <div className="flex items-center gap-3 border-b border-[var(--app-border-soft)] pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--app-accent-soft)] text-sm font-extrabold text-[var(--app-accent-text)]">01</span>
            <div>
              <h2 className="font-bold">Datos del cliente</h2>
              <p className="text-xs text-[var(--app-text-muted)]">¿Para quién es el trabajo?</p>
            </div>
          </div>
          <div>
            <label htmlFor="nombre-cliente" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">Nombre *</label>
            <input
              id="nombre-cliente"
              required
              value={nombreCliente}
              onChange={(e) => setNombreCliente(e.target.value)}
              placeholder="Ej: Juan Pérez / Local Centro"
              className="min-h-12 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 text-base"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="telefono" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">Teléfono / WhatsApp</label>
              <input
                id="telefono"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej: 099123456"
                type="tel"
                className="min-h-12 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 text-base"
              />
            </div>
            <div>
              <label htmlFor="direccion" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">Dirección</label>
              <input
                id="direccion"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Ej: Av. Italia 2450"
                className="min-h-12 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 text-base"
              />
            </div>
          </div>
        </section>

        {/* Sección Obra */}
        <section className="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-6">
          <div className="flex items-center gap-3 border-b border-[var(--app-border-soft)] pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--app-accent-soft)] text-sm font-extrabold text-[var(--app-accent-text)]">02</span>
            <div>
              <h2 className="font-bold">Detalles del trabajo</h2>
              <p className="text-xs text-[var(--app-text-muted)]">Define la obra y lo que necesitas</p>
            </div>
          </div>
          <div>
            <label htmlFor="titulo" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">Título de la obra *</label>
            <input
              id="titulo"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Tablero general y circuitos cocina"
              className="min-h-12 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 text-base"
            />
          </div>
          <div>
            <label htmlFor="estado" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">Estado</label>
            <select
              id="estado"
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 text-base"
            >
              <option value="pendiente">Pendiente</option>
              <option value="en_progreso">En progreso</option>
              <option value="finalizado">Finalizado</option>
            </select>
          </div>
          <div>
            <label htmlFor="notas-tecnicas" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">
              Notas técnicas (térmicas, diferenciales, circuitos)
            </label>
            <textarea
              id="notas-tecnicas"
              rows={3}
              value={descripcionTecnica}
              onChange={(e) => setDescripcionTecnica(e.target.value)}
              placeholder="Ej: Diferencial 40A 30mA, térmica general 32A..."
              className="w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 py-3 text-base"
            />
          </div>
          <div>
            <label htmlFor="materiales" className="mb-1.5 block text-sm font-semibold text-[var(--app-text-strong)]">
              Lista de materiales (material | cantidad)
            </label>
            <textarea
              id="materiales"
              rows={3}
              value={materialesTexto}
              onChange={(e) => setMaterialesTexto(e.target.value)}
              placeholder={"Cable unipolar 2.5 mm | 1 rollo\nLlave térmica 16 A | 3 unidades"}
              className="w-full rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-field)] px-3.5 py-3 text-base"
            />
          </div>
        </section>

        {/* Sección Planos / Fotos */}
        <section className="space-y-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-6">
          <div className="flex items-center gap-3 border-b border-[var(--app-border-soft)] pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--app-accent-soft)] text-sm font-extrabold text-[var(--app-accent-text)]">03</span>
            <div>
              <h2 className="font-bold">Planos y fotos</h2>
              <p className="text-xs text-[var(--app-text-muted)]">Adjunta archivos para tenerlos a mano</p>
            </div>
          </div>
          <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--app-border-muted)] bg-[var(--app-surface-muted)] p-5 text-center transition hover:border-[var(--app-accent)]">
            <Upload className="mb-2 h-7 w-7 text-[var(--app-accent)]" />
            <span className="text-sm font-bold text-[var(--app-text-strong)]">
              Seleccionar PDF o sacar foto
            </span>
            <span className="mt-1 text-xs text-[var(--app-text-muted)]">
              Soporta múltiples imágenes o planos PDF
            </span>
            <input
              type="file"
              multiple
              accept="image/*,.pdf"
              onChange={(e) => setArchivos(e.target.files)}
              className="hidden"
            />
          </label>
          {archivos && archivos.length > 0 && (
            <p className="pt-1 text-sm font-semibold text-[var(--app-success)]">
              {archivos.length} archivo(s) listo(s) para subir
            </p>
          )}
        </section>

        {error && (
          <p role="alert" className="rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-soft)] p-3 text-sm text-[var(--app-danger-text)]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 text-base font-bold text-white transition hover:bg-[var(--app-accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Guardando obra...
            </>
          ) : (
            'Guardar Obra'
          )}
        </button>
      </form>
    </div>
  )
}