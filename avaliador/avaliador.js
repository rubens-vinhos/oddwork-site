// Avaliador de sites: pede a avaliação à função "avaliar-site" e mostra o resultado.
// O que vem do site avaliado (títulos, versões) entra sempre como texto, nunca como HTML.
(function () {
  "use strict";
  var API = "https://xywgqvwuhlgfuzeypbqd.supabase.co/functions/v1/avaliar-site";
  var NOMES = { design: "Design", seo: "SEO", seguranca: "Segurança" };
  var AREAS = Object.keys(NOMES);
  var $ = function (id) { return document.getElementById(id); };
  var form = $("av-form"), campo = $("av-site"), botao = form.querySelector("button"), painel = $("av-painel");
  var ocupado = false, vezAtual = 0, semAspeto = false, graves = 0;

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function cor(n) { return n >= 80 ? "bem" : n >= 50 ? "aviso" : "falha"; }
  function encher(area, nota, espera) {
    var n = document.querySelector('[data-nota="' + area + '"] b');
    n.textContent = nota === null ? (espera ? "" : "–") : nota;
    if (espera) n.appendChild(el("small", "", espera));
    if (nota === null) n.removeAttribute("data-cor"); else n.dataset.cor = cor(nota);
    // A pá vai do raio 78 ao 378.
    document.querySelector('[data-enche="' + area + '"]').style.r = (nota === null ? 0 : 78 + nota * 3) + "px";
    if (nota !== null) document.querySelector('[data-pa="' + area + '"]').dataset.cor = cor(nota);
  }
  function erro(t) { $("av-erro").textContent = t || ""; $("av-erro").hidden = !t; }
  function limpar() {
    AREAS.forEach(function (a) { encher(a, null); });
    $("av-resultado").hidden = $("av-total").hidden = $("av-frase").hidden = $("av-site-visto").hidden = true;
    $("av-espera").hidden = false;
  }

  function fraseGrave() { return !graves ? "" : graves === 1 ? "Tem 1 falha de segurança grave. " : "Tem " + graves + " falhas de segurança graves. "; }
  function minuscula(t) { return t.charAt(0).toLowerCase() + t.slice(1); }

  // Sem falhas à vista: o que se tenta em qualquer site e não se vê de fora.
  var SEMPRE = [
    { ataque: "Adivinhar ou reutilizar a palavra-passe de quem gere o site e entrar como se fosse essa pessoa.", corrigir: "Use uma palavra-passe só para o site e ligue a verificação em dois passos." },
    { ataque: "Enganar alguém da equipa com um email ou uma chamada falsa para lhe darem acesso.", corrigir: "Confirme sempre por outro meio os pedidos de acesso, pagamento ou mudança de IBAN." },
    { ataque: "Procurar falhas em programas e páginas que não se veem daqui, como a área de gestão.", corrigir: "Mantenha tudo atualizado e peça uma auditoria por dentro." }
  ];

  // O que um atacante consegue com as falhas encontradas: primeiro o que dá para fazer já.
  function mostrarPerigo(r) {
    var l = r.pontos.filter(function (p) { return p.ataque && p.estado !== "bem"; }).sort(function (a, b) { return !!b.grave - !!a.grave || b.perde - a.perde; });
    var graves = l.filter(function (p) { return p.grave; }), caixa = $("av-perigo"), lista = $("av-perigo-lista");
    caixa.hidden = false;
    caixa.dataset.nivel = graves.length ? "grave" : l.length ? "ajuda" : "limpo";
    $("av-perigo-titulo").textContent = graves.length ? "O que um hacker já pode fazer" : l.length ? "O que um hacker pode tentar" : "O que um hacker ainda pode tentar";
    $("av-perigo-frase").textContent = graves.length
      ? (graves.length === 1 ? "Encontrámos 1 falha grave em " : "Encontrámos " + graves.length + " falhas graves em ") + r.site.endereco + ", à vista de qualquer pessoa."
      : l.length ? "Não vimos falhas graves em " + r.site.endereco + ", mas " + (l.length === 1 ? "há 1 ponto que facilita" : "há " + l.length + " pontos que facilitam") + " um ataque."
      : "Não vimos falhas em " + r.site.endereco + ". Isto tenta-se em qualquer site e não se consegue confirmar de fora.";
    lista.textContent = "";
    (graves.length ? graves : l.length ? l.slice(0, 3) : SEMPRE).forEach(function (p) {
      var li = el("li");
      li.appendChild(el("strong", "", p.ataque));
      if (p.titulo) li.appendChild(el("span", "", "Porquê: " + minuscula(p.titulo) + "."));
      if (p.corrigir) li.appendChild(el("span", "", (p.titulo ? "Como corrigir: " : "Como evitar: ") + minuscula(p.corrigir)));
      lista.appendChild(li);
    });
    var resto = graves.length ? l.length - graves.length : l.length - Math.min(3, l.length);
    $("av-perigo-resto").hidden = !resto;
    $("av-perigo-resto").textContent = (resto === 1 ? "Há mais 1 ponto que ajuda" : "Há mais " + resto + " pontos que ajudam") + " um ataque. Veja em Segurança, mais abaixo.";
    return graves.length;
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
    if (p.ataque) {
      var h = el("span", "av-ataque");
      h.appendChild(el("b", "", "Um hacker pode: "));
      h.appendChild(document.createTextNode(minuscula(p.ataque)));
      t.appendChild(h);
    }
    s.appendChild(t);
    if (Math.round(p.perde) >= 1) s.appendChild(el("span", "av-perde", "−" + Math.round(p.perde)));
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
    var maus = pontos.filter(function (p) { return p.estado !== "bem"; }).sort(function (a, b) { return b.perde - a.perde; });
    var bons = pontos.filter(function (p) { return p.estado === "bem"; });
    s.appendChild(el("h2", "", NOMES[nome]));
    s.appendChild(el("p", "", !maus.length ? (nome === "design" && semAspeto ? "Nada a corrigir no código." : "Nada a corrigir.") : maus.length === 1 ? "1 ponto a melhorar" : maus.length + " pontos a melhorar"));
    var l = el("div", "av-lista");
    maus.forEach(function (p, i) { l.appendChild(ponto(p, i === 0)); });
    if (bons.length) {
      var d = el("details", "av-bons"), u = el("ul");
      d.appendChild(el("summary", "", bons.length === 1 ? "1 ponto que está bem" : bons.length + " pontos que estão bem"));
      bons.forEach(function (p) {
        var li = el("li");
        li.appendChild(el("b", "", p.titulo));
        li.appendChild(el("span", "", p.texto + (p.corrigir ? " Para ir mais longe: " + p.corrigir : "")));
        u.appendChild(li);
      });
      d.appendChild(u);
      l.appendChild(d);
    }
    s.appendChild(l);
    return s;
  }

  // ---------- O site avaliado ----------
  function imagem(id, url) {
    var i = $(id);
    i.hidden = true;
    i.onload = function () { i.hidden = false; };
    i.onerror = function () { i.hidden = true; };
    if (url) i.src = url; else i.removeAttribute("src");
  }
  function verSite(s) {
    $("av-endereco").textContent = s.endereco;
    $("av-nome").textContent = s.nome;
    $("av-descricao").textContent = s.descricao || (s.titulo !== s.nome ? s.titulo : "");
    imagem("av-icone", s.icone);
    imagem("av-capa", s.capa);
    $("av-foto").hidden = true;
    $("av-foto").removeAttribute("src");
    $("av-foto-espera").hidden = false;
    $("av-site-visto").hidden = false;
  }
  function comPrazo(ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; }

  // Pede a fotografia ao Microlink a partir deste browser (o uso gratuito é contado por visitante).
  function fotografar(s, vez) {
    var q = new URLSearchParams({ url: s.url, screenshot: "true", meta: "false", waitUntil: "load", "screenshot.type": "jpeg",
      "viewport.width": "1200", "viewport.height": "1500", "viewport.deviceScaleFactor": "1" });
    return fetch("https://api.microlink.io/?" + q, { signal: comPrazo(25000) })
      .then(function (x) { return x.ok ? x.json() : null; })
      .then(function (d) {
        var f = d && d.data && d.data.screenshot;
        // Imagens muito leves são páginas em branco ou verificações anti-robô.
        if (vez !== vezAtual || !f || f.size < 30000 || !/^https:\/\/[a-z0-9-]+\.microlink\.io\//.test(f.url)) return null;
        var i = $("av-foto");
        i.alt = "Página inicial de " + s.endereco;
        i.onload = function () { if (vez === vezAtual && i.dataset.recusada !== f.url) i.hidden = false; };
        i.src = f.url;
        return f.url;
      })
      .catch(function () { return null; })
      .then(function (url) { if (vez === vezAtual) $("av-foto-espera").hidden = true; return url; });
  }
  function verAspeto(s, vez) {
    return fotografar(s, vez).then(function (url) {
      if (!url) return null;
      return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ imagem: url }), signal: comPrazo(30000) })
        .then(function (x) { return x.ok ? x.json() : null; })
        .then(function (a) {
          if (a && a.valida === false && vez === vezAtual) { $("av-foto").dataset.recusada = url; $("av-foto").hidden = true; }
          return a && a.valida ? a : null;
        })
        .catch(function () { return null; });
    });
  }

  // Design: 60% o que se vê, 40% o código. Sem o aspeto, só o código, com teto de 80.
  function juntarDesign(r, a) {
    var codigo = r.pontos.filter(function (p) { return p.area === "design"; });
    var outros = r.pontos.filter(function (p) { return p.area !== "design"; });
    if (!a) { r.notas.design = Math.min(80, r.notas.design); return; }
    var pesar = function (l, f) { return l.map(function (p) { p.perde *= f; return p; }); };
    r.notas.design = Math.round(r.notas.design * 0.4 + a.nota * 0.6);
    r.pontos = outros.concat(pesar(a.pontos, 0.6), pesar(codigo, 0.4));
  }

  function mostrarAreas(r, aspetoPronto) {
    var caixa = $("av-areas");
    caixa.textContent = "";
    (graves ? ["seguranca", "design", "seo"] : AREAS).forEach(function (a) {
      var s;
      if (a === "design" && !aspetoPronto) {
        s = el("section", "av-area");
        s.appendChild(el("h2", "", NOMES[a]));
        s.appendChild(el("p", "", "A olhar para a página…"));
      } else s = area(a, r.pontos.filter(function (p) { return p.area === a; }));
      if (a === "seo") {
        var g = el("a", "av-google", "Ver que páginas o Google já conhece");
        g.href = "https://www.google.com/search?q=" + encodeURIComponent("site:" + r.site.endereco);
        g.target = "_blank"; g.rel = "noopener";
        s.appendChild(g);
      }
      caixa.appendChild(s);
    });
  }

  function mostrarInicio(r) {
    verSite(r.site);
    $("av-espera").hidden = true;
    var total = $("av-total");
    total.textContent = r.site.endereco;
    total.hidden = $("av-frase").hidden = false;
    encher("design", null, "a ver…");
    encher("seo", r.notas.seo);
    encher("seguranca", r.notas.seguranca);
    $("av-incompleto").hidden = !r.incompleto;
    $("av-sem-aspeto").hidden = true;
    graves = mostrarPerigo(r);
    $("av-frase").textContent = fraseGrave() + "Falta ver o aspeto da página. Mais alguns segundos.";
    $("av-frase").dataset.grave = graves ? "sim" : "nao";
    mostrarAreas(r, false);
    $("av-resultado").hidden = false;
    $("av-whats").parentNode.hidden = true;
    total.focus({ preventScroll: true });
    if (painel.getBoundingClientRect().bottom > innerHeight) painel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function mostrarFim(r, a) {
    semAspeto = !a;
    juntarDesign(r, a);
    var media = Math.round((r.notas.design + r.notas.seo + r.notas.seguranca) / 3);
    var total = $("av-total"), n = el("strong", "", media);
    total.textContent = "";
    n.appendChild(el("small", "", "em 100"));
    total.appendChild(n);
    total.appendChild(document.createTextNode(r.site.endereco));
    var pior = AREAS.slice().sort(function (x, y) { return r.notas[x] - r.notas[y]; })[0];
    $("av-frase").textContent = graves ? fraseGrave() : r.notas[pior] >= 90 ? "Está em muito boa forma nas três áreas." : "O que mais puxa a nota para baixo: " + { design: "design", seo: "SEO", seguranca: "segurança" }[pior] + ".";
    encher("design", r.notas.design);
    $("av-sem-aspeto").hidden = !!a;
    mostrarAreas(r, true);
    $("av-whats").href = "https://wa.me/" + (window.ODDWORK || {}).whatsapp + "?text=" + encodeURIComponent(
      "Olá! Avaliei o site " + r.site.endereco + " e teve " + media + " em 100 (design " + r.notas.design + ", SEO " + r.notas.seo + ", segurança " + r.notas.seguranca + ")" + (graves ? (graves === 1 ? ", com 1 falha grave" : ", com " + graves + " falhas graves") + " de segurança" : "") + ". O que vale a pena corrigir primeiro?");
    $("av-whats").parentNode.hidden = false;
  }

  function avaliar() {
    if (ocupado) return;
    var site = campo.value.replace(/\s+/g, ""), vez = ++vezAtual;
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
        mostrarInicio(r);
        verAspeto(r.site, vez).then(function (a) { if (vez === vezAtual) mostrarFim(r, a); });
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
  $("av-outro").addEventListener("click", function () { campo.focus(); campo.select(); });
  // Vindo da página inicial (/avaliador/?site=…): avalia logo.
  var pedido = new URLSearchParams(location.search).get("site");
  if (pedido) { campo.value = pedido.slice(0, 300); avaliar(); }
})();
