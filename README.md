# Brelu Art — versão 2.1

Catálogo público e painel administrativo em **React + JavaScript**, com Vite. A hospedagem continua no GitHub Pages; autenticação e banco ficam no Supabase.

O projeto parte da versão 1.1 da Brelu. Preserva calculadora, gastos, ficha de pintura, fotos de referência e importação de backups `atelie-v1`. Não usa TypeScript.

## Atualizar uma instalação que já usa o Supabase

1. Abra o projeto atual da Brelu no Supabase. Em **SQL Editor → New query**, execute todo o arquivo [ativar-canais-brelu.sql](supabase/ativar-canais-brelu.sql). A atualização altera a validação das configurações da vitrine e preserva os registros. Se já aplicou a correção da importação, ela continua valendo.
2. Para testar em uma pasta nova, extraia o ZIP, copie o seu `.env.local` para a pasta do novo `package.json` e rode `npm ci` e `npm run dev`. Seus dados virão do mesmo projeto Supabase. Dispensa a reimportação dos backups. Se preferir atualizar a pasta atual, preserve o `.env.local`, a pasta `.git` e as suas personalizações.
3. Entre em **Vitrine e contato** no painel. O Instagram cadastrado continua ativo. Para adicionar o WhatsApp, ative o canal, informe o número comercial brasileiro com DDD e salve. Os contatos ativos ficam públicos. Ao desativar um canal e salvar, o campo correspondente é apagado da configuração pública. Para reativar, informe o contato novamente. Com ambos desligados, os pedidos ficam pausados.
4. Ajuste a saudação e, se quiser, a frase final. Deixar o final vazio ativa uma pergunta conforme a disponibilidade ou o tipo de projeto. Verifique se os textos personalizados de entrega citam somente canais ativos.
5. Abra uma peça publicada e selecione uma opção. Confira a foto, o preço e a prévia no popup. No Instagram, o cliente cola a mensagem copiada no Direct. Se a cópia automática falhar, a prévia fica disponível para copiar manualmente. O WhatsApp abre a conversa com a mensagem preparada. O cliente decide quando enviar. As observações ficam no navegador até a abertura do canal e não são gravadas no banco pela Brelu.

A referência curta é derivada do ID da peça. Dá para pesquisar por ela em **Minhas peças**. O identificador completo continua sendo o ID do cadastro.

## 1. Testar agora, sem configurar contas

Extraia o ZIP em uma pasta nova, abra essa pasta no VS Code e use Node.js 22.12+ ou 24:

```sh
npm ci
npm run dev:demo
```

Abra o endereço mostrado no terminal. Use **Testar painel → Entrar na demonstração**.

A demonstração inclui um Ghost Trio de exemplo. A imagem é referência de projeto; preço, opções e prazo são ilustrativos. As mudanças ficam apenas neste navegador, na chave `brelu-demo-v2`, e não vão para o banco. Não importe dados pessoais nesse modo. O modo normal e o build de produção NÃO ativam essa demonstração.

## 2. Conectar o Supabase

Siga [docs/CONFIGURAR-SUPABASE.md](docs/CONFIGURAR-SUPABASE.md). O guia cobre:

1. Criar um projeto próprio no Supabase.
2. Executar `supabase/schema.sql` no SQL Editor.
3. Criar as contas de Lucas e/ou Brenda e autorizar seus IDs como administradores.
4. Copiar `.env.example` para `.env.local` e preencher a URL e a chave **publicável** do projeto.

Depois execute:

```sh
npm run dev
```

A vitrine inicia vazia. A área administrativa fica em `/#/admin`. Entre com a conta que você autorizou. Não há cadastro aberto no aplicativo.

**Sem Supabase configurado, o painel normal fica bloqueado e a vitrine permanece vazia.** O código nunca converte uma falha de conexão em um login local.

## 3. Levar os dados do painel antigo

1. No painel anterior, salve a peça em edição e clique em **Exportar backup**.
2. No painel novo, conectado ao Supabase, clique em **Importar backup**.
3. Confira a quantidade de peças e gastos, clique em **Salvar cópia atual** e guarde o arquivo em separado. Depois, clique em **Confirmar importação** para substituir os dados.
4. As peças dos backups antigos entram como **rascunho**, com seus custos, fotos e fichas preservados.
5. Em **Minhas peças → Venda e publicação**, preencha os dados comerciais e escolha o que publicar.

A importação substitui o conjunto atual de peças e gastos. Um arquivo com zero gastos remove os gastos existentes quando você confirma a troca. Antes de confirmar, verifique se salvou a cópia dos registros atuais. Se algum registro falhar durante a transação no banco, os dados anteriores permanecem. O limite por arquivo de importação é 25 MB.

**Correção para bancos instalados com a primeira edição da V2**  
Se a mensagem `DELETE requires a WHERE clause` aparecer, execute o conteúdo completo de [supabase/corrigir-importacao-brelu.sql](supabase/corrigir-importacao-brelu.sql) no SQL Editor do projeto Supabase. Esse arquivo atualiza a função de restauração sem importar ou apagar dados. Volte ao painel e selecione o backup original. A instalação nova pelo `schema.sql` já inclui a correção.

Se você abrir a nova versão no mesmo navegador e endereço da antiga, a visão geral oferece **Importar dados deste navegador**. Isso lê a chave antiga `atelie-v1` sem apagá-la. O rascunho não salvo da versão anterior não faz parte do backup; salve essa peça primeiro.

Backups v2.0 incluem informações de publicação e configurações da vitrine. Ao restaurá-los, confira a quantidade de itens que ficarão públicos. Mantenha backups fora do repositório público.

## 4. Publicar no GitHub Pages

1. Exporte o backup do painel atual antes de atualizar o repositório.
2. Copie o conteúdo desta pasta para seu projeto. Preserve sua pasta `.git` e seu eventual `public/CNAME`.
3. No GitHub, abra **Settings → Secrets and variables → Actions → Variables** e crie:

| Nome | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | URL do seu projeto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave publicável ou `anon` legada |

4. Em **Settings → Pages**, selecione **GitHub Actions** como origem.
5. Faça commit e push para `main`, ou execute manualmente o workflow **Publicar Brelu Art no GitHub Pages**.
6. Aguarde o workflow concluir e abra o endereço informado pelo GitHub.

O workflow roda os testes e gera o build normal, sem demonstração. As rotas usam `#` para funcionar em repositórios e domínios próprios sem configuração de servidor. Exemplos: `/#/catalogo`, `/#/portfolio`, `/#/sobre`, `/#/admin`, `/#/peca/ID`.

A chave publicável é destinada ao navegador. **Nunca use `service_role`, `sb_secret_` ou senha do banco.** O build recusa esses tipos de chave. A segurança dos registros vem das permissões e políticas do banco, instaladas pelo SQL.

## Como usar no dia a dia

- **Produção e pintura:** calcule custos e registre materiais, tintas, misturas e referências.
- **Informações de venda:** adicione descrição, medidas, material, preço aprovado, opções, disponibilidade e prazo.
- **Fotos:** a foto principal fica no cadastro de produção; fotos adicionais ficam na galeria comercial. Fotos das notas de pintura nunca vão para a vitrine.
- **Publicação:** marque a opção e salve. Desmarcar retira a peça da vitrine e mantém o histórico interno.
- **Preço:** a calculadora sugere um valor; o botão “Usar este valor” copia a sugestão. Alterar os custos não muda o preço publicado sozinho. Se houver variantes, os preços das variantes são usados na vitrine.
- **Personalizados:** escolha “Galeria de personalizados” para mostrar um trabalho como referência, sem preço de venda.
- **Contato** — Instagram e WhatsApp podem ser configurados em **Vitrine e contato**. O site não envia mensagens nem confirma reservas automaticamente.
- **Backup:** exporte periodicamente. Os rascunhos não salvos ficam apenas na sessão do navegador.

## Onde mexer no código

| Arquivo/pasta | Responsabilidade |
| --- | --- |
| `src/App.jsx` | Rotas e carregamento da vitrine |
| `src/pages/Storefront.jsx` | Início, catálogo, personalizados e sobre |
| `src/pages/ProductPage.jsx` | Fotos, opções, preço e contato da peça |
| `src/components/OrderDialog.jsx` | Prévia da encomenda e envio para o canal escolhido |
| `src/pages/ShopSettings.jsx` | Canais de contato e textos da loja |
| `src/order.css` | Estilos do popup e dos controles de contato |
| `src/pages/Admin.jsx` | Sessão, navegação e ações administrativas |
| `src/components/CommerceFields.jsx` | Editor das informações de venda |
| `src/Calculator.jsx` e `src/pricing.js` | Calculadora e fórmulas originais |
| `src/PaintNotes.jsx` | Ficha privada de pintura |
| `src/storage.js` | Normalização e compatibilidade dos backups |
| `src/domain/catalog.js` | Campos públicos, validações e mensagem do Direct |
| `src/services/repository.js` | Leitura e gravação no Supabase ou demonstração |
| `src/services/client.js` | Conexão com Supabase |
| `src/styles.css` | Vitrine, responsividade e aparência do painel |
| `src/admin-legacy.css` | Estilos preservados da calculadora, isolados no painel |
| `supabase/schema.sql` | Tabelas, permissões e publicação no banco |
| `public/brelu-art.png` | Logo original |

Os componentes estão em `.jsx`; os cálculos, validações e serviços em `.js`. Os comentários explicam decisões relevantes, principalmente sobre publicação e privacidade.

## Verificações

```sh
npm test
npm run build
npm run preview
npm run format
```

Os testes incluem fórmulas, backups antigos, conservação das fichas, validações de publicação, exclusão de campos privados e cenários de permissão no PostgreSQL via PGlite. O banco de testes simula os papéis `anon`, `authenticated` e a função `auth.uid()` do Supabase; ele não faz chamadas à sua conta.

Também foram conferidos no navegador os fluxos de navegação, seleção de variante, cópia da mensagem e edição da vitrine em modo demonstração. Os testes usam dados de exemplo. Antes de publicar, confira os destinos de contato com suas contas reais.

## Limites desta entrega

- Este pacote não publica alterações automaticamente nem contém credenciais. A conexão usa as variáveis do seu ambiente.
- Não há checkout, cobrança, reserva automática, carrinho ou acompanhamento de pedidos.
- A vitrine é atualizada ao abrir/navegar na página; não há sincronização em tempo real entre duas abas abertas.
- Duas pessoas editando a mesma peça devem combinar quem salva: a última gravação prevalece.
- Fotos JPG, PNG e WebP de até 10 MB são reduzidas para até 1200 px no lado maior. Há até 8 fotos comerciais adicionais por peça. Nesta versão as imagens ficam junto dos registros e backups; um catálogo grande pode justificar migrar as imagens para armazenamento de objetos.
- Os links individuais funcionam no GitHub Pages, mas as rotas com `#` não geram imagem e descrição próprias por produto ao compartilhar em redes sociais. Para isso, uma versão futura pode usar páginas pré-renderizadas.

Referências oficiais: [Supabase Auth](https://supabase.com/docs/guides/auth/passwords), [políticas RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) e [chaves da API](https://supabase.com/docs/guides/getting-started/api-keys).
