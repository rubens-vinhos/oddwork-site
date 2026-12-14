// Notícias de tecnologia em português. O ficheiro é gerado de 30 em 30 minutos por scripts/noticias.py
// (GitHub Actions) e guardado no ramo "noticias-dados".
(function () {
  "use strict";
  var DADOS = "https://raw.githubusercontent.com/rubens-vinhos/oddwork-site/noticias-dados/noticias.json";
  var INTERVALO = 10 * 60 * 1000;
  // Projeto Supabase próprio das notícias (theodd-news), separado do resto do site.
  var CTO = "https://xywgqvwuhlgfuzeypbqd.supabase.co/functions/v1/babuino";

  var TEMAS = { ia: "IA", web: "Web", software: "Software", negocios: "Negócios digitais" };
  var abertura = document.querySelector("[data-abertura]");
  var janela = document.querySelector("[data-cto]");
  var conversas = new Map(); // uma por notícia, para não se perder ao fechar
  var lista = document.getElementById("lista");
  var estado = document.querySelector("[data-estado]");
  var noticias = [];
  var atualizadoEm = 0; // quando o resumo foi gerado
  var pedidoEm = 0;     // quando o fomos buscar
  var aCarregar = false;
  var tema = "tudo";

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
    lista.replaceChildren(p);
  }

  // A IA por vezes está sobrecarregada (503): insiste antes de mostrar o erro.
  function pedirCto(corpo, tentativas) {
    return fetch(CTO, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) }).then(function (x) {
      if (x.status !== 503 || tentativas <= 1) return x.json();
      return new Promise(function (ok) { setTimeout(ok, 2500); }).then(function () { return pedirCto(corpo, tentativas - 1); });
    });
  }

  function conversa(n) {
    var caixa = el("div");
    caixa.append(el("h3", null, n.titulo), el("p", "nt-cto__resumo", n.resumo));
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
      pedirCto({ url: n.fontes[0].url, pergunta: pergunta }, 3)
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
    caixa.append(sugestoes, respostas, form, el("p", "nt-cto__aviso", "O CTO é inteligência artificial (Google) e pode errar. Não escreva dados pessoais."));
    return caixa;
  }

  function abrirCto(n) {
    var chave = n.fontes[0].url;
    if (!conversas.has(chave)) conversas.set(chave, conversa(n));
    document.querySelector("[data-cto-conversa]").replaceChildren(conversas.get(chave));
    janela.showModal();
  }

  function primeiraFrase(t) {
    var m = /^.{25,}?[.!?](?=\s+[A-ZÀ-Ú]|$)/.exec(t);
    return m ? m[0] : t;
  }

  function artigo(n, principal) {
    var a = el("article", principal ? "nt-art nt-art--principal" : "nt-art");
    var texto = el("div", "nt-texto");
    var titulo = el(principal ? "h2" : "h3");
    titulo.append(ligacao(n.fontes[0].url, n.titulo));
    var pe = el("div", "nt-pe");
    var cto = el("button", principal ? "botao nt-perguntar" : "nt-perguntar", "Pergunte ao CTO");
    cto.type = "button";
    cto.addEventListener("click", function () { abrirCto(n); });
    var fonte = ligacao(n.fontes[0].url, "Ler em " + n.fontes[0].nome);
    fonte.className = "nt-fonte";
    pe.append(cto, fonte);
    var etiqueta = el("p", "nt-etiqueta");
    etiqueta.append(el("b", null, TEMAS[n.tema] || "Software"), el("span", null, haQuanto(n.quando)));
    texto.append(etiqueta, titulo, el("p", "nt-resumo", principal ? n.resumo : primeiraFrase(n.resumo)), pe);
    a.append(texto);
    if (principal) a.insertAdjacentHTML("beforeend", '<svg class="nt-simbolo" viewBox="-420 -420 840 840" fill="currentColor" aria-hidden="true"><use href="#simbolo"/></svg>');
    return a;
  }

  function desenhar() {
    if (!noticias.length) return;
    var filtradas = noticias.filter(function (n) { return tema === "tudo" || n.tema === tema; });
    if (!filtradas.length) return mensagem("Sem notícias deste tema nas últimas 48 horas.");
    abertura.replaceChildren(artigo(filtradas[0], true));
    var resto = filtradas.slice(1).map(function (n) { return artigo(n, false); });
    lista.replaceChildren.apply(lista, resto.length ? resto : [el("p", "nt-aviso", "Por agora é a única notícia deste tema.")]);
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
  document.querySelector("[data-atualizar]").addEventListener("click", carregar);

  // Atualiza sozinho; em segundo plano espera até a página voltar a estar visível.
  function verificar() {
    if (document.hidden) return;
    if (Date.now() - pedidoEm >= INTERVALO) carregar();
    else if (!aCarregar) mostrarEstado(false);
  }
  document.querySelector("[data-cto-fechar]").addEventListener("click", function () { janela.close(); });
  janela.addEventListener("click", function (e) { if (e.target === janela) janela.close(); });

  setInterval(verificar, 30 * 1000);
  document.addEventListener("visibilitychange", verificar);
  carregar();
  fetch(CTO).then(function (r) { return r.json(); }).then(function (d) {
    if (d.ok) document.body.classList.add("cto-ligado"); // só então aparecem os botões
  }).catch(function () { /* função ainda não publicada */ });
})();
