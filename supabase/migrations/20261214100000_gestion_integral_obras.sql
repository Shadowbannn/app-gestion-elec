alter table public.trabajos
  add column tipo_tramite text not null default 'suministro_nuevo'
    check (tipo_tramite in (
      'suministro_nuevo',
      'aumento_potencia',
      'reduccion_potencia',
      'rehabilitacion',
      'modificacion_enlace',
      'provisorio_obra'
    )),
  add column paso_tramite text not null default 'Ingreso'
    check (paso_tramite in (
      'Ingreso',
      'Reunir documentación',
      'Revisión técnica',
      'Enviado a UTE',
      'Observaciones',
      'Aprobado',
      'Ejecución',
      'Cierre'
    )),
  add column tramite_faltantes text[] not null default '{}',
  add column dar_enviado_cliente_at timestamptz,
  add column dar_firmado_cliente_at timestamptz,
  add column dar_firmado_empresa_at timestamptz,
  add column dar_firmado_tecnico_at timestamptz,
  add column dar_enviado_ute_at timestamptz,
  add column suministro_fases smallint check (suministro_fases in (1, 2, 3)),
  add column suministro_tarifa text,
  add column suministro_tension text,
  add column suministro_potencia numeric(10, 2) check (suministro_potencia is null or suministro_potencia >= 0),
  add column modificado_offline_at timestamptz not null default now(),
  add column revision_entrega jsonb not null default '[]'::jsonb;

create function public.prefer_latest_trabajo_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.modificado_offline_at = old.modificado_offline_at then
    new.modificado_offline_at := now();
    return new;
  end if;
  if new.modificado_offline_at < old.modificado_offline_at then
    return old;
  end if;
  return new;
end;
$$;

create trigger trabajos_prefer_latest_offline_change
  before update on public.trabajos
  for each row execute function public.prefer_latest_trabajo_change();

alter table public.archivos_trabajo
  add column categoria text not null default 'plano'
    check (categoria in (
      'plano',
      'dar',
      'cedula_cliente',
      'carta_poder',
      'papeles_empresa',
      'certificado_bps',
      'certificado_dgi',
      'foto_obra',
      'otro'
    )),
  add column fecha_documento date,
  add column fecha_vencimiento date,
  add column ambiente text;

create function public.set_carta_poder_expiry()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.categoria = 'carta_poder' and new.fecha_documento is not null then
    new.fecha_vencimiento := new.fecha_documento + 180;
  end if;
  return new;
end;
$$;

create trigger archivos_trabajo_carta_poder_expiry
  before insert or update of categoria, fecha_documento
  on public.archivos_trabajo
  for each row execute function public.set_carta_poder_expiry();

create table public.mediciones_trabajo (
  id uuid primary key default gen_random_uuid(),
  trabajo_id uuid not null references public.trabajos(id) on delete cascade,
  propietario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('puesta_tierra', 'aislacion', 'disparo_diferencial')),
  valor text not null,
  unidad text,
  medido_at timestamptz not null default now(),
  foto_archivo_id uuid references public.archivos_trabajo(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.visitas_trabajo (
  id uuid primary key default gen_random_uuid(),
  trabajo_id uuid not null references public.trabajos(id) on delete cascade,
  propietario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null,
  notas text,
  inicio timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.movimientos_obra (
  id uuid primary key default gen_random_uuid(),
  trabajo_id uuid not null references public.trabajos(id) on delete cascade,
  propietario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('sena', 'cobro_saldo', 'gasto_materiales', 'gasto_otro')),
  concepto text not null,
  importe numeric(12, 2) not null check (importe > 0),
  moneda text not null default 'UYU' check (moneda in ('UYU', 'USD')),
  fecha date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.presupuestos_obra (
  id uuid primary key default gen_random_uuid(),
  trabajo_id uuid not null references public.trabajos(id) on delete cascade,
  propietario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  numero integer not null,
  moneda text not null default 'UYU' check (moneda in ('UYU', 'USD')),
  items jsonb not null default '[]'::jsonb,
  validez_hasta date,
  notas text,
  created_at timestamptz not null default now(),
  unique (trabajo_id, numero)
);

create index mediciones_trabajo_fecha_idx on public.mediciones_trabajo (trabajo_id, medido_at desc);
create index visitas_trabajo_inicio_idx on public.visitas_trabajo (trabajo_id, inicio);
create index movimientos_obra_fecha_idx on public.movimientos_obra (trabajo_id, fecha desc);
create index presupuestos_obra_numero_idx on public.presupuestos_obra (trabajo_id, numero desc);

create function public.check_owned_trabajo_reference()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.trabajos
    where id = new.trabajo_id
  ) then
    raise exception 'La obra no existe o no pertenece al usuario autenticado'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
declare
  tabla text;
begin
  foreach tabla in array array[
    'mediciones_trabajo',
    'visitas_trabajo',
    'movimientos_obra',
    'presupuestos_obra'
  ]
  loop
    execute format('alter table public.%I enable row level security', tabla);
    execute format(
      'create policy %I on public.%I for all to authenticated using (auth.uid() = propietario_id) with check (auth.uid() = propietario_id)',
      tabla || '_owner_policy',
      tabla
    );
    execute format(
      'create trigger %I before insert or update of trabajo_id on public.%I for each row execute function public.check_owned_trabajo_reference()',
      tabla || '_check_trabajo_owner',
      tabla
    );
  end loop;
end;
$$;

grant select, insert, update, delete on
  public.mediciones_trabajo,
  public.visitas_trabajo,
  public.movimientos_obra,
  public.presupuestos_obra
to authenticated;
revoke all on
  public.mediciones_trabajo,
  public.visitas_trabajo,
  public.movimientos_obra,
  public.presupuestos_obra
from anon;
