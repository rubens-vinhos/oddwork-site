// Verificações de segurança que só usam o que qualquer visitante recebe e listas públicas de falhas.
// Nunca procura ficheiros escondidos nem experimenta falhas: compara versões com o que já está publicado.

async function json(url: string, prazo: number, opcoes: RequestInit = {}) {
  try {
    const r = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(prazo) });
    if (!r.ok) { await r.body?.cancel(); return null; }
    return await r.json();
  } catch { return null; }
}

// Guarda as respostas das listas 6 horas, para não as consultar a cada avaliação.
const memoria = new Map<string, { em: number; v: unknown }>();
export async function lembrar<T>(chave: string, buscar: () => Promise<T | null>): Promise<T | null> {
  const antes = memoria.get(chave);
  if (antes && Date.now() - antes.em < 21_600_000) return antes.v as T;
  const v = await buscar();
  if (v !== null) { if (memoria.size > 300) memoria.clear(); memoria.set(chave, { em: Date.now(), v }); }
  return v;
}

// ---------- Versões ----------
const VERSAO = /^\d{1,4}(\.\d{1,5}){1,3}$/;
export function comparar(a: string, b: string) {
  const x = a.split("."), y = b.split(".");
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (parseInt(x[i] ?? "0", 10) || 0) - (parseInt(y[i] ?? "0", 10) || 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

export type Programa = { tipo: "wordpress" | "plugin" | "biblioteca"; id: string; nome: string; versao: string };

const COMENTARIOS: [RegExp, string, string][] = [
  [/Yoast SEO plugin v(\d[\d.]{1,12})/i, "wordpress-seo", "Yoast SEO"],
  [/All in One SEO(?: Pack)? (\d[\d.]{1,12})/i, "all-in-one-seo-pack", "All in One SEO"],
  [/MonsterInsights plugin v(\d[\d.]{1,12})/i, "google-analytics-for-wordpress", "MonsterInsights"],
];
const GERADORES: [RegExp, string, string][] = [
  [/^Elementor (\d[\d.]{1,12})/i, "elementor", "Elementor"],
  [/^WooCommerce (\d[\d.]{1,12})/i, "woocommerce", "WooCommerce"],
  [/^Site Kit by Google (\d[\d.]{1,12})/i, "google-site-kit", "Site Kit"],
  [/^Easy Digital Downloads v(\d[\d.]{1,12})/i, "easy-digital-downloads", "Easy Digital Downloads"],
];
// Nomes das bibliotecas nas redes de distribuição que não são iguais aos da lista de falhas.
const NPM: Record<string, string> = { "twitter-bootstrap": "bootstrap", "angular.js": "angular", angularjs: "angular", jqueryui: "jquery-ui", swiper: "swiper" };
const REDES = /(?:cdn\.jsdelivr\.net\/npm\/|unpkg\.com\/)((?:@[\w.-]{1,60}\/)?[\w.-]{1,60})@(\d+\.\d+\.\d+)(?=[/?#]|$)|(?:cdnjs\.cloudflare\.com|ajax\.googleapis\.com)\/ajax\/libs\/([\w.-]{1,60})\/(\d+\.\d+\.\d+)\/|(?:maxcdn|stackpath|netdna)\.bootstrapcdn\.com\/(bootstrap)\/(\d+\.\d+\.\d+)\//i;

// Só aceita uma versão quando há pouca dúvida: errar aqui seria acusar um site sem razão.
export function programas(html: string, geradores: string[], moradas: string[]): Programa[] {
  const l = new Map<string, Programa>();
  const juntar = (tipo: Programa["tipo"], id: string, nome: string, versao: string) => {
    versao = versao.replace(/\.+$/, "");
    if (VERSAO.test(versao) && !l.has(`${tipo}:${id}`)) l.set(`${tipo}:${id}`, { tipo, id, nome, versao });
  };
  const wp = geradores.map((g) => g.match(/^WordPress (\d[\d.]{1,10})/i)?.[1]).find(Boolean) ??
    moradas.map((u) => u.match(/\/wp-includes\/css\/dist\/block-library\/style(?:\.min)?\.css\?ver=(\d[\d.]{1,10})$/)?.[1]).find(Boolean) ?? "";
  if (wp) juntar("wordpress", "wordpress", "WordPress", wp);
  for (const [re, id, nome] of COMENTARIOS) { const m = html.match(re); if (m) juntar("plugin", id, nome, m[1]); }
  for (const g of geradores) for (const [re, id, nome] of GERADORES) { const m = g.match(re); if (m) juntar("plugin", id, nome, m[1]); }

  // Plugins pelos ficheiros: todos têm de dizer a mesma versão e têm de ser pelo menos dois.
  const vistos = new Map<string, Map<string, Set<string>>>();
  for (const u of moradas) {
    const m = u.match(/\/wp-content\/plugins\/([a-z0-9_-]{2,80})\/([^?#]{1,300})\?(?:[^#]{0,100}&)?ver=([\w.-]{1,20})/i);
    if (!m || m[3] === wp) continue;
    const versoes = vistos.get(m[1]) ?? new Map<string, Set<string>>();
    versoes.set(m[3], (versoes.get(m[3]) ?? new Set()).add(m[2]));
    vistos.set(m[1], versoes);
  }
  for (const [slug, versoes] of vistos) {
    if (versoes.size !== 1) continue;
    const [versao, ficheiros] = [...versoes][0];
    if (ficheiros.size >= 2) juntar("plugin", slug, slug, versao);
  }
  for (const u of moradas) {
    const m = u.match(REDES);
    if (!m) continue;
    const nome = (m[1] ?? m[3] ?? m[5]).toLowerCase(), id = NPM[nome] ?? nome.replace(/\.js$/, "");
    if (id !== "jquery") juntar("biblioteca", id, id, m[2] ?? m[4] ?? m[6]); // o jQuery tem um ponto só dele
  }
  return [...l.values()].slice(0, 14);
}

// ---------- Falhas publicadas ----------
export type Veredito = { p: Programa; falhas: number; nivel: "nada" | "media" | "alta"; aberta: boolean };

async function verWordPress(p: Programa): Promise<Veredito | null> {
  const d = await lembrar<Record<string, string>>("wp", () => json("https://api.wordpress.org/core/stable-check/1.0/", 5_000));
  const e = d?.[p.versao];
  if (!d || !e) return null;
  const atual = Object.keys(d).find((v) => d[v] === "latest") ?? p.versao;
  // "insecure" é como o próprio WordPress classifica as versões com falhas por corrigir.
  return { p, falhas: e === "insecure" ? 1 : 0, nivel: e !== "insecure" ? "nada" : Number(atual.split(".")[0]) - Number(p.versao.split(".")[0]) >= 2 ? "alta" : "media", aberta: false };
}

// deno-lint-ignore no-explicit-any
type Solto = any;
export function apanhada(versao: string, o: Solto) {
  if (!o || (!o.max_version && !o.min_version)) return false;
  const lado = (limite: string | null, op: string | null) => {
    if (!limite) return true;
    if (!VERSAO.test(limite)) return false;
    const c = comparar(versao, limite);
    return op === "lt" ? c < 0 : op === "le" ? c <= 0 : op === "gt" ? c > 0 : op === "ge" ? c >= 0 : op === "eq" ? c === 0 : false;
  };
  return lado(o.min_version, o.min_operator) && lado(o.max_version, o.max_operator);
}

async function verPlugin(p: Programa): Promise<Veredito | null> {
  const d = await lembrar<Solto>(`pl:${p.id}`, () => json(`https://www.wpvulnerability.net/plugin/${encodeURIComponent(p.id)}/`, 6_000));
  if (!d || d.error !== 0 || !d.data || !Array.isArray(d.data.vulnerability)) return null;
  const nome = String(d.data.name ?? "").replace(/&(#8211|#8212|ndash|mdash);/g, "–").replace(/&[#\w]+;/g, " ").split(/\s[–|—-]\s|:\s/)[0].replace(/\s+/g, " ").trim().slice(0, 50);
  const q = nome && p.nome === p.id ? { ...p, nome } : p;
  const l = d.data.vulnerability.filter((v: Solto) => apanhada(p.versao, v.operator));
  if (!l.length) return { p: q, falhas: 0, nivel: "nada", aberta: false };
  // A versão lida nos ficheiros tem de existir mesmo: há plugins que escrevem ali outra coisa.
  const info = await lembrar<Solto>(`in:${p.id}`, async () => {
    const i = await json(`https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request%5Bslug%5D=${encodeURIComponent(p.id)}`, 6_000);
    return i?.versions ? { v: Object.keys(i.versions), atual: String(i.version) } : null;
  });
  if (!info || !(info.v.includes(p.versao) || info.atual === p.versao)) return null;
  const unicas = new Set(l.map((v: Solto) => v.source?.find((s: Solto) => /^CVE-/.test(s.id ?? ""))?.id ?? v.uuid)).size;
  const c = (v: Solto) => v.impact?.cvss3 ?? v.impact?.cvss ?? {};
  // Abertas: sem conta, sem enganar ninguém e com acesso a sério a dados ou ao site. As que só o deitam abaixo não contam.
  const aberta = l.some((v: Solto) => Number(c(v).score) >= 7.5 && /^n/i.test(c(v).pr ?? "") && /^n/i.test(c(v).ui ?? "") && (/^h/i.test(c(v).c ?? "") || /^h/i.test(c(v).i ?? "")));
  return { p: q, falhas: unicas, nivel: l.some((v: Solto) => Number(c(v).score) >= 7) ? "alta" : "media", aberta };
}

async function verBiblioteca(p: Programa): Promise<Veredito | null> {
  const d = await lembrar<Solto>(`js:${p.id}@${p.versao}`, () => json("https://api.osv.dev/v1/query", 5_000, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ package: { name: p.id, ecosystem: "npm" }, version: p.versao }),
  }));
  if (!d) return null;
  // MAL- são pacotes adulterados na origem; o resto são falhas normais, retiradas as que foram anuladas.
  const l = (d.vulns ?? []).filter((v: Solto) => !v.withdrawn && /^(GHSA|CVE)-/.test(v.id));
  const grau = (v: Solto) => String(v.database_specific?.severity ?? "").toUpperCase();
  const serias = l.filter((v: Solto) => /MODERATE|MEDIUM|HIGH|CRITICAL/.test(grau(v)));
  // Nunca "aberta": uma falha numa biblioteca só conta se a página usar essa parte.
  return { p, falhas: serias.length, nivel: !serias.length ? "nada" : serias.some((v: Solto) => /HIGH|CRITICAL/.test(grau(v))) ? "alta" : "media", aberta: false };
}

export async function falhasConhecidas(l: Programa[]): Promise<Veredito[]> {
  const r = await Promise.all(l.map((p) => (p.tipo === "wordpress" ? verWordPress(p) : p.tipo === "plugin" ? verPlugin(p) : verBiblioteca(p)).catch(() => null)));
  return r.filter((v): v is Veredito => !!v);
}

// ---------- Chaves secretas no código ----------
const CHAVES: [string, RegExp][] = [
  ["pagamentos", /\b[sr]k_live_[0-9A-Za-z]{20,200}/],
  ["alojamento na nuvem", /\bAKIA[0-9A-Z]{16}\b[\s\S]{0,200}?secret[\w"' ]{0,20}[:=]\s{0,3}["'][A-Za-z0-9/+]{40}["']/i],
  ["acesso a servidores", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----(?:\\n|\s){1,4}[A-Za-z0-9+/]{60}/],
  ["código do site", /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{80,100})\b/],
  ["conversas da equipa", /\bxox[bp]-\d{9,14}-\d{9,14}-[A-Za-z0-9-]{20,80}/],
  ["envio de emails", /\bSG\.[\w-]{22}\.[\w-]{43}\b/],
  ["inteligência artificial", /\b(?:sk-proj-[\w-]{60,200}|sk-ant-api\d\d-[\w-]{80,120}|sk-[A-Za-z0-9]{20}T3BlbkFJ[A-Za-z0-9]{20})/],
  ["base de dados", /\bsb_secret_[\w-]{25,80}/],
  ["loja online", /\bshpat_[a-f0-9]{32}\b/],
  ["contas Google", /\bGOCSPX-[\w-]{28}\b/],
  ["bot do Telegram", /\b\d{8,10}:AA[\w-]{33}\b/],
];
// Devolve só a que serve cada chave. Nunca a chave nem o sítio onde está.
export function chavesExpostas(textos: string[]): string[] {
  const achadas = new Set<string>();
  const deMentira = (s: string) => /example|xxxx|your[_-]?|placeholder|1234567|\*{3}/i.test(s) || new Set(s.slice(-24)).size < 9;
  for (const t of textos) {
    for (const [nome, re] of CHAVES) { const m = t.match(re); if (m && !deMentira(m[0])) achadas.add(nome); }
    let n = 0;
    for (const m of t.matchAll(/\beyJ[\w-]{10,200}\.(eyJ[\w-]{20,600})\.[\w-]{20,200}/g)) {
      if (++n > 50) break;
      try { if (JSON.parse(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role") achadas.add("base de dados"); } catch { /* não é um JWT */ }
    }
  }
  return [...achadas];
}

// ---------- Código de terceiros ----------
// Endereços que já distribuíram código malicioso depois de mudarem de dono (caso Polyfill, 2024).
const TOMADOS = /(^|\.)(polyfill\.io|polyfill\.com|bootcss\.com|bootcdn\.net|staticfile\.(net|org))$/i;
const FIXOS = /(^|\.)(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|code\.jquery\.com|ajax\.googleapis\.com|bootstrapcdn\.com)$/i;
export function terceiros(scripts: { url: URL; integridade: boolean }[], principal: string, dominioDe: (h: string) => string) {
  const fora = scripts.filter((s) => dominioDe(s.url.hostname) !== principal);
  return {
    empresas: [...new Set(fora.map((s) => dominioDe(s.url.hostname)))],
    tomados: [...new Set(fora.map((s) => s.url.hostname).filter((h) => TOMADOS.test(h)))],
    // Só faz sentido pedir a verificação a ficheiros com versão fixa: os outros mudam sozinhos.
    soltos: fora.filter((s) => FIXOS.test(s.url.hostname) && /\d+\.\d+\.\d+/.test(s.url.pathname) && !s.integridade).length,
  };
}

// ---------- Listas de sites perigosos ----------
// O DNS seguro da Cloudflare responde 0.0.0.0 aos endereços que bloqueia. null = não deu para saber.
export async function naListaNegra(h: string): Promise<boolean | null> {
  const j = await json(`https://security.cloudflare-dns.com/dns-query?name=${encodeURIComponent(h)}&type=A`, 4_000, { headers: { accept: "application/dns-json" } });
  if (!j || j.Status !== 0) return null;
  const l = (j.Answer ?? []).filter((a: Solto) => a.type === 1).map((a: Solto) => a.data);
  return l.length ? l.every((ip: string) => ip === "0.0.0.0") : null;
}

// ---------- Certificado ----------
// O Deno não mostra o certificado. Em TLS 1.2 ele vem às claras no início da ligação: cumprimenta, lê-o e desliga.
export function cumprimento(nome: string): Uint8Array {
  const u16 = (n: number) => [n >> 8, n & 255];
  const com = (l: number[]) => [...u16(l.length), ...l];
  const ext = (tipo: number, l: number[]) => [...u16(tipo), ...com(l)];
  const sni = [...new TextEncoder().encode(nome)];
  const cifras = [0xc02b, 0xc02f, 0xc02c, 0xc030, 0xcca9, 0xcca8, 0xc013, 0xc014, 0x009c, 0x009d, 0x002f, 0x0035].flatMap(u16);
  const extensoes = [
    ...ext(0, com([0, ...com(sni)])),
    ...ext(10, com([0x001d, 0x0017, 0x0018].flatMap(u16))),
    ...ext(11, [1, 0]),
    ...ext(13, com([0x0403, 0x0804, 0x0401, 0x0503, 0x0805, 0x0501, 0x0806, 0x0601, 0x0201].flatMap(u16))),
    ...ext(23, []), ...ext(0xff01, [0]),
  ];
  const corpo = [3, 3, ...crypto.getRandomValues(new Uint8Array(32)), 0, ...com(cifras), 1, 0, ...com(extensoes)];
  const msg = [1, 0, ...u16(corpo.length), ...corpo];
  return new Uint8Array([22, 3, 1, ...com(msg)]);
}

// Junta as mensagens do servidor e devolve o primeiro certificado. undefined = ainda falta; null = não vem.
export function lerCertificado(b: Uint8Array): Uint8Array | null | undefined {
  const m: number[] = [];
  let i = 0;
  while (i + 5 <= b.length) {
    const n = (b[i + 3] << 8) | b[i + 4];
    if (b[i] !== 22) return null;
    if (i + 5 + n > b.length) break;
    for (let k = i + 5; k < i + 5 + n; k++) m.push(b[k]);
    i += 5 + n;
  }
  for (let p = 0; p + 4 <= m.length;) {
    const tipo = m[p], n = (m[p + 1] << 16) | (m[p + 2] << 8) | m[p + 3];
    if (p + 4 + n > m.length) return undefined;
    if (tipo === 11) {
      const c = (m[p + 7] << 16) | (m[p + 8] << 8) | m[p + 9];
      return c > 0 && c + 6 <= n ? new Uint8Array(m.slice(p + 10, p + 10 + c)) : null;
    }
    if (tipo !== 2) return null;
    p += 4 + n;
  }
  return undefined;
}

export function validade(der: Uint8Array): { de: Date; ate: Date } | null {
  const ler = (p: number) => {
    let n = der[p + 1], c = p + 2;
    if (n & 128) { const k = n & 127; if (k < 1 || k > 3) throw 0; n = 0; for (let i = 0; i < k; i++) n = (n << 8) | der[c++]; }
    if (!(c + n <= der.length)) throw 0;
    return { tipo: der[p], ini: c, fim: c + n };
  };
  const data = (e: { tipo: number; ini: number; fim: number }) => {
    const s = new TextDecoder().decode(der.subarray(e.ini, e.fim));
    const m = s.match(e.tipo === 0x17 ? /^(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/ : /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/);
    if (!m) throw 0;
    const ano = e.tipo === 0x17 ? Number(m[1]) + (Number(m[1]) >= 50 ? 1900 : 2000) : Number(m[1]);
    return new Date(Date.UTC(ano, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])));
  };
  try {
    let p = ler(ler(0).ini).ini; // Certificate > tbsCertificate
    if (der[p] === 0xa0) p = ler(p).fim; // versão
    for (let i = 0; i < 3; i++) p = ler(p).fim; // número de série, algoritmo, emissor
    const de = ler(ler(p).ini);
    return { de: data(de), ate: data(ler(de.fim)) };
  } catch { return null; }
}

export async function certificado(ip: string, nome: string): Promise<{ de: Date; ate: Date } | null> {
  let con: Deno.Conn | undefined, tarde = false;
  const fechar = () => { try { con?.close(); } catch { /* já fechada */ } };
  const relogio = setTimeout(() => { tarde = true; fechar(); }, 4_000);
  try {
    con = await Deno.connect({ hostname: ip, port: 443 });
    if (tarde) return null;
    const ola = cumprimento(nome);
    for (let n = 0; n < ola.length;) n += await con.write(ola.subarray(n));
    let b = new Uint8Array(0);
    const pedaco = new Uint8Array(16_384);
    while (b.length < 60_000) {
      const n = await con.read(pedaco);
      if (n === null) return null;
      const novo = new Uint8Array(b.length + n);
      novo.set(b); novo.set(pedaco.subarray(0, n), b.length); b = novo;
      const c = lerCertificado(b);
      if (c === null) return null;
      if (c) return validade(c);
    }
    return null;
  } catch { return null; } finally { clearTimeout(relogio); fechar(); }
}

// ---------- Ligações antigas (TLS 1.0 e 1.1) ----------
// Cumprimenta o servidor como um browser de há 15 anos e vê só se ele aceita conversar. Desliga logo a seguir.
export function cumprimentoAntigo(nome: string): Uint8Array {
  const u16 = (n: number) => [n >> 8, n & 255];
  const com = (l: number[]) => [...u16(l.length), ...l];
  const ext = (tipo: number, l: number[]) => [...u16(tipo), ...com(l)];
  const sni = [...new TextEncoder().encode(nome)];
  const cifras = [0xc009, 0xc00a, 0xc013, 0xc014, 0x002f, 0x0035, 0x000a].flatMap(u16);
  const extensoes = [...ext(0, com([0, ...com(sni)])), ...ext(10, com([0x0017, 0x0018].flatMap(u16))), ...ext(11, [1, 0]), ...ext(0xff01, [0])];
  const corpo = [3, 2, ...crypto.getRandomValues(new Uint8Array(32)), 0, ...com(cifras), 1, 0, ...com(extensoes)]; // no máximo, TLS 1.1
  const msg = [1, 0, ...u16(corpo.length), ...corpo];
  return new Uint8Array([22, 3, 1, ...com(msg)]);
}
// true = aceita, false = recusa, null = não deu para saber.
export function aceitaAntigo(b: Uint8Array): boolean | null {
  if (b.length >= 7 && b[0] === 21) return false; // alerta: recusou
  return b.length >= 11 && b[0] === 22 && b[5] === 2 && b[9] === 3 ? b[10] <= 2 : null;
}
export async function tlsAntigo(ip: string, nome: string): Promise<boolean | null> {
  let con: Deno.Conn | undefined, tarde = false;
  const fechar = () => { try { con?.close(); } catch { /* já fechada */ } };
  const relogio = setTimeout(() => { tarde = true; fechar(); }, 4_000);
  try {
    con = await Deno.connect({ hostname: ip, port: 443 });
    if (tarde) return null;
    const ola = cumprimentoAntigo(nome);
    for (let n = 0; n < ola.length;) n += await con.write(ola.subarray(n));
    let b = new Uint8Array(0);
    const pedaco = new Uint8Array(4_096);
    while (b.length < 11) {
      const n = await con.read(pedaco);
      if (n === null) break;
      const novo = new Uint8Array(b.length + n);
      novo.set(b); novo.set(pedaco.subarray(0, n), b.length); b = novo;
      if (aceitaAntigo(b) === false) break;
    }
    return aceitaAntigo(b);
  } catch { return null; } finally { clearTimeout(relogio); fechar(); }
}

// ---------- Data de registo do domínio ----------
// Registo público (RDAP). Há terminações que não o publicam, como .pt: aí devolve null.
export async function registado(d: string): Promise<Date | null> {
  const j = await lembrar<Solto>(`rd:${d}`, () => json(`https://rdap.org/domain/${encodeURIComponent(d)}`, 5_000));
  const e = Array.isArray(j?.events) ? j.events.find((x: Solto) => x?.eventAction === "registration") : null;
  const data = new Date(e?.eventDate ?? NaN);
  return data.getTime() > 0 && data.getTime() <= Date.now() ? data : null;
}
