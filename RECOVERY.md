# Recuperação do front-end — betpanda1.io

App de página única (SPA) em **Vite + React + TypeScript** (projeto white-label "Nano").
O código-fonte foi reconstruído a partir dos source maps publicados em produção
(`*.js.map`, campo `sourcesContent`).

O build funciona: `npm install` + `npx vite build` geram `dist/` (2427 módulos).

## Estrutura

```
bp-recovery/
  app/                     projeto do app recuperado
    src/                   685 arquivos do código original
    public/config/         config.json com baseUrl da API
    index.html             template Vite de entrada
    index.reference.html   HTML renderizado da rota /pt/ (referência)
    tsconfig.json          aliases @/* e @utils/*
    vite.config.ts         plugins React + SVGR, aliases, define __NANO_OPERATOR__
    package.json           dependências detectadas
    dist/                  saída do build
  vendor/                  código-fonte de terceiros extraído dos mapas
  build/                   artefatos compilados baixados, sem alteração
  dependencies.txt         pacotes npm detectados
  manifest.json            mapa -> fontes extraídas
  tools/                   scripts de download, extração, stubs e checagem
```

## Números

- 186 arquivos baixados do site (16 MB), 40 source maps, 1456 fontes (0 vazias).
- 685 arquivos de app em `src/`, 770 arquivos de dependências em `vendor/`.

## O que foi recriado (não veio dos mapas)

1. **`package.json`**: nomes detectados nos imports. Versões fixadas para React 18,
   react-router 5, redux 4 e `latest` para o resto. Instalou 421 pacotes.
2. **`vite.config.ts`** e **`index.html`**: não existiam nos mapas.
3. **161 arquivos de estilo vazios**: os `.scss`/`.css` de componentes não vieram.
   Só o CSS compilado está em `build/site/assets`. Os stubs têm um comentário.
4. **SVGs**: os arquivos recuperados eram artefatos (`__VITE_ASSET__`). Copiei os
   binários reais de `build/site/assets` e escrevi uma seta válida em `down_arrow.svg`.
5. **Stubs de módulos ausentes**: `locales.json`, `flagOffset.json`,
   `custom-icons/custom/index.json`, `core/types/image.ts`, `user/ui/Countries.ts`,
   `operator/_core/operator-routes.ts`, `routing/runtime/ScriptMountModulePage.tsx`.
   Cada um exporta só os nomes usados pelos imports.

## Inventário do backend

`API_INVENTORY.md` (gerado por `tools/gen_inventory.mjs` a partir de `tools/api_endpoints.mjs`):
146 rotas REST em 29 controllers, stream SSE, CMS, settings, integrações, enums e lacunas.

`API_CONTRACT.md` (gerado por `tools/gen_contract.mjs`): o contrato **real**, a partir do
tráfego capturado da conta de teste em `build/capture/log.ndjson`. Cada rota mostra
cabeçalhos, corpo do pedido, corpo da resposta e os campos vistos no JSON.
Senhas, tokens e cookies saem como `<REDACTED>`.
Regenerar depois de nova captura: `node tools/gen_contract.mjs`.

Captura: `tools/server.mjs` (receptor em `127.0.0.1:8787`) + `tools/capture.js` injetado
na página. A página perde o coletor em cada reload; reinjetar.

## Recursos externos (aba Sources do DevTools)

Baixados de todas as origens que a página carrega, em `build/external/<host>/`:

- **458 arquivos, 40 MB**: 49 JS, 9 CSS, 150 SVG, 27 PNG, fontes, JSON, WASM.
- `nano-skins.s3.eu-west-1.amazonaws.com/betpanda/betpanda-v3.css` e `.map`.
  O `.scss` da skin foi extraído para `app/src/styles/skin/betpanda-v3.scss`.
- 12 blocos de `<style>` inline da página: `app/public/styles/inline-styles.css` (105 KB).
- CSS do app copiado para `app/public/assets/`, junto com as imagens.

O `app/index.html` agora carrega o CSS do app, brand tokens, os CSS do cloudfront
(`bp_live_v49`, `bp26v1`, `bp_promos`, font icon, pbicons) e a skin.

Não baixados (e por quê):

- 401/404/405: endpoints de API, pixels de anúncio e tracking.
- 403 do Cloudflare: `flags.betpanda.io`, `fp.betpanda.io`, páginas de `betpandacasino.io`.
- Recursos dentro do iframe do Betby (sportsbook): ficam em outro frame.

## Limites

- O CSS real dos componentes existe apenas compilado; os stubs deixam o layout sem estilo.
- As versões das dependências são escolhas plausíveis, não as originais.
- `public/config/config.json` aponta para `https://betpanda1.io/rest`, que bloqueia
  chamadas de outra origem (CORS). O app abre, mas as chamadas de API podem falhar.
- O build não foi testado de ponta a ponta no navegador.

## Como reconstruir

```bash
cd app
npm install
npx vite build      # produção
npx vite            # servidor de dev
```
