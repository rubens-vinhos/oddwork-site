// theodd radar · dados do TrustMRR. Só aparecem a quem tem sessão da equipa (a mesma do painel):
// a função radar-trust confirma a sessão no projeto principal antes de entregar os dados.
(function () {
  "use strict";
  var CFG = window.ODDWORK || {};
  var form = document.querySelector("[data-trust-entrar]");
  var caixa = document.querySelector("[data-trust-dados]");
  if (!form || !window.supabase || !CFG.supabaseUrl) return;
  var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseChave);
  var aviso = document.querySelector("[data-trust-aviso]");
  var CANAL = {
    seo: "Google (SEO)", "x-twitter": "X / Twitter", "paid-search": "Anúncios no Google", "paid-social": "Anúncios nas redes",
    reddit: "Reddit", "product-hunt": "Product Hunt", "hacker-news": "Hacker News", youtube: "YouTube", tiktok: "TikTok",
    instagram: "Instagram", linkedin: "LinkedIn", facebook: "Facebook", "cold-email": "Email frio", "cold-outreach": "Contacto direto",
    newsletter: "Newsletter", "content-marketing": "Conteúdo", blog: "Blog", affiliates: "Afiliados", affiliate: "Afiliados",
    "word-of-mouth": "Boca a boca", referrals: "Recomendações", partnerships: "Parcerias", directories: "Diretórios",
    "app-store": "Loja de apps", "chrome-web-store": "Loja do Chrome", community: "Comunidades", communities: "Comunidades",
    influencers: "Influenciadores", ugc: "Vídeos de clientes", "build-in-public": "Construir em público"
  };
  // O TrustMRR escreve as descrições em inglês: aqui só mostramos números e etiquetas traduzidas.
  var CATEG = {
    ai: "Inteligência artificial", saas: "Software por subscrição", "developer-tools": "Ferramentas para programadores",
    fintech: "Finanças", marketing: "Marketing", ecommerce: "Lojas online", productivity: "Produtividade", "design-tools": "Design",
    "no-code": "Sem código", analytics: "Estatísticas", "crypto-web3": "Cripto", education: "Educação", "health-fitness": "Saúde e exercício",
    "social-media": "Redes sociais", "content-creation": "Criação de conteúdo", sales: "Vendas", "customer-support": "Apoio ao cliente",
    recruiting: "Recrutamento", "real-estate": "Imobiliário", travel: "Viagens", legal: "Jurídico", security: "Segurança",
    "iot-hardware": "Hardware", "green-tech": "Ambiente", entertainment: "Entretenimento", games: "Jogos", community: "Comunidades",
    "news-magazines": "Notícias", utilities: "Utilitários", marketplace: "Marketplaces", "mobile-apps": "Apps de telemóvel"
  };
  var PUBLICO = { b2b: "Vende a empresas", b2c: "Vende a particulares", both: "Vende a empresas e particulares" };
  var TRUST = "https://xywgqvwuhlgfuzeypbqd.supabase.co/functions/v1/radar-trust";
  var todos = [], aberto = false;

  function el(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function nomeCanal(s) { return CANAL[s] || s.replace(/-/g, " ").replace(/^./, function (c) { return c.toUpperCase(); }); }
  function dolares(c) { return Math.round((Number(c) || 0) / 100).toLocaleString("pt-PT") + " $"; }
  function http(u) { return typeof u === "string" && /^https?:\/\//i.test(u) ? u : null; }

  function mostrarEntrar(msg) {
    caixa.hidden = true; form.hidden = false;
    aviso.hidden = !msg; aviso.textContent = msg || "";
  }

  async function carregar() {
    var sessao = (await sb.auth.getSession()).data.session;
    if (!sessao) { mostrarEntrar(); return; }
    var r = null, estado = document.querySelector("[data-trust-estado]");
    try {
      var resp = await fetch(TRUST, { method: "POST", headers: { Authorization: "Bearer " + sessao.access_token } });
      r = await resp.json();
      if (resp.status === 403 || resp.status === 401) { await sb.auth.signOut(); mostrarEntrar((r && r.erro) || "Esta conta não tem acesso."); return; }
    } catch (e) { r = null; }
    form.hidden = true; caixa.hidden = false;
    if (!r || !r.dados) { estado.textContent = (r && r.erro) || "Não foi possível carregar os dados agora."; return; }
    todos = r.dados.filter(function (x) { return x.lista && x.lista.revenue; })
      .sort(function (a, b) { return (b.lista.revenue.last30Days || 0) - (a.lista.revenue.last30Days || 0); });
    if (!todos.length) { estado.textContent = "Ainda a recolher. Os primeiros dados chegam uns 20 minutos depois de guardares a chave."; return; }
    var com = todos.filter(function (x) { return x.detalhe; }).length;
    estado.textContent = todos.length + " startups · " + com + " com canais de clientes";
    canais();
    desenhar();
  }

  function canais() {
    var conta = {};
    todos.forEach(function (x) {
      ((x.detalhe && x.detalhe.marketingChannels) || []).forEach(function (c) {
        if (c && typeof c.slug === "string") conta[c.slug] = (conta[c.slug] || 0) + 1;
      });
    });
    var lista = Object.keys(conta).sort(function (a, b) { return conta[b] - conta[a]; }).slice(0, 12);
    if (!lista.length) return;
    var ul = document.querySelector("[data-trust-canais-lista]");
    ul.textContent = "";
    lista.forEach(function (k) { var li = el("li", null, nomeCanal(k)); li.append(el("span", null, conta[k])); ul.append(li); });
    document.querySelector("[data-trust-canais]").hidden = false;
  }

  function cartao(x) {
    var l = x.lista, d = x.detalhe || {};
    var c = el("article", "rd-cartao rd-cartao--trust");
    var v = el("p", "rd-valor", dolares(l.revenue.last30Days));
    v.append(el("small", null, "nos últimos 30 dias"));
    var sobre = [CATEG[l.category], PUBLICO[l.targetAudience]].filter(Boolean).join(" · ");
    c.append(v, el("h3", null, String(l.name || x.slug)));
    if (sobre) c.append(el("p", null, sobre));
    var ch = ((d.marketingChannels) || []).filter(function (k) { return k && typeof k.slug === "string"; });
    if (ch.length) {
      var chips = el("div", "rd-chips");
      ch.slice(0, 4).forEach(function (k) { chips.append(el("span", "rd-chip rd-chip--canal", nomeCanal(k.slug))); });
      c.append(chips);
    }
    [["Clientes", l.customers ? Number(l.customers).toLocaleString("pt-PT") : null],
     ["Receita recorrente", l.revenue.mrr ? dolares(l.revenue.mrr) + " por mês" : null]].forEach(function (p) {
      if (!p[1]) return;
      var m = el("p", "rd-mini"); m.append(el("b", null, p[0] + ": "), document.createTextNode(String(p[1]))); c.append(m);
    });
    var a = el("a", null, "Ver no TrustMRR ↗");
    a.href = "https://trustmrr.com/startup/" + encodeURIComponent(x.slug);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    c.append(a);
    var site = http(l.website);
    if (site) { var s = el("a", null, " · Site"); s.href = site; s.target = "_blank"; s.rel = "noopener noreferrer"; c.append(s); }
    return c;
  }

  function desenhar() {
    var box = document.querySelector("[data-trust-lista]"), mais = document.querySelector("[data-trust-mais]");
    box.textContent = "";
    (aberto ? todos : todos.slice(0, 9)).forEach(function (x) { box.append(cartao(x)); });
    mais.hidden = aberto || todos.length <= 9;
    mais.textContent = "Ver todos (" + todos.length + ")";
  }

  document.querySelector("[data-trust-mais]").addEventListener("click", function () { aberto = true; desenhar(); });
  document.querySelector("[data-trust-sair]").addEventListener("click", async function () { await sb.auth.signOut(); mostrarEntrar(); });
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var b = form.querySelector("button"); b.disabled = true; b.textContent = "A entrar…";
    var r = await sb.auth.signInWithPassword({ email: form.email.value, password: form.senha.value });
    b.disabled = false; b.textContent = "Entrar"; form.senha.value = "";
    if (r.error) { mostrarEntrar(r.error.status === 429 ? "Demasiadas tentativas. Espera uns minutos." : "Palavra-passe errada."); return; }
    carregar();
  });
  sb.auth.getSession().then(function (r) { if (r.data.session) carregar(); else mostrarEntrar(); });
})();
