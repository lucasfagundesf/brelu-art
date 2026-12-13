# Conectar a Brelu ao Supabase

Esta configuração é feita uma vez. Depois, preços, produtos e textos são editados no próprio painel.

## 1. Criar o banco

Acesse [supabase.com](https://supabase.com/), entre na sua conta e crie um projeto para a Brelu. Guarde a senha do banco em um lugar seguro; ela não é usada no código React.

Depois que o projeto estiver disponível, abra **SQL Editor**, crie uma consulta, cole o conteúdo completo de `supabase/schema.sql` e execute. Aguarde a mensagem de sucesso. O script pode ser executado novamente sem apagar suas peças.

## 2. Criar quem pode administrar

No Supabase, abra **Authentication → Users → Add user / Create user**. Crie uma conta com seu e-mail e uma senha que você escolher. Confirme o usuário pelo painel, se essa opção aparecer. Repita para Brenda se ela for ter um acesso próprio.

Copie o **User UID** da conta criada. No SQL Editor, substitua o valor abaixo pelo UID real e execute:

```sql
insert into public.brelu_admins (user_id)
values ('COLE-O-UID-DO-USUARIO-AQUI')
on conflict do nothing;
```

Execute uma vez para cada administrador. Use o UID, não o e-mail. Apenas ter uma conta no Supabase Auth não libera o painel: o usuário também precisa estar em `brelu_admins`.

Como a loja não precisa cadastrar clientes, desative novos cadastros nas configurações do Auth. As opções podem aparecer como **Allow new users to sign up** ou **Enable sign ups**. Os usuários já criados continuam entrando.

Para retirar um acesso administrativo posteriormente:

```sql
delete from public.brelu_admins
where user_id = 'UID-DO-USUARIO';
```

A retirada do UID bloqueia as próximas consultas e gravações desse usuário no banco.

## 3. Conectar no computador

Nas configurações de API do projeto, localize:

- **Project URL**, parecido com `https://seuprojeto.supabase.co`.
- **Publishable key**, começando por `sb_publishable_`. Se o projeto usar o sistema antigo, a chave `anon` também funciona.

Na pasta da Brelu, copie `.env.example` para `.env.local` e substitua os valores:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_SUA_CHAVE_PUBLICA
```

Não coloque aqui `service_role`, chaves `sb_secret_`, senha do banco ou a senha de login. Essas informações nunca precisam ficar no navegador.

Pare e inicie novamente o servidor:

```sh
npm run dev
```

Abra **Área do ateliê** no rodapé e entre com a conta criada no passo 2.

## 4. Conectar no GitHub Pages

No repositório GitHub, vá a **Settings → Secrets and variables → Actions → Variables**. Crie duas variáveis com os mesmos nomes e valores do `.env.local`. Faça um novo push ou rode o workflow novamente.

O arquivo `.env.local` está no `.gitignore` e não deve ser enviado ao repositório. Variáveis do Vite são inseridas durante o build; alterar uma variável no GitHub exige um novo build.

## 5. Conferir antes de divulgar

1. Entre como administrador e importe seu backup.
2. Edite uma peça, complete as informações de venda, marque “Publicar no catálogo” e salve.
3. Abra a vitrine em uma janela anônima: apenas a peça publicada deve aparecer.
4. Tente abrir `/#/admin` nessa janela: deve pedir login.
5. Abra uma peça, selecione o acabamento, copie a mensagem e confira o link do Instagram no seu celular.
6. Faça uma exportação de backup após concluir a configuração.

O visitante só pode consultar `brelu_catalog` e `brelu_settings`. Os registros de custo estão em `brelu_pieces`, e os gastos em `brelu_expenses`. A projeção pública é criada por um gatilho no banco; ela não copia `values`, `paintNotes` nem campos extras das opções.

## Se algo não funcionar

| Situação | Verifique |
| --- | --- |
| “Conecte seu ateliê” no login | URL e chave publicável preenchidas; reinicie o Vite ou faça novo build |
| Login rejeitado | E-mail, senha, confirmação do usuário e configuração de autenticação |
| “Esta conta não tem acesso” | UID cadastrado em `brelu_admins` |
| Erro de tabela ou função inexistente | Execute `supabase/schema.sql` completo |
| Peça não aparece | Salve com “Publicar no catálogo” marcado e campos obrigatórios preenchidos |
| Alteração de custo não muda o preço | Isso é intencional; aprove o novo preço em “Informações de venda” |
| Senha esquecida | Gerencie a senha pelo painel do Supabase; a tela de recuperação por e-mail no app não faz parte desta versão |

Documentação oficial: [Supabase](https://supabase.com/docs).
