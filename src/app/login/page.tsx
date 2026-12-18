'use client'

import { useState } from 'react'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

export default function Login(){
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function entrar(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try{
      const {error}=await createClient().auth.signInWithPassword({
        email:String(form.get('email')).trim(),password:String(form.get('password'))
      })
      if(!error){location.replace('/');return}
      setError(error.status===400?'Revisa tu correo y contraseña.':'No se pudo iniciar sesión. Intenta de nuevo.')
    }catch{setError('No se pudo conectar con el servidor.')}
    setBusy(false)
  }
  return <main className="grid min-h-dvh place-items-center bg-[#102342] bg-[url('/montanas-login.jpg')] bg-cover bg-center bg-no-repeat p-5 text-[#14233e] [color-scheme:light]">
    <section className="w-full max-w-[440px] overflow-hidden rounded-3xl border border-white/25 bg-white/15 text-white shadow-[0_20px_60px_#07162855] backdrop-blur-[16px]">
      <form onSubmit={entrar} className="space-y-5 bg-black/20 p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight">Iniciar sesión</h1>
        <label className="block text-sm font-semibold">Correo electrónico<input style={{backgroundColor:"white",color:"#14233e",fontSize:16}} className="mt-2 block h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900" type="email" name="email" autoComplete="email" required/></label>
        <label className="block text-sm font-semibold">Contraseña<input style={{backgroundColor:"white",color:"#14233e",fontSize:16}} className="mt-2 block h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900" type="password" name="password" autoComplete="current-password" required/></label>
        {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button disabled={busy} className="flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-lg bg-[#175ed9] font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{busy?'Ingresando…':'Entrar'}<ArrowRight size={18}/></button>
        <p className="flex items-center justify-center gap-2 text-sm text-white/90"><LockKeyhole size={15}/>Acceso para usuarios autorizados</p>
      </form>
    </section>
  </main>
}
