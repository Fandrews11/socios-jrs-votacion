-- =====================================================================
-- Socios Jrs · Encuesta de casacas
-- Va en el MISMO proyecto de Supabase de la votación (socios-jrs-votacion).
-- No toca las tablas sjrs_* de la votación: todo lo nuevo empieza con enc_.
-- Se corre una sola vez en Supabase > SQL Editor.
-- El PIN del panel NO está acá: va en pin-inicial.sql (no se sube a GitHub).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- tablas ----------
create table if not exists public.enc_config (
  id               int primary key default 1 check (id = 1),
  abierta          boolean not null default false,
  cierre           timestamptz,
  lote             int not null default 1,
  mensaje          text,
  pin_hash         text,
  pin_fallos       int not null default 0,
  pin_bloqueo      timestamptz
);
insert into public.enc_config (id) values (1) on conflict do nothing;
alter table public.enc_config add column if not exists qr text;   -- imagen del QR de pago (data URL)

create table if not exists public.enc_casacas (
  id             text primary key,
  nombre         text not null,
  img            text,
  orden          int not null default 0,
  activa         boolean not null default true,
  max_hombre     int default 1 check (max_hombre is null or max_hombre >= 0),   -- null = sin límite
  permite_mujer  boolean not null default true,
  max_mujer      int check (max_mujer is null or max_mujer >= 0)                -- null = sin límite
);

alter table public.enc_casacas add column if not exists precio numeric(10,2) not null default 0;
alter table public.enc_casacas add column if not exists gratis_comparsero int not null default 0;
alter table public.enc_casacas add column if not exists gratis_invitado int not null default 0;

create table if not exists public.enc_usuarios (
  id        bigint generated always as identity primary key,
  nombre    text not null unique,
  tipo      text not null default 'comparsero' check (tipo in ('comparsero','invitado')),
  clave     text not null unique,
  activo    boolean not null default true,
  fallos    int not null default 0,
  bloqueo   timestamptz,
  creado    timestamptz not null default now()
);

-- Límites. Si es de UNA casaca y de un género (hombre o mujer) y es de una persona,
-- reemplaza el límite por defecto de esa casaca para esa persona.
-- Cualquier otro (varias casacas, "ambos", o para todos) es un tope adicional.
create table if not exists public.enc_topes (
  id          bigint generated always as identity primary key,
  usuario_id  bigint references public.enc_usuarios(id) on delete cascade,   -- null = para todos
  casacas     text[] not null,
  genero      text not null check (genero in ('hombre','mujer','ambos')),
  maximo      int not null check (maximo >= 0)
);

create table if not exists public.enc_envios (
  usuario_id   bigint not null references public.enc_usuarios(id) on delete cascade,
  lote         int not null,
  enviado      timestamptz not null default now(),
  actualizado  timestamptz not null default now(),
  primary key (usuario_id, lote)
);

create table if not exists public.enc_items (
  id          bigint generated always as identity primary key,
  usuario_id  bigint not null references public.enc_usuarios(id) on delete cascade,
  lote        int not null,
  casaca_id   text not null references public.enc_casacas(id) on update cascade,
  genero      text not null check (genero in ('hombre','mujer')),
  para        text not null,
  talla       text not null check (talla in ('S','M','L','XL','XXL','XXXL')),
  creado      timestamptz not null default now()
);
create index if not exists enc_items_ul on public.enc_items (usuario_id, lote);

-- Nadie lee ni escribe las tablas directo desde la página: solo por las funciones de abajo.
alter table public.enc_config   enable row level security;
alter table public.enc_casacas  enable row level security;
alter table public.enc_usuarios enable row level security;
alter table public.enc_topes    enable row level security;
alter table public.enc_envios   enable row level security;
alter table public.enc_items    enable row level security;
revoke all on public.enc_config, public.enc_casacas, public.enc_usuarios,
              public.enc_topes, public.enc_envios, public.enc_items from anon, authenticated;

-- ---------- casacas iniciales (se editan desde el panel) ----------
insert into public.enc_casacas (id, nombre, img, orden, max_hombre, permite_mujer) values
  ('titular', 'Titular', 'img/opcion-b.jpg', 1, 1, true),
  ('alterna', 'Alterna', 'img/alterna.jpg', 2, 1, true),
  ('n3',      'Nº 3',    'img/n3.jpg',              3, 1, false)
on conflict (id) do nothing;
-- La Nº 3: una gratis por comparsero (se cambia desde el panel)
update public.enc_casacas set gratis_comparsero = 1 where id = 'n3' and gratis_comparsero = 0 and precio = 0;

-- ---------- comparseros iniciales ----------
-- La clave se genera sola; el panel te la muestra para pasársela a cada uno.
create or replace function public.enc_nueva_clave() returns text
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  b bytea; c text;
begin
  loop
    b := extensions.gen_random_bytes(6);
    c := '';
    for i in 0..5 loop
      c := c || substr(abc, (get_byte(b, i) % length(abc)) + 1, 1);
    end loop;
    exit when not exists (select 1 from enc_usuarios where clave = c);
  end loop;
  return c;
end $$;
revoke all on function public.enc_nueva_clave() from public, anon, authenticated;

insert into public.enc_usuarios (nombre, tipo, clave)
select n, 'comparsero', public.enc_nueva_clave() from unnest(array[
  'Brian Pereira','José Carlos Carrillo','Sebastián Núñez','Cristian L. Pacheco','Borys Chavarría',
  'José Carlos Herrera','Cristian Peña','Nicolás Limpias','Nicolás Rivero','Diego Centellas',
  'Andro Simunovic','Francisco Andrews','José Marco de las Muñecas','José Carlo de las Muñecas',
  'Fabio Antelo','Rodolfo Brunner','Mariano Bellido','Gustavo Melgar','Gustavo Camacho',
  'Francisco Souza','Nicolás Vaca Pinto','Carlos Vincenti','Julio Villagómez','Christian L. López',
  'Enrique Diez','Fabián Aguilera','Luciano Jiménez'
]) as n
on conflict (nombre) do nothing;

-- ---------- reglas que aplican a una persona ----------
create or replace function public.enc_reglas(p_u bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'por_casaca', coalesce((
      select jsonb_object_agg(c.id, jsonb_build_object(
        'hombre', coalesce(
          (select t.maximo from enc_topes t where t.usuario_id = p_u and t.genero = 'hombre'
             and t.casacas = array[c.id] order by t.id desc limit 1),
          c.max_hombre),
        'mujer', coalesce(
          (select t.maximo from enc_topes t where t.usuario_id = p_u and t.genero = 'mujer'
             and t.casacas = array[c.id] order by t.id desc limit 1),
          case when c.permite_mujer then c.max_mujer else 0 end)))
      from enc_casacas c where c.activa), '{}'::jsonb),
    'grupos', coalesce((
      select jsonb_agg(jsonb_build_object('casacas', t.casacas, 'genero', t.genero, 'maximo', t.maximo) order by t.id)
      from enc_topes t
      where (t.usuario_id is null or t.usuario_id = p_u)
        and not (t.usuario_id is not null and cardinality(t.casacas) = 1 and t.genero <> 'ambos')
    ), '[]'::jsonb)
  )
$$;
revoke all on function public.enc_reglas(bigint) from public, anon, authenticated;

-- ---------- lo que ve cualquiera antes de entrar ----------
create or replace function public.enc_publico() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'abierta', c.abierta and (c.cierre is null or now() < c.cierre),
    'cierre', c.cierre, 'lote', c.lote, 'mensaje', c.mensaje,
    'usuarios', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'nombre', u.nombre, 'tipo', u.tipo) order by u.nombre)
                          from enc_usuarios u where u.activo), '[]'::jsonb),
    'casacas', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'nombre', k.nombre, 'img', k.img, 'precio', k.precio) order by k.orden, k.nombre)
                         from enc_casacas k where k.activa), '[]'::jsonb))
  from enc_config c where c.id = 1
$$;

-- ---------- verificar clave (con bloqueo por intentos) ----------
create or replace function public.enc_check(p_u bigint, p_clave text) returns enc_usuarios
language plpgsql volatile security definer set search_path = public as $$
declare u enc_usuarios;
begin
  select * into u from enc_usuarios where id = p_u and activo for update;
  if not found then raise exception 'usuario' using errcode = 'P0001'; end if;
  if u.bloqueo is not null and u.bloqueo > now() then
    raise exception 'bloqueado' using errcode = 'P0001';
  end if;
  if upper(trim(coalesce(p_clave, ''))) <> u.clave then
    update enc_usuarios set
      bloqueo = case when fallos + 1 >= 6 then now() + interval '15 minutes' else null end,
      fallos = case when fallos + 1 >= 6 then 0 else fallos + 1 end
    where id = p_u;
    return null;
  end if;
  if u.fallos > 0 or u.bloqueo is not null then
    update enc_usuarios set fallos = 0, bloqueo = null where id = p_u;
  end if;
  return u;
end $$;
revoke all on function public.enc_check(bigint, text) from public, anon, authenticated;

-- ---------- entrar: devuelve todo lo que necesita la página ----------
create or replace function public.enc_entrar(p_u bigint, p_clave text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare u enc_usuarios; c enc_config;
begin
  begin
    u := enc_check(p_u, p_clave);
  exception when sqlstate 'P0001' then
    return jsonb_build_object('ok', false, 'motivo', sqlerrm);
  end;
  if u is null or u.id is null then return jsonb_build_object('ok', false, 'motivo', 'clave'); end if;
  select * into c from enc_config where id = 1;
  return jsonb_build_object(
    'ok', true,
    'usuario', jsonb_build_object('id', u.id, 'nombre', u.nombre, 'tipo', u.tipo),
    'abierta', c.abierta and (c.cierre is null or now() < c.cierre),
    'cierre', c.cierre, 'lote', c.lote, 'mensaje', c.mensaje,
    'casacas', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'nombre', k.nombre, 'img', k.img, 'precio', k.precio,
                           'gratis', case when u.tipo = 'invitado' then k.gratis_invitado else k.gratis_comparsero end)
                           order by k.orden, k.nombre)
                         from enc_casacas k where k.activa), '[]'::jsonb),
    'qr', c.qr,
    'reglas', enc_reglas(u.id),
    'enviado', (select jsonb_build_object('enviado', e.enviado, 'actualizado', e.actualizado)
                from enc_envios e where e.usuario_id = u.id and e.lote = c.lote),
    'pedido', coalesce((select jsonb_agg(jsonb_build_object('casaca', i.casaca_id, 'genero', i.genero, 'para', i.para, 'talla', i.talla) order by i.id)
                        from enc_items i where i.usuario_id = u.id and i.lote = c.lote), '[]'::jsonb)
  );
end $$;

-- ---------- guardar el pedido (reemplaza el del lote actual) ----------
create or replace function public.enc_guardar(p_u bigint, p_clave text, p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  u enc_usuarios; c enc_config; r jsonb; it jsonb; g jsonb;
  k text; gen text; para text; talla text; lim int; n int;
begin
  begin
    u := enc_check(p_u, p_clave);
  exception when sqlstate 'P0001' then
    return jsonb_build_object('ok', false, 'motivo', sqlerrm);
  end;
  if u is null or u.id is null then return jsonb_build_object('ok', false, 'motivo', 'clave'); end if;

  select * into c from enc_config where id = 1;
  if not c.abierta or (c.cierre is not null and now() >= c.cierre) then
    return jsonb_build_object('ok', false, 'motivo', 'cerrada');
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 200 then
    return jsonb_build_object('ok', false, 'motivo', 'datos');
  end if;

  create temp table if not exists _enc_tmp (t_casaca text, t_genero text, t_para text, t_talla text) on commit drop;
  delete from _enc_tmp where true;

  for it in select * from jsonb_array_elements(p_items) loop
    k := it->>'casaca'; gen := it->>'genero'; talla := it->>'talla';
    para := left(regexp_replace(trim(coalesce(it->>'para', '')), '\s+', ' ', 'g'), 60);
    if not exists (select 1 from enc_casacas where id = k and activa) then
      return jsonb_build_object('ok', false, 'motivo', 'casaca');
    end if;
    if gen not in ('hombre', 'mujer') or talla is null or talla not in ('S','M','L','XL','XXL','XXXL') then
      return jsonb_build_object('ok', false, 'motivo', 'datos');
    end if;
    if gen = 'hombre' then para := u.nombre; end if;
    if para = '' then return jsonb_build_object('ok', false, 'motivo', 'falta_nombre'); end if;
    insert into _enc_tmp values (k, gen, para, talla);
  end loop;

  r := enc_reglas(u.id);
  for k, g in select * from jsonb_each(r->'por_casaca') loop
    foreach gen in array array['hombre','mujer'] loop
      if g->>gen is not null then
        select count(*) into n from _enc_tmp where t_casaca = k and t_genero = gen;
        if n > (g->>gen)::int then
          return jsonb_build_object('ok', false, 'motivo', 'limite', 'casaca', k, 'genero', gen, 'maximo', (g->>gen)::int);
        end if;
      end if;
    end loop;
  end loop;
  for g in select * from jsonb_array_elements(r->'grupos') loop
    select count(*) into n from _enc_tmp t
      where t.t_casaca in (select jsonb_array_elements_text(g->'casacas'))
        and (g->>'genero' = 'ambos' or t.t_genero = g->>'genero');
    if n > (g->>'maximo')::int then
      return jsonb_build_object('ok', false, 'motivo', 'tope', 'tope', g);
    end if;
  end loop;

  delete from enc_items where usuario_id = u.id and lote = c.lote;
  insert into enc_items (usuario_id, lote, casaca_id, genero, para, talla)
    select u.id, c.lote, t_casaca, t_genero, t_para, t_talla from _enc_tmp;
  insert into enc_envios (usuario_id, lote) values (u.id, c.lote)
    on conflict (usuario_id, lote) do update set actualizado = now();
  delete from _enc_tmp where true;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- panel (todo pasa por el PIN) ----------
create or replace function public.enc_admin(p_pin text, p_accion text, p_d jsonb default '{}'::jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare c enc_config; nid bigint;
begin
  select * into c from enc_config where id = 1 for update;
  if c.pin_bloqueo is not null and c.pin_bloqueo > now() then
    return jsonb_build_object('ok', false, 'motivo', 'bloqueado');
  end if;
  if c.pin_hash is null or extensions.crypt(coalesce(p_pin, ''), c.pin_hash) <> c.pin_hash then
    update enc_config set
      pin_bloqueo = case when pin_fallos + 1 >= 6 then now() + interval '15 minutes' else null end,
      pin_fallos  = case when pin_fallos + 1 >= 6 then 0 else pin_fallos + 1 end
    where id = 1;
    return jsonb_build_object('ok', false, 'motivo', 'pin');
  end if;
  if c.pin_fallos > 0 then update enc_config set pin_fallos = 0 where id = 1; end if;

  if p_accion = 'config' then
    update enc_config set
      abierta = coalesce((p_d->>'abierta')::boolean, abierta),
      cierre  = case when p_d ? 'cierre' then nullif(p_d->>'cierre', '')::timestamptz else cierre end,
      mensaje = case when p_d ? 'mensaje' then nullif(trim(p_d->>'mensaje'), '') else mensaje end
    where id = 1;

  elsif p_accion = 'nuevo_lote' then
    update enc_config set lote = lote + 1, abierta = true,
      cierre = nullif(p_d->>'cierre', '')::timestamptz where id = 1;

  elsif p_accion = 'casaca' then
    insert into enc_casacas (id, nombre, img, orden, activa, max_hombre, permite_mujer, max_mujer, precio, gratis_comparsero, gratis_invitado)
    values (p_d->>'id', trim(p_d->>'nombre'), nullif(trim(p_d->>'img'), ''), coalesce((p_d->>'orden')::int, 0),
            coalesce((p_d->>'activa')::boolean, true), (p_d->>'max_hombre')::int,
            coalesce((p_d->>'permite_mujer')::boolean, true), (p_d->>'max_mujer')::int,
            greatest(coalesce((p_d->>'precio')::numeric, 0), 0),
            greatest(coalesce((p_d->>'gratis_comparsero')::int, 0), 0), greatest(coalesce((p_d->>'gratis_invitado')::int, 0), 0))
    on conflict (id) do update set nombre = excluded.nombre, img = excluded.img, orden = excluded.orden,
      activa = excluded.activa, max_hombre = excluded.max_hombre,
      permite_mujer = excluded.permite_mujer, max_mujer = excluded.max_mujer,
      precio = excluded.precio, gratis_comparsero = excluded.gratis_comparsero, gratis_invitado = excluded.gratis_invitado;

  elsif p_accion = 'qr' then
    if coalesce(p_d->>'qr', '') <> '' and (left(p_d->>'qr', 11) <> 'data:image/' or length(p_d->>'qr') > 1500000) then
      return jsonb_build_object('ok', false, 'motivo', 'qr');
    end if;
    update enc_config set qr = nullif(p_d->>'qr', '') where id = 1;

  elsif p_accion = 'limites_casaca' then
    -- p_d = {casaca, genero, valores: {usuario_id: maximo o null}}
    delete from enc_topes t
      where t.usuario_id in (select (jsonb_object_keys(p_d->'valores'))::bigint)
        and t.genero = p_d->>'genero' and t.casacas = array[p_d->>'casaca'];
    insert into enc_topes (usuario_id, casacas, genero, maximo)
      select v.key::bigint, array[p_d->>'casaca'], p_d->>'genero', greatest((v.value #>> '{}')::int, 0)
      from jsonb_each(p_d->'valores') v
      where jsonb_typeof(v.value) = 'number' or (jsonb_typeof(v.value) = 'string' and v.value #>> '{}' ~ '^[0-9]+$');

  elsif p_accion = 'usuario' then
    if nullif(p_d->>'id', '') is null then
      insert into enc_usuarios (nombre, tipo, clave)
      values (regexp_replace(trim(p_d->>'nombre'), '\s+', ' ', 'g'), coalesce(p_d->>'tipo', 'comparsero'), enc_nueva_clave());
    else
      update enc_usuarios set
        nombre = coalesce(nullif(regexp_replace(trim(p_d->>'nombre'), '\s+', ' ', 'g'), ''), nombre),
        tipo   = coalesce(p_d->>'tipo', tipo),
        activo = coalesce((p_d->>'activo')::boolean, activo)
      where id = (p_d->>'id')::bigint;
    end if;

  elsif p_accion = 'usuario_borrar' then
    delete from enc_usuarios where id = (p_d->>'id')::bigint;

  elsif p_accion = 'clave_nueva' then
    update enc_usuarios set clave = enc_nueva_clave(), fallos = 0, bloqueo = null where id = (p_d->>'id')::bigint;

  elsif p_accion = 'desbloquear' then
    update enc_usuarios set fallos = 0, bloqueo = null where id = (p_d->>'id')::bigint;

  elsif p_accion = 'tope' then
    if nullif(p_d->>'id', '') is not null then delete from enc_topes where id = (p_d->>'id')::bigint; end if;
    nid := nullif(p_d->>'usuario_id', '')::bigint;
    -- un límite de una casaca y un género por persona: el nuevo reemplaza al anterior
    if nid is not null and jsonb_array_length(p_d->'casacas') = 1 and p_d->>'genero' <> 'ambos' then
      delete from enc_topes where usuario_id = nid and genero = p_d->>'genero'
        and casacas = array[(p_d->'casacas'->>0)];
    end if;
    insert into enc_topes (usuario_id, casacas, genero, maximo)
    values (nid, array(select jsonb_array_elements_text(p_d->'casacas')), p_d->>'genero', (p_d->>'maximo')::int);

  elsif p_accion = 'tope_borrar' then
    delete from enc_topes where id = (p_d->>'id')::bigint;

  elsif p_accion = 'pedido_borrar' then
    delete from enc_items  where usuario_id = (p_d->>'usuario_id')::bigint and lote = (p_d->>'lote')::int;
    delete from enc_envios where usuario_id = (p_d->>'usuario_id')::bigint and lote = (p_d->>'lote')::int;

  elsif p_accion = 'pin' then
    if length(coalesce(p_d->>'nuevo', '')) < 6 then return jsonb_build_object('ok', false, 'motivo', 'pin_corto'); end if;
    update enc_config set pin_hash = extensions.crypt(p_d->>'nuevo', extensions.gen_salt('bf')) where id = 1;

  elsif p_accion <> 'todo' then
    return jsonb_build_object('ok', false, 'motivo', 'accion');
  end if;

  select * into c from enc_config where id = 1;
  return jsonb_build_object(
    'ok', true,
    'config', jsonb_build_object('abierta', c.abierta, 'cierre', c.cierre, 'lote', c.lote, 'mensaje', c.mensaje,
                                 'abierta_ahora', c.abierta and (c.cierre is null or now() < c.cierre),
                                 'qr_listo', c.qr is not null,
                                 'qr', case when coalesce((p_d->>'con_qr')::boolean, false) or p_accion = 'qr' then c.qr end),
    'casacas', coalesce((select jsonb_agg(to_jsonb(k) order by k.orden, k.nombre) from enc_casacas k), '[]'::jsonb),
    'usuarios', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'nombre', u.nombre, 'tipo', u.tipo,
                           'clave', u.clave, 'activo', u.activo, 'bloqueado', u.bloqueo is not null and u.bloqueo > now())
                           order by u.nombre) from enc_usuarios u), '[]'::jsonb),
    'topes', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from enc_topes t), '[]'::jsonb),
    'envios', coalesce((select jsonb_agg(to_jsonb(e)) from enc_envios e), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('usuario_id', i.usuario_id, 'lote', i.lote, 'casaca', i.casaca_id,
                         'genero', i.genero, 'para', i.para, 'talla', i.talla) order by i.usuario_id, i.id)
                       from enc_items i), '[]'::jsonb)
  );
end $$;

-- Solo estas tres se pueden llamar desde la página
revoke all on function public.enc_publico(), public.enc_entrar(bigint, text),
  public.enc_guardar(bigint, text, jsonb), public.enc_admin(text, text, jsonb) from public;
grant execute on function public.enc_publico(), public.enc_entrar(bigint, text),
  public.enc_guardar(bigint, text, jsonb), public.enc_admin(text, text, jsonb) to anon, authenticated;
