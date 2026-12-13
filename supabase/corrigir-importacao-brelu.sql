-- Brelu Art V2. Execute este arquivo inteiro no SQL Editor do projeto da Brelu.
-- Instala a correção da função. Não executa uma importação nem altera os cadastros.
-- Ao confirmar uma importação no painel, as peças e os gastos serão substituídos
-- pelo conteúdo do arquivo selecionado. Preserve o original e salve uma cópia do painel.
begin;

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

commit;

select 'Correção instalada. Volte ao painel da Brelu.' as resultado;
