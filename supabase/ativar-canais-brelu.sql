-- Brelu 2.1. Execute o arquivo inteiro no SQL Editor do Supabase da Brelu.
-- Atualiza somente a validação das configurações da vitrine.
-- Os dados existentes permanecem intactos. Nenhum canal novo é ativado aqui.
begin;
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
commit;
select 'Canais configurados. Abra Vitrine e contato no painel da Brelu.' as resultado;
