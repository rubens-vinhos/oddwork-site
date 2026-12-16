// Avaliador de sites (/avaliador/): lê a página inicial de um site e dá notas a design, SEO e segurança.
// Publicada no projeto Supabase "theodd-news" (xywgqvwuhlgfuzeypbqd). Função pública, sem login (Verify JWT desligado).
// Só faz o que um visitante normal faz: abre a página, os estilos, o robots.txt, o sitemap e consulta o DNS.
// Não procura ficheiros escondidos, não testa palavras-passe nem tenta entrar em lado nenhum. Não guarda nada.
import { parse } from "npm:node-html-parser@6.1.13";

const ORIGENS = ["https://theoddwork.com"];
const AGENTE = "Mozilla/5.0 (compatible; OddworkAvaliador/1.0; +https://theoddwork.com/avaliador/)";

// Travões (por instância): 6 avaliações por visitante em 5 minutos e 500 no total por dia.
const pedidos = new Map<string, number[]>();
let dia = "";
let hoje = 0;
function demais(ip: string) {
  const agora = Date.now();
  const data = new Date(agora).toISOString().slice(0, 10);
  if (data !== dia) { dia = data; hoje = 0; }
  const recentes = (pedidos.get(ip) ?? []).filter((t) => agora - t < 300_000);
  recentes.push(agora);
  if (pedidos.size > 5000) pedidos.clear();
  pedidos.set(ip, recentes);
  return recentes.length > 6 || ++hoje > 500;
}

class Aviso extends Error {}

// ---------- Rede: só endereços públicos ----------
async function dns(nome: string, tipo: string): Promise<string[] | null> {
  try {
    const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(nome)}&type=${tipo}`, { signal: AbortSignal.timeout(4_000) });
    if (!r.ok) return null;
    const j = await r.json();
    if (j.Status !== 0 && j.Status !== 3) return null; // 3 = não existe; o resto é falha da consulta
    const n = ({ A: 1, AAAA: 28, MX: 15, TXT: 16 } as Record<string, number>)[tipo];
    return (j.Answer ?? []).filter((a: { type: number }) => a.type === n).map((a: { data: string }) => a.data.replace(/"\s*"/g, "").replace(/^"|"$/g, ""));
  } catch { return null; }
}

function ipPublico(ip: string) {
  if (ip.includes(":")) {
    // IPv6: só o espaço global (2000::/3), sem os túneis que levam a endereços IPv4 nem documentação.
    return /^[23][0-9a-f]{3}:/i.test(ip) && !/^(2001:0?:|2001:db8:|2002:|2001::)/i.test(ip);
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !(n >= 0 && n <= 255))) return false;
  const [a, b, c] = p;
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113));
}

const PROIBIDOS = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|example|invalid|onion|arpa)$/i;
async function confirmar(u: URL, vistos: Map<string, Promise<boolean>>) {
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) return false;
  const h = u.hostname.replace(/\.$/, "");
  if (!/^([a-z0-9_-]+\.)+([a-z]{2,}|xn--[a-z0-9-]+)$/i.test(h) || PROIBIDOS.test(h)) return false;
  if (!vistos.has(h)) {
    vistos.set(h, Promise.all([dns(h, "A"), dns(h, "AAAA")]).then(([a, b]) => {
      const ips = [...(a ?? []), ...(b ?? [])];
      return ips.length > 0 && ips.every(ipPublico);
    }));
  }
  return await vistos.get(h)!;
}

type Pagina = { url: URL; estado: number; h: Headers; texto: string; ms: number; cortado: boolean };
async function abrir(inicio: URL, vistos: Map<string, Promise<boolean>>, limite = 1_500_000, prazo = 9_000, saltos = 5): Promise<Pagina> {
  let u = inicio;
  const sinal = AbortSignal.timeout(prazo);
  for (let i = 0; i <= saltos; i++) {
    if (!await confirmar(u, vistos)) throw new Aviso("endereço");
    const t0 = performance.now();
    const r = await fetch(u, { redirect: "manual", signal: sinal, headers: { "User-Agent": AGENTE, Accept: "text/html,text/css,*/*;q=0.8", "Accept-Language": "pt-PT,pt;q=0.9,en;q=0.6" } });
    const ms = Math.round(performance.now() - t0);
    const destino = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && destino) {
      await r.body?.cancel();
      u = new URL(destino, u);
      continue;
    }
    const { texto, cortado } = await ler(r, limite);
    return { url: u, estado: r.status, h: r.headers, texto, ms, cortado };
  }
  throw new Aviso("voltas");
}

async function ler(r: Response, limite: number) {
  const leitor = r.body?.getReader();
  if (!leitor) return { texto: "", cortado: false };
  const partes: Uint8Array[] = [];
  let total = 0, cortado = false;
  while (true) {
    const { done, value } = await leitor.read();
    if (done) break;
    partes.push(value);
    total += value.length;
    if (total >= limite) { cortado = true; await leitor.cancel(); break; }
  }
  const tudo = new Uint8Array(total);
  let p = 0;
  for (const x of partes) { tudo.set(x, p); p += x.length; }
  const cabeca = new TextDecoder("latin1").decode(tudo.subarray(0, 2048));
  const nome = (r.headers.get("content-type") ?? "").match(/charset=["']?([\w-]+)/i)?.[1] ?? cabeca.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ?? "utf-8";
  let d: TextDecoder;
  try { d = new TextDecoder(nome); } catch { d = new TextDecoder(); }
  return { texto: d.decode(tudo), cortado };
}

// ---------- Avaliação ----------
type Estado = "bem" | "aviso" | "falha";
type Ponto = { area: "design" | "seo" | "seguranca"; peso: number; estado: Estado; titulo: string; texto: string; corrigir?: string };

async function avaliar(alvo: URL) {
  const vistos = new Map<string, Promise<boolean>>();
  const pontos: Ponto[] = [];
  const ponto = (area: Ponto["area"], peso: number, estado: Estado, titulo: string, texto: string, corrigir?: string) =>
    pontos.push({ area, peso, estado, titulo, texto, ...(estado === "bem" ? {} : { corrigir }) });

  // 1. A página: primeiro com ligação segura, depois sem.
  let pag: Pagina | null = null, httpsOk = true;
  if (!await confirmar(new URL(`https://${alvo.hostname}/`), vistos)) throw new Aviso("Não encontrámos esse site. Confirme o endereço.");
  const seguro = new URL(alvo); seguro.protocol = "https:";
  try { pag = await abrir(seguro, vistos, 1_500_000, 8_000); } catch (e) {
    if (e instanceof Aviso && e.message === "voltas") throw new Aviso("Esse site anda às voltas: reencaminha sem nunca chegar a uma página.");
    httpsOk = false;
    const motivo = `${e instanceof Error ? e.message : e} ${e instanceof Error && e.cause ? e.cause : ""}`;
    if (/UnknownIssuer/i.test(motivo)) throw new Aviso("O certificado de segurança desse site está mal instalado: falta uma parte e não o conseguimos confirmar. Alguns browsers disfarçam, outros recusam-se a abrir. Peça ao alojamento para instalar a cadeia completa.");
    const claro = new URL(alvo); claro.protocol = "http:";
    try { pag = await abrir(claro, vistos, 1_500_000, 6_000); } catch {
      if (/expired|NotValidForName|not valid for name/i.test(motivo)) throw new Aviso("O certificado de segurança desse site está fora do prazo ou é de outro endereço. Quem lá entra vê um aviso de perigo. É a primeira coisa a corrigir.");
      throw new Aviso("O site não respondeu ao nosso pedido. Confirme o endereço ou tente daqui a pouco.");
    }
  }
  if (pag.url.protocol !== "https:") httpsOk = false;
  const { h, texto: html, url: final } = pag;
  if ([401, 403, 429, 503].includes(pag.estado) || /<title>\s*(just a moment|attention required|um momento)/i.test(html)) {
    throw new Aviso("Esse site bloqueia verificações automáticas, por isso não o conseguimos avaliar.");
  }
  if (pag.estado >= 400) throw new Aviso(`Essa página respondeu com o erro ${pag.estado}. Experimente o endereço da página inicial.`);
  if (!/html/i.test(h.get("content-type") ?? "html") || !/<\w+/.test(html)) throw new Aviso("Esse endereço não é uma página de um site.");

  const doc = parse(html, { comment: false, blockTextElements: { script: true, style: true, noscript: false } });
  const todos = (s: string) => doc.querySelectorAll(s);
  const attr = (s: string, a: string) => (doc.querySelector(s)?.getAttribute(a) ?? "").trim();
  const meta = (n: string) => {
    const m = todos("meta").find((e) => (e.getAttribute("name") ?? e.getAttribute("property") ?? "").toLowerCase() === n);
    return (m?.getAttribute("content") ?? "").trim();
  };
  const rel = (r: string) => todos("link").filter((e) => (e.getAttribute("rel") ?? "").toLowerCase().split(/\s+/).includes(r));

  const base = `${final.protocol}//${final.host}`;
  const folhas = rel("stylesheet").map((e) => { try { return new URL(e.getAttribute("href") ?? "", final); } catch { return null; } })
    .filter((u): u is URL => !!u && /^https?:$/.test(u.protocol)).slice(0, 6);
  const dominio = final.hostname.replace(/^www\./, "");
  const vazio = () => null;

  // 2. O resto em paralelo, para demorar poucos segundos.
  const [paraSeguro, robots, mapaDireto, css, mx, spf, dmarc, icone] = await Promise.all([
    httpsOk ? (async () => {
      let u = new URL(`http://${final.hostname}/`);
      for (let i = 0; i < 4; i++) {
        if (!await confirmar(u, vistos)) return null;
        const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(5_000), headers: { "User-Agent": AGENTE } });
        await r.body?.cancel();
        const l = r.headers.get("location");
        if (!(r.status >= 300 && r.status < 400 && l)) return false;
        u = new URL(l, u);
        if (u.protocol === "https:") return true;
      }
      return false;
    })().catch(vazio) : null,
    abrir(new URL("/robots.txt", base), vistos, 200_000, 5_000).catch(vazio),
    abrir(new URL("/sitemap.xml", base), vistos, 60_000, 5_000).catch(vazio),
    Promise.all(folhas.map((u) => abrir(u, vistos, 600_000, 5_000).then((r) => (r.estado < 400 ? r.texto : "")).catch(() => ""))),
    dns(dominio, "MX"), dns(dominio, "TXT"), dns(`_dmarc.${dominio}`, "TXT"),
    rel("icon").length ? true : abrir(new URL("/favicon.ico", base), vistos, 1_000, 4_000).then((r) => r.estado < 400 && !/html/i.test(r.h.get("content-type") ?? "")).catch(vazio),
  ]);
  const estilos = [...css, ...todos("style").map((e) => e.text)].join("\n");
  const estilosLidos = folhas.length === 0 || css.some((c) => c.length > 0);

  const corpo = parse(doc.querySelector("body")?.innerHTML ?? html, { comment: false, blockTextElements: {} });
  const visivel = corpo.textContent.replace(/\s+/g, " ").trim();
  const palavras = visivel ? visivel.split(" ").length : 0;
  // Sites que só se montam no browser: o HTML chega quase vazio e há coisas que não dá para avaliar.
  const montado = palavras < 40 && todos("script[src]").length > 0;

  // ----- Segurança -----
  const S = "seguranca" as const;
  if (httpsOk) ponto(S, 25, "bem", "Ligação segura (cadeado)", "O site abre em https com um certificado válido.");
  else ponto(S, 25, "falha", "O site não tem ligação segura", "O browser mostra «Não seguro» e o que os clientes escrevem pode ser lido pelo caminho.", "Ative um certificado SSL no alojamento. Quase todos oferecem um gratuito.");
  if (httpsOk && paraSeguro !== null) {
    paraSeguro ? ponto(S, 10, "bem", "Passa sempre para a versão segura", "Quem escreve o endereço sem https é reencaminhado.")
      : ponto(S, 10, "falha", "A versão sem cadeado continua aberta", "Quem entra por http fica numa ligação sem proteção.", "Ative o reencaminhamento automático de http para https no alojamento.");
  }
  if (httpsOk) {
    const idade = Number((h.get("strict-transport-security") ?? "").match(/max-age="?(\d+)/i)?.[1] ?? 0);
    idade >= 15_552_000 ? ponto(S, 8, "bem", "Obriga o browser a usar a ligação segura", "O cabeçalho HSTS está ativo.")
      : ponto(S, 8, "aviso", idade ? "Ligação segura obrigatória por pouco tempo" : "O browser não é obrigado a usar a ligação segura", "Numa rede Wi-Fi pública, alguém pode tentar desviar a primeira visita para a versão sem cadeado.", "Acrescente o cabeçalho Strict-Transport-Security com um prazo de pelo menos 6 meses.");
  }
  const csp = h.get("content-security-policy") ?? attr('meta[http-equiv="Content-Security-Policy"]', "content");
  csp ? ponto(S, 8, "bem", "Limita o código que pode correr na página", "Tem uma política de segurança de conteúdo (CSP).")
    : ponto(S, 8, "aviso", "Não limita o código que corre na página", "Se alguém conseguir meter código no site, nada o trava.", "Defina um cabeçalho Content-Security-Policy com as origens que o site usa mesmo.");
  /frame-ancestors/i.test(h.get("content-security-policy") ?? "") || /deny|sameorigin/i.test(h.get("x-frame-options") ?? "")
    ? ponto(S, 7, "bem", "Não pode ser metido dentro de outro site", "Está protegido contra cliques enganadores.")
    : ponto(S, 7, "aviso", "Outro site pode mostrar o seu por dentro", "Serve para enganar pessoas e levá-las a clicar onde não querem.", "Acrescente o cabeçalho X-Frame-Options: SAMEORIGIN.");
  /nosniff/i.test(h.get("x-content-type-options") ?? "")
    ? ponto(S, 5, "bem", "Ficheiros lidos só como aquilo que são", "O cabeçalho nosniff está ativo.")
    : ponto(S, 5, "aviso", "O browser adivinha o tipo dos ficheiros", "Um ficheiro enviado para o site pode acabar por correr como código.", "Acrescente o cabeçalho X-Content-Type-Options: nosniff.");
  if (httpsOk) {
    const misto = todos("script[src],img[src],iframe[src],source[src],video[src],audio[src]").map((e) => e.getAttribute("src") ?? "")
      .concat(rel("stylesheet").map((e) => e.getAttribute("href") ?? "")).filter((u) => /^http:\/\//i.test(u.trim())).length;
    misto ? ponto(S, 10, "falha", `${misto} ${misto === 1 ? "ficheiro pedido" : "ficheiros pedidos"} sem ligação segura`, "O browser pode bloquear estes ficheiros ou tirar o cadeado.", "Troque http:// por https:// nos endereços de imagens, estilos e scripts.")
      : ponto(S, 10, "bem", "Tudo carregado com ligação segura", "Não há ficheiros pedidos por http.");
  }
  const formularios = todos("form").filter((f) => /^http:\/\//i.test((f.getAttribute("action") ?? "").trim())).length;
  if (formularios) ponto(S, 12, "falha", "Há um formulário que envia dados sem proteção", "O que o cliente escreve segue em texto aberto.", "Mude o destino do formulário para um endereço https.");
  const cookies = h.getSetCookie();
  if (cookies.length && httpsOk) {
    const maus = cookies.filter((c) => !/;\s*secure/i.test(c)).length;
    maus ? ponto(S, 6, "aviso", `${maus} ${maus === 1 ? "cookie" : "cookies"} sem proteção`, "Podem seguir por uma ligação sem cadeado.", "Marque os cookies como Secure, e como HttpOnly os que guardam a sessão.")
      : ponto(S, 6, "bem", "Cookies protegidos", "Só viajam por ligação segura.");
  }
  const versao = [h.get("server"), h.get("x-powered-by"), h.get("x-aspnet-version"), meta("generator")].filter((v): v is string => !!v && /\d+\.\d+/.test(v));
  versao.length ? ponto(S, 6, "aviso", "Mostra a versão do programa que usa", `Qualquer pessoa vê «${versao[0].slice(0, 60)}» e pode procurar falhas conhecidas dessa versão.`, "Esconda a versão nas definições do servidor ou do WordPress e mantenha tudo atualizado.")
    : ponto(S, 6, "bem", "Não revela a versão dos programas", "Não encontrámos números de versão à vista.");
  const jq = todos("script[src]").map((e) => (e.getAttribute("src") ?? "").match(/jquery(?:\.min|\.slim|\.slim\.min)?\.js\?ver=(\d+)\.(\d+)|jquery[-@/](\d+)\.(\d+)(?:\.\d+)?(?:\/|\.min|\.slim|\.js|$)/i)).find(Boolean);
  if (jq) {
    const [M, m] = [Number(jq[1] ?? jq[3]), Number(jq[2] ?? jq[4])];
    M < 3 || (M === 3 && m < 5) ? ponto(S, 10, "falha", `Usa uma versão antiga do jQuery (${M}.${m})`, "As versões anteriores à 3.5 têm falhas públicas que permitem meter código na página.", "Atualize o jQuery para a 3.5 ou mais recente, ou atualize o tema e os plugins.")
      : ponto(S, 6, "bem", "Versão do jQuery sem as falhas antigas", `Usa a ${M}.${m}.`);
  }
  if (mx?.some((m) => !/^\d+\s+\.$/.test(m.trim()))) {
    if (spf) spf.some((t) => /^v=spf1/i.test(t)) ? ponto(S, 5, "bem", "Diz quem pode enviar emails em seu nome", `O registo SPF de ${dominio} existe.`)
      : ponto(S, 5, "falha", "Qualquer servidor pode enviar emails em seu nome", `Falta o registo SPF em ${dominio}.`, "Acrescente no DNS o registo SPF que o seu serviço de email indica.");
    if (dmarc) {
      const p = dmarc.find((t) => /^v=dmarc1/i.test(t))?.match(/;\s*p\s*=\s*(\w+)/i)?.[1]?.toLowerCase();
      p === "reject" || p === "quarantine" ? ponto(S, 8, "bem", "Emails falsos em seu nome são travados", `O DMARC de ${dominio} está ativo.`)
        : ponto(S, 8, p ? "aviso" : "falha", p ? "Emails falsos são vistos, mas não travados" : "É fácil imitar o seu email", p ? "O DMARC existe, mas só observa." : `Alguém pode enviar uma fatura falsa que parece vir de ${dominio}.`, p ? "Quando os emails legítimos estiverem todos certos, mude o DMARC para quarantine." : "Crie um registo DMARC no DNS. Comece com p=none para ver quem envia e depois suba para quarantine.");
    }
  }

  // ----- SEO -----
  const O = "seo" as const;
  const semIndice = /noindex|none/i.test(`${meta("robots")} ${meta("googlebot")} ${h.get("x-robots-tag") ?? ""}`);
  const robotsTxt = robots && robots.estado < 400 && !/<html/i.test(robots.texto) ? robots.texto : "";
  const fechado = bloqueiaTudo(robotsTxt);
  semIndice || fechado ? ponto(O, 25, "falha", "O site pede para não aparecer no Google", semIndice ? "A página tem a indicação «noindex»." : "O ficheiro robots.txt fecha o site todo.", semIndice ? "Retire o «noindex». No WordPress: Definições › Leitura › Visibilidade nos motores de busca." : "Retire a linha «Disallow: /» do robots.txt.")
    : ponto(O, 25, "bem", "Pode aparecer no Google", "Nada impede os motores de busca de mostrar esta página.");
  const titulo = (doc.querySelector("title")?.textContent ?? "").replace(/\s+/g, " ").trim();
  !titulo ? ponto(O, 14, "falha", "A página não tem título", "É a linha azul que as pessoas veem no Google.", "Escreva um título com o que faz e onde, até 60 letras.")
    : titulo.length < 15 || titulo.length > 65 ? ponto(O, 14, "aviso", titulo.length < 15 ? "O título diz pouco" : "O título é comprido demais", `Tem ${titulo.length} letras: «${titulo.slice(0, 90)}${titulo.length > 90 ? "…" : ""}».${titulo.length > 65 ? " O Google costuma cortá-lo." : ""}`, "Use entre 15 e 60 letras, com o que faz e a zona onde trabalha.")
    : ponto(O, 14, "bem", "Bom título", `«${titulo}»`);
  const desc = meta("description");
  !desc ? ponto(O, 10, "falha", "Falta a descrição para o Google", "Sem ela, o Google escolhe um pedaço qualquer da página.", "Escreva 1 ou 2 frases, entre 70 e 155 letras, que deem vontade de clicar.")
    : desc.length < 50 || desc.length > 170 ? ponto(O, 10, "aviso", desc.length < 50 ? "A descrição é curta" : "A descrição é comprida demais", `Tem ${desc.length} letras.`, "Fique entre 70 e 155 letras.")
    : ponto(O, 10, "bem", "Boa descrição para o Google", `Tem ${desc.length} letras.`);
  const h1 = todos("h1").length;
  if (montado) {
    ponto(O, 20, "aviso", "O texto só aparece depois de correr código", "A página chega quase vazia. Alguns motores de busca e assistentes de IA não veem nada.", "Peça a quem fez o site para gerar as páginas no servidor (SSR ou páginas estáticas).");
  } else {
    h1 === 1 ? ponto(O, 8, "bem", "Um título principal", "A página tem um só H1, como deve ser.")
      : ponto(O, 8, h1 ? "aviso" : "falha", h1 ? `Tem ${h1} títulos principais` : "Falta o título principal na página", "O título principal (H1) diz ao Google qual é o assunto.", "Deixe um único H1 com o assunto da página e use H2 nos restantes.");
    palavras >= 200 ? ponto(O, 8, "bem", "Texto suficiente", `A página tem cerca de ${palavras} palavras.`)
      : ponto(O, 8, "aviso", "Pouco texto para o Google perceber", `A página tem cerca de ${palavras} palavras.`, "Explique o que faz, para quem, onde e quanto custa.");
  }
  const mapa = /^\s*sitemap:/im.test(robotsTxt) || (!!mapaDireto && mapaDireto.estado < 400 && /<(urlset|sitemapindex)/i.test(mapaDireto.texto));
  mapa ? ponto(O, 7, "bem", "Tem mapa do site", "Ajuda o Google a encontrar todas as páginas.")
    : ponto(O, 7, "aviso", "Não encontrámos o mapa do site", "O Google pode demorar mais a descobrir as páginas.", "Crie um sitemap.xml e indique-o no Google Search Console.");
  attr("html", "lang") ? ponto(O, 5, "bem", "Idioma indicado", `A página diz que está em «${attr("html", "lang").slice(0, 12)}».`)
    : ponto(O, 5, "aviso", "O idioma não está indicado", "Os motores de busca e os leitores de ecrã têm de adivinhar.", 'Acrescente lang="pt-PT" à etiqueta <html>.');
  rel("canonical").length ? ponto(O, 4, "bem", "Endereço principal definido", "Evita que o Google veja páginas repetidas.")
    : ponto(O, 4, "aviso", "Endereço principal por definir", "O Google pode tratar versões do mesmo endereço como páginas repetidas.", "Acrescente uma etiqueta canonical a cada página.");
  const ld = todos('script[type="application/ld+json"]').length;
  ld ? ponto(O, 6, "bem", "Dados do negócio legíveis pelo Google", "Tem dados estruturados.")
    : ponto(O, 6, "aviso", "O Google não recebe os dados do negócio", "Morada, horário e avaliações podiam aparecer na pesquisa.", "Acrescente dados estruturados do tipo LocalBusiness.");
  meta("og:image") && meta("og:title") ? ponto(O, 5, "bem", "Fica bem quando é partilhado", "Mostra título e imagem no WhatsApp e nas redes.")
    : ponto(O, 5, "aviso", "Partilhas sem imagem ou sem título", "No WhatsApp, o link aparece despido.", "Defina og:title e og:image, com uma imagem de 1200×630.");
  const seg = (pag.ms / 1000).toFixed(1).replace(".", ",");
  ponto(O, 10, pag.ms <= 800 ? "bem" : pag.ms <= 2000 ? "aviso" : "falha", pag.ms <= 800 ? "O servidor responde depressa" : "O servidor demora a responder", `Demorou ${seg} s a começar a enviar a página, medido a partir do nosso servidor.`, "Ative a cache do site ou mude para um alojamento mais rápido.");

  // ----- Design -----
  const D = "design" as const;
  const janela = meta("viewport");
  /width\s*=\s*device-width/i.test(janela) ? ponto(D, 22, "bem", "Preparado para o telemóvel", "A página ajusta-se à largura do ecrã.")
    : ponto(D, 22, "falha", "Não está preparado para o telemóvel", "No telemóvel aparece tudo em ponto pequeno.", "Acrescente a etiqueta viewport e adapte a página a ecrãs pequenos.");
  if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0+)?\b/i.test(janela)) ponto(D, 6, "aviso", "Não deixa aumentar a página", "Quem vê mal não consegue fazer zoom.", "Retire user-scalable=no e maximum-scale da etiqueta viewport.");
  if (estilosLidos && estilos.length > 500) {
    /@media[^{]*(width)|@container/i.test(estilos) ? ponto(D, 10, "bem", "Muda conforme o tamanho do ecrã", "Os estilos têm regras próprias para ecrãs diferentes.")
      : ponto(D, 10, "aviso", "Igual em todos os ecrãs", "Não vimos regras próprias para ecrãs pequenos.", "Adapte colunas, letras e botões a ecrãs com menos de 600 px.");
    const letras = new Set([...estilos.matchAll(/@font-face\s*{[^}]*?font-family\s*:\s*["']?([^;"'}]+)/gi)].map((m) => m[1].trim().toLowerCase())
      .filter((f) => !/icon|awesome|fallback|symbol|glyph|dashicons|swiper|slick|emoji|star|^fa[ -]|^fl-/.test(f)).map((f) => f.replace(/[\s_-]*(variable|var|bold|medium|regular|light|semibold|black|thin|italic|\d{3})\b/g, "").trim()));
    letras.size <= 3 ? ponto(D, 8, "bem", "Poucos tipos de letra", letras.size ? letras.size === 1 ? "Só um: o conjunto fica coerente." : `São ${letras.size}: o conjunto fica coerente.` : "Usa as letras do próprio aparelho, que aparecem logo.")
      : ponto(D, 8, letras.size > 5 ? "falha" : "aviso", `Os estilos trazem ${letras.size} tipos de letra`, "Muitas letras diferentes dão um ar desarrumado e atrasam a página.", "Fique com duas: uma para títulos e outra para texto.");
    const px = tamanhoTexto(estilos);
    if (px) px >= 16 ? ponto(D, 8, "bem", "Texto com bom tamanho", `A letra base tem ${px} px.`)
      : ponto(D, 8, px < 14 ? "falha" : "aviso", "A letra é pequena", `A letra base tem ${px} px.`, "Use pelo menos 16 px no texto corrido.");
  }
  if (!montado) {
    const nomeDe = (e: ReturnType<typeof doc.querySelector>) => `${e?.textContent ?? ""} ${e?.getAttribute("aria-label") ?? ""} ${e?.getAttribute("title") ?? ""} ${e?.getAttribute("value") ?? ""}`.replace(/\s+/g, " ").trim();
    const clicaveis = todos("a[href],button,input[type=submit]");
    const ACAO = /\b(marcar?|marque|agend\w+|reserv\w+|compr\w+|encomend\w+|pedir|peça|solicit\w+|orçamento|contact\w+|contat\w+|fal(ar|e)|ligu?e?r?|experiment\w+|começ\w+|inscrev\w+|aderir|subscrev\w+|assin\w+|adicionar|carrinho|simul\w+|diagnóstico|book|buy|shop|get|start|try|contact|sign up|order|request|quote|reservar?|pide|empezar)\b/i;
    clicaveis.some((e) => ACAO.test(nomeDe(e))) ? ponto(D, 12, "bem", "Diz ao visitante o que fazer", "Há um botão ou link com uma ação clara.")
      : ponto(D, 12, "falha", "Não se percebe qual é o próximo passo", "Não encontrámos um botão com uma ação clara.", "Ponha um botão bem visível no topo, como «Marcar consulta» ou «Pedir orçamento».");
    const links = todos("a[href]").map((e) => e.getAttribute("href") ?? "");
    links.some((l) => /^(tel:|mailto:|sms:)|wa\.me|api\.whatsapp|contact|contat|contac|cdn-cgi\/l\/email/i.test(l)) || clicaveis.some((e) => /whatsapp|conta(c|ct)?to|contact|telefon/i.test(nomeDe(e))) ? ponto(D, 8, "bem", "Contacto à mão", "Há telefone, email, WhatsApp ou página de contactos.")
      : ponto(D, 8, "aviso", "Contacto difícil de encontrar", "Não vimos telefone, email nem WhatsApp em que se possa carregar.", "Ponha o telefone ou o WhatsApp como link no topo da página.");
    const mudos = clicaveis.filter((e) => !nomeDe(e) && !e.querySelectorAll("img,svg,[aria-label]").some((i) => (i.getAttribute("alt") || i.getAttribute("aria-label") || i.querySelector("title")?.textContent))
      && !e.getAttribute("aria-labelledby") && e.getAttribute("aria-hidden") !== "true").length;
    mudos ? ponto(D, 6, "aviso", `${mudos} ${mudos === 1 ? "botão ou link sem nome" : "botões ou links sem nome"}`, "Quem usa um leitor de ecrã não sabe para que servem.", "Dê-lhes um texto ou um aria-label.")
      : ponto(D, 6, "bem", "Botões e links com nome", "Todos dizem para que servem.");
    const niveis = todos("h1,h2,h3,h4,h5,h6").map((e) => Number(e.tagName[1]));
    if (niveis.length > 1) niveis.some((n, i) => i > 0 && n - niveis[i - 1] > 1) ? ponto(D, 5, "aviso", "Títulos fora de ordem", "Os tamanhos dos títulos saltam níveis e a página lê-se pior.", "Siga a ordem: H1, depois H2, depois H3.")
      : ponto(D, 5, "bem", "Títulos por ordem", "A página lê-se por níveis.");
    const imgs = todos("img").filter((i) => !/^data:/.test(i.getAttribute("src") ?? "") || i.getAttribute("data-src"));
    if (imgs.length) {
      const semAlt = imgs.filter((i) => i.getAttribute("alt") === undefined && i.getAttribute("aria-hidden") !== "true" && i.getAttribute("role") !== "presentation").length;
      semAlt ? ponto(O, 7, semAlt > imgs.length / 2 ? "falha" : "aviso", `${semAlt} de ${imgs.length} imagens sem descrição`, "O Google e os leitores de ecrã não sabem o que mostram.", "Escreva uma descrição curta (texto alternativo) em cada imagem.")
        : ponto(O, 7, "bem", "Imagens com descrição", `${imgs.length === 1 ? "A imagem tem" : `As ${imgs.length} imagens têm`} texto alternativo.`);
      const semMedida = imgs.filter((i) => !(i.getAttribute("width") && i.getAttribute("height")) && !/aspect-ratio|height/i.test(i.getAttribute("style") ?? "")).length;
      semMedida > imgs.length / 2 ? ponto(D, 5, "aviso", "A página pode saltar enquanto carrega", `${semMedida} de ${imgs.length} imagens não têm medidas no código.`, "Indique a largura e a altura de cada imagem.")
        : ponto(D, 5, "bem", "Imagens com espaço reservado", "A maioria tem as medidas no código, por isso a página salta menos.");
    }
  }
  const scripts = todos("script[src]").length;
  ponto(D, 6, scripts <= 20 ? "bem" : scripts <= 40 ? "aviso" : "falha", scripts <= 20 ? "Página leve em código" : "Muito código a carregar", `Pede ${scripts} ${scripts === 1 ? "ficheiro" : "ficheiros"} de código.`, "Retire plugins, píxeis e widgets que já não usa.");
  if (icone !== null) icone ? ponto(D, 4, "bem", "Tem ícone no separador", "O site reconhece-se entre os outros separadores.")
    : ponto(D, 4, "aviso", "Sem ícone no separador", "O browser mostra um ícone genérico.", "Acrescente um favicon com o seu símbolo.");

  const nota = (a: Ponto["area"]) => {
    const l = pontos.filter((p) => p.area === a);
    const max = l.reduce((s, p) => s + p.peso, 0);
    return Math.round(100 * l.reduce((s, p) => s + p.peso * (p.estado === "bem" ? 1 : p.estado === "aviso" ? 0.4 : 0), 0) / max);
  };
  const notas = { design: nota("design"), seo: nota("seo"), seguranca: nota("seguranca") };
  return {
    site: final.hostname, notas, total: Math.round((notas.design + notas.seo + notas.seguranca) / 3),
    incompleto: montado, pontos,
  };
}

// robots.txt: só conta se o grupo do Googlebot (ou, na falta dele, o geral) fechar tudo.
function bloqueiaTudo(txt: string) {
  const grupos: { quem: string[]; regras: string[] }[] = [];
  let aberto = false;
  for (const linha of txt.split(/\r?\n/)) {
    const m = linha.replace(/#.*/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    const campo = m[1].toLowerCase();
    if (campo === "user-agent") {
      if (!aberto) grupos.push({ quem: [], regras: [] });
      grupos.at(-1)!.quem.push(m[2].toLowerCase());
      aberto = true;
    } else if (campo === "allow" || campo === "disallow") {
      aberto = false;
      grupos.at(-1)?.regras.push(`${campo}:${m[2]}`);
    }
  }
  const do_ = (q: string) => grupos.filter((g) => g.quem.includes(q)).flatMap((g) => g.regras);
  const regras = grupos.some((g) => g.quem.includes("googlebot")) ? do_("googlebot") : do_("*");
  return regras.includes("disallow:/") && !regras.some((r) => /^allow:\/(\$|\*)?$/.test(r));
}

// Tamanho da letra base, quando os estilos o dizem em px (ou em rem/%, se a raiz não for mexida).
function tamanhoTexto(css: string) {
  const regra = (sel: string) => {
    let v = "";
    const semMedia = css.replace(/@media[^{]*{(?:[^{}]*{[^{}]*})*[^{}]*}/g, "");
    for (const m of semMedia.matchAll(/([^{}]+){([^{}]*)}/g)) {
      if (!m[1].split(",").some((s) => s.trim() === sel)) continue;
      const t = m[2].match(/(?:^|;)\s*font-size\s*:\s*([\d.]+)(px|rem|em|%)/i) ?? m[2].match(/(?:^|;)\s*font\s*:[^;]*?\s([\d.]+)(px|rem|em|%)/i);
      if (t) v = `${t[1]}${t[2].toLowerCase()}`;
    }
    return v;
  };
  const conv = (v: string, pai: number, raiz: number) => {
    const n = parseFloat(v);
    return v.endsWith("px") ? n : v.endsWith("rem") ? n * raiz : v.endsWith("em") ? n * pai : (n / 100) * pai;
  };
  const vr = regra("html") || regra(":root"), vb = regra("body");
  if (!vb) return null;
  const raiz = vr ? conv(vr, 16, 16) : 16;
  const px = Math.round(conv(vb, raiz, raiz) * 10) / 10;
  return px >= 8 && px <= 40 ? px : null;
}

const guardado = new Map<string, { em: number; r: unknown }>();

Deno.serve(async (req) => {
  const origem = req.headers.get("origin") ?? "";
  const cab = {
    "Access-Control-Allow-Origin": ORIGENS.includes(origem) ? origem : ORIGENS[0],
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    Vary: "Origin",
  };
  const resposta = (corpo: unknown, estado = 200) => new Response(JSON.stringify(corpo), { status: estado, headers: cab });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cab });
  if (req.method !== "POST" || !ORIGENS.includes(origem)) return resposta({ erro: "indisponível" }, 403);

  let escrito = "";
  try { const c = await req.json(); if (typeof c?.site === "string") escrito = c.site.trim().slice(0, 300); } catch { /* vazio */ }
  let alvo: URL;
  try {
    alvo = new URL(/^https?:\/\//i.test(escrito) ? escrito : `https://${escrito}`);
    if (!/\.[a-z0-9-]{2,}$/i.test(alvo.hostname) || alvo.port || alvo.username || alvo.password) throw 0;
    alvo.hash = "";
  } catch { return resposta({ erro: "Escreva o endereço do site, por exemplo oseunegocio.pt." }, 400); }

  const chave = alvo.hostname + alvo.pathname + alvo.search;
  const antes = guardado.get(chave);
  if (antes && Date.now() - antes.em < 600_000) return resposta(antes.r);

  // O início do x-forwarded-for é escrito por quem faz o pedido; usa o IP posto pela plataforma.
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "?";
  if (demais(ip)) return resposta({ erro: "Já avaliou vários sites seguidos. Tente daqui a uns minutos." }, 429);

  try {
    const r = await avaliar(alvo);
    if (guardado.size > 200) guardado.clear();
    guardado.set(chave, { em: Date.now(), r });
    return resposta(r);
  } catch (e) {
    if (e instanceof Aviso) return resposta({ erro: e.message }, 422);
    console.error(e instanceof Error ? e.message : "erro");
    return resposta({ erro: "Não conseguimos avaliar esse site agora. Tente daqui a pouco." }, 500);
  }
});
