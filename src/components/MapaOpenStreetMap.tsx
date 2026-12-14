'use client'

import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'

interface Coordenadas {
  lat: number
  lon: number
}

export default function MapaOpenStreetMap({ direccion }: { direccion: string }) {
  const [coordenadas, setCoordenadas] = useState<Coordenadas | null>(null)
  const [cargando, setCargando] = useState(true)
  const [errorUbicacion, setErrorUbicacion] = useState(false)

  useEffect(() => {
    let cancelado = false
    const cacheKey = `osm-geocode:${direccion.trim().toLowerCase()}`

    const geocodificar = async () => {
      try {
        const cached = localStorage.getItem(cacheKey)
        if (cached) {
          setCoordenadas(JSON.parse(cached) as Coordenadas)
          return
        }

        const ultimaConsulta = Number(localStorage.getItem('osm-geocode-last-request') || '0')
        const espera = Math.max(0, 1000 - (Date.now() - ultimaConsulta))
        if (espera > 0) await new Promise((resolve) => window.setTimeout(resolve, espera))
        localStorage.setItem('osm-geocode-last-request', String(Date.now()))

        const params = new URLSearchParams({
          q: direccion,
          format: 'jsonv2',
          limit: '1',
          countrycodes: 'uy',
        })
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?${params.toString()}`,
          { headers: { Accept: 'application/json' } }
        )
        if (!response.ok) throw new Error('No se pudo ubicar la dirección')
        const results = (await response.json()) as Array<{ lat: string; lon: string }>
        if (cancelado) return

        const result = results[0]
        if (result) {
          const point = { lat: Number(result.lat), lon: Number(result.lon) }
          localStorage.setItem(cacheKey, JSON.stringify(point))
          setCoordenadas(point)
        }
      } catch {
        if (!cancelado) {
          setCoordenadas(null)
          setErrorUbicacion(true)
        }
      } finally {
        if (!cancelado) setCargando(false)
      }
    }

    void geocodificar()
    return () => {
      cancelado = true
    }
  }, [direccion])

  const urlBusqueda = `https://www.openstreetmap.org/search?query=${encodeURIComponent(direccion)}`

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--app-border-soft)] bg-[var(--app-surface-muted)]">
      {coordenadas ? (
        <iframe
          title={`Mapa de ${direccion}`}
          className="h-56 w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${coordenadas.lon - 0.015}%2C${coordenadas.lat - 0.01}%2C${coordenadas.lon + 0.015}%2C${coordenadas.lat + 0.01}&layer=mapnik&marker=${coordenadas.lat}%2C${coordenadas.lon}`}
        />
      ) : (
        <a
          href={urlBusqueda}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-40 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-[var(--app-text-secondary)]"
        >
          <MapPin className="h-6 w-6 text-[var(--app-accent)]" />
          {cargando ? 'Ubicando dirección…' : errorUbicacion ? 'No se pudo consultar el mapa. Ver en OpenStreetMap' : 'No encontramos la dirección. Ver en OpenStreetMap'}
        </a>
      )}
      <a
        href={urlBusqueda}
        target="_blank"
        rel="noopener noreferrer"
        className="block border-t border-[var(--app-border-soft)] px-3 py-2 text-right text-[11px] font-semibold text-[var(--app-text-muted)]"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  )
}
