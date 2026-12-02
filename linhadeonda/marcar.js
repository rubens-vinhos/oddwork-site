// Linha de Onda · marcação de aulas num só ecrã (o site está em inglês)
(function () {
  "use strict";
  var L = window.LDO; L.carregar();
  var T = L.TIPOS;
  var IMG = { grupo: "img/surf-meninas-tratada.jpg", privada: "img/0C6A1997-1536x1024.jpg", experiencia: "img/por-do-sol-1024x1536.jpeg" };
  var CURTO = { grupo: "Group lesson", privada: "Private lesson", experiencia: "Surf Experience" };
  var SUB = { grupo: "1h30 · up to 8 people", privada: "1h30 · just you (up to 3)", experiencia: "Morning · pick-up included" };
  var DIAS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], DIAS_L = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MESES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var JANELA = 7, MAX_DIAS = 28, MAX_PRIV_HORA = 2;
  var $ = function (s) { return document.querySelector(s); };
  var E = { tipo: "grupo", data: "", sessao: "", hora: "", local: "mat", espera: false, pessoas: 1 }, inicio = 0, ecra = "escolher";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function dObj(s) { return new Date(s + "T12:00:00"); }
  function dataTxt(s, longa) { var d = dObj(s); return (longa ? DIAS_L : DIAS)[d.getDay()] + ", " + d.getDate() + " " + MESES[d.getMonth()]; }
  function relativo(s) { var h = L.hoje(); return s === h ? "Today" : s === L.somaDias(h, 1) ? "Tomorrow" : dataTxt(s); }

  // ---------- disponibilidade ----------
  function opcoes(data) {
    if (L.S.diasFechados[data]) return [];
    if (E.tipo === "privada") return T.privada.horas.filter(function (h) { return !L.jaPassou(data, h); }).map(function (h) {
      var n = L.sessoesDoDia(data).filter(function (s) { return s.tipo === "privada" && s.hora === h && s.estado === "ativa"; }).length;
      return { hora: h, livre: n < MAX_PRIV_HORA, vagas: null };
    });
    return L.sessoesDoDia(data).filter(function (s) { return s.tipo === E.tipo && s.estado === "ativa" && !L.jaPassou(s.data, s.hora); })
      .map(function (s) { return { hora: s.hora, sessao: s, vagas: L.vagas(s), livre: true }; });
  }
  function temLugar(o) { return o.livre && o.vagas !== 0; }
  function primeiroDiaLivre() {
    for (var i = 0; i < MAX_DIAS; i++) { var d = L.somaDias(L.hoje(), i); if (opcoes(d).some(temLugar)) return i; }
    return -1;
  }

  // ---------- 1. tipo ----------
  function desenharTipos() {
    $("#tipos").innerHTML = Object.keys(T).map(function (k) {
      var t = T[k];
      return '<button type="button" class="tipo" role="radio" aria-checked="' + (E.tipo === k) + '" data-tipo="' + k + '"><img src="' + IMG[k] + '" alt="">' +
        "<span><b>" + CURTO[k] + "</b><small>" + SUB[k] + "</small><small>from <i>" + t.preco + "€</i> " + (t.porPessoa ? "per person" : "per lesson") + "</small></span></button>";
    }).join("");
  }
  $("#tipos").addEventListener("click", function (e) {
    var b = e.target.closest(".tipo"); if (!b || b.dataset.tipo === E.tipo) return;
    E.tipo = b.dataset.tipo; E.sessao = E.hora = ""; E.espera = false;
    if (!E.data || !opcoes(E.data).some(temLugar)) {
      var i = primeiroDiaLivre();
      E.data = i >= 0 ? L.somaDias(L.hoje(), i) : ""; inicio = i >= 0 ? Math.floor(i / JANELA) * JANELA : 0;
    }
    tudo();
  });

  // ---------- 2. dias ----------
  function desenharDias() {
    var h = L.hoje(), html = "";
    for (var i = inicio; i < inicio + JANELA; i++) {
      var d = L.somaDias(h, i), op = opcoes(d), fechado = L.S.diasFechados[d], dd = dObj(d);
      var livres = op.filter(temLugar), lugares = livres.reduce(function (n, o) { return n + (o.vagas == null ? 3 : o.vagas); }, 0);
      var ponto = !livres.length ? "nada" : lugares <= 3 ? "pouco" : "";
      html += '<button type="button" class="dia" role="radio" data-dia="' + d + '" aria-checked="' + (E.data === d) + '"' + (op.length ? "" : " disabled") +
        ' aria-label="' + dataTxt(d, true) + (fechado ? ", no lessons" : !livres.length ? ", full" : "") + '"><small>' + (i === 0 ? "Today" : i === 1 ? "Tmrw" : DIAS[dd.getDay()]) + "</small><b>" + dd.getDate() + '</b><i class="' + ponto + '" aria-hidden="true"></i></button>';
    }
    L.guardar();
    $("#dias").innerHTML = html;
    document.querySelector('[data-dias="-1"]').disabled = inicio === 0;
    document.querySelector('[data-dias="1"]').disabled = inicio + JANELA >= MAX_DIAS;
  }
  $("#dias").addEventListener("click", function (e) {
    var b = e.target.closest(".dia"); if (!b || b.disabled) return;
    E.data = b.dataset.dia; E.sessao = E.hora = ""; E.espera = false; tudo();
  });
  document.querySelectorAll("[data-dias]").forEach(function (b) {
    b.addEventListener("click", function () { inicio = Math.max(0, Math.min(MAX_DIAS - JANELA, inicio + +b.dataset.dias * JANELA)); desenharDias(); });
  });

  // ---------- 3. horas ----------
  function desenharHoras() {
    $("#local-privada").hidden = E.tipo !== "privada";
    var box = $("#horas");
    if (!E.data) { box.innerHTML = '<p class="vazio">No free days in the next 4 weeks. Send us a message and we’ll find a time.</p>'; return; }
    if (L.S.diasFechados[E.data]) { box.innerHTML = '<p class="vazio">No lessons on ' + dataTxt(E.data, true) + ": " + esc(L.S.diasFechados[E.data]) + ". Please pick another day.</p>"; return; }
    var op = opcoes(E.data);
    if (!op.length) { box.innerHTML = '<p class="vazio">No times left on this day. Please pick another day.</p>'; return; }
    box.innerHTML = op.map(function (o) {
      var s = o.sessao, cheia = o.vagas === 0, sel = s ? E.sessao === s.id : E.hora === o.hora;
      var vg = o.vagas === null ? (o.livre ? "Available" : "Taken") : cheia ? "Full · waiting list" : o.vagas + (o.vagas === 1 ? " spot left" : " spots left");
      return '<button type="button" class="hora' + (cheia ? " cheia" : "") + '" role="radio" aria-checked="' + sel + '"' + (o.livre ? "" : " disabled") +
        ' data-hora="' + o.hora + '"' + (s ? ' data-sessao="' + s.id + '"' : "") + "><b>" + o.hora + "</b><small>" + (s ? L.LOCAIS[s.local] : "Your choice of beach") + "</small>" +
        '<span class="vagas' + (o.vagas !== null && o.vagas > 0 && o.vagas <= 2 ? " poucas" : "") + '">' + vg + "</span></button>";
    }).join("");
  }
  $("#horas").addEventListener("click", function (e) {
    var b = e.target.closest(".hora"); if (!b || b.disabled) return;
    E.hora = b.dataset.hora; E.sessao = b.dataset.sessao || ""; E.espera = b.classList.contains("cheia");
    tudo();
    var bt = $("#f-btn"); bt.classList.remove("pulsa"); void bt.offsetWidth; bt.classList.add("pulsa");
  });
  document.querySelectorAll('input[name="local"]').forEach(function (i) { i.addEventListener("change", function () { E.local = i.value; barra(); }); });
  // setas do teclado nos grupos feitos com botões
  [["#tipos", "tipo"], ["#dias", "dia"], ["#horas", "hora"]].forEach(function (p) {
    $(p[0]).addEventListener("keydown", function (e) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(e.key) < 0) return;
      var bs = [].slice.call(this.querySelectorAll("button:not([disabled])")), i = bs.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault();
      var n = bs[(i + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) + bs.length) % bs.length], v = n.dataset[p[1]];
      n.click();
      var novo = this.querySelector("[data-" + p[1] + '="' + v + '"]'); if (novo) novo.focus();
    });
  });

  // ---------- 4. pessoas ----------
  function maxPessoas() {
    var t = T[E.tipo];
    if (E.sessao && !E.espera) return Math.max(1, Math.min(t.max, L.vagas(L.S.sessoes[E.sessao])));
    return t.max;
  }
  function desenharPessoas() {
    var m = maxPessoas(); E.pessoas = Math.min(Math.max(1, E.pessoas), m);
    document.querySelectorAll(".n-pessoas").forEach(function (o) { o.textContent = E.pessoas; });
    document.querySelectorAll('[data-pp="-1"]').forEach(function (b) { b.disabled = E.pessoas <= 1; });
    document.querySelectorAll('[data-pp="1"]').forEach(function (b) { b.disabled = E.pessoas >= m; });
    var aj = E.espera ? "This time is full. Join the waiting list and we’ll message you if a spot opens." :
      E.pessoas >= m ? (E.tipo === "privada" ? "Private lessons are for up to 3 people." : E.sessao ? "That’s all the spots left at this time. Bigger group? Send us a message." : "") : "";
    document.querySelectorAll(".pp-ajuda").forEach(function (s) { s.textContent = aj; });
  }
  document.querySelectorAll("[data-pp]").forEach(function (b) {
    b.addEventListener("click", function () { E.pessoas += +b.dataset.pp; desenharPessoas(); barra(); if (ecra === "dados") cartao(); });
  });

  // ---------- barra fixa ----------
  function total() { var t = T[E.tipo]; return t.porPessoa ? t.preco * E.pessoas : t.preco; }
  function onde() { var s = E.sessao && L.S.sessoes[E.sessao]; return s ? L.LOCAIS[s.local] : L.LOCAIS[E.local]; }
  function barra() {
    var pronto = !!(E.data && E.hora);
    $("#f-tit").textContent = pronto ? CURTO[E.tipo] + " · " + relativo(E.data) + " " + E.hora : E.data ? "Pick a time" : "Pick a day";
    $("#f-sub").textContent = pronto ? onde() + " · " + E.pessoas + (E.pessoas === 1 ? " person" : " people") + (E.espera ? " · waiting list" : "") : CURTO[E.tipo] + (E.data ? " · " + dataTxt(E.data) : "");
    $("#f-total").innerHTML = "from " + total() + "€<small>pay later</small>";
    var b = $("#f-btn");
    if (ecra === "escolher") { b.textContent = "Continue"; b.disabled = !pronto; }
    else { b.textContent = E.espera ? "Join waiting list" : "Confirm booking"; b.disabled = false; }
  }
  function tudo() { desenharTipos(); desenharDias(); desenharHoras(); desenharPessoas(); barra(); }

  // ---------- ecrãs ----------
  function mostrar(qual) {
    ecra = qual;
    $("#escolher").hidden = qual !== "escolher"; $("#dados").hidden = qual !== "dados"; $("#feito").hidden = qual !== "feito";
    $("#fixa").hidden = qual === "feito"; document.body.classList.toggle("sem-fixa", qual === "feito");
    if (qual === "dados") {
      cartao();
      $("#campo-recolha").hidden = E.tipo !== "experiencia";
      $("#t-dados").focus({ preventScroll: true });
    }
    barra();
    window.scrollTo(0, 0);
  }
  function cartao() {
    {
      $("#cartao-resumo").innerHTML = '<img src="' + IMG[E.tipo] + '" alt=""><div><b>' + CURTO[E.tipo] + "</b><span>" + dataTxt(E.data, true) + " at " + E.hora + "</span><span>" + onde() + " · " + E.pessoas + (E.pessoas === 1 ? " person" : " people") + (E.espera ? " · waiting list" : "") +
        '</span><span class="preco">from ' + total() + "€</span></div>";
    }
  }
  $("#mudar").addEventListener("click", function () { mostrar("escolher"); tudo(); });

  function validar() {
    var f = $("#form"), ok = true, primeiro = null;
    function erro(c, msg) {
      f[c].setAttribute("aria-invalid", msg ? "true" : "false");
      document.querySelector('[data-erro="' + c + '"]').textContent = msg || "";
      if (msg) { ok = false; primeiro = primeiro || f[c]; }
    }
    erro("nome", f.nome.value.trim().length < 2 ? "Please enter your name." : "");
    erro("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()) ? "" : "Please enter a valid email.");
    erro("tel", f.tel.value.replace(/\D/g, "").length < 9 ? "Please enter a phone number we can reach on WhatsApp." : "");
    if (primeiro) primeiro.focus();
    return ok;
  }
  function confirmar() {
    if (!validar()) return;
    var f = $("#form");
    L.carregar(); // pode ter mudado noutra aba
    if (E.sessao && !E.espera && L.vagas(L.S.sessoes[E.sessao]) < E.pessoas) { perdeuLugar("Someone just took the last spots. Please pick another time."); return; }
    var r = L.marcar({ tipo: E.tipo, sessao: E.sessao, data: E.data, hora: E.hora, local: E.local, pessoas: E.pessoas,
      nivel: f.nivel.value, recolha: f.recolha.value.trim(), nota: f.nota.value.trim(), nome: f.nome.value.trim(),
      email: f.email.value.trim(), tel: f.tel.value.trim(), metodo: f.metodo.value, origem: "site" });
    if (r.erro) { perdeuLugar(r.erro); return; }
    feito(r.reserva, r.sessao);
  }
  function perdeuLugar(msg) {
    E.sessao = E.hora = ""; E.espera = false; mostrar("escolher"); tudo();
    $("#horas").insertAdjacentHTML("afterbegin", '<p class="vazio" role="alert">' + esc(msg) + "</p>");
  }
  function feito(r, s) {
    $("#feito-t").textContent = r.estado === "espera" ? "You’re on the waiting list" : "You’re booked in!";
    $("#feito-txt").textContent = r.estado === "espera" ? "This time is full. If a spot opens up we’ll message you on WhatsApp first."
      : "We’ll email the confirmation to " + r.email + " and message you on WhatsApp the day before.";
    var pag = { mbway: "MB WAY (request after confirming)", transferencia: "Bank transfer (details by email)", dinheiro: "At the school" }[r.pag.metodo] || "";
    $("#feito-dados").innerHTML = [["Reference", '<span class="ref">' + r.ref + "</span>", 1], ["Lesson", CURTO[s.tipo]], ["Day", dataTxt(s.data, true)], ["Time", s.hora],
      ["Where", L.LOCAIS[s.local]], ["People", r.pessoas], ["Estimated total", "from " + L.valor(r) + "€"], ["Payment", pag]]
      .map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + (x[2] ? x[1] : esc(x[1])) + "</dd></div>"; }).join("");
    mostrar("feito"); $("#feito").focus();
  }
  $("#f-btn").addEventListener("click", function () {
    if (ecra === "escolher") { if (E.data && E.hora) mostrar("dados"); }
    else if (ecra === "dados") confirmar();
  });
  $("#form").addEventListener("submit", function (e) { e.preventDefault(); confirmar(); });

  // ---------- arranque: aceita o que vem do bloco da página inicial ----------
  var q = new URLSearchParams(location.search);
  if (T[q.get("aula")]) E.tipo = q.get("aula");
  var sq = q.get("sessao") && L.S.sessoes[q.get("sessao")], direto = false;
  if (sq && sq.estado === "ativa" && sq.tipo === E.tipo && !L.jaPassou(sq.data, sq.hora)) {
    E.data = sq.data; E.hora = sq.hora; E.sessao = sq.id; E.espera = L.vagas(sq) === 0; direto = true;
  } else if (E.tipo === "privada" && /^\d{4}-\d\d-\d\d$/.test(q.get("data") || "") && T.privada.horas.indexOf(q.get("hora")) >= 0 && !L.jaPassou(q.get("data"), q.get("hora"))) {
    E.data = q.get("data"); E.hora = q.get("hora"); direto = true;
  }
  if (!E.data) { var i0 = primeiroDiaLivre(); if (i0 >= 0) E.data = L.somaDias(L.hoje(), i0); }
  if (E.data) { var off = Math.round((dObj(E.data) - dObj(L.hoje())) / 864e5); inicio = Math.max(0, Math.floor(off / JANELA) * JANELA); }
  tudo();
  if (direto) mostrar("dados");
})();
