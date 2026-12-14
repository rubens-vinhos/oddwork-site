// Radar de negócios. O ficheiro é gerado uma vez por dia por scripts/radar.py (GitHub Actions)
// e guardado no ramo "radar-dados".
(function () {
  "use strict";
  var DADOS = "https://raw.githubusercontent.com/rubens-vinhos/oddwork-site/radar-dados/radar.json";
  var NIVEL = { facil: "Fácil de fazer", medio: "Dificuldade média", dificil: "Difícil de fazer" };
  var PERIODO = { mes: "por mês", ano: "por ano", total: "no total" };
  var lista = document.getElementById("lista");
  var estado = document.querySelector("[data-estado]");
  var projetos = [];
  var filtro = "tudo";

  function el(nome, classe, texto) {
    var e = document.createElement(nome);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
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
    var n = String(f.valor).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
    return f.moeda === "€" ? n + "\u00a0€" : f.moeda + n;
  }

  function cartao(p) {
    var a = el("article", "nt-art"), caixa = el("div", "nt-texto");
    var etiqueta = el("p", "nt-etiqueta");
    var quando = new Date(p.quando * 1000).toLocaleDateString("pt-PT", { month: "short", year: "numeric" });
    etiqueta.append(el("b", null, NIVEL[p.dificuldade]), el("span", null, quando));
    var valor = p.fatura ? el("p", "rd-valor", quantia(p.fatura) + " ") : el("p", "rd-valor rd-valor--sem", "Receita não divulgada");
    if (p.fatura) valor.append(el("small", null, PERIODO[p.fatura.periodo]));
    var titulo = el("h3");
    titulo.append(ligacao(p.site, p.nome));

    var mais = el("details", "rd-mais-info"), dl = el("dl");
    mais.append(el("summary", null, "Ver como funciona"), dl);
    [["Quem paga", p.publico], ["Preço", p.preco], ["Porque resulta", p.resulta], ["O mais difícil", p.complica], ["Ideia para Portugal", p.portugal]]
      .forEach(function (x) { if (x[1]) dl.append(el("dt", null, x[0]), el("dd", null, x[1])); });
    if (p.fatura) {
      var dd = el("dd");
      dd.append(el("blockquote", null, "“" + p.fatura.citacao + "”"));
      dl.append(el("dt", null, "O que o fundador escreveu"), dd);
    }
    mais.append(ligacao(p.fonte, p.tipo === "investimento" ? "Ver na Y Combinator" : "Ler o relato original", "nt-fonte"));
    caixa.append(etiqueta, valor, titulo, el("p", "nt-resumo", p.vende), mais);
    a.append(caixa);
    return a;
  }

  function desenhar() {
    var v = projetos.filter(function (p) {
      if (filtro === "tudo") return true;
      return filtro === "investimento" ? p.tipo === "investimento" : p.dificuldade === filtro && p.tipo !== "investimento";
    });
    lista.replaceChildren.apply(lista, v.length ? v.map(cartao) : [el("p", "nt-aviso", "Ainda não há projetos aqui.")]);
  }

  function semana(d) {
    var nomes = {};
    d.projetos.forEach(function (p) { nomes[p.id] = p.nome; });
    var origem = function (x) { return x.ids.map(function (i) { return nomes[i]; }).filter(Boolean).join(", "); };
    if (!d.ideias.length) return;
    document.querySelector("[data-ideias]").append.apply(document.querySelector("[data-ideias]"), d.ideias.map(function (i) {
      var e = el("article", "rd-ideia"), passo = el("p", "rd-passo");
      passo.append(el("b", null, "Como testar esta semana"), i.passo);
      e.append(el("h3", null, i.titulo), el("p", null, i.ideia), passo, el("p", "rd-origem", "Inspirada em " + origem(i)));
      return e;
    }));
    var t = document.querySelector("[data-tendencias]");
    if (d.tendencias.length) {
      t.append(el("h3", null, "O que se repete"));
      d.tendencias.forEach(function (x) { t.append(el("p", null, x.texto + " (" + origem(x) + ")")); });
    } else t.remove();
    document.querySelector("[data-semana]").hidden = false;
  }

  document.querySelector("[data-filtros]").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    this.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    filtro = b.dataset.filtro;
    desenhar();
  });

  fetch(DADOS).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    projetos = d.projetos.slice().sort(function (a, b) { return porMes(b) - porMes(a); });
    semana(d);
    desenhar();
    estado.textContent = projetos.length + " projetos, atualizado a " + new Date(d.atualizado * 1000).toLocaleDateString("pt-PT", { day: "numeric", month: "long" });
  }).catch(function () {
    estado.textContent = "";
    lista.replaceChildren(el("p", "nt-aviso", "Não foi possível carregar o radar. Verifique a ligação e atualize a página."));
  }).finally(function () { lista.setAttribute("aria-busy", "false"); });
})();
