export type Documento = { nombre:string; ruta:string; fecha:string; bytes?:number }

export const tipos = ['Todos los tipos','PDF','Imágenes','Planos CAD','Hojas de cálculo','Documentos','Videos','Comprimidos','Otros']
const formatos = [
  ['pdf'], ['jpg','jpeg','webp','heic','png','tif','tiff','bmp','gif','svg','avif'],
  ['dwg','dxf','rvt','ifc','skp'], ['xls','xlsx','csv','ods','xlsm'],
  ['txt','doc','docx','rtf','odt','ppt','pptx'], ['mp4','mov','avi','webm','mkv'],
  ['zip','7z','rar','gz','tar']
]
export function tipo(nombre:string){
  const ext = nombre.split('.').pop()?.toLowerCase() || ''
  const i = formatos.findIndex(lista=>lista.includes(ext))
  return i<0 ? tipos.length-1 : i+1
}

// La clave conserva el nombre original incluso con acentos y caracteres especiales.
export function clave(nombre:string){
  const bytes = new TextEncoder().encode(nombre)
  const codigo = btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  return crypto.randomUUID()+'_'+codigo+(nombre.match(/\.[a-z0-9]{1,12}$/i)?.[0]||'')
}
export function original(key:string){
  try {
    const codigo = key.slice(37).split('.')[0].replaceAll('-','+').replaceAll('_','/')
    return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(codigo),c=>c.charCodeAt(0)))||key
  } catch {return key}
}
function normal(s:string){
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
}
export function filtrar(datos:Documento[],texto:string,grupo:number,desde:string,hasta:string){
  const palabras=normal(texto.trim()).split(/\s+/)
  const inicio=desde?new Date(desde+'T00:00:00').getTime():-Infinity
  const fin=hasta?new Date(hasta+'T23:59:59.999').getTime():Infinity
  return datos.filter(d=>{
    const fecha=Date.parse(d.fecha)
    const hay=normal(d.nombre)
    return (!grupo||tipo(d.nombre)===grupo)&&fecha>=inicio&&fecha<=fin&&palabras.every(p=>hay.includes(p))
  })
}
