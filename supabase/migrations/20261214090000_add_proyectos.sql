create table public.proyectos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  propietario_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.proyectos enable row level security;

create policy "Owners can manage their projects"
  on public.proyectos
  for all
  to authenticated
  using (auth.uid() = propietario_id)
  with check (auth.uid() = propietario_id);

alter table public.trabajos
  add column proyecto_id uuid references public.proyectos (id) on delete set null;

create index trabajos_proyecto_id_idx on public.trabajos (proyecto_id);

create function public.check_trabajo_proyecto_owner()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.proyecto_id is not null and not exists (
    select 1
    from public.proyectos
    where id = new.proyecto_id
      and propietario_id = auth.uid()
  ) then
    raise exception 'El proyecto no existe o no pertenece al usuario autenticado'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger trabajos_check_proyecto_owner
  before insert or update of proyecto_id on public.trabajos
  for each row execute function public.check_trabajo_proyecto_owner();
