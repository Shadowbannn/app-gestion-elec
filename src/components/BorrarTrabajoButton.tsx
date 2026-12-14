'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Trash2 } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

interface BorrarTrabajoButtonProps {
  trabajoId: string
  titulo: string
  onDeleted?: () => void
}

export default function BorrarTrabajoButton({
  trabajoId,
  titulo,
  onDeleted,
}: BorrarTrabajoButtonProps) {
  const router = useRouter()
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function borrarTrabajo() {
    if (borrando || !window.confirm(`¿Borrar "${titulo}"? No se puede deshacer. El cliente no se borrará.`)) {
      return
    }

    setBorrando(true)
    setError(null)
    let trabajoEliminado = false

    try {
      const supabase = createClient()
      const { data: archivos, error: consultaError } = await supabase
        .from('archivos_trabajo')
        .select('ruta_storage')
        .eq('trabajo_id', trabajoId)

      if (consultaError) throw consultaError

      const { data: trabajo, error: borradoError } = await supabase
        .from('trabajos')
        .delete()
        .eq('id', trabajoId)
        .select('id')
        .maybeSingle()

      if (borradoError) throw borradoError
      if (!trabajo) throw new Error('No se encontró la obra o no tienes permiso para borrarla.')
      trabajoEliminado = true
      onDeleted?.()

      const erroresLimpieza: string[] = []
      const { error: archivosError } = await supabase
        .from('archivos_trabajo')
        .delete()
        .eq('trabajo_id', trabajoId)

      if (archivosError) {
        erroresLimpieza.push(`No se pudieron borrar los registros de archivos: ${archivosError.message}`)
      }

      const rutas = (archivos ?? [])
        .map((archivo) => archivo.ruta_storage)
        .filter((ruta): ruta is string => Boolean(ruta))

      if (rutas.length > 0) {
        const { error: storageError } = await supabase.storage.from('planos').remove(rutas)
        if (storageError) {
          erroresLimpieza.push(`No se pudieron borrar algunos archivos: ${storageError.message}`)
        }
      }

      router.refresh()
      if (erroresLimpieza.length > 0) {
        window.alert(`La obra se borró, pero hubo un problema al limpiar datos relacionados.\n\n${erroresLimpieza.join('\n')}`)
      }
    } catch (err: unknown) {
      const mensaje = err instanceof Error ? err.message : 'No se pudo borrar la obra.'
      if (trabajoEliminado) {
        router.refresh()
        window.alert(`La obra se borró, pero hubo un problema al limpiar sus archivos.\n\n${mensaje}`)
      } else {
        setError(mensaje)
      }
    } finally {
      setBorrando(false)
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void borrarTrabajo()}
        disabled={borrando}
        aria-label={`Borrar ${titulo}`}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--app-danger-border)] px-3 text-sm font-bold text-[var(--app-danger-text)] transition-colors hover:border-[var(--app-danger-text)] hover:bg-[var(--app-danger-text)] hover:text-[var(--app-surface)] disabled:cursor-wait disabled:opacity-60"
      >
        {borrando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        {borrando ? 'Borrando…' : 'Borrar'}
      </button>
      {error && (
        <p role="alert" className="max-w-40 text-right text-xs text-[var(--app-danger-text)]">
          {error}
        </p>
      )}
    </div>
  )
}
