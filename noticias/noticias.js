// Notícias de tecnologia em tempo real, direto do browser (sem servidor nem chaves).
// Fonte principal: API de pesquisa do Hacker News (Algolia). Reserva: API oficial (Firebase).
(function () {
  "use strict";
  var ALGOLIA = "https://hn.algolia.com/api/v1/search";
  var FIREBASE = "https://hacker-news.firebaseio.com/v0";
  var INTERVALO = 5 * 60 * 1000;
  var JANELA_H = 48;
  var TOP = 30;

  var TEMAS = {
    ia: /\b(a\.?i\.?|llms?|gpt[-\w.]*|chatgpt|openai|anthropic|claude|gemini|llama|mistral|deepseek|qwen|copilot|agents?|agentic|neural|machine.learning|deep.learning|diffusion|transformers?|inference|language models?|artificial intelligence)\b/i,
    web: /\b(web|browsers?|chrome|chromium|firefox|safari|html|css|javascript|typescript|react|vue|svelte|next\.?js|node(\.js)?|wasm|webassembly|http\/?[23]?|dns|websites?|frontend|internet|domains?|cloudflare|wordpress|url|seo)\b/i,
    software: /\b(software|open.source|linux|windows|macos|android|ios|kernel|compilers?|programming|code|coding|developers?|rust|python|golang|zig|c\+\+|java|git|github|databases?|postgres(ql)?|sqlite|sql|apis?|frameworks?|librar(y|ies)|release[ds]?|bugs?|vulnerabilit(y|ies)|security|docker|kubernetes|editors?|terminal|apps?)\b/i,
    negocios: /\b(startups?|business(es)?|compan(y|ies)|revenue|profits?|pricing|prices?|saas|subscriptions?|customers?|market(s|ing)?|e-?commerce|shop(ify|ping)?|store|ads?|advertising|acqui(res?|red|sitions?)|funding|raises?|ipo|valuation|layoffs?|antitrust|lawsuit|founders?|payments?|stripe|paypal|billion|million|ftc|eu)\b|\$\d/i
  };

  var lista = document.getElementById("lista");
  var estado = document.querySelector("[data-estado]");
  var noticias = [];
  var atualizadoEm = 0;
  var aCarregar = false;
  var tema = "tudo";
  var ordem = "alta";

  function pedir(url) {
    var c = new AbortController();
    var t = setTimeout(function () { c.abort(); }, 9000);
    return fetch(url, { signal: c.signal, cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).finally(function () { clearTimeout(t); });
  }

  function deAlgolia() {
    var desde = Math.floor(Date.now() / 1000) - JANELA_H * 3600;
    return Promise.all([
      pedir(ALGOLIA + "?tags=story&hitsPerPage=200&numericFilters=" + encodeURIComponent("created_at_i>" + desde + ",points>20")),
      pedir(ALGOLIA + "?tags=front_page&hitsPerPage=60")
    ]).then(function (respostas) {
      return respostas[0].hits.concat(respostas[1].hits).map(function (h) {
        return { id: h.objectID, titulo: h.title, url: h.url, pontos: h.points || 0, comentarios: h.num_comments || 0, quando: h.created_at_i };
      });
    });
  }

  function deFirebase() {
    return pedir(FIREBASE + "/topstories.json").then(function (ids) {
      return Promise.all(ids.slice(0, 80).map(function (id) {
        return pedir(FIREBASE + "/item/" + id + ".json").catch(function () { return null; });
      }));
    }).then(function (itens) {
      return itens.filter(function (i) { return i && i.type === "story" && !i.dead && !i.deleted; }).map(function (i) {
        return { id: String(i.id), titulo: i.title, url: i.url, pontos: i.score || 0, comentarios: i.descendants || 0, quando: i.time };
      });
    });
  }

  function preparar(brutas) {
    var agora = Date.now() / 1000;
    var vistas = {};
    return brutas.filter(function (n) {
      if (!n.titulo || vistas[n.id] || agora - n.quando > JANELA_H * 3600) return false;
      return (vistas[n.id] = true);
    }).map(function (n) {
      var horas = Math.max(0, (agora - n.quando) / 3600);
      n.discussao = "https://news.ycombinator.com/item?id=" + encodeURIComponent(n.id);
      var fonte = null;
      try { var u = new URL(n.url); if (/^https?:$/.test(u.protocol)) fonte = u; } catch (e) { /* sem ligação externa */ }
      n.url = fonte ? fonte.href : n.discussao;
      n.fonte = fonte ? fonte.hostname.replace(/^www\./, "") : "Hacker News";
      n.relevancia = (n.pontos + n.comentarios * 0.5) / Math.pow(horas + 4, 0.9);
      return n;
    });
  }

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

  function desenhar() {
    if (!noticias.length) return;
    var filtradas = noticias.filter(function (n) {
      return tema === "tudo" || TEMAS[tema].test(n.titulo);
    }).sort(function (a, b) {
      if (ordem === "pontos") return b.pontos - a.pontos;
      if (ordem === "recentes") return b.quando - a.quando;
      return b.relevancia - a.relevancia;
    }).slice(0, TOP);

    if (!filtradas.length) return mensagem("Sem notícias deste tema nas últimas 48 horas.");

    var maximo = Math.max.apply(null, noticias.map(function (n) { return n.relevancia; })) || 1;
    lista.replaceChildren.apply(lista, filtradas.map(function (n, i) {
      var destaque = ordem === "alta" && i < 3;
      var li = el("li", destaque ? "destaque" : null);
      var corpo = el("div");
      var titulo = el("h2");
      titulo.append(ligacao(n.url, n.titulo));
      var meta = el("p", "nt-meta");
      if (destaque) meta.append(el("span", "nt-selo", "Em destaque"));
      meta.append(el("span", null, n.fonte), el("span", null, haQuanto(n.quando)), el("span", null, n.pontos + " pontos"));
      meta.append(ligacao(n.discussao, n.comentarios + (n.comentarios === 1 ? " comentário" : " comentários")));
      var percent = Math.max(6, Math.round(Math.sqrt(n.relevancia / maximo) * 100));
      var calor = el("span", "nt-calor");
      calor.title = "Relevância " + percent + " em 100";
      calor.setAttribute("role", "img");
      calor.setAttribute("aria-label", calor.title);
      var barra = el("i"); barra.style.width = percent + "%";
      calor.append(barra);
      meta.append(calor);
      corpo.append(titulo, meta);
      li.append(el("span", "nt-n", String(i + 1)), corpo);
      return li;
    }));
  }

  function mostrarEstado(falhou) {
    if (!atualizadoEm) { estado.textContent = falhou ? "Sem ligação à fonte." : "A carregar as notícias…"; return; }
    var quando = "Atualizado " + haQuanto(atualizadoEm / 1000);
    estado.textContent = falhou ? "Não foi possível atualizar. " + quando + "." : quando + ".";
  }

  function carregar() {
    if (aCarregar) return;
    aCarregar = true;
    lista.setAttribute("aria-busy", "true");
    if (atualizadoEm) estado.textContent = "A atualizar…";
    else mostrarEstado(false);
    deAlgolia().then(preparar).then(function (r) {
      if (!r.length) throw new Error("sem resultados");
      return r;
    }).catch(function () {
      return deFirebase().then(preparar);
    }).then(function (r) {
      if (!r.length) throw new Error("sem resultados");
      noticias = r;
      atualizadoEm = Date.now();
      desenhar();
      mostrarEstado(false);
    }).catch(function () {
      mostrarEstado(true);
      if (!noticias.length) mensagem("Não conseguimos carregar as notícias. Verifique a sua ligação.", true);
    }).finally(function () {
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
    if (Date.now() - atualizadoEm >= INTERVALO) carregar();
    else if (!aCarregar) mostrarEstado(false);
  }
  setInterval(verificar, 30 * 1000);
  document.addEventListener("visibilitychange", verificar);
  carregar();
})();
