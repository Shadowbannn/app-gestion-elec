'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDownUp, CalendarDays, ChevronDown, Cloud, CloudUpload, Download, File, FileArchive, FileImage, FileSpreadsheet, FileText, FileVideo, FolderOpen, Layers, LogOut, RefreshCw, Ruler, Search, X } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { clave, filtrar, original, tipo, tipos, type Documento } from './biblioteca'
import './archivo.css'
import { Miniatura, Vista, imagen, video } from './Vista'
import './vista.css'

const carpeta = 'biblioteca'
const iconos = [File,FileText,FileImage,Ruler,FileSpreadsheet,FileText,FileVideo,FileArchive,File]
const fechaCorta = new Intl.DateTimeFormat('es-UY',{day:'2-digit',month:'short',year:'numeric'})
function peso(n?:number){
  if(n===undefined)return '—'
  if(n<1024)return n+' B'
  return (n<1048576?n/1024:n/1048576).toLocaleString('es-UY',{maximumFractionDigits:1})+(n<1048576?' KB':' MB')
}

async function leerNube(){
  const bucket=createClient().storage.from('planos')
  const docs:Documento[]=[]
  for(let offset=0;;){
    const {data,error}=await bucket.list(carpeta,{limit:100,offset,sortBy:{column:'name',order:'asc'}})
    if(error)throw error
    for(const f of data){
      if(f.id && f.created_at)docs.push({nombre:original(f.name),ruta:carpeta+'/'+f.name,fecha:f.created_at,bytes:f.metadata?.size})
    }
    if(data.length<100)return docs
    offset+=data.length
  }
}

export default function Biblioteca(){
  const [datos,setDatos]=useState<Documento[]>([])
  const [cargando,cargar]=useState(true)
  const [revision,actualizar]=useState(0)
  const [alerta,advertir]=useState('')
  const [texto,buscar]=useState('')
  const [grupo,agrupar]=useState(0)
  const [desde,inicio]=useState('')
  const [sesion,reiniciar]=useState(0)
  const [hasta,fin]=useState('')
  const [orden,ordenar]=useState('nuevo')
  const [maximo,mostrar]=useState(50)
  const [aviso,avisar]=useState('')
  const [avance,progreso]=useState('')
  const [pendientes,guardar]=useState<File[]>([])
  const input=useRef<HTMLInputElement>(null)
  const dialogo=useRef<HTMLDialogElement>(null)
  const db=createClient()
  const bucket=db.storage.from('planos')

  useEffect(()=>{
    let activo=true
    leerNube().then(docs=>{
      if(!activo)return
      setDatos(docs)
      advertir('')
    }).catch(()=>{
      if(activo)advertir('No se pudo consultar la nube. Revisa tu conexión y actualiza la lista.')
    }).finally(()=>{if(activo)cargar(false)})
    return ()=>{activo=false}
  },[revision])

  const lista=filtrar(datos,texto,grupo,desde,hasta)
  lista.sort((a,b)=>orden==='nombre'?a.nombre.localeCompare(b.nombre,'es',{numeric:true}):
    (Date.parse(b.fecha)-Date.parse(a.fecha))*(orden==='nuevo'?1:-1))
  const activo=!!(texto||grupo||desde||hasta)
  function limpiar(){buscar('');agrupar(0);inicio('');fin('');mostrar(50)}

  async function subir(files:File[]){
    if(!files.length||avance||cargando)return
    avisar('')
    const fallidos:File[]=[]
    for(const [i,file] of files.entries()){
      progreso('Subiendo '+(i+1)+' de '+files.length+' · '+file.name)
      try{
        const ruta=carpeta+'/'+clave(file.name)
        const {error}=await bucket.upload(ruta,file,{upsert:false})
        if(error)throw error
        const doc={ruta,nombre:file.name,bytes:file.size,fecha:new Date().toISOString()}
        setDatos(prev=>[doc,...prev])
      }catch{fallidos.push(file)}
    }
    guardar(fallidos)
    progreso('')
    if(files.length>fallidos.length){limpiar();ordenar('nuevo')}
    avisar(fallidos.length?'No se pudieron subir '+fallidos.length+' de '+files.length+'. Revisa la conexión, el tamaño y los permisos.':
      files.length===1?'Archivo guardado en la nube.':'Se guardaron '+files.length+' archivos.')
  }

  const [vista,ver]=useState<Documento|null>(null)
  async function abrir(d:Documento,descargar=false){
    if(!descargar && (imagen.test(d.nombre)||video.test(d.nombre)||/\.pdf$/i.test(d.nombre))){
      ver(d)
      return
    }
    try{
      const {data,error}=await bucket.createSignedUrl(d.ruta,300,{download:d.nombre})
      if(error)throw error
      window.location.assign(data.signedUrl)
    }catch{avisar('No se pudo descargar el archivo. Inténtalo de nuevo.')}
  }
  const ocupado=!!avance||cargando
  return <div className="vault" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void subir(Array.from(e.dataTransfer.files))}}>
    <header><div className="wrap">
      <span className="marca"><Layers size={24}/></span><strong>Nexo</strong><span className="division">Gestión documental</span>
      <span className="cloud"><Cloud size={18}/> Supabase</span>
      <button title="Cerrar sesión" aria-label="Cerrar sesión" disabled={!!avance} onClick={async()=>{
        const {error}=await db.auth.signOut()
        if(error)avisar('No se pudo cerrar la sesión.')
        else location.replace('/login')
      }}><LogOut size={19}/></button>
    </div></header>
    <main className="wrap">
      <div className="intro">
        <div><h1>Archivos</h1><p>Busca y organiza tus documentos en la nube.</p></div>
        <button className="primary" disabled={ocupado} onClick={()=>input.current?.click()}><CloudUpload size={20}/>Subir archivos</button>
        <input hidden ref={input} type="file" multiple onChange={e=>{void subir(Array.from(e.target.files||[]));e.target.value=''}}/>
      </div>
      <section className="filters" aria-label="Buscar y filtrar">
        <label><Search size={21}/><input type="search" aria-label="Buscar archivos" value={texto} onChange={e=>buscar(e.target.value)} placeholder="Buscar por nombre de archivo…"/></label>
        <label><File size={18}/><select aria-label="Tipo de archivo" value={grupo} onChange={e=>agrupar(+e.target.value)}>{tipos.map((t,i)=><option value={i} key={t}>{t}</option>)}</select><ChevronDown size={15}/></label>
        <button onClick={()=>dialogo.current?.showModal()}><CalendarDays size={18}/>{desde||hasta?'Fecha filtrada':'Fecha de subida'}<ChevronDown size={15}/></button>
      </section>
      <dialog onClose={()=>reiniciar(n=>n+1)} ref={dialogo} aria-label="Fecha de subida">
        <form key={sesion+'_'+desde+'_'+hasta} onSubmit={e=>{
          e.preventDefault()
          const form=new FormData(e.currentTarget)
          inicio(String(form.get('desde')));fin(String(form.get('hasta')))
          dialogo.current?.close()
        }} onInput={e=>{
          const form=e.currentTarget
          form.hasta.min=form.desde.value
          form.desde.max=form.hasta.value
        }}>
          <div><h2>Fecha de subida</h2><button type="button" aria-label="Cerrar" onClick={()=>dialogo.current?.close()}><X/></button></div>
          <label>Desde<input name="desde" type="date" defaultValue={desde} max={hasta}/></label>
          <label>Hasta<input name="hasta" type="date" defaultValue={hasta} min={desde}/></label>
          <div><button type="button" onClick={()=>{inicio('');fin('');dialogo.current?.close()}}>Borrar fechas</button><button className="primary">Aplicar</button></div>
        </form>
      </dialog>
      {activo&&<div className="chips">{desde&&'Desde '+desde} {hasta&&' Hasta '+hasta}<button onClick={limpiar}><X size={15}/>Limpiar filtros</button></div>}
      {alerta&&<p role="alert">{alerta}</p>}
      {(avance||aviso)&&<div role="status">{avance||aviso}{!avance&&pendientes.length>0&&<button onClick={()=>subir(pendientes)}>Reintentar</button>}</div>}
      <div className="bar">
        <h2>{activo?'Resultados':'Todos los archivos'}</h2><small>{cargando?'…':lista.length}</small>
        <label><ArrowDownUp size={16}/><select aria-label="Ordenar archivos" value={orden} onChange={e=>ordenar(e.target.value)}><option value="nuevo">Más recientes</option><option value="viejo">Más antiguos</option><option value="nombre">Nombre A–Z</option></select></label>
        <button title="Actualizar lista" aria-label="Actualizar lista" disabled={ocupado} onClick={()=>{cargar(true);actualizar(revision+1)}}><RefreshCw size={17}/></button>
      </div>
      <section className="table" aria-label="Archivos">
        <div className="cols"><span>Nombre</span><span>Tipo</span><span>Fecha de subida</span><span>Tamaño</span><span/></div>
        {cargando?<p className="empty">Consultando archivos…</p>:!lista.length?
          <div className="empty">
            <div className="folder"><FolderOpen size={46} strokeWidth={1.5}/></div>
            <h2>{activo?'Sin coincidencias':alerta?'Lista incompleta':'Tu espacio de archivos está listo'}</h2>
            {activo?<button onClick={limpiar}>Limpiar filtros</button>:<p>Arrastra archivos aquí o <button disabled={ocupado} onClick={()=>input.current?.click()}>selecciónalos en tu equipo</button></p>}
          </div>:
          lista.slice(0,maximo).map(d=>{
            const i=tipo(d.nombre), Icon=iconos[i]
            return <article key={d.ruta}>
              <button className="file" title={d.nombre} onClick={()=>abrir(d)}>
                <span className={'badge b'+i}><Icon size={21}/>{imagen.test(d.nombre)&&<Miniatura ruta={d.ruta}/>}</span>
                <span><b>{d.nombre}</b></span>
              </button>
              <span>{tipos[i]}</span><time>{fechaCorta.format(new Date(d.fecha))}</time><span>{peso(d.bytes)}</span>
              <button title="Descargar" aria-label={'Descargar '+d.nombre} onClick={()=>abrir(d,true)}><Download size={19}/></button>
            </article>
          })}
        {lista.length>maximo&&<button className="more" onClick={()=>mostrar(maximo+50)}>Mostrar más</button>}
      </section>
      {vista&&<Vista doc={vista} cerrar={()=>ver(null)} descargar={()=>abrir(vista,true)}/>}
    </main>
  </div>
}
