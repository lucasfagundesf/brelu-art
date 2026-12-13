-- Brelu Art v2. Execute no SQL Editor do seu projeto Supabase.
-- Reaplicável: não inclui senhas, usuários nem registros de clientes.
begin;
create table if not exists public.brelu_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.brelu_admins enable row level security;
revoke all on public.brelu_admins from anon, authenticated;

create or replace function public.brelu_is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.brelu_admins where user_id = (select auth.uid())); $$;
revoke all on function public.brelu_is_admin() from public;
grant execute on function public.brelu_is_admin() to authenticated;

-- Dados internos. Nunca são consultados pelo catálogo público.
create table if not exists public.brelu_pieces (
  id text primary key, data jsonb not null, updated_at timestamptz not null default now(),
  constraint brelu_piece_identity check (jsonb_typeof(data) = 'object' and data->>'id' = id and length(id) between 1 and 200),
  constraint brelu_piece_size check (octet_length(data::text) <= 12000000)
);
create table if not exists public.brelu_expenses (
  id text primary key, data jsonb not null,
  constraint brelu_expense_identity check (jsonb_typeof(data) = 'object' and data->>'id' = id),
  constraint brelu_expense_valid check (coalesce(jsonb_typeof(data->'amount') = 'number' and (data->>'amount')::numeric > 0
    and jsonb_typeof(data->'description') = 'string' and length(trim(data->>'description')) > 0
    and jsonb_typeof(data->'kind') = 'string' and (data->>'date') ~ '^\d{4}-\d{2}-\d{2}$', false))
);
-- Projeção com lista explícita de campos comerciais, preenchida somente pelo gatilho.
create table if not exists public.brelu_catalog (
  id text primary key references public.brelu_pieces(id) on delete cascade, data jsonb not null
);
create table if not exists public.brelu_settings (
  id integer primary key default 1 check (id = 1), data jsonb not null
);
alter table public.brelu_settings drop constraint if exists brelu_settings_fields;
alter table public.brelu_settings add constraint brelu_settings_fields check (
  coalesce(
    jsonb_typeof(data) = 'object'
    and data - array['instagram','whatsapp','messageIntro','messageEnding','headline','description','about','shipping'] = '{}'::jsonb
    and jsonb_typeof(data->'instagram') = 'string'
    and (data->>'instagram') ~ '^[a-zA-Z0-9._]{0,30}$'
    and (not (data ? 'whatsapp') or (
      jsonb_typeof(data->'whatsapp') = 'string'
      and (data->>'whatsapp' = '' or data->>'whatsapp' ~ '^55[1-9][0-9](9[0-9]{8}|[2-5][0-9]{7})$')
    ))
    and (not (data ? 'messageIntro') or (
      jsonb_typeof(data->'messageIntro') = 'string'
      and length(trim(data->>'messageIntro')) between 1 and 120
    ))
    and (not (data ? 'messageEnding') or (
      jsonb_typeof(data->'messageEnding') = 'string'
      and length(data->>'messageEnding') <= 240
    ))
    and jsonb_typeof(data->'headline') = 'string'
    and jsonb_typeof(data->'description') = 'string'
    and jsonb_typeof(data->'about') = 'string'
    and jsonb_typeof(data->'shipping') = 'string',
    false
  )
);
alter table public.brelu_pieces enable row level security;
alter table public.brelu_expenses enable row level security;
alter table public.brelu_catalog enable row level security;
alter table public.brelu_settings enable row level security;
revoke all on public.brelu_pieces, public.brelu_expenses, public.brelu_catalog, public.brelu_settings from anon, authenticated;
grant select, insert, update, delete on public.brelu_pieces, public.brelu_expenses to authenticated;
grant select on public.brelu_catalog, public.brelu_settings to anon, authenticated;
grant insert, update on public.brelu_settings to authenticated;
drop policy if exists brelu_pieces_admin on public.brelu_pieces;
create policy brelu_pieces_admin on public.brelu_pieces for all to authenticated using ((select public.brelu_is_admin())) with check ((select public.brelu_is_admin()));
drop policy if exists brelu_expenses_admin on public.brelu_expenses;
create policy brelu_expenses_admin on public.brelu_expenses for all to authenticated using ((select public.brelu_is_admin())) with check ((select public.brelu_is_admin()));
drop policy if exists brelu_catalog_read on public.brelu_catalog;
create policy brelu_catalog_read on public.brelu_catalog for select to anon, authenticated using (true);
drop policy if exists brelu_settings_read on public.brelu_settings;
create policy brelu_settings_read on public.brelu_settings for select to anon, authenticated using (true);
drop policy if exists brelu_settings_insert on public.brelu_settings;
create policy brelu_settings_insert on public.brelu_settings for insert to authenticated with check ((select public.brelu_is_admin()));
drop policy if exists brelu_settings_update on public.brelu_settings;
create policy brelu_settings_update on public.brelu_settings for update to authenticated using ((select public.brelu_is_admin())) with check ((select public.brelu_is_admin()));

create or replace function public.brelu_safe_image(value text)
returns text language sql immutable set search_path = '' as $$
  select case when value ~* '^data:image/(png|jpeg|webp);base64,[a-z0-9+/=]+$' or value ~ '^https://[^[:space:]]+$' then value else '' end;
$$;
revoke all on function public.brelu_safe_image(text) from public;

create or replace function public.brelu_sync_catalog()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  c jsonb := new.data->'commerce'; v jsonb;
  public_variants jsonb := '[]'::jsonb; public_gallery jsonb := '[]'::jsonb;
  photo text := public.brelu_safe_image(coalesce(new.data->>'photo','')); video text := '';
begin
  if not coalesce(jsonb_typeof(new.data->'values')='object' and jsonb_typeof(new.data->'values'->'name')='string'
    and length(trim(new.data->'values'->>'name'))>0 and jsonb_typeof(new.data->'photo')='string',false) then raise exception 'Cadastro da peça inválido.'; end if;
  if coalesce(c->'published','false'::jsonb) not in ('true'::jsonb,'false'::jsonb) then raise exception 'Publicação inválida.'; end if;
  if coalesce(c->'published','false'::jsonb) <> 'true'::jsonb then
    delete from public.brelu_catalog where id = new.id; return new;
  end if;
  if not coalesce(c->>'kind' in ('product','portfolio') and c->>'availability' in ('ready','order','unavailable')
    and jsonb_typeof(c->'description')='string' and length(trim(c->>'description'))>0
    and jsonb_typeof(c->'variants')='array' and jsonb_typeof(c->'gallery')='array',false) then raise exception 'Preencha os dados comerciais antes de publicar.'; end if;
  if jsonb_array_length(c->'variants')>30 or jsonb_array_length(c->'gallery')>8 then raise exception 'Limite de opções ou fotos excedido.'; end if;
  for v in select value from jsonb_array_elements(c->'variants') loop
    if not coalesce(jsonb_typeof(v->'id')='string' and jsonb_typeof(v->'label')='string'
      and length(trim(v->>'label'))>0 and jsonb_typeof(v->'price')='number' and (v->>'price')::numeric>0,false) then raise exception 'Opção de venda inválida.'; end if;
    public_variants := public_variants || jsonb_build_array(jsonb_build_object('id',v->>'id','label',v->>'label','price',v->'price'));
  end loop;
  for v in select value from jsonb_array_elements(c->'gallery') loop
    if public.brelu_safe_image(v->>'src')='' or v->>'src' is null then raise exception 'Foto inválida.'; end if;
    public_gallery := public_gallery || jsonb_build_array(jsonb_build_object('id',v->>'id','src',public.brelu_safe_image(v->>'src'),'alt',coalesce(v->>'alt','')));
  end loop;
  if photo='' and jsonb_array_length(public_gallery)=0 then raise exception 'Adicione uma foto para publicar.'; end if;
  if c->>'kind'='product' then
    if not coalesce(length(trim(c->>'dimensions'))>0,false) then raise exception 'Informe as medidas.'; end if;
    if jsonb_array_length(public_variants)=0 and not coalesce(jsonb_typeof(c->'price')='number' and (c->>'price')::numeric>0,false) then raise exception 'Informe um preço maior que zero.'; end if;
    if c->>'availability'='order' and not coalesce(length(trim(c->>'leadTime'))>0,false) then raise exception 'Informe o prazo de produção.'; end if;
  end if;
  if coalesce(c->>'videoUrl','') ~ '^https://(www\.)?(youtube\.com|youtu\.be|instagram\.com|vimeo\.com)/' then video:=c->>'videoUrl'; end if;
  insert into public.brelu_catalog(id,data) values(new.id,jsonb_build_object(
    'id',new.id,'name',new.data->'values'->>'name','category',coalesce(new.data->'values'->>'category','Outros'),
    'finish',coalesce(new.data->'values'->>'version',''),'photo',photo,'featured',coalesce(c->'featured','false'::jsonb),
    'kind',c->>'kind','description',c->>'description','material',coalesce(c->>'material',''),
    'dimensions',coalesce(c->>'dimensions',''),'leadTime',coalesce(c->>'leadTime',''),'care',coalesce(c->>'care',''),
    'availability',c->>'availability','price',case when jsonb_typeof(c->'price')='number' then c->'price' else 'null'::jsonb end,
    'variants',public_variants,'gallery',public_gallery,'videoUrl',video
  )) on conflict(id) do update set data=excluded.data;
  return new;
end;
$$;
revoke all on function public.brelu_sync_catalog() from public;
drop trigger if exists brelu_publish_piece on public.brelu_pieces;
create trigger brelu_publish_piece after insert or update of data on public.brelu_pieces for each row execute function public.brelu_sync_catalog();

-- Uma transação: qualquer erro mantém integralmente os registros anteriores.
create or replace function public.brelu_import_backup(payload jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not public.brelu_is_admin() then raise exception 'Acesso negado.'; end if;
  if not coalesce(payload->>'format'='atelie-v1' and jsonb_typeof(payload->'pieces')='array'
    and jsonb_typeof(payload->'expenses')='array',false) then raise exception 'Backup inválido.'; end if;
  if coalesce((payload->>'schemaVersion')::integer,1)>3 then raise exception 'Versão de backup não suportada.'; end if;
  if octet_length(payload::text)>26214400 then raise exception 'O limite de importação é 25 MB.'; end if;
  -- Atualiza os IDs existentes e cadastra os novos antes de retirar os ausentes.
  insert into public.brelu_pieces(id, data)
    select p.value->>'id', p.value from jsonb_array_elements(payload->'pieces') as p
    on conflict (id) do update set data = excluded.data, updated_at = now();
  insert into public.brelu_expenses(id, data)
    select e.value->>'id', e.value from jsonb_array_elements(payload->'expenses') as e
    on conflict (id) do update set data = excluded.data;

  -- O backup substitui os registros. Uma lista vazia remove todos daquela lista.
  delete from public.brelu_pieces as atual
    where not exists (
      select 1 from jsonb_array_elements(payload->'pieces') as p
      where p.value->>'id' = atual.id
    );
  delete from public.brelu_expenses as atual
    where not exists (
      select 1 from jsonb_array_elements(payload->'expenses') as e
      where e.value->>'id' = atual.id
    );
  if payload ? 'settings' then
    insert into public.brelu_settings(id,data) values(1,payload->'settings') on conflict(id) do update set data=excluded.data;
  end if;
end;
$$;
revoke all on function public.brelu_import_backup(jsonb) from public;
grant execute on function public.brelu_import_backup(jsonb) to authenticated;

insert into public.brelu_settings(id,data) values(1,'{
 "instagram":"breluart","headline":"Do nosso ateliê para a sua coleção.",
 "description":"Impressão 3D, pintura à mão e cuidado em cada detalhe. Conheça as criações da Brelu Art e encontre a sua próxima peça.",
 "about":"Somos Lucas e Brenda. A Brelu Art é o nosso espaço para transformar ideias em peças, combinando impressão 3D e pintura artesanal.",
 "shipping":"Consulte o frete e as opções de entrega com a gente. O prazo de transporte é contado separadamente do prazo de produção."
}'::jsonb) on conflict(id) do nothing;
commit;
