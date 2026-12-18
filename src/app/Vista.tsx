'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import type { Documento } from './biblioteca'

export const imagen = /\.(png|jpe?g|webp|gif|avif|bmp)$/i
export const video = /\.(mp4|webm|mov)$/i

function firmar(ruta:string){
  return createClient().storage.from('planos').createSignedUrl(ruta,600)
}

export function Miniatura({ruta}:{ruta:string}){
  const caja = useRef<HTMLSpanElement>(null)
  const [url,setUrl] = useState('')
  useEffect(()=>{
    let activo=true
    const observer=new IntersectionObserver(([entrada])=>{
      if(!entrada.isIntersecting)return
      observer.disconnect()
      firmar(ruta).then(({data})=>{
        if(activo && data)setUrl(data.signedUrl)
      }).catch(()=>{})
    },{rootMargin:'100px'})
    observer.observe(caja.current!)
    return ()=>{activo=false;observer.disconnect()}
  },[ruta])
  return <span ref={caja} className="thumb">
    {url&&<Image src={url} alt="" unoptimized fill onError={()=>setUrl('')}/>}
  </span>
}

export function Vista({doc,cerrar,descargar}:{
  doc:Documento; cerrar:()=>void; descargar:()=>void
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [url,setUrl]=useState('')
  const [error,fallo]=useState(false)
  useEffect(()=>{
    let activo=true
    dialog.current?.showModal()
    firmar(doc.ruta).then(({data})=>{
      if(!activo)return
      if(data)setUrl(data.signedUrl)
      else fallo(true)
    }).catch(()=>{if(activo)fallo(true)})
    return ()=>{activo=false}
  },[doc.ruta])

  return <dialog ref={dialog} className="visor" aria-label={'Vista previa de '+doc.nombre}
    onClose={cerrar} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
    <div className="visorBar">
      <b title={doc.nombre}>{doc.nombre}</b>
      <button onClick={descargar} aria-label="Descargar archivo" title="Descargar"><Download size={20}/></button>
      <button onClick={()=>dialog.current?.close()} aria-label="Cerrar vista previa" title="Cerrar"><X/></button>
    </div>
    <div className="contenido">
      {error?<p role="alert">Vista previa no disponible. Puedes descargar el archivo.</p>:
       !url?<p role="status">Cargando vista previa…</p>:
       imagen.test(doc.nombre)?<Image unoptimized fill alt={doc.nombre} src={url} onError={()=>fallo(true)}/>:
       video.test(doc.nombre)?<video src={url} controls playsInline onError={()=>fallo(true)}/>:
       <object data={url} type="application/pdf" aria-label={doc.nombre}>
         <p>Este navegador no muestra PDF. Usa el botón de descarga.</p>
       </object>}
    </div>
  </dialog>
}
