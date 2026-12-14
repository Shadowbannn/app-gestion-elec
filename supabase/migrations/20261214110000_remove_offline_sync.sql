drop trigger if exists trabajos_prefer_latest_offline_change on public.trabajos;

drop function if exists public.prefer_latest_trabajo_change();

alter table public.trabajos
  drop column if exists modificado_offline_at;
