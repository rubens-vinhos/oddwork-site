// Linha de Onda · painel da escola (demonstração local, lê e grava o mesmo localStorage do site)
(function () {
  "use strict";
  var L = window.LDO; L.carregar();
  var T = L.TIPOS;
  var DS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  var DL = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var ME = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var ML = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var MOTIVOS = { mar: { pt: "Mar forte", en: "rough sea" }, vento: { pt: "Vento forte", en: "strong wind" },
    trovoada: { pt: "Trovoada", en: "thunderstorm" }, outro: { pt: "Condições do mar", en: "unsafe sea conditions" } };
  var ABAS = [
    ["hoje", "Hoje", '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'],
    ["semana", "Semana", '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    ["alunos", "Alunos", '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>'],
    ["pagamentos", "Pagamentos", '<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>'],
    ["avisos", "Avisos", '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>']
  ];

  function inicioSemana(d) { return L.somaDias(d, -((L.diaSemana(d) + 6) % 7)); }
  var ui = { aba: "hoje", semana: inicioSemana(L.hoje()), filtro: "todos", procura: "", folha: null, modal: null, tempo: {} };
  try { var g = sessionStorage.getItem("ldo-painel-aba"); if (g) ui.aba = g; } catch (e) {}

  // ---------- utilidades ----------
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pill(t, c) { return '<span class="pill ' + (c || "") + '">' + t + "</span>"; }
  function bt(a, txt, cls, dados) {
    var d = ""; for (var k in (dados || {})) d += " data-" + k + '="' + esc(dados[k]) + '"';
    return '<button type="button" class="btn ' + (cls || "") + '" data-a="' + a + '"' + d + ">" + txt + "</button>";
  }
  function dObj(s) { return new Date(s + "T12:00:00"); }
  function dataCurta(s) { var d = dObj(s); return DS[d.getDay()] + ", " + d.getDate() + " " + ME[d.getMonth()]; }
  function dataLonga(s) { var d = dObj(s); return DL[d.getDay()] + ", " + d.getDate() + " de " + ML[d.getMonth()]; }
  function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function relativo(s) { var h = L.hoje(); return s === h ? "hoje" : s === L.somaDias(h, 1) ? "amanhã" : s === L.somaDias(h, -1) ? "ontem" : dataCurta(s); }
  function sess(id) { return L.S.sessoes[id]; }
  function res(id) { return L.S.reservas.filter(function (r) { return r.id === id; })[0]; }
  function confirmadas(sid) { return L.reservasDe(sid, ["confirmada"]); }
  function emEspera(sid) { return L.reservasDe(sid, ["espera"]).sort(function (a, b) { return a.criada < b.criada ? -1 : 1; }); }
  function pessoas(lista) { return lista.reduce(function (n, r) { return n + r.pessoas; }, 0); }
  function nomeAula(s) { return T[s.tipo].nome; }
  function descAula(s) { return nomeAula(s) + " · " + dataCurta(s.data) + " · " + s.hora; }
  function passou(s) { return L.jaPassou(s.data, s.hora); }
  function chaveAluno(r) { return (r.email || r.tel || r.nome).toLowerCase(); }
  function primeiroNome(n) { return String(n).split(" ")[0]; }
  function soDigitos(t) { return String(t || "").replace(/\D/g, ""); }
  function guardar() { L.guardar(); }
  var tt;
  function toast(m) { var t = $("#toast"); t.textContent = m; t.classList.add("ver"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("ver"); }, 4200); }
  function registarAviso(assunto, texto, lista, extra) {
    if (!lista.length) return 0;
    L.S.avisos.unshift({ id: L.novoId("a"), quando: new Date().toISOString(), assunto: assunto, texto: texto,
      para: lista.map(function (r) { return r.nome; }), canal: (extra && extra.canal) || "WhatsApp e email", demo: true });
    return lista.length;
  }
  function preencher(t, r, s, extra) {
    var v = { nome: primeiroNome(r.nome), aula: nomeAula(s).toLowerCase(), dia: dataLonga(s.data), hora: s.hora, local: L.LOCAIS[s.local] };
    for (var k in (extra || {})) v[k] = extra[k];
    return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
  }

  // ---------- previsão do mar (Open-Meteo, sem dados pessoais) ----------
  function risco(t) {
    if (!t) return null;
    if (t.ondas >= 2.5 || t.vento >= 40 || t.codigo >= 95) return "forte";
    if (t.ondas >= 1.8 || t.vento >= 30) return "atencao";
    return "bom";
  }
  function ceu(c) { return c == null ? "" : c === 0 ? "Céu limpo" : c <= 3 ? "Nuvens" : c <= 48 ? "Nevoeiro" : c <= 67 ? "Chuva" : c <= 82 ? "Aguaceiros" : c >= 95 ? "Trovoada" : "Chuva"; }
  function tempoHTML(d, longo) {
    var t = ui.tempo[d]; if (!t) return "";
    var r = risco(t);
    return '<span class="tempo ' + r + '" title="Previsão Open-Meteo para Matosinhos"><i></i>' +
      (r === "forte" ? "Mar forte · " : "") + "Ondas " + t.ondas.toFixed(1).replace(".", ",") + " m · vento " + Math.round(t.vento) + " km/h" + (longo ? " · " + ceu(t.codigo) : "") + "</span>";
  }
  function carregarTempo() {
    var a = "https://marine-api.open-meteo.com/v1/marine?latitude=41.17&longitude=-8.75&daily=wave_height_max&timezone=Europe%2FLisbon&past_days=3&forecast_days=10";
    var b = "https://api.open-meteo.com/v1/forecast?latitude=41.18&longitude=-8.69&daily=weather_code,wind_speed_10m_max&timezone=Europe%2FLisbon&past_days=3&forecast_days=10";
    Promise.all([fetch(a).then(function (r) { return r.json(); }), fetch(b).then(function (r) { return r.json(); })]).then(function (x) {
      var m = x[0].daily, f = x[1].daily;
      m.time.forEach(function (d, i) {
        var j = f.time.indexOf(d);
        if (m.wave_height_max[i] == null) return;
        ui.tempo[d] = { ondas: m.wave_height_max[i], vento: j >= 0 ? f.wind_speed_10m_max[j] : 0, codigo: j >= 0 ? f.weather_code[j] : null };
      });
      render(true);
    }).catch(function () {});
  }

  // ---------- o que precisa de atenção ----------
  function tarefas() {
    var t = [], h = L.hoje(), ama = L.somaDias(h, 1);
    for (var i = 0; i < 7; i++) {
      var d = L.somaDias(h, i);
      if (risco(ui.tempo[d]) !== "forte" || L.S.diasFechados[d]) continue;
      var ss = L.sessoesDoDia(d).filter(function (s) { return s.estado === "ativa" && !passou(s) && confirmadas(s.id).length; });
      if (ss.length) t.push({ tipo: "mar", d: d, ss: ss });
    }
    L.S.reservas.forEach(function (r) {
      var s = sess(r.sessao); if (!s || s.estado !== "ativa" || passou(s)) return;
      if (r.estado === "espera" && L.vagas(s) >= r.pessoas) t.push({ tipo: "espera", r: r, s: s });
      if (!r.vista && (r.estado === "confirmada" || r.estado === "espera")) t.push({ tipo: "nova", r: r, s: s });
      if (r.estado === "confirmada" && r.pag.estado !== "pago" && (s.data === h || s.data === ama)) t.push({ tipo: "pag", r: r, s: s });
    });
    var ordem = { mar: 0, espera: 1, nova: 2, pag: 3 };
    return t.sort(function (a, b) { return ordem[a.tipo] - ordem[b.tipo] || ((a.s && b.s && a.s.data + a.s.hora < b.s.data + b.s.hora) ? -1 : 1); });
  }
  function tarefaHTML(x) {
    if (x.tipo === "mar") {
      var n = x.ss.reduce(function (k, s) { return k + pessoas(confirmadas(s.id)); }, 0);
      return '<div class="tarefa tarefa--mar"><div><b>Previsão de mar forte ' + relativo(x.d) + "</b><small>" + tempoHTML(x.d, true) + " · " + x.ss.length + (x.ss.length === 1 ? " aula" : " aulas") + " com " + n + " alunos</small></div>" +
        '<div class="btns">' + bt("ir-dia", "Ver o dia", "btn--mini", { d: x.d }) + bt("cancelar-dia", "Cancelar o dia", "btn--mini btn--perigo", { d: x.d }) + "</div></div>";
    }
    var r = x.r, s = x.s, sub = descAula(s) + " · " + r.pessoas + (r.pessoas === 1 ? " pessoa" : " pessoas");
    if (x.tipo === "espera") return '<div class="tarefa tarefa--espera"><div><b>Abriu vaga para ' + esc(r.nome) + "</b><small>Está na lista de espera · " + sub + "</small></div>" +
      '<div class="btns">' + bt("passar", "Passar para a aula", "btn--mini btn--p", { id: r.id }) + "</div></div>";
    if (x.tipo === "nova") return '<div class="tarefa tarefa--nova"><div><b>' + (r.estado === "espera" ? "Nova inscrição na lista de espera: " : "Nova reserva pelo site: ") + esc(r.nome) + "</b><small>" + sub + "</small></div>" +
      '<div class="btns">' + bt("abrir-aula", "Ver aula", "btn--mini", { id: s.id }) + bt("visto", "Visto", "btn--mini btn--p", { id: r.id }) + "</div></div>";
    return '<div class="tarefa tarefa--pag"><div><b>' + esc(r.nome) + " ainda não pagou " + L.valor(r) + "€</b><small>Aula " + relativo(s.data) + " às " + s.hora + " · " + nomeAula(s) +
      (r.pag.metodo ? " · prefere " + L.METODOS[r.pag.metodo] : "") + "</small></div>" +
      '<div class="btns">' + bt("pago", "Marcar pago", "btn--mini btn--p", { id: r.id }) + "</div></div>";
  }

  // ---------- abas ----------
  function abasHTML() {
    var n = tarefas().length;
    return ABAS.map(function (a) {
      return '<button type="button" class="aba" data-a="aba" data-v="' + a[0] + '"' + (ui.aba === a[0] ? ' aria-current="page"' : "") +
        '><svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + "</svg><span>" + a[1] + "</span>" + (a[0] === "hoje" && n ? '<span class="n" aria-label="' + n + ' por resolver">' + n + "</span>" : "") + "</button>";
    }).join("");
  }

  function vistaHoje() {
    var h = L.hoje(), hr = new Date().getHours();
    var ss = L.sessoesDoDia(h).filter(function (s) { return s.estado === "ativa" && (confirmadas(s.id).length || s.tipo !== "privada"); });
    var alunosHoje = ss.reduce(function (k, s) { return k + pessoas(confirmadas(s.id)); }, 0);
    var porReceber = 0, novas = 0;
    L.S.reservas.forEach(function (r) {
      var s = sess(r.sessao); if (!s) return;
      if (r.estado === "confirmada" && r.pag.estado !== "pago" && s.estado === "ativa" && s.data >= h && s.data <= L.somaDias(h, 6)) porReceber += L.valor(r);
      if (!r.vista) novas++;
    });
    var tk = tarefas();
    var out = '<div class="cab"><div><h1>' + (hr < 13 ? "Bom dia" : hr < 20 ? "Boa tarde" : "Boa noite") + '</h1><p>' + dataLonga(h).replace(/^./, function (c) { return c.toUpperCase(); }) + " " + tempoHTML(h, true) + "</p></div>" +
      bt("nova-res", "Nova reserva", "btn--p") + "</div>";
    out += '<div class="hoje-topo"><div class="numero"><b>' + ss.filter(function (s) { return confirmadas(s.id).length; }).length + "</b><span>aulas com alunos hoje</span></div>" +
      '<div class="numero"><b>' + alunosHoje + "</b><span>alunos na água hoje</span></div>" +
      '<div class="numero"><b>' + porReceber + "€</b><span>por receber nos próximos 7 dias</span></div>" +
      '<div class="numero"><b>' + novas + "</b><span>reservas novas por ver</span></div></div>";
    out += '<section class="bloco"><h2>Precisa de ti' + (tk.length ? ' <span class="n">' + tk.length + "</span>" : "") + "</h2>" +
      (tk.length ? '<div class="tarefas">' + tk.map(tarefaHTML).join("") + "</div>" + (tk.some(function (x) { return x.tipo === "nova"; }) ? '<div class="btns" style="margin-top:.5rem">' + bt("vistos-todos", "Marcar todas as novas como vistas", "btn--mini btn--texto") + "</div>" : "")
        : '<p class="vazio">Está tudo em dia.</p>') + "</section>";
    out += '<section class="bloco"><h2>Aulas de hoje</h2>' + (L.S.diasFechados[h] ? '<p class="fechado">Dia fechado: ' + esc(motivoPt(h)) + "</p>" : "") +
      '<div class="semana" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">' + ss.map(aulaHTML).join("") + "</div></section>";
    return out;
  }
  function motivoPt(d) { var k = (L.S.diasMotivo || {})[d]; return MOTIVOS[k] ? MOTIVOS[k].pt : L.S.diasFechados[d]; }

  function aulaHTML(s) {
    var c = confirmadas(s.id), oc = pessoas(c), esp = emEspera(s.id), porPagar = c.filter(function (r) { return r.pag.estado !== "pago"; }).length;
    var canc = s.estado === "cancelada", pct = Math.min(100, oc / s.cap * 100);
    var p = "";
    if (canc) p += pill("Cancelada · " + esc((MOTIVOS[s.motivo] || MOTIVOS.outro).pt), "p-mau");
    else {
      if (oc >= s.cap) p += pill("Lotada", "p-esc");
      if (esp.length) p += pill(esp.length + " em espera", "p-mau");
      if (porPagar && !passou(s)) p += pill(porPagar + " por pagar", "p-pe");
      if (c.some(function (r) { return !r.vista; })) p += pill("Nova", "p-ok");
    }
    return '<button type="button" class="aula aula--' + s.tipo + (canc ? " aula--cancelada" : "") + (passou(s) ? " aula--passada" : "") + '" data-a="abrir-aula" data-id="' + s.id + '">' +
      '<span class="aula__top"><span class="aula__hora">' + s.hora + '</span><span class="aula__tipo">' + nomeAula(s) + "</span></span>" +
      '<span class="aula__onde">' + L.LOCAIS[s.local] + " · " + esc(s.instr) + "</span>" +
      '<span class="barra' + (oc >= s.cap ? " cheia" : "") + '" aria-hidden="true"><i style="width:' + (canc ? 0 : pct) + '%"></i></span>' +
      '<span class="aula__onde"><b>' + (canc ? 0 : oc) + " de " + s.cap + "</b> lugares ocupados</span>" +
      (p ? '<span class="aula__pills">' + p + "</span>" : "") + "</button>";
  }

  function vistaSemana() {
    var ini = ui.semana, fim = L.somaDias(ini, 6), a = dObj(ini), b = dObj(fim), h = L.hoje();
    var titulo = a.getMonth() === b.getMonth() ? a.getDate() + " a " + b.getDate() + " de " + ML[b.getMonth()] : a.getDate() + " " + ME[a.getMonth()] + " a " + b.getDate() + " " + ME[b.getMonth()];
    var out = '<div class="cab"><div><h1>Semana</h1><p>' + titulo + "</p></div>" +
      '<div class="sem-nav">' + bt("sem", "‹", "", { v: -7 }).replace("<button", '<button aria-label="Semana anterior"') + bt("sem-hoje", "Esta semana") + bt("sem", "›", "", { v: 7 }).replace("<button", '<button aria-label="Semana seguinte"') + bt("nova-res", "Nova reserva", "btn--p") + "</div></div>";
    out += '<div class="semana">';
    for (var i = 0; i < 7; i++) {
      var d = L.somaDias(ini, i), fechado = L.S.diasFechados[d], ss = L.sessoesDoDia(d), passado = d < h;
      out += '<section class="dia' + (fechado ? " dia--fechado" : "") + '" id="dia-' + d + '" aria-label="' + dataLonga(d) + '"><div class="dia__cab' + (d === h ? " hoje" : "") + '"><b>' + maiuscula(dataCurta(d)) + "</b>" + tempoHTML(d) +
        (!passado ? '<div class="dia__acoes">' + (fechado ? pill("Fechado · " + esc(motivoPt(d)), "p-mau") + bt("reabrir-dia", "Reabrir", "btn--mini btn--texto", { d: d })
          : ss.some(function (s) { return s.estado === "ativa"; }) ? bt("cancelar-dia", "Cancelar o dia", "btn--mini btn--texto", { d: d }) : "") + "</div>" : "") + "</div>" +
        ss.map(aulaHTML).join("") + "</section>";
    }
    L.guardar();
    return out + "</div>";
  }

  function alunos() {
    var m = {};
    L.S.reservas.forEach(function (r) {
      var k = chaveAluno(r), a = m[k] || (m[k] = { k: k, nome: r.nome, email: r.email, tel: r.tel, nivel: r.nivel, res: [] });
      a.res.push(r); if (r.nivel) a.nivel = r.nivel;
    });
    var h = L.hoje();
    return Object.keys(m).map(function (k) {
      var a = m[k], extra = (L.S.alunos || {})[k] || {};
      a.nota = extra.nota || ""; if (extra.nivel) a.nivel = extra.nivel;
      a.res.sort(function (x, y) { var sx = sess(x.sessao), sy = sess(y.sessao); return (sx.data + sx.hora) < (sy.data + sy.hora) ? -1 : 1; });
      a.proxima = a.res.filter(function (r) { var s = sess(r.sessao); return r.estado === "confirmada" && s.estado === "ativa" && !passou(s); })[0];
      a.aulas = a.res.filter(function (r) { var s = sess(r.sessao); return r.estado === "confirmada" && s.estado === "ativa" && passou(s) && r.presenca !== false; }).length;
      a.porPagar = a.res.filter(function (r) { var s = sess(r.sessao); return r.estado === "confirmada" && s.estado === "ativa" && r.pag.estado !== "pago"; }).reduce(function (n, r) { return n + L.valor(r); }, 0);
      a.creditos = a.res.filter(function (r) { return r.estado === "credito"; }).length;
      a.espera = a.res.filter(function (r) { return r.estado === "espera" && !passou(sess(r.sessao)); }).length;
      return a;
    }).sort(function (x, y) { return x.nome.localeCompare(y.nome, "pt"); });
  }
  function vistaAlunos() {
    var todos = alunos(), q = ui.procura.trim().toLowerCase();
    var F = [["todos", "Todos"], ["marcada", "Com aula marcada"], ["porpagar", "Por pagar"], ["credito", "Com crédito"], ["espera", "Em lista de espera"]];
    var l = todos.filter(function (a) {
      if (q && (a.nome + " " + a.email + " " + a.tel).toLowerCase().indexOf(q) < 0) return false;
      return ui.filtro === "todos" || (ui.filtro === "marcada" && a.proxima) || (ui.filtro === "porpagar" && a.porPagar) || (ui.filtro === "credito" && a.creditos) || (ui.filtro === "espera" && a.espera);
    });
    var out = '<div class="cab"><div><h1>Alunos</h1><p>' + todos.length + " pessoas com reservas</p></div>" + bt("nova-res", "Nova reserva", "btn--p") + "</div>" +
      '<div class="ferramentas"><input class="procura" type="search" id="procura" placeholder="Procurar por nome, email ou telefone" aria-label="Procurar alunos" value="' + esc(ui.procura) + '">' +
      '<div class="chips" role="group" aria-label="Filtrar">' + F.map(function (f) { return '<button type="button" class="chip" data-a="filtro" data-v="' + f[0] + '" aria-pressed="' + (ui.filtro === f[0]) + '">' + f[1] + "</button>"; }).join("") + "</div></div>";
    out += '<div class="lista" id="lista-alunos">' + (l.length ? l.map(function (a) {
      var s = a.proxima && sess(a.proxima.sessao);
      return '<button type="button" class="linha" data-a="abrir-aluno" data-k="' + esc(a.k) + '"><span><b>' + esc(a.nome) + "</b><small>" + esc(a.tel) + " · " + esc(L.NIVEIS[a.nivel] || "") + "</small></span>" +
        "<span><small>" + (s ? "Próxima: " + nomeAula(s).toLowerCase() + ", " + relativo(s.data) + " às " + s.hora : "Sem aula marcada") + "</small><small>" + a.aulas + (a.aulas === 1 ? " aula feita" : " aulas feitas") + "</small></span>" +
        '<span class="dir">' + (a.porPagar ? pill(a.porPagar + "€ por pagar", "p-pe") : "") + (a.creditos ? pill(a.creditos + (a.creditos === 1 ? " crédito" : " créditos"), "p-mau") : "") + (a.espera ? pill("Em espera", "p-mau") : "") + "</span></button>";
    }).join("") : '<p class="vazio">Nenhum aluno encontrado.</p>') + "</div>";
    return out;
  }

  function vistaPagamentos() {
    var h = L.hoje(), ini = inicioSemana(h), fim = L.somaDias(ini, 6), rec = 0, por = [], cred = [], pagos = [];
    L.S.reservas.forEach(function (r) {
      var s = sess(r.sessao); if (!s) return;
      if (r.pag.estado === "pago" && s.data >= ini && s.data <= fim && (r.estado === "confirmada" || r.estado === "credito")) rec += L.valor(r);
      if (r.estado === "confirmada" && s.estado === "ativa" && r.pag.estado !== "pago") por.push(r);
      if (r.estado === "credito") cred.push(r);
      if (r.pag.estado === "pago") pagos.push(r);
    });
    var ord = function (a, b) { var x = sess(a.sessao), y = sess(b.sessao); return x.data + x.hora < y.data + y.hora ? -1 : 1; };
    por.sort(ord); cred.sort(ord); pagos.sort(function (a, b) { return -ord(a, b); });
    var soma = function (l) { return l.reduce(function (n, r) { return n + L.valor(r); }, 0); };
    var linha = function (r, acoes) {
      var s = sess(r.sessao);
      return '<div class="linha"><span><b>' + esc(r.nome) + "</b><small>" + descAula(s) + " · " + r.pessoas + (r.pessoas === 1 ? " pessoa" : " pessoas") + "</small></span>" +
        "<span><span class=\"valor\">" + L.valor(r) + "€</span><small>" + (r.pag.estado === "pago" ? "Pago" + (r.pag.metodo ? " por " + L.METODOS[r.pag.metodo] : "") : r.pag.metodo ? "Prefere " + L.METODOS[r.pag.metodo] : "Sem método escolhido") + "</small></span>" +
        '<span class="dir">' + acoes + "</span></div>";
    };
    var out = '<div class="cab"><div><h1>Pagamentos</h1><p>Valores estimados com os preços base do site.</p></div></div>' +
      '<div class="hoje-topo"><div class="numero"><b>' + rec + '€</b><span>recebido esta semana</span></div><div class="numero"><b>' + soma(por) + "€</b><span>por receber (" + por.length + " reservas)</span></div>" +
      '<div class="numero"><b>' + cred.length + "</b><span>créditos por remarcar (mau tempo ou cancelamento)</span></div></div>";
    out += '<section class="bloco"><h2>Por pagar</h2><div class="lista">' + (por.length ? por.map(function (r) {
      var s = sess(r.sessao);
      return linha(r, (passou(s) ? pill("Aula já foi", "p-mau") : "") + bt("pago", "Marcar pago", "btn--mini btn--p", { id: r.id }) + bt("abrir-aula", "Ver aula", "btn--mini", { id: s.id }));
    }).join("") : '<p class="vazio">Não há pagamentos em falta.</p>') + "</div></section>";
    out += '<section class="bloco"><h2>Créditos para remarcar</h2><div class="lista">' + (cred.length ? cred.map(function (r) {
      return linha(r, pill(r.pag.estado === "pago" ? "Já pago" : "Por pagar", r.pag.estado === "pago" ? "p-ok" : "p-pe") + bt("mover", "Remarcar", "btn--mini btn--p", { id: r.id }));
    }).join("") : '<p class="vazio">Sem créditos pendentes. Quando cancelares uma aula por mau tempo, os alunos aparecem aqui até remarcarem.</p>') + "</div></section>";
    out += '<section class="bloco"><h2>Pagos recentemente</h2><div class="lista">' + pagos.slice(0, 12).map(function (r) {
      return linha(r, bt("desfazer-pago", "Anular", "btn--mini btn--texto", { id: r.id }));
    }).join("") + "</div></section>";
    return out;
  }

  function vistaAvisos() {
    var out = '<div class="cab"><div><h1>Avisos</h1><p>Mensagens preparadas para os alunos. Na versão final saem por WhatsApp e email.</p></div></div><div class="lista">';
    out += L.S.avisos.length ? L.S.avisos.map(function (a) {
      var d = new Date(a.quando), quando = relativo(d.getFullYear() + "-" + L.p2(d.getMonth() + 1) + "-" + L.p2(d.getDate())) + " às " + L.p2(d.getHours()) + ":" + L.p2(d.getMinutes());
      var ex = String(a.texto).replace(/\{nome\}/g, primeiroNome(a.para[0] || ""));
      return '<article class="aviso-reg"><header><div><b>' + esc(a.assunto) + "</b><br><small>Para " + a.para.length + (a.para.length === 1 ? " aluno" : " alunos") + ": " + esc(a.para.slice(0, 4).join(", ")) + (a.para.length > 4 ? " e mais " + (a.para.length - 4) : "") + "</small></div>" +
        "<div>" + pill(esc(a.canal), "") + " " + pill("Demonstração: não enviado", "p-pe") + "<br><small>" + quando + "</small></div></header><p>" + esc(ex) + "</p></article>";
    }).join("") : '<p class="vazio">Ainda não há avisos.</p>';
    return out + "</div>";
  }

  // ---------- folha lateral ----------
  function folhaAula(s) {
    var c = confirmadas(s.id), esp = emEspera(s.id), cred = L.reservasDe(s.id, ["credito"]), oc = pessoas(c), passada = passou(s), canc = s.estado === "cancelada";
    var porPagar = c.filter(function (r) { return r.pag.estado !== "pago"; });
    var h = '<div class="folha__cab"><div><h2 id="folha-t">' + s.hora + " · " + nomeAula(s) + "</h2><p>" + dataLonga(s.data) + " · " + L.LOCAIS[s.local] + " · " + esc(s.instr) + '</p></div><button type="button" class="fechar" data-a="fechar-folha" aria-label="Fechar">×</button></div><div class="folha__corpo">';
    if (canc) h += '<p class="fechado">Aula cancelada: ' + esc((MOTIVOS[s.motivo] || MOTIVOS.outro).pt) + ". Os alunos ficaram com crédito ou foram passados para outra aula." + (!passada ? " " + bt("reativar-aula", "Reativar aula", "btn--mini", { id: s.id }) : "") + "</p>";
    h += '<div class="factos"><div class="facto"><small>Lugares</small><b>' + oc + " de " + s.cap + '</b></div><div class="facto"><small>Lista de espera</small><b>' + esp.length + "</b></div>" +
      '<div class="facto"><small>Por pagar</small><b>' + porPagar.reduce(function (n, r) { return n + L.valor(r); }, 0) + "€ (" + porPagar.length + ')</b></div><div class="facto"><small>Mar</small><b>' + (tempoHTML(s.data) || "Sem previsão") + "</b></div></div>";
    h += "<section><h3>Alunos " + pill(c.length, "") + '</h3><div class="lista-folha">' + (c.length ? c.map(function (r) { return alunoHTML(r, s, passada); }).join("") : '<p class="vazio">Ainda ninguém marcou esta aula.</p>') + "</div></section>";
    if (esp.length || (!canc && oc >= s.cap)) h += "<section><h3>Lista de espera " + pill(esp.length, "") + '</h3><div class="lista-folha">' + (esp.length ? esp.map(function (r, i) {
      return '<div class="aluno"><div class="aluno__top"><div><b>' + (i + 1) + ". " + esc(r.nome) + "</b><small>" + r.pessoas + (r.pessoas === 1 ? " pessoa" : " pessoas") + " · " + esc(r.tel) + "</small></div></div>" +
        '<div class="btns">' + bt("passar", "Passar para a aula", "btn--mini btn--p", { id: r.id }).replace("<button", L.vagas(s) >= r.pessoas && !canc ? "<button" : "<button disabled title=\"Não há lugares suficientes\"") + bt("mover", "Outra aula", "btn--mini", { id: r.id }) + bt("cancelar-res", "Tirar da lista", "btn--mini btn--texto", { id: r.id }) + "</div></div>";
    }).join("") : '<p class="vazio">Ninguém em espera.</p>') + "</div></section>";
    if (cred.length) h += "<section><h3>Com crédito por remarcar " + pill(cred.length, "") + '</h3><div class="lista-folha">' + cred.map(function (r) {
      return '<div class="aluno"><div class="aluno__top"><div><b>' + esc(r.nome) + "</b><small>" + r.pessoas + (r.pessoas === 1 ? " pessoa" : " pessoas") + " · " + esc(r.tel) + "</small></div>" + pill(r.pag.estado === "pago" ? "Já pago" : "Por pagar", r.pag.estado === "pago" ? "p-ok" : "p-pe") + '</div><div class="btns">' + bt("mover", "Remarcar", "btn--mini btn--p", { id: r.id }) + "</div></div>";
    }).join("") + "</div></section>";
    if (!passada && !canc) h += '<div class="acoes-fundo">' + bt("nova-res", "Nova reserva", "btn--p", { sid: s.id }) + bt("alterar-aula", "Alterar aula", "", { id: s.id }) +
      bt("avisar-aula", "Enviar mensagem", "", { id: s.id }) + bt("cancelar-aula", "Cancelar por mau tempo", "btn--perigo", { id: s.id }) + "</div>";
    return h + "</div>";
  }
  function alunoHTML(r, s, passada) {
    var hojeOuAntes = s.data <= L.hoje();
    var pres = hojeOuAntes ? '<span class="presenca" role="group" aria-label="Presença"><button type="button" class="sim" data-a="presenca" data-id="' + r.id + '" data-v="1" aria-pressed="' + (r.presenca === true) + '">Veio</button><button type="button" class="nao" data-a="presenca" data-id="' + r.id + '" data-v="0" aria-pressed="' + (r.presenca === false) + '">Faltou</button></span>' : "";
    return '<div class="aluno"><div class="aluno__top"><div><b>' + esc(r.nome) + "</b><small>" + r.pessoas + (r.pessoas === 1 ? " pessoa" : " pessoas") + " · " + esc(L.NIVEIS[r.nivel] || "") + " · " + esc(r.tel) + "</small></div>" +
      '<div class="aula__pills">' + (r.pag.estado === "pago" ? pill("Pago " + L.valor(r) + "€", "p-ok") : pill("Por pagar " + L.valor(r) + "€", "p-pe")) + (r.origem === "site" ? pill("Site", "") : "") + (!r.vista ? pill("Nova", "p-ok") : "") + "</div></div>" +
      (r.recolha ? '<p class="nota">Recolha: ' + esc(r.recolha) + "</p>" : "") + (r.nota ? '<p class="nota">' + esc(r.nota) + "</p>" : "") +
      '<div class="btns">' + pres + (r.pag.estado !== "pago" ? bt("pago", "Marcar pago", "btn--mini btn--p", { id: r.id }) : "") +
      (!passada && s.estado === "ativa" ? bt("mover", "Mudar de aula", "btn--mini", { id: r.id }) + bt("cancelar-res", "Cancelar", "btn--mini btn--texto", { id: r.id }) : "") +
      (soDigitos(r.tel).length >= 9 ? '<a class="btn btn--mini btn--texto" href="https://wa.me/' + soDigitos(r.tel) + '" target="_blank" rel="noopener">WhatsApp</a>' : "") +
      (!r.vista ? bt("visto", "Visto", "btn--mini btn--texto", { id: r.id }) : "") + "</div></div>";
  }
  function folhaAluno(k) {
    var a = alunos().filter(function (x) { return x.k === k; })[0];
    if (!a) return '<div class="folha__cab"><h2 id="folha-t">Aluno</h2><button type="button" class="fechar" data-a="fechar-folha" aria-label="Fechar">×</button></div>';
    var h = '<div class="folha__cab"><div><h2 id="folha-t">' + esc(a.nome) + "</h2><p>" + esc(a.email) + " · " + esc(a.tel) + '</p></div><button type="button" class="fechar" data-a="fechar-folha" aria-label="Fechar">×</button></div><div class="folha__corpo">';
    h += '<div class="factos"><div class="facto"><small>Aulas feitas</small><b>' + a.aulas + '</b></div><div class="facto"><small>Por pagar</small><b>' + a.porPagar + '€</b></div><div class="facto"><small>Créditos</small><b>' + a.creditos + '</b></div><div class="facto"><small>Nível</small><b>' + esc(L.NIVEIS[a.nivel] || "") + "</b></div></div>";
    h += '<section><h3>Nota sobre o aluno</h3><div class="campo"><textarea id="nota-aluno" rows="3" placeholder="Ex.: tem medo de ondas grandes, prefere manhãs, fato tamanho M…" aria-label="Nota sobre o aluno">' + esc(a.nota) + '</textarea></div><div class="btns" style="margin-top:.5rem">' + bt("guardar-nota", "Guardar nota", "btn--mini btn--p", { k: a.k }) +
      (soDigitos(a.tel).length >= 9 ? '<a class="btn btn--mini" href="https://wa.me/' + soDigitos(a.tel) + '" target="_blank" rel="noopener">Abrir WhatsApp</a>' : "") + bt("nova-res", "Nova reserva", "btn--mini", { k: a.k }) + "</div></section>";
    h += '<section><h3>Reservas</h3><div class="lista-folha">' + a.res.slice().reverse().map(function (r) {
      var s = sess(r.sessao), est = r.estado === "confirmada" ? (s.estado === "cancelada" ? pill("Aula cancelada", "p-mau") : passou(s) ? (r.presenca === false ? pill("Faltou", "p-mau") : pill("Feita", "p-ok")) : pill("Marcada", "p-esc"))
        : r.estado === "espera" ? pill("Lista de espera", "p-mau") : r.estado === "credito" ? pill("Crédito por remarcar", "p-mau") : pill("Cancelada", "");
      return '<div class="aluno"><div class="aluno__top"><div><b>' + descAula(s) + "</b><small>" + L.LOCAIS[s.local] + " · " + r.pessoas + (r.pessoas === 1 ? " pessoa" : " pessoas") + " · ref. " + esc(r.ref) + '</small></div><div class="aula__pills">' + est + (r.estado !== "cancelada" ? (r.pag.estado === "pago" ? pill("Pago", "p-ok") : pill(L.valor(r) + "€ por pagar", "p-pe")) : "") + "</div></div>" +
        '<div class="btns">' + bt("abrir-aula", "Ver aula", "btn--mini", { id: s.id }) + (r.pag.estado !== "pago" && r.estado === "confirmada" ? bt("pago", "Marcar pago", "btn--mini btn--p", { id: r.id }) : "") +
        (r.estado === "credito" ? bt("mover", "Remarcar", "btn--mini btn--p", { id: r.id }) : "") + "</div></div>";
    }).join("") + "</div></section>";
    return h + "</div>";
  }
  function abrirFolha(f) {
    ui.folha = f; desenharFolha();
    var d = $("#folha"); if (!d.open) d.showModal();
  }
  function desenharFolha() {
    if (!ui.folha) return;
    var f = ui.folha, html = f.tipo === "aula" ? folhaAula(sess(f.id)) : folhaAluno(f.k);
    var c = $("#folha-c"), y = $("#folha").scrollTop; c.innerHTML = html; $("#folha").scrollTop = y;
  }

  // ---------- janelas de confirmação (modais) ----------
  function proximasAulas(tipo, excluir, minimo) {
    var l = [], h = L.hoje();
    for (var i = 0; i < 14; i++) L.sessoesDoDia(L.somaDias(h, i)).forEach(function (s) {
      if (s.tipo === tipo && s.id !== excluir && s.estado === "ativa" && !passou(s) && !L.S.diasFechados[s.data] && L.vagas(s) >= (minimo || 1)) l.push(s);
    });
    L.guardar();
    return l;
  }
  function opcoesAula(l, sel) {
    return l.map(function (s) { var v = L.vagas(s); return '<option value="' + s.id + '"' + (s.id === sel ? " selected" : "") + ">" + dataCurta(s.data) + " · " + s.hora + " · " + L.LOCAIS[s.local] + " (" + v + (v === 1 ? " lugar" : " lugares") + ")</option>"; }).join("");
  }
  function canais() { return '<div class="campo"><span>Enviar por</span><label class="check"><input type="checkbox" name="wa" checked> WhatsApp</label><label class="check"><input type="checkbox" name="em" checked> Email</label></div>'; }
  function canalTxt(f) { var c = []; if (f.wa && f.wa.checked) c.push("WhatsApp"); if (f.em && f.em.checked) c.push("email"); return c.join(" e ").replace(/^./, function (x) { return x.toUpperCase(); }); }
  function acoesModal(ok, cls) { return '<div class="modal__acoes"><button type="button" class="btn" data-a="fechar-modal">Voltar</button><button type="submit" class="btn ' + (cls || "btn--p") + '" value="ok">' + ok + "</button></div>"; }

  function abrirModal(m) {
    ui.modal = m;
    var f = $("#modal-f"), h = "";
    if (m.tipo === "mau-tempo") {
      var ss = m.ids.map(sess), rs = [], esp = 0;
      ss.forEach(function (s) { rs = rs.concat(confirmadas(s.id)); esp += emEspera(s.id).length; });
      m.rs = rs;
      var dia = m.dia, unico = ss.length === 1 ? ss[0] : null;
      var destinos = unico ? proximasAulas(unico.tipo, unico.id, 1) : [];
      h += '<h2 id="modal-t">' + (dia ? "Cancelar o dia por mau tempo" : "Cancelar a aula por mau tempo") + '</h2><p class="intro">' + (dia ? dataLonga(dia) + " · " + ss.length + (ss.length === 1 ? " aula" : " aulas") : descAula(unico) + " · " + L.LOCAIS[unico.local]) +
        " · " + rs.length + (rs.length === 1 ? " reserva" : " reservas") + (esp ? " e " + esp + " em lista de espera" : "") + ". " + (tempoHTML(dia || unico.data, true) || "") + "</p>";
      h += '<div class="campo"><label for="m-motivo">Motivo</label><select id="m-motivo" name="motivo">' + Object.keys(MOTIVOS).map(function (k) { return '<option value="' + k + '">' + MOTIVOS[k].pt + "</option>"; }).join("") + "</select></div>";
      h += '<div class="campo"><span>O que acontece às reservas?</span><div class="opcoes"><label class="opcao"><input type="radio" name="dest" value="credito" checked><span><b>Ficam com crédito</b><small>Cada aluno escolhe outro dia. Quem já pagou não paga outra vez.</small></span></label>' +
        (unico ? '<label class="opcao"><input type="radio" name="dest" value="mover"' + (destinos.length ? "" : " disabled") + '><span><b>Passar todos para outra aula</b><small>' + (destinos.length ? "Só aparecem aulas com lugares para todos." : "Não há aulas com lugares livres nos próximos 14 dias.") + "</small></span></label>" : "") + "</div></div>";
      if (unico && destinos.length) h += '<div class="campo" id="m-destino-c" hidden><label for="m-destino">Nova aula</label><select id="m-destino" name="destino">' + opcoesAula(proximasAulas(unico.tipo, unico.id, pessoas(rs) || 1)) + "</select><small class=\"erro\" id=\"m-destino-e\"></small></div>";
      if (dia) h += '<label class="check"><input type="checkbox" name="fechar" checked> Fechar o dia no site (ninguém consegue marcar)</label>';
      m.modelo = "Olá {nome}! Por causa de {motivo}, a {aula} de {dia} às {hora} foi cancelada. {novo}\nObrigado e até já no mar! Linha de Onda";
      h += '<div class="campo"><label for="m-texto">Mensagem para os alunos</label><textarea id="m-texto" name="texto">' + esc(m.modelo) + '</textarea><small>{nome}, {aula}, {dia}, {hora} e {novo} são preenchidos para cada aluno.</small></div>';
      h += canais() + '<p class="previa" id="m-previa"></p>' + acoesModal(rs.length ? "Cancelar e avisar " + rs.length + (rs.length === 1 ? " aluno" : " alunos") : "Cancelar", "btn--perigo");
    }
    if (m.tipo === "alterar") {
      var s = sess(m.id), oc = ocupadosMin(s), horas = [];
      for (var mi = 7 * 60; mi <= 19 * 60 + 30; mi += 30) horas.push(L.p2(Math.floor(mi / 60)) + ":" + L.p2(mi % 60));
      if (horas.indexOf(s.hora) < 0) horas.push(s.hora);
      h += '<h2 id="modal-t">Alterar aula</h2><p class="intro">' + descAula(s) + " · " + confirmadas(s.id).length + " reservas</p>" +
        '<div class="duas"><div class="campo"><label for="m-data">Dia</label><input type="date" id="m-data" name="data" value="' + s.data + '" min="' + L.hoje() + '"></div><div class="campo"><label for="m-hora">Hora</label><select id="m-hora" name="hora">' + horas.sort().map(function (x) { return "<option" + (x === s.hora ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div>" +
        '<div class="campo"><label for="m-local">Praia</label><select id="m-local" name="local">' + Object.keys(L.LOCAIS).map(function (k) { return '<option value="' + k + '"' + (k === s.local ? " selected" : "") + ">" + L.LOCAIS[k] + "</option>"; }).join("") + "</select></div>" +
        '<div class="campo"><label for="m-instr">Instrutor</label><select id="m-instr" name="instr">' + L.INSTRUTORES.map(function (x) { return "<option" + (x === s.instr ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div>" +
        '<div class="campo"><label for="m-cap">Lugares</label><input type="number" id="m-cap" name="cap" min="' + Math.max(1, oc) + '" max="30" value="' + s.cap + '"><small>Mínimo ' + Math.max(1, oc) + " (já ocupados)</small></div></div>" +
        '<label class="check"><input type="checkbox" name="avisar" checked> Avisar os alunos se mudar o dia, a hora ou a praia</label>' +
        '<div class="campo"><label for="m-texto">Mensagem</label><textarea id="m-texto" name="texto">Olá {nome}! A tua {aula} mudou: agora é {dia} às {hora}, em {local}. Se não der jeito, responde a esta mensagem e encontramos outra hora. Linha de Onda</textarea></div>' +
        canais() + acoesModal("Guardar alterações");
    }
    if (m.tipo === "mover") {
      var r = res(m.id), s0 = sess(r.sessao), dest = proximasAulas(s0.tipo, s0.id, r.pessoas);
      h += '<h2 id="modal-t">' + (r.estado === "credito" ? "Remarcar" : "Mudar de aula") + '</h2><p class="intro">' + esc(r.nome) + " · " + r.pessoas + (r.pessoas === 1 ? " pessoa" : " pessoas") + " · estava em " + descAula(s0) + "</p>";
      if (s0.tipo === "privada") h += '<div class="duas"><div class="campo"><label for="m-data">Dia</label><input type="date" id="m-data" name="data" value="' + (s0.data < L.hoje() ? L.hoje() : s0.data) + '" min="' + L.hoje() + '"></div><div class="campo"><label for="m-hora">Hora</label><select id="m-hora" name="hora">' + T.privada.horas.map(function (x) { return "<option" + (x === s0.hora ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div></div>";
      else h += dest.length ? '<div class="campo"><label for="m-destino">Nova aula</label><select id="m-destino" name="destino">' + opcoesAula(dest) + "</select></div>" : '<p class="vazio">Não há aulas deste tipo com lugares nos próximos 14 dias.</p>';
      h += '<label class="check"><input type="checkbox" name="avisar" checked> Avisar ' + esc(primeiroNome(r.nome)) + '</label><div class="campo"><label for="m-texto">Mensagem</label><textarea id="m-texto" name="texto">Olá {nome}! A tua {aula} ficou marcada para {dia} às {hora}, em {local}. Até lá! Linha de Onda</textarea></div>' +
        canais() + acoesModal(r.estado === "credito" ? "Remarcar" : "Mudar de aula");
      m.semDestino = s0.tipo !== "privada" && !dest.length;
    }
    if (m.tipo === "cancelar-res") {
      var r2 = res(m.id), s2 = sess(r2.sessao), esperaTxt = r2.estado === "espera";
      h += '<h2 id="modal-t">' + (esperaTxt ? "Tirar da lista de espera" : "Cancelar reserva") + '</h2><p class="intro">' + esc(r2.nome) + " · " + r2.pessoas + (r2.pessoas === 1 ? " pessoa" : " pessoas") + " · " + descAula(s2) + "</p>";
      if (!esperaTxt && r2.pag.estado === "pago") h += '<div class="campo"><span>Já pagou ' + L.valor(r2) + '€. O que fazemos?</span><div class="opcoes"><label class="opcao"><input type="radio" name="dinheiro" value="credito" checked><span><b>Fica com crédito</b><small>Remarca outro dia sem pagar de novo.</small></span></label><label class="opcao"><input type="radio" name="dinheiro" value="devolver"><span><b>Devolver o dinheiro</b><small>Fica registado como devolvido. A devolução faz-se fora do painel.</small></span></label></div></div>';
      h += '<label class="check"><input type="checkbox" name="avisar" checked> Avisar ' + esc(primeiroNome(r2.nome)) + '</label><div class="campo"><label for="m-texto">Mensagem</label><textarea id="m-texto" name="texto">' +
        (esperaTxt ? "Olá {nome}! Infelizmente não abriu vaga na {aula} de {dia} às {hora}. Queres que te marquemos noutro dia? Linha de Onda" : "Olá {nome}! A tua reserva na {aula} de {dia} às {hora} foi cancelada. Qualquer dúvida, responde a esta mensagem. Linha de Onda") +
        "</textarea></div>" + canais() + acoesModal(esperaTxt ? "Tirar da lista" : "Cancelar reserva", "btn--perigo");
    }
    if (m.tipo === "pago") {
      var r3 = res(m.id);
      h += '<h2 id="modal-t">Marcar como pago</h2><p class="intro">' + esc(r3.nome) + " · " + L.valor(r3) + "€ · " + descAula(sess(r3.sessao)) + "</p>" +
        '<div class="duas"><div class="campo"><label for="m-metodo">Como pagou</label><select id="m-metodo" name="metodo">' + Object.keys(L.METODOS).map(function (k) { return '<option value="' + k + '"' + (k === (r3.pag.metodo || "mbway") ? " selected" : "") + ">" + L.METODOS[k] + "</option>"; }).join("") + "</select></div>" +
        '<div class="campo"><label for="m-valor">Valor recebido (€)</label><input type="number" id="m-valor" name="valor" min="0" step="0.5" value="' + L.valor(r3) + '"></div></div>' + acoesModal("Marcar pago", "btn--ok");
    }
    if (m.tipo === "avisar") {
      var s4 = sess(m.id), n4 = confirmadas(s4.id).length;
      h += '<h2 id="modal-t">Mensagem para os alunos</h2><p class="intro">' + descAula(s4) + " · " + n4 + (n4 === 1 ? " aluno" : " alunos") + "</p>" +
        '<div class="campo"><label for="m-assunto">Assunto</label><input id="m-assunto" name="assunto" value="Aula de ' + esc(relativo(s4.data)) + '"></div>' +
        '<div class="campo"><label for="m-texto">Mensagem</label><textarea id="m-texto" name="texto">Olá {nome}! Amanhã o mar está bom para a aula das {hora} em {local}. Encontramo-nos 15 minutos antes na escola. Traz fato de banho e toalha. Linha de Onda</textarea></div>' +
        canais() + acoesModal(n4 ? "Enviar a " + n4 + (n4 === 1 ? " aluno" : " alunos") : "Enviar");
    }
    if (m.tipo === "nova") {
      var lista = []; ["grupo", "experiencia"].forEach(function (t) { lista = lista.concat(proximasAulasTodas(t)); });
      lista.sort(function (a, b) { return a.data + a.hora < b.data + b.hora ? -1 : 1; });
      var pre = m.k ? alunos().filter(function (x) { return x.k === m.k; })[0] : null;
      h += '<h2 id="modal-t">Nova reserva</h2><p class="intro">Para marcações por telefone, WhatsApp ou ao balcão.</p>' +
        '<div class="campo"><label for="m-aula">Aula</label><select id="m-aula" name="aula"><option value="privada">Aula privada (escolher dia e hora)</option>' +
        lista.map(function (s) { var v = L.vagas(s); return '<option value="' + s.id + '"' + (s.id === m.sid ? " selected" : "") + ">" + nomeAula(s) + " · " + dataCurta(s.data) + " · " + s.hora + " · " + L.LOCAIS[s.local] + (v ? " (" + v + " livres)" : " (lotada, fica em espera)") + "</option>"; }).join("") + "</select></div>" +
        '<div class="duas so-privada"><div class="campo"><label for="m-data">Dia</label><input type="date" id="m-data" name="data" value="' + L.somaDias(L.hoje(), 1) + '" min="' + L.hoje() + '"></div><div class="campo"><label for="m-hora">Hora</label><select id="m-hora" name="hora">' + T.privada.horas.map(function (x) { return "<option>" + x + "</option>"; }).join("") + "</select></div>" +
        '<div class="campo"><label for="m-local">Praia</label><select id="m-local" name="local"><option value="mat">Matosinhos</option><option value="leca">Leça da Palmeira</option></select></div></div>' +
        '<div class="duas"><div class="campo"><label for="m-nome">Nome</label><input id="m-nome" name="nome" autocomplete="off" value="' + esc(pre ? pre.nome : "") + '"><small class="erro" id="m-nome-e"></small></div>' +
        '<div class="campo"><label for="m-tel">Telefone</label><input id="m-tel" name="tel" type="tel" autocomplete="off" value="' + esc(pre ? pre.tel : "") + '"><small class="erro" id="m-tel-e"></small></div>' +
        '<div class="campo"><label for="m-email">Email <small>(opcional)</small></label><input id="m-email" name="email" type="email" autocomplete="off" value="' + esc(pre ? pre.email : "") + '"></div>' +
        '<div class="campo"><label for="m-pessoas">Pessoas</label><input id="m-pessoas" name="pessoas" type="number" min="1" max="8" value="1"><small class="erro" id="m-pessoas-e"></small></div>' +
        '<div class="campo"><label for="m-nivel">Experiência</label><select id="m-nivel" name="nivel">' + Object.keys(L.NIVEIS).map(function (k) { return '<option value="' + k + '"' + (pre && pre.nivel === k ? " selected" : "") + ">" + L.NIVEIS[k] + "</option>"; }).join("") + "</select></div>" +
        '<div class="campo"><label for="m-pag">Pagamento</label><select id="m-pag" name="pag"><option value="">Ainda não pagou</option>' + Object.keys(L.METODOS).map(function (k) { return '<option value="' + k + '">Já pagou por ' + L.METODOS[k] + "</option>"; }).join("") + "</select></div></div>" +
        '<div class="campo"><label for="m-nota">Nota <small>(opcional)</small></label><input id="m-nota" name="nota"></div>' + acoesModal("Guardar reserva");
    }
    f.innerHTML = h;
    atualizarModal();
    var d = $("#modal"); if (!d.open) d.showModal();
    var primeiro = f.querySelector("select, input:not([type=radio]):not([type=checkbox]), textarea"); if (primeiro) primeiro.focus();
  }
  function ocupadosMin(s) { return L.ocupados(s.id); }
  function proximasAulasTodas(tipo) {
    var l = [], h = L.hoje();
    for (var i = 0; i < 14; i++) L.sessoesDoDia(L.somaDias(h, i)).forEach(function (s) { if (s.tipo === tipo && s.estado === "ativa" && !passou(s) && !L.S.diasFechados[s.data]) l.push(s); });
    return l;
  }
  // mostra/esconde partes do modal conforme as escolhas e atualiza a pré-visualização
  function atualizarModal() {
    var m = ui.modal, f = $("#modal-f"); if (!m) return;
    if (m.tipo === "mau-tempo") {
      var dc = $("#m-destino-c"), mover = f.dest && f.querySelector('input[name=dest]:checked').value === "mover";
      if (dc) dc.hidden = !mover;
      var r = m.rs[0];
      if (r) $("#m-previa").textContent = "Exemplo: " + textoMauTempo(f, r);
    }
    if (m.tipo === "nova") f.querySelector(".so-privada").hidden = f.aula.value !== "privada";
    if (m.tipo === "mover" && m.semDestino) f.querySelector('[type=submit]').disabled = true;
  }
  function textoMauTempo(f, r) {
    var s = sess(r.sessao), mover = f.querySelector('input[name=dest]:checked').value === "mover", dest = mover && f.destino ? sess(f.destino.value) : null;
    var novo = dest ? "Passámos-te para " + dataLonga(dest.data) + " às " + dest.hora + ", em " + L.LOCAIS[dest.local] + ". Se não der jeito, diz-nos." : "Responde a esta mensagem com o dia que te dá mais jeito e marcamos sem custos.";
    return preencher(f.texto.value, r, s, { motivo: MOTIVOS[f.motivo.value].pt.toLowerCase(), novo: novo });
  }

  function confirmarModal() {
    var m = ui.modal, f = $("#modal-f"), msg = "";
    if (m.tipo === "mau-tempo") {
      var mover = f.querySelector('input[name=dest]:checked').value === "mover", dest = mover ? sess(f.destino.value) : null;
      if (mover && (!dest || L.vagas(dest) < pessoas(m.rs))) { $("#m-destino-e").textContent = "Essa aula já não tem lugares para todos."; return false; }
      var textos = m.rs.map(function (r) { return textoMauTempo(f, r); });
      m.ids.forEach(function (id) {
        var s = sess(id); if (s.estado !== "ativa" || passou(s)) return;
        s.estado = "cancelada"; s.motivo = f.motivo.value;
        confirmadas(id).forEach(function (r) { if (dest) r.sessao = dest.id; else r.estado = "credito"; });
        emEspera(id).forEach(function (r) { r.estado = "cancelada"; });
      });
      if (m.dia && f.fechar && f.fechar.checked) { L.S.diasFechados[m.dia] = MOTIVOS[f.motivo.value].en; (L.S.diasMotivo = L.S.diasMotivo || {})[m.dia] = f.motivo.value; }
      var n = registarAviso((m.dia ? "Dia cancelado" : "Aula cancelada") + " por " + MOTIVOS[f.motivo.value].pt.toLowerCase(), textos[0] ? textos[0].replace(primeiroNome(m.rs[0].nome), "{nome}") : "", m.rs, { canal: canalTxt(f) });
      msg = (m.dia ? "Dia cancelado" : "Aula cancelada") + (n ? ". Aviso preparado para " + n + (n === 1 ? " aluno" : " alunos") + " (demonstração: nada foi enviado)." : ".");
    }
    if (m.tipo === "alterar") {
      var s = sess(m.id), antes = s.data + s.hora + s.local;
      var cap = Math.max(+f.cap.value || s.cap, L.ocupados(s.id), 1);
      if (!f.data.value || f.data.value < L.hoje()) { f.data.focus(); return false; }
      s.data = f.data.value; s.hora = f.hora.value; s.local = f.local.value; s.instr = f.instr.value; s.cap = cap;
      var mudou = antes !== s.data + s.hora + s.local, alvo = confirmadas(s.id);
      var n2 = mudou && f.avisar.checked ? registarAviso("Aula alterada", preencher(f.texto.value, { nome: "{nome}" }, s), alvo, { canal: canalTxt(f) }) : 0;
      msg = "Aula guardada." + (n2 ? " Aviso preparado para " + n2 + (n2 === 1 ? " aluno." : " alunos.") : "");
      // se abriram lugares, a lista de espera aparece em "Hoje"
    }
    if (m.tipo === "mover") {
      var r = res(m.id), s0 = sess(r.sessao), novo;
      if (s0.tipo === "privada") {
        if (!f.data.value || f.data.value < L.hoje()) { f.data.focus(); return false; }
        if (r.estado === "credito" || s0.estado !== "ativa") {
          var sid = f.data.value + "_" + f.hora.value + "_privada_" + Math.random().toString(36).slice(2, 6);
          L.S.sessoes[sid] = { id: sid, data: f.data.value, hora: f.hora.value, tipo: "privada", local: s0.local, instr: s0.instr, cap: s0.cap, estado: "ativa" };
          r.sessao = sid; novo = L.S.sessoes[sid];
        } else { s0.data = f.data.value; s0.hora = f.hora.value; novo = s0; }
      } else {
        novo = sess(f.destino.value);
        if (!novo || L.vagas(novo) < r.pessoas) return false;
        r.sessao = novo.id;
      }
      r.estado = "confirmada"; r.vista = true;
      var n3 = f.avisar.checked ? registarAviso("Aula remarcada", preencher(f.texto.value, { nome: "{nome}" }, novo), [r], { canal: canalTxt(f) }) : 0;
      msg = esc(primeiroNome(r.nome)) + " passou para " + dataCurta(novo.data) + " às " + novo.hora + "." + (n3 ? " Aviso preparado." : "");
    }
    if (m.tipo === "cancelar-res") {
      var r2 = res(m.id), s2 = sess(r2.sessao), d = f.querySelector("input[name=dinheiro]:checked");
      var tinhaLugar = r2.estado === "confirmada";
      if (d && d.value === "credito") r2.estado = "credito";
      else { r2.estado = "cancelada"; if (d && d.value === "devolver") r2.pag = { estado: "devolvido", metodo: r2.pag.metodo, data: L.hoje() }; }
      if (f.avisar.checked) registarAviso(tinhaLugar ? "Reserva cancelada" : "Saiu da lista de espera", preencher(f.texto.value, { nome: "{nome}" }, s2), [r2], { canal: canalTxt(f) });
      var proximo = tinhaLugar && emEspera(s2.id).filter(function (x) { return L.vagas(s2) >= x.pessoas; })[0];
      msg = (tinhaLugar ? "Reserva cancelada." : "Saiu da lista de espera.") + (proximo ? " Abriu vaga: " + proximo.nome + " está na lista de espera." : "");
    }
    if (m.tipo === "pago") {
      var r3 = res(m.id);
      r3.pag = { estado: "pago", metodo: f.metodo.value, data: L.hoje(), valor: +f.valor.value || L.valor(r3) };
      msg = "Pagamento de " + r3.nome + " registado.";
    }
    if (m.tipo === "avisar") {
      var s4 = sess(m.id), n4 = registarAviso(f.assunto.value.trim() || "Mensagem", preencher(f.texto.value, { nome: "{nome}" }, s4), confirmadas(s4.id), { canal: canalTxt(f) });
      msg = n4 ? "Mensagem preparada para " + n4 + (n4 === 1 ? " aluno" : " alunos") + " (demonstração: nada foi enviado)." : "Esta aula não tem alunos.";
    }
    if (m.tipo === "nova") {
      var ok = true, erro = function (id, t) { $("#" + id).textContent = t || ""; if (t) ok = false; };
      var pp = Math.round(+f.pessoas.value);
      erro("m-nome-e", f.nome.value.trim().length < 2 ? "Escreve o nome." : "");
      erro("m-tel-e", soDigitos(f.tel.value).length < 9 ? "Escreve um telefone válido." : "");
      var priv = f.aula.value === "privada", sAlvo = priv ? null : sess(f.aula.value);
      erro("m-pessoas-e", pp < 1 || pp > (priv ? 3 : 8) ? (priv ? "Aulas privadas: até 3 pessoas." : "Entre 1 e 8 pessoas.") : "");
      if (priv && (!f.data.value || f.data.value < L.hoje())) { f.data.focus(); return false; }
      if (!ok) { f.querySelector(".erro:not(:empty)").previousElementSibling.focus(); return false; }
      var rr = L.marcar({ tipo: priv ? "privada" : sAlvo.tipo, sessao: priv ? "" : sAlvo.id, data: f.data.value, hora: f.hora.value, local: f.local.value,
        pessoas: pp, nivel: f.nivel.value, nome: f.nome.value.trim(), tel: f.tel.value.trim(), email: f.email.value.trim(), nota: f.nota.value.trim(), origem: "painel" });
      if (rr.erro) { toast(rr.erro); return false; }
      if (f.pag.value) rr.reserva.pag = { estado: "pago", metodo: f.pag.value, data: L.hoje() };
      msg = rr.reserva.estado === "espera" ? "Aula lotada: " + rr.reserva.nome + " ficou na lista de espera." : "Reserva guardada (ref. " + rr.reserva.ref + ").";
    }
    guardar(); fecharModal(); render(); toast(msg.replace(/&amp;/g, "&"));
    return true;
  }
  function fecharModal() { ui.modal = null; var d = $("#modal"); if (d.open) d.close(); }

  // ---------- desenhar ----------
  function render(suave) {
    var a = abasHTML(); $("#abas").innerHTML = a; $("#abas-baixo").innerHTML = a;
    var v = $("#vista"), foco = document.activeElement && document.activeElement.id === "procura";
    v.innerHTML = { hoje: vistaHoje, semana: vistaSemana, alunos: vistaAlunos, pagamentos: vistaPagamentos, avisos: vistaAvisos }[ui.aba]();
    if (foco) { var p = $("#procura"); p.focus(); p.setSelectionRange(p.value.length, p.value.length); }
    desenharFolha();
  }
  function mudarAba(v) {
    ui.aba = v; try { sessionStorage.setItem("ldo-painel-aba", v); } catch (e) {}
    render(); window.scrollTo(0, 0); $("#vista").focus({ preventScroll: true });
  }

  // ---------- eventos ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
    var a = b.dataset.a, id = b.dataset.id, r;
    switch (a) {
      case "aba": mudarAba(b.dataset.v); break;
      case "repor": if (confirm("Repor os dados de exemplo? As reservas feitas neste browser são apagadas.")) { L.repor(); ui.folha = null; if ($("#folha").open) $("#folha").close(); render(); toast("Dados de exemplo repostos."); } break;
      case "abrir-aula": abrirFolha({ tipo: "aula", id: id }); break;
      case "abrir-aluno": abrirFolha({ tipo: "aluno", k: b.dataset.k }); break;
      case "fechar-folha": ui.folha = null; $("#folha").close(); break;
      case "fechar-modal": fecharModal(); break;
      case "visto": r = res(id); r.vista = true; guardar(); render(); break;
      case "vistos-todos": L.S.reservas.forEach(function (x) { x.vista = true; }); guardar(); render(); toast("Todas as reservas novas marcadas como vistas."); break;
      case "presenca": r = res(id); var v = b.dataset.v === "1"; r.presenca = r.presenca === v ? null : v; guardar(); render(); break;
      case "passar":
        r = res(id); var s = sess(r.sessao);
        if (L.vagas(s) < r.pessoas) { toast("Não há lugares suficientes nesta aula."); break; }
        r.estado = "confirmada"; r.vista = true;
        registarAviso("Abriu vaga", preencher("Olá {nome}! Abriu vaga na {aula} de {dia} às {hora}, em {local}, e já estás lá. Até breve! Linha de Onda", { nome: "{nome}" }, s), [r]);
        guardar(); render(); toast(r.nome + " passou para a aula. Aviso preparado (demonstração)."); break;
      case "desfazer-pago": r = res(id); r.pag = { estado: "por pagar", metodo: r.pag.metodo }; guardar(); render(); toast("Pagamento anulado."); break;
      case "pago": abrirModal({ tipo: "pago", id: id }); break;
      case "mover": abrirModal({ tipo: "mover", id: id }); break;
      case "cancelar-res": abrirModal({ tipo: "cancelar-res", id: id }); break;
      case "alterar-aula": abrirModal({ tipo: "alterar", id: id }); break;
      case "avisar-aula": abrirModal({ tipo: "avisar", id: id }); break;
      case "cancelar-aula": abrirModal({ tipo: "mau-tempo", ids: [id] }); break;
      case "cancelar-dia":
        var d = b.dataset.d, ids = L.sessoesDoDia(d).filter(function (x) { return x.estado === "ativa" && !passou(x); }).map(function (x) { return x.id; });
        if (!ids.length) { toast("Já não há aulas por dar neste dia."); break; }
        abrirModal({ tipo: "mau-tempo", ids: ids, dia: d }); break;
      case "reabrir-dia": delete L.S.diasFechados[b.dataset.d]; guardar(); render(); toast("Dia reaberto no site. As aulas canceladas continuam canceladas até as reativares."); break;
      case "reativar-aula": sess(id).estado = "ativa"; delete sess(id).motivo; delete L.S.diasFechados[sess(id).data]; guardar(); render(); toast("Aula reativada. Os alunos com crédito podem voltar a ser marcados nela."); break;
      case "nova-res": abrirModal({ tipo: "nova", sid: b.dataset.sid, k: b.dataset.k }); break;
      case "guardar-nota": (L.S.alunos = L.S.alunos || {})[b.dataset.k] = Object.assign({}, L.S.alunos[b.dataset.k], { nota: $("#nota-aluno").value.trim() }); guardar(); toast("Nota guardada."); break;
      case "filtro": ui.filtro = b.dataset.v; render(); break;
      case "sem": ui.semana = L.somaDias(ui.semana, +b.dataset.v); render(); break;
      case "sem-hoje": ui.semana = inicioSemana(L.hoje()); render(); break;
      case "ir-dia":
        ui.semana = inicioSemana(b.dataset.d); mudarAba("semana");
        var el = document.getElementById("dia-" + b.dataset.d); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); break;
    }
  });
  $("#modal-f").addEventListener("submit", function (e) { e.preventDefault(); if (ui.modal) confirmarModal(); });
  $("#modal-f").addEventListener("change", atualizarModal);
  $("#modal-f").addEventListener("input", function (e) { if (e.target.name === "texto") atualizarModal(); });
  $("#modal").addEventListener("close", function () { if (!this.open) ui.modal = null; }); // o evento pode chegar atrasado, já com outra janela aberta
  $("#folha").addEventListener("close", function () { if (!this.open) ui.folha = null; });
  // clicar fora da folha fecha-a
  $("#folha").addEventListener("click", function (e) { if (e.target === this) this.close(); });
  $("#modal").addEventListener("click", function (e) { if (e.target === this) this.close(); });
  document.addEventListener("input", function (e) { if (e.target.id === "procura") { ui.procura = e.target.value; render(); } });

  // Reservas feitas no site noutra aba aparecem aqui sem recarregar.
  addEventListener("storage", function (e) {
    if (e.key !== L.CHAVE) return;
    var antes = L.S.reservas.length; L.carregar(); render();
    if (L.S.reservas.length > antes) toast("Chegou uma reserva nova pelo site.");
  });

  render();
  carregarTempo();
})();
