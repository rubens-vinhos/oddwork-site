// Notícias de tecnologia em português. O ficheiro é gerado de 30 em 30 minutos por scripts/noticias.py
// (GitHub Actions) e guardado no ramo "noticias-dados".
(function () {
  "use strict";
  var DADOS = "https://raw.githubusercontent.com/rubens-vinhos/oddwork-site/noticias-dados/noticias.json";
  var INTERVALO = 10 * 60 * 1000;
  // Projeto Supabase próprio das notícias (theodd-news), separado do resto do site.
  var BABUINO = "https://xywgqvwuhlgfuzeypbqd.supabase.co/functions/v1/babuino";
  var babuinoLigado = false; // o botão só aparece quando a função responder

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
    var li = el("li", "nt-aviso", texto);
    if (comBotao) {
      var b = el("button", "botao botao--peq", "Tentar outra vez");
      b.type = "button";
      b.addEventListener("click", carregar);
      li.append(el("br"), b);
    }
    lista.replaceChildren(li);
  }

  function conversa(n) {
    var caixa = el("div", "nt-chat");
    var sugestoes = el("div", "nt-chat__sugestoes");
    var respostas = el("div");
    respostas.setAttribute("aria-live", "polite");
    var form = el("form");
    var campo = el("input");
    campo.type = "text"; campo.maxLength = 300; campo.placeholder = "O que não percebeu?";
    campo.setAttribute("aria-label", "A sua pergunta ao babuíno");
    var enviar = el("button", "botao botao--peq", "Perguntar");
    enviar.type = "submit";

    function perguntar(pergunta) {
      if (!pergunta || enviar.disabled) return;
      enviar.disabled = true;
      var r = el("p", "nt-chat__r", "O babuíno está a pensar…");
      respostas.append(el("p", "nt-chat__q", pergunta), r);
      fetch(BABUINO, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: n.fontes[0].url, pergunta: pergunta }) })
        .then(function (x) { return x.json(); })
        .then(function (d) { r.textContent = (d.texto || d.erro || "Não consegui responder.").replace(/\*+/g, ""); })
        .catch(function () { r.textContent = "Não consegui falar com o babuíno. Tente outra vez."; })
        .finally(function () { enviar.disabled = false; });
    }

    ["Explica em palavras simples", "O que muda para o meu negócio?"].forEach(function (t) {
      var b = el("button", null, t);
      b.type = "button";
      b.addEventListener("click", function () { perguntar(t); });
      sugestoes.append(b);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      perguntar(campo.value.trim());
      campo.value = "";
    });
    form.append(campo, enviar);
    caixa.append(sugestoes, respostas, form, el("p", "nt-chat__aviso", "Respostas feitas por IA (Google), podem ter erros. Não escreva dados pessoais."));
    return caixa;
  }

  function botaoBabuino(n) {
    var b = el("button", "nt-perguntar", "Pergunte ao babuíno");
    b.type = "button";
    b.setAttribute("aria-expanded", "false");
    var caixa = null;
    b.addEventListener("click", function () {
      if (!caixa) { caixa = conversa(n); b.after(caixa); }
      else caixa.hidden = !caixa.hidden;
      b.setAttribute("aria-expanded", String(!caixa.hidden));
    });
    return b;
  }

  function desenhar() {
    if (!noticias.length) return;
    var filtradas = noticias.filter(function (n) { return tema === "tudo" || n.tema === tema; });
    if (ordem === "recentes") filtradas.sort(function (a, b) { return b.quando - a.quando; });
    if (!filtradas.length) return mensagem("Sem notícias deste tema nas últimas 48 horas.");

    lista.replaceChildren.apply(lista, filtradas.map(function (n, i) {
      var destaque = ordem === "alta" && i < 3;
      var li = el("li", destaque ? "destaque" : null);
      var corpo = el("div");
      var titulo = el("h2");
      titulo.append(ligacao(n.fontes[0].url, n.titulo));
      var meta = el("p", "nt-meta");
      if (destaque) meta.append(el("span", "nt-selo", "Em destaque"));
      meta.append(el("span", null, haQuanto(n.quando)));
      n.fontes.forEach(function (f) {
        if (/^https?:\/\//.test(f.url)) meta.append(ligacao(f.url, f.nome));
      });
      corpo.append(titulo, el("p", "nt-resumo", n.resumo), meta);
      if (babuinoLigado) corpo.append(botaoBabuino(n));
      li.append(el("span", "nt-n", String(i + 1)), corpo);
      return li;
    }));
  }

  function mostrarEstado(falhou) {
    if (!atualizadoEm) { estado.textContent = falhou ? "Sem notícias de momento." : "A carregar as notícias…"; return; }
    var quando = "Resumo atualizado " + haQuanto(atualizadoEm);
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
  setInterval(verificar, 30 * 1000);
  document.addEventListener("visibilitychange", verificar);
  carregar();
  fetch(BABUINO).then(function (r) { return r.json(); }).then(function (d) {
    if (d.ok) { babuinoLigado = true; desenhar(); }
  }).catch(function () { /* função ainda não publicada */ });
})();
