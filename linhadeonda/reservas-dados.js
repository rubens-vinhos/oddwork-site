// Linha de Onda · dados de reservas (demonstração local).
// Tudo vive no localStorage deste browser: o site grava as marcações e o painel lê-as.
// Mais tarde troca-se este ficheiro por uma base de dados na conta da Linha de Onda.
(function (global) {
  "use strict";
  var CHAVE = "ldo-reservas-v1";

  var TIPOS = {
    grupo: { nome: "Aula de grupo", en: "Group lesson", preco: 30, porPessoa: true, cap: 8, dur: "1h30",
      horas: ["09:30", "11:30", "15:00", "17:30"],
      en_txt: "1h30 (1h15 in the water + 15 min warm-up and briefing). Equipment included.", max: 6 },
    privada: { nome: "Aula privada", en: "Private lesson", preco: 65, porPessoa: false, cap: 3, dur: "1h30",
      horas: ["09:00", "10:30", "12:00", "14:30", "16:00", "17:30"],
      en_txt: "1h30 with your instructor’s full attention. Up to 3 people.", max: 3 },
    experiencia: { nome: "Surf Experience", en: "Surf Experience (1 day)", preco: 55, porPessoa: true, cap: 6, dur: "Manhã",
      horas: ["10:00"], en_txt: "A full surf morning with pick-up and drop-off included.", max: 6 }
  };
  var LOCAIS = { mat: "Matosinhos", leca: "Leça da Palmeira" };
  // Horário de exemplo: manhãs e fim da tarde em Matosinhos, meio do dia em Leça.
  function localPadrao(tipo, hora) { return tipo === "grupo" && (hora === "11:30" || hora === "15:00") ? "leca" : "mat"; }
  var INSTRUTORES = ["Rita", "Tiago", "Duarte", "Inês"]; // nomes de exemplo
  var NIVEIS = { zero: "Primeira vez", algumas: "Já fiz algumas aulas", apanha: "Já apanho ondas" };
  var METODOS = { dinheiro: "Dinheiro", mbway: "MB WAY", transferencia: "Transferência", cartao: "Cartão" };

  // ---------- datas (hora local do browser) ----------
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function hoje() { return iso(new Date()); }
  function somaDias(s, n) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); }
  function diaSemana(s) { return new Date(s + "T12:00:00").getDay(); }
  function agoraMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function minutos(h) { var a = h.split(":"); return +a[0] * 60 + +a[1]; }
  function jaPassou(data, hora) { var h = hoje(); return data < h || (data === h && minutos(hora) <= agoraMin()); }

  // ---------- estado ----------
  var S = null;
  function carregar() {
    try { S = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { S = null; }
    if (!S || S.v !== 1) { S = semente(); guardar(); }
    return S;
  }
  function guardar() { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} }
  function repor() { S = semente(); guardar(); return S; }

  function novoId(pre) { return pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function novaRef() {
    var c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 5; i++) r += c[Math.floor(Math.random() * c.length)];
    return "LO-" + r;
  }

  // Sessões fixas de um dia (grupo e experiência). As privadas criam-se ao marcar.
  function garantirDia(data) {
    if (!S.sessoes) S.sessoes = {};
    var mudou = false;
    ["grupo", "experiencia"].forEach(function (t) {
      TIPOS[t].horas.forEach(function (h, i) {
        var id = data + "_" + h + "_" + t;
        if (!S.sessoes[id]) {
          S.sessoes[id] = { id: id, data: data, hora: h, tipo: t, local: localPadrao(t, h),
            instr: INSTRUTORES[(i + diaSemana(data)) % INSTRUTORES.length], cap: TIPOS[t].cap, estado: "ativa" };
          mudou = true;
        }
      });
    });
    return mudou;
  }
  function sessoesDoDia(data) {
    garantirDia(data);
    return Object.keys(S.sessoes).map(function (k) { return S.sessoes[k]; })
      .filter(function (s) { return s.data === data; })
      .sort(function (a, b) { return a.hora < b.hora ? -1 : a.hora > b.hora ? 1 : a.tipo < b.tipo ? -1 : 1; });
  }
  function reservasDe(sid, estados) {
    estados = estados || ["confirmada"];
    return S.reservas.filter(function (r) { return r.sessao === sid && estados.indexOf(r.estado) >= 0; });
  }
  function ocupados(sid) { return reservasDe(sid).reduce(function (n, r) { return n + r.pessoas; }, 0); }
  function vagas(s) { return Math.max(0, s.cap - ocupados(s.id)); }
  function valor(r) {
    var s = S.sessoes[r.sessao], t = TIPOS[s ? s.tipo : "grupo"];
    return t.porPessoa ? t.preco * r.pessoas : t.preco;
  }

  // Marcação vinda do site (ou criada no painel).
  function marcar(d) {
    carregar();
    var sid = d.sessao;
    if (d.tipo === "privada") {
      sid = d.data + "_" + d.hora + "_privada_" + Math.random().toString(36).slice(2, 6);
      S.sessoes[sid] = { id: sid, data: d.data, hora: d.hora, tipo: "privada", local: d.local || "mat",
        instr: INSTRUTORES[Math.floor(Math.random() * INSTRUTORES.length)], cap: TIPOS.privada.cap, estado: "ativa" };
    }
    var s = S.sessoes[sid];
    if (!s || s.estado !== "ativa") return { erro: "Esta aula já não está disponível." };
    var cabe = vagas(s) >= d.pessoas;
    var r = { id: novoId("r"), ref: novaRef(), sessao: sid, nome: d.nome, email: d.email || "", tel: d.tel || "",
      pessoas: d.pessoas, nivel: d.nivel || "zero", nota: d.nota || "", recolha: d.recolha || "",
      estado: cabe ? "confirmada" : "espera", pag: { estado: "por pagar", metodo: d.metodo || "" },
      origem: d.origem || "site", criada: new Date().toISOString(), vista: d.origem === "painel", presenca: null };
    S.reservas.push(r);
    guardar();
    return { reserva: r, sessao: s };
  }

  // ---------- dados de exemplo ----------
  function semente() {
    var seed = 7;
    function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function escolhe(a) { return a[Math.floor(rnd() * a.length)]; }
    var nomes = ["Ana Ribeiro", "Tomás Silva", "Sophie Müller", "Jack Turner", "Inês Costa", "Lukas Weber", "Marta Sousa",
      "Emma Dubois", "Rui Almeida", "Hannah Schmidt", "Diogo Pereira", "Chloé Martin", "Beatriz Lopes", "Oliver Brown",
      "Carolina Faria", "Jonas Becker", "Sara Nunes", "Mia Fischer", "Pedro Matos", "Laura García", "Francisca Reis",
      "Noah Wilson", "Joana Pinto", "Felix Wagner"];
    var pessoasPorNome = {};
    nomes.forEach(function (n, i) {
      var base = n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, ".");
      pessoasPorNome[n] = { email: base + "@exemplo.com", tel: "+351 91" + (i % 10) + " 000 " + p2(10 + i) + "0",
        nivel: escolhe(["zero", "zero", "algumas", "algumas", "apanha"]) };
    });
    S = { v: 1, sessoes: {}, reservas: [], avisos: [], diasFechados: {}, alunos: {} };
    var h = hoje();
    for (var k = -3; k <= 10; k++) {
      var dia = somaDias(h, k);
      sessoesDoDia(dia).forEach(function (s) {
        var alvo = k > 6 ? 0 : Math.floor(rnd() * (s.tipo === "experiencia" ? 3 : 6));
        if (k === 1 && s.hora === "09:30") alvo = 9;   // uma aula cheia com lista de espera
        var ocup = 0, tent = 0, espN = 0;
        while (ocup < alvo && tent++ < 12) {
          var nome = escolhe(nomes), pp = pessoasPorNome[nome];
          var n = rnd() < 0.7 ? 1 : 2;
          var cheia = ocup + n > s.cap;
          if (cheia && espN++ >= 2) break;
          var passado = jaPassou(s.data, s.hora);
          var pago = passado || rnd() < 0.72;
          S.reservas.push({ id: novoId("r"), ref: novaRef(), sessao: s.id, nome: nome, email: pp.email, tel: pp.tel,
            pessoas: n, nivel: pp.nivel, nota: "", recolha: s.tipo === "experiencia" ? "Hotel na Baixa do Porto" : "",
            estado: cheia ? "espera" : "confirmada",
            pag: pago ? { estado: "pago", metodo: escolhe(["mbway", "mbway", "dinheiro", "transferencia", "cartao"]), data: somaDias(s.data, -1) } : { estado: "por pagar", metodo: "" },
            origem: rnd() < 0.7 ? "site" : "painel", criada: new Date(Date.now() - (5 - k) * 86400000).toISOString(),
            vista: k < 1 || rnd() < 0.9, presenca: passado ? rnd() > 0.08 : null });
          if (!cheia) ocup += n;
        }
      });
      // duas aulas privadas na semana
      if (k === 0 || k === 3) {
        var hp = k === 0 ? "16:00" : "10:30", sid = dia + "_" + hp + "_privada_d" + k;
        S.sessoes[sid] = { id: sid, data: dia, hora: hp, tipo: "privada", local: "mat", instr: "Duarte", cap: 3, estado: "ativa" };
        var nm = k === 0 ? "Oliver Brown" : "Francisca Reis";
        S.reservas.push({ id: novoId("r"), ref: novaRef(), sessao: sid, nome: nm, email: pessoasPorNome[nm].email,
          tel: pessoasPorNome[nm].tel, pessoas: k === 0 ? 1 : 2, nivel: "algumas", nota: k === 0 ? "Quer trabalhar o take-off." : "",
          recolha: "", estado: "confirmada", pag: { estado: k === 0 ? "pago" : "por pagar", metodo: k === 0 ? "mbway" : "" },
          origem: "site", criada: new Date().toISOString(), vista: k === 0, presenca: null });
      }
    }
    S.avisos.push({ id: novoId("a"), quando: new Date(Date.now() - 2 * 86400000).toISOString(), canal: "WhatsApp e email",
      assunto: "Aula de amanhã confirmada", texto: "Olá {nome}! A tua aula de amanhã às 09:30 em Matosinhos está confirmada. Traz fato de banho e toalha.",
      para: ["Ana Ribeiro", "Tomás Silva", "Sophie Müller"], demo: true });
    return S;
  }

  global.LDO = { CHAVE: CHAVE, TIPOS: TIPOS, LOCAIS: LOCAIS, INSTRUTORES: INSTRUTORES, NIVEIS: NIVEIS, METODOS: METODOS,
    carregar: carregar, guardar: guardar, repor: repor, get S() { return S; },
    hoje: hoje, somaDias: somaDias, diaSemana: diaSemana, jaPassou: jaPassou, minutos: minutos, p2: p2,
    garantirDia: garantirDia, sessoesDoDia: sessoesDoDia, reservasDe: reservasDe, ocupados: ocupados, vagas: vagas,
    valor: valor, marcar: marcar, novoId: novoId };
})(window);
