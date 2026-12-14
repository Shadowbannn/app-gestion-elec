alter table public.trabajos
  add column if not exists circuitos_tablero jsonb not null default '[]'::jsonb;

alter table public.mediciones_trabajo
  add column if not exists lugar text,
  add column if not exists resultado text not null default 'sin_resultado'
    check (resultado in ('sin_resultado', 'correcto', 'observacion', 'no_correcto'));

create index if not exists archivos_trabajo_fecha_vencimiento_idx
  on public.archivos_trabajo (fecha_vencimiento)
  where fecha_vencimiento is not null;
