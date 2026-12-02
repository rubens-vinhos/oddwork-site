// Landing page /diagnostico: formulário em 2 passos, origem do anúncio, WhatsApp e eventos.
// Passo 1 grava logo o pedido (nome, WhatsApp, tipo). Passo 2 completa-o (função completar_pedido).
// No computador de teste (localhost) guarda no browser, a não ser que o endereço tenha ?real=1.
(function () {
  "use strict";
  var CFG = window.ODDWORK || {};
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var TESTE = LOCAL && !new URLSearchParams(location.search).has("real");
  var URL_PEDIDOS = CFG.supabaseUrl ? CFG.supabaseUrl + "/rest/v1/pedidos" : "";
  var URL_COMPLETAR = CFG.supabaseUrl ? CFG.supabaseUrl + "/rest/v1/rpc/completar_pedido" : "";
  var OBRIGADO = "/diagnostico/obrigado/";
  var CH_LEAD = "oddwork-lp-lead";
  var CH_ORIGEM = "oddwork-lp-origem";
  var semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ss(k, v) {
    try {
      if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || "null");
      sessionStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  function marcar(nome, dados) { if (window.oddworkMarcar) window.oddworkMarcar(nome, dados || {}); }
  function novoId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  var variante = document.documentElement.dataset.v || "a";

  // ---------- Origem do anúncio (guardada na sessão, primeiro toque) ----------
  (function () {
    var q = new URLSearchParams(location.search);
    var o = {
      utm_source: q.get("utm_source"), utm_medium: q.get("utm_medium"),
      utm_campaign: q.get("utm_campaign"), utm_content: q.get("utm_content"),
      clid: q.get("fbclid") ? "fb:" + q.get("fbclid") : q.get("gclid") ? "g:" + q.get("gclid") : null,
    };
    var tem = Object.keys(o).some(function (k) { return o[k]; });
    if (tem || !ss(CH_ORIGEM)) ss(CH_ORIGEM, o);
  })();
  function origem() { return ss(CH_ORIGEM) || {}; }

  // ---------- WhatsApp ----------
  var TEXTO_WHATS = "Olá, vim do site e quero o diagnóstico grátis";
  document.querySelectorAll("[data-whats]").forEach(function (a) {
    if (!CFG.whatsapp) { a.hidden = true; return; }
    a.href = "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent(TEXTO_WHATS);
    a.target = "_blank"; a.rel = "noopener";
    a.addEventListener("click", function () { marcar("Contact", { onde: a.dataset.rastrear || "" }); });
  });

  // ---------- Formulários (o mesmo modelo no topo e no fim) ----------
  var tpl = document.getElementById("tpl-form");
  var caixas = [];
  document.querySelectorAll("[data-form-lugar]").forEach(function (lugar) {
    var html = tpl.innerHTML.replace(/ID-/g, lugar.dataset.formLugar + "-");
    lugar.innerHTML = html;
    caixas.push(lugar.querySelector(".lp-form-caixa"));
  });

  var horasCalc = null;

  function mostrar(caixa, qual) {
    caixa.querySelector('[data-passo="1"]').hidden = qual !== 1;
    caixa.querySelector('[data-passo="2"]').hidden = qual !== 2;
    var p3 = caixa.querySelector('[data-passo="3"]'); if (p3) p3.hidden = qual !== 3;
    if (qual === 3) montarQuando(caixa);
    caixa.querySelector(".lp-form--feito").hidden = qual !== "feito";
  }
  function estadoInicial() {
    var lead = ss(CH_LEAD);
    caixas.forEach(function (c, i) {
      if (!lead) mostrar(c, 1);
      else if (lead.passo === 1 && i === 0) { mostrar(c, 2); preencherNome(c, lead.nome); }
      else if (lead.passo === 2 && !lead.marcado && i === 0) { mostrar(c, 3); preencherNome(c, lead.nome); }
      else { mostrar(c, "feito"); preencherNome(c, lead.nome); }
    });
  }
  function preencherNome(caixa, nome) {
    caixa.querySelectorAll("[data-nome]").forEach(function (el) { el.textContent = nome ? ", " + nome.split(/\s+/)[0] : ""; });
  }

  // ---------- Animações do formulário ----------
  var espera = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  // Botão de enviar: o texto sai, aparece um anel a girar; no fim, um visto.
  function botaoAEnviar(b) {
    if (!b.querySelector(".botao__estado")) {
      var e = document.createElement("span"); e.className = "botao__estado"; e.setAttribute("aria-hidden", "true");
      e.innerHTML = '<svg viewBox="0 0 24 24"><circle class="botao__anel" cx="12" cy="12" r="9"/><path class="botao__visto" d="M7 12.5l3.2 3.2L17 9"/></svg>';
      b.appendChild(e);
    }
    b.disabled = true; b.setAttribute("aria-busy", "true");
    b.classList.remove("a-feito"); b.classList.add("a-enviar");
  }
  function botaoFeito(b) { b.classList.add("a-feito"); b.removeAttribute("aria-busy"); return espera(semMovimento ? 0 : 650); }
  function botaoNormal(b) { b.classList.remove("a-enviar", "a-feito"); b.disabled = false; b.removeAttribute("aria-busy"); }

  // Passar de uma etapa para a outra: as duas cruzam-se no mesmo sítio (uma apaga-se, a outra aparece)
  // enquanto a caixa ajusta a altura. Sem desfoques nem saltos.
  async function trocarPasso(caixa, qual) {
    var atual = caixa.querySelector(".lp-form:not([hidden])");
    if (semMovimento || !atual) { mostrar(caixa, qual); return; }
    var h0 = caixa.offsetHeight;
    var topo = atual.offsetTop, esq = atual.offsetLeft, larg = atual.offsetWidth;
    mostrar(caixa, qual);
    var nova = caixa.querySelector(".lp-form:not([hidden])");
    var h1 = caixa.offsetHeight;
    // a antiga fica por cima, presa onde estava, a apagar-se
    atual.hidden = false;
    atual.style.cssText = "position:absolute;top:" + topo + "px;left:" + esq + "px;width:" + larg + "px;margin:0";
    atual.classList.add("a-sair-passo");
    if (nova) nova.classList.add("a-entrar-passo");
    caixa.style.height = h0 + "px"; void caixa.offsetHeight;
    caixa.classList.add("a-mudar");
    caixa.style.height = h1 + "px";
    await espera(1150);
    atual.hidden = true; atual.style.cssText = ""; atual.classList.remove("a-sair-passo");
    caixa.classList.remove("a-mudar"); caixa.style.height = "";
    if (nova) nova.classList.remove("a-entrar-passo");
  }

  function erro(form, msg) {
    var p = form.querySelector(".form__erro");
    p.textContent = msg || ""; p.hidden = !msg;
  }
  function valorRadio(form, nome) {
    var r = form.querySelector('input[name="' + nome + '"]:checked');
    return r ? r.value : "";
  }
  function telefone(form) {
    var ind = form.indicativo.value;
    var bruto = form.whatsapp.value.trim();
    var dig = bruto.replace(/\D/g, "");
    if (/^(\+|00)/.test(bruto)) { dig = dig.replace(/^00/, ""); return { tel: "+" + dig, digitos: dig, ind: "+" + dig.slice(0, 3) }; }
    var indDig = ind.replace(/\D/g, "");
    if (indDig && dig.indexOf(indDig) === 0 && dig.length > indDig.length + 7) dig = dig.slice(indDig.length);
    return { tel: (ind ? ind + " " : "") + dig, digitos: indDig + dig, ind: ind };
  }

  async function enviarPasso1(form, caixa) {
    erro(form, "");
    form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    var nome = form.nome.value.trim();
    var t = telefone(form);
    var tipo = valorRadio(form, "tipo");
    var falta = [];
    if (!nome) falta.push(form.nome);
    if (t.digitos.length < 8 || t.digitos.length > 15) falta.push(form.whatsapp);
    if (!tipo) falta.push(form.querySelector('[data-obrigatorio="tipo"]'));
    if (falta.length) {
      falta.forEach(function (el) { el.setAttribute("aria-invalid", "true"); });
      (falta[0].matches("fieldset") ? falta[0].querySelector("input") : falta[0]).focus();
      erro(form, falta[0] === form.whatsapp && nome && tipo
        ? "Confirme o número de WhatsApp, com o indicativo correto."
        : "Preencha o nome, o WhatsApp e o tipo de negócio.");
      return;
    }
    if (form.website.value) return; // isco para robôs

    var o = origem();
    var lead = {
      id: novoId(), nome: nome.slice(0, 120), tipo: tipo, whatsapp: t.tel.slice(0, 40),
      pais: t.ind === "+351" ? "Portugal" : t.ind === "+55" ? "Brasil" : null,
      passo: 1, horas_calc: horasCalc,
      pagina: (location.pathname + (variante === "b" ? "?v=b" : "")).slice(0, 200),
      utm_source: o.utm_source || null, utm_medium: o.utm_medium || null,
      utm_campaign: o.utm_campaign || null, utm_content: o.utm_content || null, clid: o.clid || null,
      vid: (window.oddworkVisitante && window.oddworkConsentimento && window.oddworkConsentimento.estatisticas) ? window.oddworkVisitante : null,
    };

    var botao = form.querySelector('button[type="submit"]');
    botaoAEnviar(botao);
    try {
      if (TESTE) {
        var lista = JSON.parse(localStorage.getItem("oddwork-pedidos-teste") || "[]");
        lista.push(Object.assign({}, lead, { data: new Date().toISOString(), estado: "novo" }));
        localStorage.setItem("oddwork-pedidos-teste", JSON.stringify(lista));
      } else {
        if (!URL_PEDIDOS) throw new Error("sem-destino");
        var r = await fetch(URL_PEDIDOS, {
          method: "POST",
          headers: { apikey: CFG.supabaseChave, "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify(lead),
        });
        if (!r.ok) throw new Error(String(r.status));
      }
    } catch (e) {
      erro(form, "Não foi possível enviar neste momento. Contacte-nos pelo WhatsApp ou através de geral@theoddwork.com.");
      botaoNormal(botao);
      return;
    }
    await botaoFeito(botao);

    ss(CH_LEAD, { id: lead.id, nome: nome, passo: 1 });
    marcar("Lead", { content_category: tipo, variante: variante });
    if (window.oddworkEvento) window.oddworkEvento("pedido", {});
    caixas.forEach(function (c) { if (c !== caixa) mostrar(c, "feito"); });
    preencherNome(caixa, nome);
    var r = caixa.getBoundingClientRect();
    if (r.top < 0 || r.top > innerHeight * .35) { window.scrollTo({ top: scrollY + r.top - 16, behavior: semMovimento ? "auto" : "smooth" }); await espera(semMovimento ? 0 : 420); }
    await trocarPasso(caixa, 2);
    botaoNormal(botao);
    var titulo = caixa.querySelector('[data-passo="2"] .lp-form__titulo');
    titulo.focus({ preventScroll: true });
  }

  async function enviarPasso2(form, saltar) {
    var lead = ss(CH_LEAD) || {};
    if (!saltar) {
      var dados = {
        p_id: lead.id, p_negocio: form.negocio.value.trim(), p_clientes: valorRadio(form, "clientes"),
        p_dor: valorRadio(form, "dor"), p_site: form.site.value.trim(),
      };
      var vazio = !dados.p_negocio && !dados.p_clientes && !dados.p_dor && !dados.p_site;
      if (vazio) { erro(form, "Responda a pelo menos uma pergunta ou carregue em “Saltar este passo”."); return; }
      var botao = form.querySelector('button[type="submit"]');
      botaoAEnviar(botao);
      try {
        if (TESTE) {
          var lista = JSON.parse(localStorage.getItem("oddwork-pedidos-teste") || "[]");
          var p = lista.find(function (x) { return x.id === lead.id; });
          if (p) Object.assign(p, { negocio: dados.p_negocio, clientes: dados.p_clientes, dor: dados.p_dor, site: dados.p_site, passo: 2 });
          localStorage.setItem("oddwork-pedidos-teste", JSON.stringify(lista));
        } else if (lead.id && URL_COMPLETAR) {
          await fetch(URL_COMPLETAR, {
            method: "POST",
            headers: { apikey: CFG.supabaseChave, "Content-Type": "application/json" },
            body: JSON.stringify(dados),
          });
        }
      } catch (e) { /* o lead já está gravado; seguimos para a página seguinte */ }
      marcar("lead_qualified", { clientes: dados.p_clientes, dor: dados.p_dor });
      await botaoFeito(botao);
    }
    lead.passo = 2;
    ss(CH_LEAD, lead);
    if (window.oddworkEvento) window.oddworkEvento("passo2", { saltou: !!saltar });
    var caixa = form.closest(".lp-form-caixa");
    await trocarPasso(caixa, 3);
    if (botao) botaoNormal(botao);
    var t3 = caixa.querySelector('[data-passo="3"] .lp-form__titulo');
    if (t3) t3.focus({ preventScroll: true });
  }

  // ---------- Passo 3: o cliente escolhe o dia e a hora que prefere ----------
  var URL_MARCAR = CFG.supabaseUrl ? CFG.supabaseUrl + "/rest/v1/rpc/marcar_diagnostico" : "";
  var SEMANA_CURTA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  var SEMANA_LONGA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var MESES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var MESES_LONGO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  // Horário do Rubens (hora de Portugal), chamadas de 20 min de 30 em 30 min.
  // Igual à regra do servidor (scripts/supabase-marcacoes.sql → horario_valido).
  // dia da semana (0 = domingo) → [primeira, última] hora de início, em minutos
  var HORARIO = { 0: [540, 1170], 1: [540, 1170], 2: [540, 840], 3: [540, 840] };
  var PASSO_MIN = 30;
  var PERIODOS = [["Manhã", 0, 720], ["Hora de almoço", 720, 840], ["Tarde", 840, 1080], ["Fim do dia", 1080, 1440]];
  var ANTECEDENCIA_MS = 2 * 3600e3;
  var URL_OCUPADOS = CFG.supabaseUrl ? CFG.supabaseUrl + "/rest/v1/rpc/horarios_ocupados" : "";
  function dois(n) { return (n < 10 ? "0" : "") + n; }
  var fmtPT = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Lisbon", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  function partesPT(ms) {
    var o = {};
    fmtPT.formatToParts(new Date(ms)).forEach(function (p) { if (p.type !== "literal") o[p.type] = +p.value; });
    return o;
  }
  // Dia "civil" (sem hora) como data UTC, para contar dias sem problemas de fuso.
  function hojePT() { var p = partesPT(Date.now()); return new Date(Date.UTC(p.year, p.month - 1, p.day)); }
  function chaveDia(d) { return d.getUTCFullYear() + "-" + dois(d.getUTCMonth() + 1) + "-" + dois(d.getUTCDate()); }
  function diaDeChave(c) { var p = c.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  // Instante real de "dia às min" em Portugal.
  function instante(chave, min) {
    var p = chave.split("-"), alvo = Date.UTC(+p[0], +p[1] - 1, +p[2], 0, min);
    var t = alvo;
    for (var i = 0; i < 2; i++) { var q = partesPT(t); t += alvo - Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute); }
    return new Date(t);
  }
  function horaTxt(min) { return dois(Math.floor(min / 60)) + ":" + dois(min % 60); }
  function frase(chave, min) {
    var d = diaDeChave(chave), dif = Math.round((d - hojePT()) / 864e5);
    var dia = dif === 0 ? "hoje" : dif === 1 ? "amanhã" : SEMANA_LONGA[d.getUTCDay()];
    return dia + ", " + d.getUTCDate() + " de " + MESES_LONGO[d.getUTCMonth()] + " às " + horaTxt(min);
  }
  function horasDoDia(chave) {
    var h = HORARIO[diaDeChave(chave).getUTCDay()], l = [];
    if (h) for (var m = h[0]; m <= h[1]; m += PASSO_MIN) l.push(m);
    return l;
  }
  var ocupados = {};
  async function lerOcupados() {
    try {
      var lista = [];
      if (TESTE) lista = JSON.parse(localStorage.getItem("oddwork-pedidos-teste") || "[]").map(function (x) { return x.marcado_para; }).filter(Boolean);
      else if (URL_OCUPADOS) {
        var r = await fetch(URL_OCUPADOS, { method: "POST", headers: { apikey: CFG.supabaseChave, "Content-Type": "application/json" }, body: "{}" });
        if (r.ok) lista = await r.json();
      }
      ocupados = {};
      lista.forEach(function (x) { var t = Date.parse(typeof x === "string" ? x : x.horarios_ocupados); if (!isNaN(t)) ocupados[t] = 1; });
    } catch (e) { /* sem lista: o servidor recusa na mesma se estiver ocupado */ }
  }
  function livre(chave, min) { var t = instante(chave, min).getTime(); return t >= Date.now() + ANTECEDENCIA_MS && !ocupados[t]; }
  function diaTemLivres(chave) { return horasDoDia(chave).some(function (m) { return livre(chave, m); }); }

  function montarQuando(caixa) {
    var form = caixa.querySelector('[data-passo="3"]');
    if (!form || form.dataset.montado) return;
    form.dataset.montado = "1";
    var idp = caixa.parentElement.dataset.formLugar || "f";
    var filaDias = form.querySelector("[data-dias]"), grelha = form.querySelector("[data-horas]");
    form.querySelector("[data-fuso-txt]").textContent = "(hora de Portugal)";
    // Duas semanas (segunda a domingo): esta e a próxima.
    var hoje = hojePT();
    var seg = new Date(hoje.getTime() - ((hoje.getUTCDay() + 6) % 7) * 864e5);
    var abas = document.createElement("div"); abas.className = "lp-semanas"; abas.setAttribute("role", "tablist");
    abas.innerHTML = '<span class="lp-semanas__marca" aria-hidden="true"></span>';
    var paineis = document.createElement("div"); paineis.className = "lp-semanas__paineis";
    ["Esta semana", "Próxima semana"].forEach(function (nome, w) {
      var ini = new Date(seg.getTime() + w * 7 * 864e5);
      var fim = new Date(ini.getTime() + 6 * 864e5);
      var bt = document.createElement("button"); bt.type = "button"; bt.className = "lp-semanas__aba"; bt.setAttribute("role", "tab");
      bt.id = idp + "-sem" + w; bt.setAttribute("aria-controls", idp + "-semp" + w);
      bt.innerHTML = '<b>' + nome + '</b><small>' + ini.getUTCDate() + (ini.getUTCMonth() !== fim.getUTCMonth() ? " " + MESES_CURTO[ini.getUTCMonth()] : "") + "–" + fim.getUTCDate() + " " + MESES_CURTO[fim.getUTCMonth()] + '</small>';
      abas.appendChild(bt);
      var pn = document.createElement("div"); pn.className = "lp-semana"; pn.id = idp + "-semp" + w; pn.setAttribute("role", "tabpanel"); pn.setAttribute("aria-labelledby", bt.id);
      var livres = 0;
      for (var k = 0; k < 7; k++) {
        var d = new Date(ini.getTime() + k * 864e5), ch = chaveDia(d), sem = d.getUTCDay();
        var semHorario = !HORARIO[sem];
        var fora = !diaTemLivres(ch);
        if (!fora) livres++;
        var dif = Math.round((d - hoje) / 864e5);
        var lab = document.createElement("label");
        lab.className = "lp-dia" + (fora ? " lp-dia--fora" : "") + (dif === 0 ? " lp-dia--hoje" : "");
        lab.style.setProperty("--i", k);
        lab.innerHTML = '<input type="radio" name="dia" value="' + ch + '"' + (fora ? " disabled" : "") + '><span><small>' + SEMANA_CURTA[sem] + '</small><b>' + d.getUTCDate() + '</b></span>';
        lab.querySelector("input").setAttribute("aria-label", (dif === 0 ? "Hoje, " : dif === 1 ? "Amanhã, " : "") + SEMANA_LONGA[sem] + ", " + d.getUTCDate() + " de " + MESES_LONGO[d.getUTCMonth()] + (fora ? (semHorario ? " (sem chamadas neste dia)" : " (sem horas livres)") : ""));
        if (fora) lab.title = semHorario ? "Sem chamadas neste dia" : "Sem horas livres";
        pn.appendChild(lab);
      }
      pn.dataset.livres = livres;
      paineis.appendChild(pn);
    });
    filaDias.appendChild(abas); filaDias.appendChild(paineis);
    function verSemana(w, foco) {
      abas.querySelectorAll(".lp-semanas__aba").forEach(function (bt, i) { bt.setAttribute("aria-selected", i === w ? "true" : "false"); bt.tabIndex = i === w ? 0 : -1; });
      paineis.querySelectorAll(".lp-semana").forEach(function (pn, i) {
        var mostra = i === w;
        if (mostra && pn.hidden && !semMovimento) { pn.classList.remove("a-vir-esq", "a-vir-dir"); void pn.offsetWidth; pn.classList.add(w === 1 ? "a-vir-dir" : "a-vir-esq"); }
        pn.hidden = !mostra;
      });
      abas.style.setProperty("--w", w);
      if (foco) abas.children[w + 1].focus();
    }
    abas.addEventListener("click", function (e) { var bt = e.target.closest(".lp-semanas__aba"); if (bt) verSemana([].indexOf.call(abas.querySelectorAll(".lp-semanas__aba"), bt)); });
    abas.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); verSemana(e.key === "ArrowRight" ? 1 : 0, true); } });
    // Se esta semana já não tem dias livres (ex.: domingo à noite), abre na próxima.
    verSemana(+paineis.children[0].dataset.livres ? 0 : 1);
    var diaHoras = null;
    function montarHoras() {
      var dia = valorRadio(form, "dia");
      if (dia === diaHoras) return;
      var antes = diaHoras; diaHoras = dia;
      var sel = valorRadio(form, "hora");
      grelha.innerHTML = "";
      grelha.classList.toggle("lp-horas--troca", antes !== null);
      if (!dia) { grelha.innerHTML = '<p class="lp-horas__vazio">Escolha primeiro o dia para ver as horas disponíveis.</p>'; return; }
      var n = 0;
      PERIODOS.forEach(function (p) {
        var horas = horasDoDia(dia).filter(function (m) { return m >= p[1] && m < p[2]; });
        if (!horas.length) return;
        var g = document.createElement("div"); g.className = "lp-horas__grupo";
        g.innerHTML = '<p class="lp-horas__nome">' + p[0] + '</p><div class="lp-horas__lista"></div>';
        var lista = g.querySelector(".lp-horas__lista");
        horas.forEach(function (m) {
          var ok = livre(dia, m);
          var lab = document.createElement("label"); lab.className = "lp-hora" + (ok ? "" : " lp-hora--fora");
          lab.style.setProperty("--i", n++);
          lab.innerHTML = '<input type="radio" name="hora" value="' + m + '"' + (ok ? "" : " disabled") + (ok && String(m) === sel ? " checked" : "") + '><span>' + horaTxt(m) + '</span>';
          if (!ok) lab.title = "Já não está livre";
          lista.appendChild(lab);
        });
        grelha.appendChild(g);
      });
    }
    function atualizar() {
      montarHoras();
      var dia = valorRadio(form, "dia"), hora = valorRadio(form, "hora");
      var res = form.querySelector("[data-resumo]");
      var novo = dia && hora ? frase(dia, +hora) : "";
      var txt = novo ? novo.replace(/^./, function (c) { return c.toUpperCase(); }) : dia ? "Agora escolha a hora" : "Escolha um dia e uma hora";
      if (res.dataset.txt === txt) return;
      res.dataset.txt = txt;
      res.classList.toggle("lp-quando__resumo--pronto", !!novo);
      res.innerHTML = "";
      var sp = document.createElement("span"); sp.textContent = txt;
      if (!semMovimento) sp.className = "a-trocar";
      res.appendChild(sp);
    }
    form._refazer = function () { diaHoras = undefined; atualizar(); };
    // Riscar as horas que outras pessoas já marcaram.
    lerOcupados().then(form._refazer);
    form.addEventListener("change", function (e) {
      var fs = e.target.closest("fieldset[aria-invalid]"); if (fs) fs.removeAttribute("aria-invalid");
      erro(form, ""); atualizar();
    });
    atualizar();
    form.addEventListener("submit", function (e) { e.preventDefault(); enviarPasso3(form); });
    form.querySelector("[data-saltar]").addEventListener("click", function () { enviarPasso3(form, true); });
  }

  async function enviarPasso3(form, saltar) {
    var lead = ss(CH_LEAD) || {};
    if (!saltar) {
      var dia = valorRadio(form, "dia"), hora = valorRadio(form, "hora");
      var falta = [];
      if (!dia) falta.push(form.querySelector('[data-obrigatorio="dia"]'));
      if (!hora) falta.push(form.querySelector('[data-obrigatorio="hora"]'));
      if (falta.length) {
        falta.forEach(function (el) { el.setAttribute("aria-invalid", "true"); });
        falta[0].querySelector("input").focus();
        erro(form, !dia && !hora ? "Escolha o dia e a hora que preferir." : !dia ? "Falta escolher o dia." : "Falta escolher a hora.");
        return;
      }
      var t = instante(dia, +hora);
      var resposta = "";
      var botao = form.querySelector('button[type="submit"]');
      botaoAEnviar(botao);
      var ok = false;
      try {
        if (TESTE) {
          var lista = JSON.parse(localStorage.getItem("oddwork-pedidos-teste") || "[]");
          var p = lista.find(function (x) { return x.id === lead.id; });
          if (p) p.marcado_para = t.toISOString();
          localStorage.setItem("oddwork-pedidos-teste", JSON.stringify(lista));
          ok = true;
        } else if (lead.id && URL_MARCAR) {
          var r = await fetch(URL_MARCAR, {
            method: "POST",
            headers: { apikey: CFG.supabaseChave, "Content-Type": "application/json" },
            body: JSON.stringify({ p_id: lead.id, p_inicio: t.toISOString() }),
          });
          resposta = r.ok ? await r.json() : "";
          ok = resposta === "ok";
        }
      } catch (e2) { ok = false; }
      if (resposta === "ocupado") {
        // Outra pessoa ficou com esta hora entretanto.
        botao.disabled = false; botao.removeAttribute("aria-busy"); botao.classList.remove("a-enviar");
        await lerOcupados(); form._refazer();
        erro(form, "Essa hora acabou de ser marcada por outra pessoa. Por favor, escolha outra.");
        return;
      }
      await botaoFeito(botao);
      lead.marcado = t.toISOString();
      lead.marcadoGravado = ok;
      if (window.oddworkEvento) window.oddworkEvento("marcou", { gravado: ok });
      marcar("Schedule", {});
    }
    lead.passo = 3;
    ss(CH_LEAD, lead);
    if (window.oddworkIr) window.oddworkIr(OBRIGADO); else location.href = OBRIGADO;
  }

  var comecou = false;
  caixas.forEach(function (caixa) {
    var f1 = caixa.querySelector('[data-passo="1"]');
    var f2 = caixa.querySelector('[data-passo="2"]');
    f1.addEventListener("submit", function (e) { e.preventDefault(); enviarPasso1(f1, caixa); });
    f2.addEventListener("submit", function (e) { e.preventDefault(); enviarPasso2(f2, false); });
    f2.querySelector("[data-saltar]").addEventListener("click", function () { enviarPasso2(f2, true); });
    f1.addEventListener("focusin", function () {
      if (comecou) return;
      comecou = true; marcar("form_start", { onde: caixa.parentElement.dataset.formLugar });
    });
    // Tirar o aviso de erro dos chips quando se escolhe um.
    caixa.addEventListener("change", function (e) {
      var fs = e.target.closest("fieldset[aria-invalid]");
      if (fs) fs.removeAttribute("aria-invalid");
    });
  });
  estadoInicial();

  // ---------- Ir para o formulário: viagem suave do clique até lá ----------
  var html = document.documentElement, aViajar = false;
  function suave(k) { return k < .5 ? 8 * k * k * k * k : 1 - Math.pow(-2 * k + 2, 4) / 2; }
  function rolar(destino, dur, feito) {
    var y0 = scrollY, d = destino - y0, t0 = performance.now(), parou = false;
    function parar() { parou = true; }
    ["wheel", "touchstart", "keydown"].forEach(function (ev) { addEventListener(ev, parar, { once: true, passive: true }); });
    html.style.scrollBehavior = "auto";
    (function passo(t) {
      if (parou) { html.style.scrollBehavior = ""; return feito(); }
      var k = Math.min(1, (t - t0) / dur);
      window.scrollTo(0, y0 + d * suave(k));
      if (k < 1) requestAnimationFrame(passo); else { html.style.scrollBehavior = ""; feito(); }
    })(t0);
  }
  function irParaForm(e) {
    e.preventDefault();
    if (aViajar) return;
    var caixa = caixas[0];
    var cartao = caixa.querySelector(".lp-form:not([hidden])");
    var alvo = caixa.querySelector("form:not([hidden]) input:not([type=hidden]), .lp-form--feito:not([hidden]) a");
    var r = caixa.getBoundingClientRect();
    var destino = Math.max(0, scrollY + r.top - Math.max(16, (innerHeight - r.height) / 2));
    if (semMovimento) { window.scrollTo(0, destino); if (alvo) alvo.focus({ preventScroll: true }); return; }
    var distancia = Math.abs(destino - scrollY);
    var dur = Math.min(1400, Math.max(750, distancia * 0.9));
    aViajar = true;
    html.classList.add("a-viajar");
    if (cartao) {
      Array.prototype.forEach.call(cartao.children, function (f, i) { f.style.setProperty("--i", i); });
      cartao.style.setProperty("--atraso", Math.round(dur * 0.45) + "ms");
      cartao.classList.remove("a-entrar"); void cartao.offsetWidth; cartao.classList.add("a-entrar");
    }
    rolar(destino, dur, function () {
      aViajar = false;
      setTimeout(function () { html.classList.remove("a-viajar"); }, 250);
      // No telemóvel não abrimos o teclado sozinhos: o salto do teclado é brusco. A pessoa toca no campo quando quiser.
      if (alvo && !matchMedia("(pointer: coarse)").matches) setTimeout(function () { alvo.focus({ preventScroll: true }); }, 350);
      if (cartao) setTimeout(function () { cartao.classList.remove("a-entrar"); }, 1600);
    });
  }
  document.querySelectorAll("[data-ir-form]").forEach(function (a) { a.addEventListener("click", irParaForm); });

  // ---------- Calculadora ligada ao formulário ----------
  var horasEl = document.getElementById("calc-horas");
  var horasCta = document.querySelector("[data-calc-horas]");
  if (horasEl && horasCta) {
    var copiar = function () { var n = parseInt(horasEl.textContent, 10); if (!isNaN(n)) horasCta.textContent = n; };
    new MutationObserver(copiar).observe(horasEl, { childList: true, characterData: true, subtree: true });
    document.querySelector("[data-calc-cta]").addEventListener("click", function () {
      var n = parseInt(horasEl.textContent, 10);
      horasCalc = isNaN(n) ? null : Math.max(0, Math.min(2000, n));
    });
    var usou = false;
    ["calc-clientes", "calc-minutos"].forEach(function (id) {
      var r = document.getElementById(id);
      if (r) r.addEventListener("input", function () {
        var n = parseInt(horasEl.textContent, 10);
        horasCalc = isNaN(n) ? horasCalc : n;
        if (!usou) { usou = true; marcar("calc_used", {}); }
      });
    });
  }

  // ---------- Barra fixa no telemóvel ----------
  var barra = document.getElementById("barra-lp");
  if (barra && "IntersectionObserver" in window) {
    var vistos = new Set();
    var alvos = document.querySelectorAll(".lp-hero, .lp-final, .rodape");
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target); });
      var mostrar = vistos.size === 0;
      barra.classList.toggle("visivel", mostrar);
      barra.setAttribute("aria-hidden", String(!mostrar));
      barra.querySelectorAll("a").forEach(function (a) { a.tabIndex = mostrar ? 0 : -1; });
    });
    alvos.forEach(function (a) { obs.observe(a); });
  }

  // ---------- Escolhas: o enchimento começa onde o dedo tocou ----------
  document.addEventListener("pointerdown", function (e) {
    var lab = e.target.closest && e.target.closest(".lp-chips label, .lp-dia, .lp-hora");
    if (!lab) return;
    var sp = lab.querySelector("span"), r = sp.getBoundingClientRect();
    sp.style.setProperty("--x", (e.clientX - r.left) + "px");
    sp.style.setProperty("--y", (e.clientY - r.top) + "px");
  }, { passive: true });

  // ---------- Campos: visto verde quando ficam preenchidos ----------
  document.querySelectorAll(".lp-form label.campo input").forEach(function (inp) {
    var campo = inp.closest("label.campo");
    function ver() {
      campo.style.setProperty("--alt-campo", inp.offsetHeight + "px");
      campo.classList.toggle("preenchido", inp.value.trim().length > 1 && inp.checkValidity());
    }
    inp.addEventListener("blur", ver);
    inp.addEventListener("input", function () { if (!inp.value.trim()) campo.classList.remove("preenchido"); });
  });

  // ---------- Perguntas: abrir e fechar com a altura a deslizar ----------
  document.querySelectorAll(".perguntas details").forEach(function (d) {
    var sum = d.querySelector("summary");
    if (!sum || !d.animate) return;
    sum.addEventListener("click", function (e) {
      if (semMovimento) return;
      e.preventDefault();
      if (d.dataset.anim) return;
      d.dataset.anim = "1";
      var aberto = d.open, h0 = d.offsetHeight;
      if (aberto) d.classList.add("a-fechar"); else d.open = true;
      var h1 = aberto ? sum.offsetHeight + (parseFloat(getComputedStyle(d).borderBottomWidth) || 0) : d.offsetHeight;
      d.style.overflow = "hidden";
      var a = d.animate({ height: [h0 + "px", h1 + "px"] }, { duration: aberto ? 380 : 480, easing: "cubic-bezier(.22,1,.36,1)" });
      a.onfinish = function () {
        if (aberto) d.open = false;
        d.classList.remove("a-fechar"); d.style.overflow = ""; delete d.dataset.anim;
      };
    });
  });

  // ---------- Calculadora: o número salta quando muda ----------
  var horasNum = document.getElementById("calc-horas");
  if (horasNum && !semMovimento) {
    var ultimo = horasNum.textContent;
    new MutationObserver(function () {
      if (horasNum.textContent === ultimo) return;
      ultimo = horasNum.textContent;
      horasNum.classList.remove("a-mudar"); void horasNum.offsetWidth; horasNum.classList.add("a-mudar");
    }).observe(horasNum, { childList: true, characterData: true, subtree: true });
  }

  marcar("ViewContent", { content_name: "diagnostico", variante: variante });
})();
