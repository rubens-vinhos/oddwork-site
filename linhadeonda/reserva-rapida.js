// Linha de Onda · bloco "Book a lesson" da página inicial: mostra as próximas horas livres.
(function () {
  "use strict";
  var L = window.LDO, caixa = document.getElementById("reservar-dias"), tiposEl = document.getElementById("reservar-tipos");
  if (!L || !caixa) return;
  L.carregar();
  var NOMES = { grupo: "Group", privada: "Private", experiencia: "Surf Experience" };
  var DIAS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MESES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var tipo = "grupo", MOSTRAR = 5;

  function opcoes(d) {
    if (L.S.diasFechados[d]) return null;
    if (tipo === "privada") return L.TIPOS.privada.horas.filter(function (h) { return !L.jaPassou(d, h); }).map(function (h) {
      var n = L.sessoesDoDia(d).filter(function (s) { return s.tipo === "privada" && s.hora === h && s.estado === "ativa"; }).length;
      return n < 2 ? { hora: h, url: "marcar.html?aula=privada&data=" + d + "&hora=" + h, vagas: null } : null;
    }).filter(Boolean);
    return L.sessoesDoDia(d).filter(function (s) { return s.tipo === tipo && s.estado === "ativa" && !L.jaPassou(s.data, s.hora); })
      .map(function (s) { return { hora: s.hora, url: "marcar.html?aula=" + tipo + "&sessao=" + encodeURIComponent(s.id), vagas: L.vagas(s), local: L.LOCAIS[s.local] }; });
  }
  function desenharTipos() {
    tiposEl.innerHTML = Object.keys(NOMES).map(function (k) {
      return '<button type="button" role="radio" data-t="' + k + '" aria-checked="' + (k === tipo) + '">' + NOMES[k] + "<small>" + L.TIPOS[k].preco + "€</small></button>";
    }).join("");
  }
  function desenhar() {
    var h = L.hoje(), html = "", n = 0;
    for (var i = 0; i < 21 && n < MOSTRAR; i++) {
      var d = L.somaDias(h, i), op = opcoes(d);
      if (op && !op.length) continue; // dias sem horas (já passaram) não aparecem
      var dd = new Date(d + "T12:00:00"), nome = i === 0 ? "Today" : i === 1 ? "Tomorrow" : DIAS[dd.getDay()];
      html += '<div class="rdia"><h3>' + nome + "<small>" + dd.getDate() + " " + MESES[dd.getMonth()] + "</small></h3>";
      if (!op) html += '<p class="rdia__nada">No lessons: ' + L.S.diasFechados[d].replace(/[<>&]/g, "") + "</p>";
      else html += op.map(function (o) {
        var cheia = o.vagas === 0;
        return '<a class="slot' + (cheia ? " slot--cheia" : "") + '" href="' + o.url + '"><b>' + o.hora + "</b><small>" + (o.local || "Matosinhos or Leça") + "</small>" +
          '<span class="' + (o.vagas !== null && o.vagas > 0 && o.vagas <= 2 ? "poucas" : "") + '">' + (o.vagas === null ? "Available" : cheia ? "Full · waiting list" : o.vagas + (o.vagas === 1 ? " spot left" : " spots left")) + "</span></a>";
      }).join("");
      html += "</div>"; n++;
    }
    L.guardar();
    caixa.innerHTML = html || '<p class="rdia__nada">No free times right now. Send us a message on WhatsApp.</p>';
  }
  tiposEl.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.dataset.t === tipo) return;
    tipo = b.dataset.t; desenharTipos(); desenhar();
  });
  tiposEl.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var k = Object.keys(NOMES), i = k.indexOf(tipo) + (e.key === "ArrowRight" ? 1 : -1);
    tipo = k[(i + k.length) % k.length]; desenharTipos(); desenhar(); tiposEl.querySelector('[data-t="' + tipo + '"]').focus();
  });
  addEventListener("storage", function (e) { if (e.key === L.CHAVE) { L.carregar(); desenhar(); } });
  addEventListener("pageshow", function (e) { if (e.persisted) { L.carregar(); desenhar(); } });
  desenharTipos(); desenhar();
})();
