// Gera API_CONTRACT.md a partir de build/capture/log.ndjson (registros reais).
// Uso: node tools/gen_contract.mjs [entrada] [saida]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const IN = process.argv[2] || path.join(ROOT, 'build', 'capture', 'log.ndjson');
const OUT = process.argv[3] || path.join(ROOT, 'API_CONTRACT.md');

const raw = fs.readFileSync(IN, 'utf8').split('\n').filter(Boolean);
const recs = [];
for (const l of raw) { try { recs.push(JSON.parse(l)); } catch { /* linha cortada */ } }

// ---------- redação de segredos ----------
const SECRET_KEYS = /^(password|newPassword|oldPassword|accessToken|refreshToken|token|loginToken|code|secret|otp|captchaToken|x-captcha-token|authorization|cookie|apiKey|privateKey|sessionId|fingerprint|address|walletAddress|depositAddress|recipientAddress|destinationTag)$/i;
const JWT = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/g;
const REDACTED = '<REDACTED>';

function redactValue(key, val) {
  if (typeof val === 'string' && SECRET_KEYS.test(key)) return REDACTED;
  if (typeof val === 'string' && val.length > 120 && /^[A-Za-z0-9\-_.~+\/=]{120,}$/.test(val)) return REDACTED;
  if (Array.isArray(val)) return val.map((v) => redactValue(key, v));
  if (val && typeof val === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(val)) o[k] = redactValue(k, v);
    return o;
  }
  return val;
}

function redactText(text) {
  if (!text) return text;
  let t = text;
  // tenta JSON: redige por chave
  try {
    const j = JSON.parse(t);
    return JSON.stringify(redactValue('', j), null, 2);
  } catch { /* não é JSON */ }
  t = t.replace(JWT, REDACTED);
  // corpo de formulário / query
  t = t.replace(/(^|&)(password|accessToken|token|refreshToken|code)=([^&]*)/gi, (m, p, k) => `${p}${k}=${REDACTED}`);
  return t;
}

function redactHeaders(h) {
  if (!h) return {};
  const out = {};
  for (const [k, v] of Object.entries(h)) {
    if (/^(cookie|set-cookie|authorization|x-captcha-token|x-access-token)$/i.test(k)) out[k] = REDACTED;
    else if (typeof v === 'string' && v.length > 200 && /^[A-Za-z0-9\-_.~+\/=]{200,}$/.test(v)) out[k] = REDACTED + ' (' + v.length + ' chars)';
    else if (/token/i.test(k) && typeof v === 'string' && v.length > 20) out[k] = REDACTED;
    else out[k] = v;
  }
  return out;
}

// ---------- filtro ----------
const NOISE = /(google-analytics|analytics\.google|googletagmanager|doubleclick|alb\.reddit|facebook\.net|og\.novacloud|cloudfront\.net\/geo|recaptcha|sentry|hotjar|clarity|tiktok|bing\.com|snapchat|twitter\.com|127\.0\.0\.1:8787)/i;
const api = recs.filter((r) => r.url && !NOISE.test(r.url) && /\/rest\/|novacloud\.one|\/cms\/|flags\.betpanda/i.test(r.url));
const skipped = recs.length - api.length;

// ---------- agrupamento ----------
// normaliza: mesma origem do site vira caminho relativo, para juntar /rest e https://host/rest
const SITE = /^https?:\/\/(www\.)?betpanda1\.io/i;
const normUrl = (u) => {
  const noQ = (u || '').split('?')[0];
  return noQ.replace(SITE, '');
};
const key = (r) => `${(r.method || r.kind || '?').toUpperCase()} ${normUrl(r.url)}`;
const groups = new Map();
for (const r of api) {
  const k = key(r);
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(r);
}

function hostOf(u) { try { return new URL(u, 'https://betpanda1.io').host; } catch { return ''; } }
function prettyLen(s) { if (!s) return '0 B'; const n = s.length; return n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB'; }

// merge de chaves de todos os exemplos, para mostrar o "shape" do DTO
function shapeOf(jsonStrings) {
  const merged = { sample: null };
  const types = new Map();
  const walk = (v, p, depth) => {
    if (depth > 4) return;
    const t = v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
    if (!types.has(p)) types.set(p, new Set());
    types.get(p).add(t);
    if (Array.isArray(v) && v.length) walk(v[0], p + '[]', depth + 1);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, p ? p + '.' + k : k, depth + 1);
  };
  for (const s of jsonStrings) {
    if (!s) continue;
    try { walk(JSON.parse(s), '', 0); } catch { /* ignora */ }
  }
  merged.sample = types;
  return merged;
}

const lines = [];
const U = (s) => s;

lines.push('# Contrato real da API — Betpanda');
lines.push('');
lines.push('Gerado automaticamente por `tools/gen_contract.mjs` a partir de `build/capture/log.ndjson`.');
lines.push('Todos os corpos abaixo são **respostas e pedidos reais**, capturados na sessão da conta de teste.');
lines.push('');
lines.push('> **Segredos removidos.** Senhas, tokens, cookies e chaves aparecem como `' + REDACTED + '`.');
lines.push('> Por isso os corpos aqui servem para conferir formato de campo, não para reautenticar.');
lines.push('');
lines.push('## Resumo');
lines.push('');
lines.push('| Item | Valor |');
lines.push('|---|---|');
lines.push(`| Registros no log | ${recs.length} |`);
lines.push(`| Registros de API usados | ${api.length} |`);
lines.push(`| Registros de rastreio ignorados | ${skipped} |`);
lines.push(`| Rotas distintas | ${groups.size} |`);
const hosts = [...new Set(api.map((r) => hostOf(r.url)))].sort();
lines.push(`| Hosts | ${hosts.map((h) => '`' + h + '`').join(', ')} |`);
lines.push(`| Entrada | \`${path.relative(ROOT, IN)}\` |`);
lines.push(`| Gerado em | ${new Date().toISOString()} |`);
lines.push('');

// índice
lines.push('## Índice de rotas');
lines.push('');
lines.push('| Método | Rota | Chamadas | Status |');
lines.push('|---|---|---|---|');
for (const [k, arr] of [...groups.entries()].sort()) {
  const [m, ...rest] = k.split(' ');
  const st = [...new Set(arr.map((r) => r.status ?? '—'))].join(', ');
  lines.push(`| ${m} | \`${rest.join(' ')}\` | ${arr.length} | ${st} |`);
}
lines.push('');

// detalhe por rota
lines.push('## Detalhe por rota');
lines.push('');
for (const [k, arr] of [...groups.entries()].sort()) {
  const [method, ...rest] = k.split(' ');
  const url = rest.join(' ');
  const r0 = arr[0];
  lines.push(`### \`${method} ${url}\``);
  lines.push('');
  const st = [...new Set(arr.map((r) => r.status ?? '—'))].join(', ');
  lines.push(`- **Status:** ${st}`);
  if (r0.resCT) lines.push(`- **Content-Type:** \`${r0.resCT.split(';')[0]}\``);
  const times = arr.map((r) => r.ms).filter((n) => typeof n === 'number');
  if (times.length) lines.push(`- **Tempo:** ${Math.min(...times)}–${Math.max(...times)} ms`);
  if (r0.url.includes('?')) lines.push(`- **Query real:** \`${r0.url.split('?').slice(1).join('?').slice(0, 300)}\``);
  lines.push(`- **Chamado ${arr.length}×**`);
  lines.push('');

  const hdrs = redactHeaders(r0.reqHeaders);
  const hk = Object.keys(hdrs);
  if (hk.length) {
    lines.push('**Cabeçalhos do pedido (reais):**');
    lines.push('');
    lines.push('```http');
    for (const h of hk) lines.push(`${h}: ${hdrs[h]}`);
    lines.push('```');
    lines.push('');
  }

  if (r0.reqBody) {
    lines.push(`**Corpo do pedido** (${prettyLen(r0.reqBody)}):`);
    lines.push('');
    lines.push('```json');
    lines.push(redactText(r0.reqBody).slice(0, 4000));
    lines.push('```');
    lines.push('');
  } else {
    lines.push('**Corpo do pedido:** vazio.');
    lines.push('');
  }

  if (r0.resBody) {
    lines.push(`**Corpo da resposta** (${prettyLen(r0.resBody)}):`);
    lines.push('');
    const ct = (r0.resCT || '').includes('json');
    lines.push(ct ? '```json' : '```');
    lines.push(redactText(r0.resBody).slice(0, 12000));
    lines.push('```');
    lines.push('');
    // shape
    const bodies = arr.map((r) => r.resBody).filter(Boolean);
    if (ct && bodies.length) {
      const { sample } = shapeOf(bodies.map((b) => { try { return JSON.stringify(JSON.parse(b)); } catch { return null; } }).filter(Boolean));
      if (sample.size) {
        lines.push('<details><summary>Campos vistos no JSON</summary>');
        lines.push('');
        lines.push('| Caminho | Tipo |');
        lines.push('|---|---|');
        for (const [p, ts] of [...sample.entries()].sort()) lines.push(`| \`${p || '(raiz)'}\` | ${[...ts].join(' / ')} |`);
        lines.push('');
        lines.push('</details>');
        lines.push('');
      }
    }
  } else {
    lines.push('**Corpo da resposta:** vazio.');
    lines.push('');
  }
}

// eventos de stream / websocket
const events = recs.filter((r) => r.kind === 'ws-message' || r.kind === 'sse' || r.kind === 'stream');
if (events.length) {
  lines.push('## Eventos de fluxo contínuo (WebSocket / SSE)');
  lines.push('');
  for (const e of events) {
    lines.push(`- \`${e.url}\` — \`${e.event || e.kind}\`: \`${(e.data || e.resBody || '').slice(0, 600)}\``);
  }
  lines.push('');
}

// lacunas
lines.push('## Lacunas desta sessão');
lines.push('');
lines.push('Rotas do inventário (`API_INVENTORY.md`) que **não** apareceram nesta captura:');
lines.push('');
let inv = '';
try { inv = fs.readFileSync(path.join(ROOT, 'API_INVENTORY.md'), 'utf8'); } catch { /* sem inventário */ }
// compara só o caminho depois de /rest, que é como o inventário lista as rotas
const bare = (u) => normUrl(u).replace(/^\/rest(?=\/|$)/, '') || '/';
const seen = new Set([...groups.keys()].map((k) => bare(k.split(' ').slice(1).join(' '))));
const invRoutes = [...inv.matchAll(/`?(GET|POST|PUT|PATCH|DELETE)\`?\s+\|?\s*`?(\/[A-Za-z0-9\-_\/{}:.]+)`?/g)]
  .map((m) => [m[1], m[2]]);
const missing = new Map();
for (const [m, p0] of invRoutes) {
  // o inventário mistura caminhos com e sem o prefixo /rest: normaliza para o caminho real
  let p = p0.startsWith('/rest') ? p0.slice(5) || '/' : p0;
  if (p === '/' || p === '/css' || p === '/error' || p === '/ping') continue;
  if (!p.startsWith('/')) continue;
  const re = new RegExp('^' + p.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{[^}]+\}/g, '[^/]+') + '$');
  if (![...seen].some((s) => re.test(s))) missing.set(m + ' /rest' + p, true);
}
if (missing.size) {
  for (const k of [...missing.keys()].sort()) lines.push(`- \`${k}\``);
} else lines.push('- (nenhuma, ou inventário não encontrado)');
lines.push('');

fs.writeFileSync(OUT, lines.join('\n'));
console.log(JSON.stringify({ recs: recs.length, api: api.length, skipped, routes: groups.size, hosts, out: OUT, bytes: fs.statSync(OUT).size }, null, 2));
