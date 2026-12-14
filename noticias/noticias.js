// Notícias de tecnologia em português. O ficheiro é gerado de 30 em 30 minutos por scripts/noticias.py
// (GitHub Actions) e guardado no ramo "noticias-dados".
(function () {
  "use strict";
  var DADOS = "https://raw.githubusercontent.com/rubens-vinhos/oddwork-site/noticias-dados/noticias.json";
  var INTERVALO = 10 * 60 * 1000;
  // Projeto Supabase próprio das notícias (theodd-news), separado do resto do site.
  var CTO = "https://xywgqvwuhlgfuzeypbqd.supabase.co/functions/v1/babuino";
  var ctoLigado = false; // o botão só aparece quando a função responder

  var TEMAS = { ia: "IA", web: "Web", software: "Software", negocios: "Negócios digitais" };
  var abertura = document.querySelector("[data-abertura]");
  var segundas = document.querySelector("[data-segundas]");
  var lista = document.getElementById("lista");
  var estado = document.querySelector("[data-estado]");
  var noticias = [];
  var atualizadoEm = 0; // quando o resumo foi gerado
  var pedidoEm = 0;     // quando o fomos buscar
  var aCarregar = false;
  var tema = "tudo";
  var ordem = "alta";

  function haQuanto(segundos) {
    var min = Math.max(0, Math.round((Date.now() / 1000 - segundos) / 60));
    if (min < 1) return "agora mesmo";
    if (min < 60) return "há " + min + " min";
    var h = Math.round(min / 60);
    if (h < 24) return "há " + h + " h";
    var d = Math.round(h / 24);
    return "há " + d + (d === 1 ? " dia" : " dias");
  }

  function el(nome, classe, texto) {
    var e = document.createElement(nome);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function ligacao(href, texto) {
    var a = el("a", null, texto);
    a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }

  function mensagem(texto, comBotao) {
    var p = el("p", "nt-aviso", texto);
    if (comBotao) {
      var b = el("button", "botao botao--peq", "Tentar outra vez");
      b.type = "button";
      b.addEventListener("click", carregar);
      p.append(el("br"), b);
    }
    abertura.replaceChildren();
    segundas.replaceChildren();
    lista.replaceChildren(p);
  }

  function conversa(n) {
    var caixa = el("div", "nt-cto");
    var sugestoes = el("div", "nt-cto__sugestoes");
    var respostas = el("div");
    respostas.setAttribute("aria-live", "polite");
    var form = el("form");
    var campo = el("input");
    campo.type = "text"; campo.maxLength = 300; campo.placeholder = "Escreva a sua pergunta";
    campo.setAttribute("aria-label", "A sua pergunta ao CTO");
    var enviar = el("button", "botao botao--peq", "Perguntar");
    enviar.type = "submit";

    function perguntar(pergunta) {
      if (!pergunta || enviar.disabled) return;
      enviar.disabled = true;
      var r = el("p", "nt-cto__r", "A preparar a resposta…");
      respostas.append(el("p", "nt-cto__q", pergunta), r);
      fetch(CTO, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: n.fontes[0].url, pergunta: pergunta }) })
        .then(function (x) { return x.json(); })
        .then(function (d) { r.textContent = (d.texto || d.erro || "Não foi possível responder. Tente outra vez.").replace(/\*+/g, ""); })
        .catch(function () { r.textContent = "Não foi possível responder. Verifique a ligação e tente outra vez."; })
        .finally(function () { enviar.disabled = false; });
    }

    ["Explique em palavras simples", "O que muda para o meu negócio?"].forEach(function (t) {
      var b = el("button", null, t);
      b.type = "button";
      b.addEventListener("click", function () { perguntar(t); });
      sugestoes.append(b);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (enviar.disabled) return;
      perguntar(campo.value.trim());
      campo.value = "";
    });
    form.append(campo, enviar);
    caixa.append(sugestoes, respostas, form, el("p", "nt-cto__aviso", "O CTO é um assistente de inteligência artificial (Google) e pode errar. Não escreva dados pessoais."));
    return caixa;
  }

  function botaoCto(n, artigo) {
    var b = el("button", "nt-perguntar", "Pergunte ao CTO");
    b.type = "button";
    b.setAttribute("aria-expanded", "false");
    var caixa = null;
    b.addEventListener("click", function () {
      if (!caixa) { caixa = conversa(n); artigo.append(caixa); }
      else caixa.hidden = !caixa.hidden;
      b.setAttribute("aria-expanded", String(!caixa.hidden));
    });
    return b;
  }

  function artigo(n, classe) {
    var a = el("article", classe);
    var etiqueta = el("p", "nt-etiqueta");
    etiqueta.append(el("b", null, TEMAS[n.tema] || "Software"), el("span", null, haQuanto(n.quando)));
    var texto = el("div", "nt-texto");
    var titulo = el("h2");
    titulo.append(ligacao(n.fontes[0].url, n.titulo));
    texto.append(titulo, el("p", "nt-resumo", n.resumo));
    var pe = el("div", "nt-pe");
    var fontes = el("p", "nt-fontes", n.fontes.length > 1 ? "Fontes: " : "Fonte: ");
    n.fontes.filter(function (f) { return /^https?:\/\//.test(f.url); }).forEach(function (f, i) {
      if (i) fontes.append(", ");
      fontes.append(ligacao(f.url, f.nome));
    });
    if (ctoLigado) pe.append(botaoCto(n, a));
    pe.append(fontes);
    a.append(etiqueta, texto, pe);
    return a;
  }

  function desenhar() {
    if (!noticias.length) return;
    var filtradas = noticias.filter(function (n) { return tema === "tudo" || n.tema === tema; });
    if (ordem === "recentes") filtradas.sort(function (a, b) { return b.quando - a.quando; });
    if (!filtradas.length) return mensagem("Sem notícias deste tema nas últimas 48 horas.");

    // Uma abertura, duas de segunda linha (se sobrar lista) e o resto.
    var duas = filtradas.length > 3 ? 3 : 1;
    abertura.replaceChildren(artigo(filtradas[0], "nt-art nt-art--abertura"));
    segundas.replaceChildren.apply(segundas, filtradas.slice(1, duas).map(function (n) { return artigo(n, "nt-art nt-art--segunda"); }));
    lista.replaceChildren.apply(lista, filtradas.slice(duas).map(function (n) { return artigo(n, "nt-art nt-art--linha"); }));
  }

  function mostrarEstado(falhou) {
    if (!atualizadoEm) { estado.textContent = falhou ? "Sem notícias de momento." : "A carregar as notícias…"; return; }
    var quando = "Atualizado " + haQuanto(atualizadoEm);
    estado.textContent = falhou ? "Não foi possível atualizar. " + quando + "." : quando + ".";
  }

  function carregar() {
    if (aCarregar) return;
    aCarregar = true;
    pedidoEm = Date.now();
    lista.setAttribute("aria-busy", "true");
    if (atualizadoEm) estado.textContent = "A atualizar…";
    else mostrarEstado(false);
    var corte = new AbortController();
    var limite = setTimeout(function () { corte.abort(); }, 9000);
    fetch(DADOS, { signal: corte.signal, cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (dados) {
      var validas = dados.noticias.filter(function (n) {
        return n.titulo && n.fontes && n.fontes.length && /^https?:\/\//.test(n.fontes[0].url);
      });
      if (!validas.length) throw new Error("vazio");
      // só redesenha quando há resumo novo, para não apagar uma conversa aberta
      if (dados.atualizado !== atualizadoEm) {
        noticias = validas;
        atualizadoEm = dados.atualizado;
        desenhar();
      }
      mostrarEstado(false);
    }).catch(function () {
      mostrarEstado(true);
      if (!noticias.length) mensagem("Não conseguimos carregar as notícias. Verifique a sua ligação.", true);
    }).finally(function () {
      clearTimeout(limite);
      aCarregar = false;
      lista.setAttribute("aria-busy", "false");
    });
  }

  function escolher(seletor, chave, aplicar) {
    var grupo = document.querySelector(seletor);
    grupo.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      grupo.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      aplicar(b.dataset[chave]);
      desenhar();
    });
  }
  escolher("[data-temas]", "tema", function (v) { tema = v; });
  escolher("[data-ordens]", "ordem", function (v) { ordem = v; });
  document.querySelector("[data-atualizar]").addEventListener("click", carregar);

  // Atualiza sozinho; em segundo plano espera até a página voltar a estar visível.
  function verificar() {
    if (document.hidden) return;
    if (Date.now() - pedidoEm >= INTERVALO) carregar();
    else if (!aCarregar) mostrarEstado(false);
  }
  document.querySelector("[data-hoje]").textContent =
    new Intl.DateTimeFormat("pt-PT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).replace(/^./, function (c) { return c.toUpperCase(); }) + ".";

  setInterval(verificar, 30 * 1000);
  document.addEventListener("visibilitychange", verificar);
  carregar();
  fetch(CTO).then(function (r) { return r.json(); }).then(function (d) {
    if (d.ok) { ctoLigado = true; desenhar(); }
  }).catch(function () { /* função ainda não publicada */ });
})();
