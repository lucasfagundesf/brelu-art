# Brelu Art — Custos & Preços
Painel em React com JavaScript e Vite. Inclui calculadora de impressão e pintura, catálogo com fotos, registro de gastos, rascunho automático e backup JSON.

## Rodar no computador
Use Node.js 22.12+ ou 24. Abra a pasta que contém este README no VS Code e rode:
```sh
npm ci
npm run dev
```
Abra o endereço mostrado no terminal. Para conferir os cálculos e testar a versão de produção:
```sh
npm test
npm run build
npm run preview
```

## Subir para o GitHub
1. Crie um repositório vazio, por exemplo `brelu-art`. Crie-o sem README ou licença para usar os comandos abaixo.
2. Extraia o ZIP e abra um terminal dentro da pasta que contém `package.json` e `.github`.
3. Troque SEU-USUARIO e o nome do repositório na URL abaixo e rode:
```sh
git init
git add .
git commit -m "Adiciona painel Brelu Art em React"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/brelu-art.git
git push -u origin main
```
4. Para publicar o site, vá a **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**. Em **Actions → Publicar painel no GitHub Pages → Run workflow**, selecione `main` e execute. Os próximos pushes em `main` publicam automaticamente. O endereço aparece no ambiente `github-pages` quando o deploy termina.

## Levar seus dados para o novo endereço
Salve a peça em edição no catálogo e exporte o backup no painel antigo. No painel novo, clique em **Importar backup**, confira as quantidades e confirme. A importação substitui o catálogo e os gastos do navegador atual. O rascunho da calculadora é local e fica fora do arquivo de backup.

Os registros ficam em localStorage no dispositivo e no endereço em que você usa o painel. O projeto inclui o código e a logo. O GitHub Pages serve os arquivos estáticos e não oferece o mesmo controle de acesso do painel privado original. Evite colocar backups pessoais no repositório.

## Onde editar
- `src/Calculator.jsx`, `Catalog.jsx` e `Expenses.jsx` contêm as telas.
- `src/fields.js` define os campos e os valores iniciais.
- `src/pricing.js` contém as fórmulas.
- `src/storage.js` trata armazenamento, fotos e backups.
- `src/styles.css` e `public/brelu-art.png` definem o visual.

## Atualização 1.1 — ficha de pintura e visualização
- **Editar peça** abre a calculadora com a ficha de pintura. Registre tintas usadas, misturas e anotações, e anexe imagens com legenda.
- **Atualizar peça** grava a ficha no catálogo e permite incluí-la no próximo backup. O preenchimento também permanece no rascunho automático.
- **Visualizar** abre os detalhes, custos e ficha em um pop-up. Feche pelo botão, pelo fundo ou com Escape.
- As imagens são reduzidas para até 600 pixels no lado maior e guardadas junto com o cadastro. Se o navegador indicar falta de espaço, exporte um backup e reduza a quantidade de imagens armazenadas.
- Backups anteriores com formato `atelie-v1` continuam aceitos. As peças antigas recebem uma ficha vazia, e seus custos e gastos são preservados. Os novos backups incluem textos, fotos de referência e legendas.

### Atualizar o repositório existente
1. Exporte um backup no painel que você está usando.
2. Extraia este ZIP e copie o conteúdo da pasta `brelu-art` sobre os arquivos do projeto local. Preserve a pasta `.git` e eventuais configurações próprias, como `public/CNAME`.
3. Rode `npm ci`, `npm test` e `npm run build`.
4. Faça commit e push para a branch `main`. O workflow incluído publica a atualização quando GitHub Pages está configurado para GitHub Actions.
5. Abra o site após a publicação e recarregue a página. No mesmo endereço e navegador, os registros existentes são carregados automaticamente. Para outro endereço ou dispositivo, use **Importar backup** e selecione seu JSON antigo.

Esta atualização foi feita sobre o projeto React entregue anteriormente. Se você personalizou arquivos no GitHub, revise as alterações antes de substituir esses arquivos.
