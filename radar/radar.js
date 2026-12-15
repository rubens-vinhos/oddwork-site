// Radar de negócios. O ficheiro é gerado uma vez por dia por scripts/radar.py (GitHub Actions)
// e guardado no ramo "radar-dados".
(function () {
  "use strict";
  var DADOS = "https://raw.githubusercontent.com/rubens-vinhos/oddwork-site/radar-dados/radar.json";
  var NIVEL = { facil: "Fácil de fazer", medio: "Dificuldade média", dificil: "Difícil de fazer" };
  var PERIODO = { mes: "por mês", ano: "por ano", total: "no total" };
  var CANAL = {
    google: "Pesquisa no Google", comunidades: "Comunidades online", lojas: "Lojas de apps e extensões",
    redes: "Redes sociais", direto: "Contacto direto", boca: "Recomendações", anuncios: "Anúncios",
    conteudo: "Conteúdo", parcerias: "Parcerias"
  };
  var ICONE = {
    paga: '<path d="M4 7h16v10H4zM4 10h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    clientes: '<circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 19c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5M16 6.5a3 3 0 0 1 0 5.5M18 14.8c1.5.7 2.5 2 3 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    passo: '<path d="M5 12l4 4 10-10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  var lista = document.getElementById("lista");
  var janela = document.querySelector("[data-janela]");
  var maisBtn = document.querySelector("[data-mais]");
  var projetos = [];
  var filtro = "tudo", canal = "", todos = false;

  function el(nome, classe, texto) {
    var e = document.createElement(nome);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function svg(nome, attrs) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", nome);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function ligacao(href, texto, classe) {
    var a = el("a", classe, texto);
    if (/^https?:\/\//i.test(href)) a.href = href; // nunca "javascript:" vindo de fora
    a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function porMes(p) { return p.fatura ? p.fatura.valor / (p.fatura.periodo === "mes" ? 1 : 12) : 0; }
  function quantia(f) {
    var n = String(f.valor).replace(/\B(?=(\d{3})+$)/g, " ");
    return f.moeda === "€" ? n + " €" : f.moeda + n;
  }
  function valor(p) {
    if (!p.fatura) return el("p", "rd-valor rd-valor--sem", "Com investidores");
    var v = el("p", "rd-valor", quantia(p.fatura));
    v.append(el("small", null, PERIODO[p.fatura.periodo]));
    return v;
  }

  // ---------- janela de um projeto ----------
  function abrir(p) {
    document.querySelector("[data-janela-titulo]").textContent = p.nome;
    var corpo = el("div");
    corpo.append(valor(p), el("p", "rd-janela__rotulo", "O que faz"), el("p", "rd-janela__vende", p.vende));
    var qj = quando(p);
    if (qj) corpo.append(el("p", "rd-janela__quando", qj.texto + ". O valor é o que o fundador disse nessa altura."));
    var hist = el("div", "rd-historia" + (p.primeira_venda ? "" : " rd-historia--sem"));
    if (p.primeira_venda) {
      hist.append(el("h3", null, "Como fez a primeira venda"), el("p", null, p.primeira_venda));
      if (p.prova_primeira_pt) hist.append(el("blockquote", null, "“" + p.prova_primeira_pt + "”"));
    } else {
      hist.append(el("h3", null, "Não contou como fez a primeira venda"));
    }
    corpo.append(hist);
    var caixa = el("div", "rd-destaque");
    if (p.clientes) {
      caixa.append(el("h3", null, "Como chegou aos clientes"), el("span", "rd-chip rd-chip--canal", CANAL[p.canal]), el("p", null, p.clientes));
      if (p.prova_pt) caixa.append(el("blockquote", null, "“" + p.prova_pt + "”"));
    }
    if (p.clientes) corpo.append(caixa);
    if (p.passos && p.passos.length) {
      var meus = el("div", "rd-meus"), ol = el("ol");
      p.passos.forEach(function (x) {
        var li = el("li");
        li.append(el("b", null, x.titulo), el("span", null, x.texto));
        ol.append(li);
      });
      meus.append(el("h3", null, "A tua primeira venda num negócio destes"), ol);
      corpo.append(meus);
    }
    var dl = el("dl");
    [["Quem paga", p.publico], ["Preço", p.preco], ["Porque resulta", p.resulta], ["O mais difícil", p.complica], ["Ideia para Portugal", p.portugal]]
      .forEach(function (x) { if (x[1]) dl.append(el("dt", null, x[0]), el("dd", null, x[1])); });
    if (p.citacao_pt) {
      var dd = el("dd");
      dd.append(el("blockquote", null, "“" + p.citacao_pt + "”"));
      dl.append(el("dt", null, "O que o fundador escreveu (traduzido)"), dd);
    }
    var pe = el("div", "rd-janela__pe");
    pe.append(ligacao(p.site, "Abrir o site", "botao botao--peq"), ligacao(p.fonte, p.tipo === "investimento" ? "Ver na Y Combinator" : "Ler o relato original", "nt-fonte"));
    corpo.append(caixaPergunta(p), dl, pe);
    document.querySelector("[data-janela-corpo]").replaceChildren(corpo);
    janela.showModal();
    janela.scrollTop = 0;
  }
  document.querySelector("[data-janela-fechar]").addEventListener("click", function () { janela.close(); });
  janela.addEventListener("click", function (e) { if (e.target === janela) janela.close(); });

  // ---------- radar ----------
  function mira() {
    var grupo = document.querySelector("[data-pontos]");
    var faixas = { facil: [36, 62], medio: [96, 124], dificil: [156, 184] };
    var visiveis = projetos.slice(0, 30);
    var maior = Math.max.apply(null, visiveis.map(porMes).concat(1));
    ["facil", "medio", "dificil"].forEach(function (nivel, k) {
      var deste = visiveis.filter(function (p) { return p.dificuldade === nivel; });
      deste.forEach(function (p, i) {
        var a = (i / deste.length) * Math.PI * 2 + k * 0.9 - Math.PI / 2;
        var r = faixas[nivel][i % 2];
        var x = Math.cos(a) * r, y = Math.sin(a) * r;
        var g = svg("g", { "class": "rd-alvo" + (p.canal ? " contou" : ""), tabindex: "0", role: "button", "aria-label": p.nome + (p.fatura ? ", " + quantia(p.fatura) + " " + PERIODO[p.fatura.periodo] : "") });
        g.append(
          svg("circle", { "class": "rd-toque", cx: x, cy: y, r: 17 }),
          svg("circle", { "class": "rd-bola", cx: x, cy: y, r: (5 + Math.sqrt(porMes(p) / maior) * 9).toFixed(1) })
        );
        var nome = svg("text", { "class": "rd-nome", x: x, y: y - 16 });
        nome.textContent = p.nome;
        g.append(nome);
        g.addEventListener("click", function () { abrir(p); });
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(p); } });
        grupo.append(g);
      });
    });
  }

  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  function quando(p) {
    if (!p.quando || p.tipo !== "proprio") return null;
    var d = new Date(p.quando * 1000), dias = (Date.now() - d) / 864e5;
    return { recente: dias < 120, texto: dias < 45 ? "Contou este mês" : "Contou em " + MESES[d.getMonth()] + " " + d.getFullYear() };
  }

  // ---------- Pergunta ao radar (IA) ----------
  var IA = "https://xywgqvwuhlgfuzeypbqd.supabase.co/functions/v1/radar-ia";
  var historico = [], conversaEl = document.querySelector("[data-ia-conversa]"), formIA = document.querySelector("[data-ia-form]");
  function textoIA(caixa, texto) {
    var porNome = {}, lista = null;
    projetos.forEach(function (p) { porNome[String(p.nome).toLowerCase()] = p; });
    texto.split(/\n+/).forEach(function (linha) {
      linha = linha.trim();
      if (!linha) return;
      var alvo;
      if (/^[-*•]\s+/.test(linha)) {
        if (!lista) { lista = el("ul"); caixa.append(lista); }
        alvo = el("li"); lista.append(alvo);
        linha = linha.replace(/^[-*•]\s+/, "");
      } else { lista = null; alvo = el("p"); caixa.append(alvo); }
      // Nomes de projetos viram botões, com ou sem [[ ]] (a IA nem sempre os marca).
      var nomes = projetos.map(function (p) { return String(p.nome); }).filter(function (n) { return n.length > 3; })
        .sort(function (x, y) { return y.length - x.length; })
        .map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
      var padrao = new RegExp("(\\[\\[[^\\]]{1,80}\\]\\]" + (nomes.length ? "|\\b(?:" + nomes.join("|") + ")\\b" : "") + ")", "i");
      linha.split(padrao).forEach(function (pedaco) {
        if (!pedaco) return;
        var m = /^\[\[(.+)\]\]$/.exec(pedaco), p = porNome[(m ? m[1] : pedaco).toLowerCase()];
        if (p) {
          var b = el("button", "rd-ia__proj", p.nome);
          b.type = "button";
          b.addEventListener("click", function () { abrir(p); });
          alvo.append(b);
        } else alvo.append(document.createTextNode((m ? m[1] : pedaco).replace(/\*\*/g, "")));
      });
    });
  }
  async function pedirIA(q, hist, projeto) {
    try {
      var r = await fetch(IA, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pergunta: q, conversa: hist.slice(-8), projeto: projeto }) });
      return await r.json();
    } catch (e) { return null; }
  }

  // Caixa "Pergunta sobre este negócio", dentro da janela de cada projeto (como o CTO nas notícias).
  function caixaPergunta(p) {
    var hist = [], box = el("section", "rd-perg"), fala = el("div", "rd-perg__fala"), sug = el("div", "rd-perg__sug");
    var f = el("form", "rd-perg__form"), campo = el("input"), b = el("button", "botao botao--peq", "Perguntar");
    box.append(el("h3", null, "Pergunta sobre este negócio"));
    ["Como fazia isto em Portugal?", "Como arranjo os primeiros clientes?", "Quanto devia cobrar?"].forEach(function (q) {
      var s = el("button", null, q);
      s.type = "button";
      s.addEventListener("click", function () { enviar(q); });
      sug.append(s);
    });
    campo.type = "text"; campo.maxLength = 500; campo.placeholder = "Ou escreve a tua pergunta…"; campo.setAttribute("aria-label", "Pergunta sobre " + p.nome);
    b.type = "submit";
    f.append(campo, b);
    box.append(sug, fala, f);
    async function enviar(q) {
      q = q.trim();
      if (!q || b.disabled) return;
      b.disabled = true;
      var eu = el("div", "rd-ia__msg rd-ia__msg--eu"); eu.append(el("p", null, q)); fala.append(eu);
      var espera = el("div", "rd-ia__msg rd-ia__msg--ia rd-ia__msg--espera"); espera.append(el("p", null, "A pensar neste negócio…")); fala.append(espera);
      espera.scrollIntoView({ block: "nearest" });
      var d = await pedirIA(q, hist, p.id);
      espera.remove();
      var res = el("div", "rd-ia__msg rd-ia__msg--ia");
      if (d && d.texto) { textoIA(res, d.texto); hist.push({ eu: true, texto: q }, { eu: false, texto: d.texto }); }
      else res.append(el("p", null, (d && d.erro) || "Não consegui responder agora. Tenta daqui a um bocado."));
      fala.append(res);
      res.scrollIntoView({ block: "nearest" });
      b.disabled = false;
    }
    f.addEventListener("submit", function (e) { e.preventDefault(); var q = campo.value; campo.value = ""; enviar(q); });
    return box;
  }

  function mensagem(eu, texto) {
    var d = el("div", "rd-ia__msg " + (eu ? "rd-ia__msg--eu" : "rd-ia__msg--ia"));
    if (eu) d.append(el("p", null, texto)); else textoIA(d, texto);
    conversaEl.append(d);
    conversaEl.scrollTop = conversaEl.scrollHeight;
    return d;
  }
  async function perguntar(q) {
    q = q.trim().slice(0, 500);
    if (!q || formIA.classList.contains("a-pensar")) return;
    formIA.classList.add("a-pensar");
    formIA.querySelector("button").disabled = true;
    mensagem(true, q);
    var espera = el("div", "rd-ia__msg rd-ia__msg--ia rd-ia__msg--espera");
    espera.append(el("p", null, "A ler os projetos…"));
    conversaEl.append(espera); conversaEl.scrollTop = conversaEl.scrollHeight;
    var d = await pedirIA(q, historico, null);
    espera.remove();
    if (d && d.texto) {
      mensagem(false, d.texto);
      historico.push({ eu: true, texto: q }, { eu: false, texto: d.texto });
    } else {
      mensagem(false, (d && d.erro) || "Não consegui responder agora. Tenta daqui a um bocado.");
    }
    formIA.classList.remove("a-pensar");
    formIA.querySelector("button").disabled = false;
  }
  formIA.addEventListener("submit", function (e) {
    e.preventDefault();
    var campo = formIA.pergunta, q = campo.value;
    campo.value = "";
    perguntar(q);
  });
  formIA.pergunta.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); formIA.requestSubmit(); }
  });
  document.querySelectorAll("[data-ia-sugestoes] button").forEach(function (b) {
    b.addEventListener("click", function () { perguntar(b.textContent); });
  });

  // ---------- receita da primeira venda ----------
  function receita(d) {
    if (!d.receita || !d.receita.length) return;
    var porId = {};
    projetos.forEach(function (p) { porId[p.id] = p; });
    var ol = document.querySelector("[data-receita]");
    d.receita.forEach(function (r) {
      var li = el("li"), quem = el("div", "rd-quem");
      r.ids.forEach(function (k) {
        var p = porId[k];
        if (!p) return;
        var b = el("button", null, p.nome);
        b.type = "button";
        b.addEventListener("click", function () { abrir(p); });
        quem.append(b);
      });
      li.append(el("h3", null, r.titulo), el("p", null, r.texto));
      if (quem.childNodes.length) li.append(quem);
      ol.append(li);
    });
    document.querySelector("[data-receita-bloco]").hidden = false;
  }

  // ---------- ideias ----------
  function ideias(d) {
    if (!d.ideias.length) return;
    var nomes = {};
    d.projetos.forEach(function (p) { nomes[p.id] = p.nome; });
    var caixa = document.querySelector("[data-ideias]");
    d.ideias.forEach(function (i) {
      var c = el("article", "rd-ideia"), passos = el("ul", "rd-passos");
      [["paga", "Quem paga", i.paga], ["clientes", "Primeiros clientes", i.clientes], ["passo", "Teste desta semana", i.passo]].forEach(function (x) {
        if (!x[2]) return;
        var li = el("li");
        li.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONE[x[0]] + "</svg>"; // ícones fixos, sem dados de fora
        li.append(el("b", null, x[1]), el("span", null, x[2]));
        passos.append(li);
      });
      var origem = i.ids.map(function (k) { return nomes[k]; }).filter(Boolean).join(", ");
      c.append(el("h3", null, i.titulo), el("p", null, i.ideia), passos);
      if (origem) c.append(el("p", "rd-origem", "Inspirada em " + origem));
      caixa.append(c);
    });
    document.querySelector("[data-semana]").hidden = false;
  }

  // ---------- canais ----------
  function canais() {
    var contas = {};
    projetos.forEach(function (p) { if (p.canal) (contas[p.canal] = contas[p.canal] || []).push(p.nome); });
    var ordem = Object.keys(contas).sort(function (a, b) { return contas[b].length - contas[a].length; });
    if (!ordem.length) return;
    var total = ordem.reduce(function (s, k) { return s + contas[k].length; }, 0);
    var maior = contas[ordem[0]].length;
    document.querySelector("[data-canais-nota]").textContent = total + " dos " + projetos.length + " fundadores contaram de onde vêm os clientes. Toque numa linha para ver esses projetos.";
    var ul = document.querySelector("[data-canais]");
    ordem.forEach(function (k) {
      var b = el("button");
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      var barra = el("span", "rd-barra"), i = el("i");
      i.style.width = Math.max(8, (contas[k].length / maior) * 100) * 0.6 + "%";
      barra.append(i, el("small", null, contas[k].length + " · " + contas[k].join(", ")));
      b.append(el("b", null, CANAL[k]), barra);
      b.addEventListener("click", function () {
        canal = canal === k ? "" : k;
        ul.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b && canal === k)); });
        todos = true;
        desenhar();
        document.getElementById("radar").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
      var li = el("li");
      li.append(b);
      ul.append(li);
    });
    document.querySelector("[data-canais-bloco]").hidden = false;
  }

  // ---------- lista ----------
  function cartao(p) {
    var b = el("button", "rd-cartao");
    b.type = "button";
    var chips = el("span", "rd-chips");
    var q = quando(p);
    if (q) chips.append(el("span", "rd-chip" + (q.recente ? " rd-chip--novo" : ""), q.texto));
    if (p.primeira_venda) chips.append(el("span", "rd-chip rd-chip--canal", "Contou a 1.ª venda"));
    else if (p.canal) chips.append(el("span", "rd-chip rd-chip--canal", CANAL[p.canal]));
    chips.append(el("span", "rd-chip", NIVEL[p.dificuldade]));
    b.append(valor(p), el("h3", null, p.nome), el("p", null, p.vende), chips);
    b.addEventListener("click", function () { abrir(p); });
    return b;
  }
  function desenhar() {
    var v = projetos.filter(function (p) {
      if (canal && p.canal !== canal) return false;
      if (filtro === "tudo") return true;
      if (filtro === "venda") return !!p.primeira_venda;
      if (filtro === "recente") { var q = quando(p); return !!(q && q.recente); }
      return filtro === "investimento" ? p.tipo === "investimento" : p.dificuldade === filtro && p.tipo !== "investimento";
    });
    var mostrar = todos ? v : v.slice(0, 9);
    lista.replaceChildren.apply(lista, mostrar.length ? mostrar.map(cartao) : [el("p", "nt-aviso", "Ainda não há projetos aqui.")]);
    maisBtn.hidden = mostrar.length === v.length;
    maisBtn.textContent = "Ver todos (" + v.length + ")";
  }
  maisBtn.addEventListener("click", function () { todos = true; desenhar(); });
  document.querySelector("[data-filtros]").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    this.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    filtro = b.dataset.filtro;
    desenhar();
  });

  fetch(DADOS).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    projetos = d.projetos.slice().sort(function (a, b) { return porMes(b) - porMes(a); });
    if (projetos.some(function (p) { return p.tipo === "investimento"; })) document.querySelector('[data-filtro="investimento"]').hidden = false;
    mira();
    receita(d);
    ideias(d);
    canais();
    desenhar();
    document.querySelector("[data-estado]").textContent = projetos.length + " projetos · atualizado a " + new Date(d.atualizado * 1000).toLocaleDateString("pt-PT", { day: "numeric", month: "long" });
  }).catch(function () {
    document.querySelector("[data-estado]").textContent = "";
    lista.replaceChildren(el("p", "nt-aviso", "Não foi possível carregar o radar. Verifique a ligação e atualize a página."));
  }).finally(function () { lista.setAttribute("aria-busy", "false"); });
})();
