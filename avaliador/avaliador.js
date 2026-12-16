// Avaliador de sites: pede a avaliação à função "avaliar-site" e mostra o resultado.
// O que vem do site avaliado (títulos, versões) entra sempre como texto, nunca como HTML.
(function () {
  "use strict";
  var API = "https://xywgqvwuhlgfuzeypbqd.supabase.co/functions/v1/avaliar-site";
  var NOMES = { design: "Design", seo: "SEO", seguranca: "Segurança" };
  var AREAS = Object.keys(NOMES);
  var $ = function (id) { return document.getElementById(id); };
  var form = $("av-form"), campo = $("av-site"), botao = form.querySelector("button"), painel = $("av-painel");
  var ocupado = false;

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function cor(n) { return n >= 80 ? "bem" : n >= 50 ? "aviso" : "falha"; }
  function encher(area, nota) {
    var n = document.querySelector('[data-nota="' + area + '"] b');
    n.textContent = nota === null ? "–" : nota;
    if (nota === null) n.removeAttribute("data-cor"); else n.dataset.cor = cor(nota);
    // A pá vai do raio 78 ao 378.
    document.querySelector('[data-enche="' + area + '"]').style.r = (nota === null ? 0 : 78 + nota * 3) + "px";
    if (nota !== null) document.querySelector('[data-pa="' + area + '"]').dataset.cor = cor(nota);
  }
  function erro(t) { $("av-erro").textContent = t || ""; $("av-erro").hidden = !t; }
  function limpar() {
    AREAS.forEach(function (a) { encher(a, null); });
    $("av-resultado").hidden = $("av-total").hidden = $("av-frase").hidden = true;
    $("av-espera").hidden = false;
  }

  function ponto(p, aberto) {
    var d = el("details", "av-ponto"), s = el("summary"), m = el("span", "av-marca");
    d.open = aberto;
    m.dataset.cor = p.estado;
    m.setAttribute("aria-hidden", "true");
    m.appendChild(el("i", "", p.estado === "falha" ? "×" : "!"));
    s.appendChild(m);
    var t = el("span", "", p.titulo);
    t.prepend(el("span", "av-sr", p.estado === "falha" ? "Por corrigir: " : "A melhorar: "));
    s.appendChild(t);
    d.appendChild(s);
    d.appendChild(el("p", "", p.texto));
    if (p.corrigir) {
      var c = el("p");
      c.appendChild(el("b", "", "Como corrigir: "));
      c.appendChild(document.createTextNode(p.corrigir));
      d.appendChild(c);
    }
    return d;
  }

  function area(nome, pontos) {
    var s = el("section", "av-area");
    var perde = function (p) { return p.peso * (p.estado === "falha" ? 1 : 0.6); };
    var maus = pontos.filter(function (p) { return p.estado !== "bem"; }).sort(function (a, b) { return perde(b) - perde(a); });
    var bons = pontos.filter(function (p) { return p.estado === "bem"; });
    s.appendChild(el("h2", "", NOMES[nome]));
    s.appendChild(el("p", "", !maus.length ? "Nada a corrigir." : maus.length === 1 ? "1 ponto a melhorar" : maus.length + " pontos a melhorar"));
    var l = el("div", "av-lista");
    maus.forEach(function (p, i) { l.appendChild(ponto(p, i === 0)); });
    if (bons.length) {
      var d = el("details", "av-bons"), u = el("ul");
      d.appendChild(el("summary", "", bons.length === 1 ? "1 ponto que está bem" : bons.length + " pontos que estão bem"));
      bons.forEach(function (p) {
        var li = el("li");
        li.appendChild(el("b", "", p.titulo));
        li.appendChild(el("span", "", p.texto));
        u.appendChild(li);
      });
      d.appendChild(u);
      l.appendChild(d);
    }
    s.appendChild(l);
    return s;
  }

  function mostrar(r) {
    var total = $("av-total"), n = el("strong", "", r.total);
    total.textContent = "";
    n.appendChild(el("small", "", "em 100"));
    total.appendChild(n);
    total.appendChild(document.createTextNode(r.site));
    var pior = AREAS.slice().sort(function (a, b) { return r.notas[a] - r.notas[b]; })[0];
    $("av-frase").textContent = r.notas[pior] >= 90 ? "Está em muito boa forma nas três áreas." : "O que mais puxa a nota para baixo: " + NOMES[pior].replace("Design", "design").replace("Segurança", "segurança") + ".";
    $("av-espera").hidden = true;
    total.hidden = $("av-frase").hidden = false;
    AREAS.forEach(function (a) { encher(a, r.notas[a]); });
    $("av-incompleto").hidden = !r.incompleto;
    var caixa = $("av-areas");
    caixa.textContent = "";
    AREAS.forEach(function (a) { caixa.appendChild(area(a, r.pontos.filter(function (p) { return p.area === a; }))); });
    var fone = (window.ODDWORK || {}).whatsapp;
    $("av-whats").href = "https://wa.me/" + fone + "?text=" + encodeURIComponent(
      "Olá! Avaliei o site " + r.site + " e teve " + r.total + " em 100 (design " + r.notas.design + ", SEO " + r.notas.seo + ", segurança " + r.notas.seguranca + "). O que vale a pena corrigir primeiro?");
    $("av-resultado").hidden = false;
    total.focus({ preventScroll: true });
    var topo = painel.getBoundingClientRect();
    if (topo.bottom > innerHeight) painel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function avaliar() {
    if (ocupado) return;
    var site = campo.value.trim();
    erro("");
    if (!site) { erro("Escreva o endereço do site, por exemplo oseunegocio.pt."); campo.focus(); return; }
    ocupado = botao.disabled = true;
    botao.textContent = "A avaliar…";
    limpar();
    painel.dataset.estado = "a-ler";
    $("av-espera").textContent = "A ler a página, os estilos e os registos do domínio. Demora alguns segundos.";
    var corte = new AbortController(), prazo = setTimeout(function () { corte.abort(); }, 35000);
    fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ site: site }), signal: corte.signal })
      .then(function (x) { return x.json(); })
      .then(function (r) {
        if (!r || !r.notas) throw { aviso: (r && r.erro) || "" };
        painel.dataset.estado = "pronto";
        mostrar(r);
      })
      .catch(function (e) {
        painel.dataset.estado = "inicio";
        $("av-espera").textContent = "Cada pá do símbolo é uma nota. Quanto mais cheia, melhor.";
        erro((e && e.aviso) || "Não conseguimos avaliar agora. Veja a sua ligação e tente outra vez.");
      })
      .then(function () {
        clearTimeout(prazo);
        ocupado = botao.disabled = false;
        botao.textContent = "Avaliar site";
      });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); avaliar(); });
  // Vindo da página inicial (/avaliador/?site=…): avalia logo.
  var pedido = new URLSearchParams(location.search).get("site");
  if (pedido) { campo.value = pedido.slice(0, 300); avaliar(); }
})();
