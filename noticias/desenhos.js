// Ilustrações da página /noticias: objetos com olhos, escolhidos pelo assunto da notícia.
window.DESENHOS = (function () {
  "use strict";
  var T = "#131A2B", B = "#fff", L = "#F26A21", A = "#FFC83D", Z = "#3D63E0", V = "#2FB67C", C = "#DDE3F0";

  function olho(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + B + '" stroke="' + T + '" stroke-width="3"/>' +
      '<circle class="pupila" cx="' + x + '" cy="' + y + '" r="' + r * 0.48 + '" fill="' + T + '"/>';
  }
  function olhos(x, y, r, afast) { return olho(x - afast, y, r) + olho(x + afast, y, r); }
  function boca(x, y, l, seria) {
    return '<path d="M' + (x - l) + " " + y + (seria ? "h" + l * 2 : "q" + l + " " + l * 1.1 + " " + l * 2 + " 0") + '" fill="none" stroke="' + T + '" stroke-width="5" stroke-linecap="round"/>';
  }

  // Cada desenho vive em 240 x 180.
  var D = {
    robo: function (s) { return '<path d="M120 48V26" stroke="' + T + '" stroke-width="6"/><circle cx="120" cy="22" r="10" fill="' + L + '"/><rect x="46" y="82" width="18" height="38" rx="9" fill="' + L + '"/><rect x="176" y="82" width="18" height="38" rx="9" fill="' + L + '"/><rect x="60" y="46" width="120" height="104" rx="28" fill="' + B + '"/><rect x="74" y="64" width="92" height="50" rx="22" fill="' + Z + '"/>' + olhos(120, 89, 14, 22) + boca(120, 127, 14, s); },
    chip: function (s) { var p = ""; for (var i = 0; i < 4; i++) { var k = 82 + i * 22; p += '<path d="M' + k + " 24v132M54 " + (k - 30) + 'h132" stroke="' + T + '" stroke-width="7" stroke-linecap="round"/>'; } return p + '<rect x="66" y="36" width="108" height="108" rx="18" fill="' + V + '"/><rect x="80" y="50" width="80" height="80" rx="12" fill="' + B + '"/>' + olhos(120, 82, 12, 17) + boca(120, 106, 10, s); },
    cadeado: function (s) { return '<path d="M86 82V60a34 34 0 0 1 68 0v22" fill="none" stroke="' + T + '" stroke-width="15"/><rect x="62" y="76" width="116" height="86" rx="22" fill="' + L + '"/>' + olhos(120, 108, 14, 21) + boca(120, 138, 11, s); },
    nuvem: function (s) { return '<path d="M74 138a34 34 0 0 1-3-68 50 50 0 0 1 95-10 39 39 0 0 1 4 78z" fill="' + B + '"/>' + olhos(119, 92, 13, 21) + boca(119, 115, 12, s) + '<path d="M84 150l-7 14M120 150l-7 14M156 150l-7 14" stroke="' + Z + '" stroke-width="8" stroke-linecap="round"/>'; },
    moeda: function (s) { return '<ellipse cx="120" cy="158" rx="62" ry="13" fill="' + T + '" opacity=".14"/><circle cx="128" cy="90" r="62" fill="#D9560F"/><circle cx="118" cy="90" r="62" fill="' + L + '"/><circle cx="118" cy="90" r="48" fill="' + A + '"/>' + olhos(118, 82, 13, 18) + boca(118, 108, 12, s); },
    telemovel: function (s) { return '<rect x="78" y="14" width="84" height="152" rx="18" fill="' + T + '"/><rect x="86" y="26" width="68" height="128" rx="10" fill="' + B + '"/><rect x="86" y="26" width="68" height="34" fill="' + Z + '"/>' + olhos(120, 88, 12, 16) + boca(120, 114, 10, s) + '<rect x="104" y="138" width="32" height="6" rx="3" fill="' + C + '"/>'; },
    janela: function (s) { return '<rect x="36" y="30" width="168" height="124" rx="18" fill="' + B + '"/><path d="M36 62V48a18 18 0 0 1 18-18h132a18 18 0 0 1 18 18v14z" fill="' + T + '"/><circle cx="56" cy="46" r="5" fill="' + L + '"/><circle cx="72" cy="46" r="5" fill="' + A + '"/><circle cx="88" cy="46" r="5" fill="' + V + '"/>' + olhos(120, 97, 15, 25) + boca(120, 128, 14, s); },
    portatil: function (s) { return '<rect x="54" y="28" width="132" height="98" rx="14" fill="' + T + '"/><rect x="64" y="38" width="112" height="78" rx="7" fill="' + V + '"/>' + olhos(120, 70, 14, 22) + boca(120, 96, 12, s) + '<path d="M34 128h172l-10 20a8 8 0 0 1-7 4H51a8 8 0 0 1-7-4z" fill="' + B + '"/><rect x="100" y="128" width="40" height="7" rx="3.5" fill="' + C + '"/>'; },
    loja: function (s) { var t = ""; for (var i = 0; i < 6; i++) t += '<path d="M' + (42 + i * 26) + " 44h26v30a13 13 0 0 1-26 0z" + '" fill="' + (i % 2 ? B : L) + '"/>'; return '<rect x="54" y="62" width="132" height="92" fill="' + A + '"/><rect x="42" y="30" width="156" height="18" rx="6" fill="' + T + '"/>' + t + olhos(106, 112, 13, 19) + boca(106, 137, 10, s) + '<path d="M148 154v-44a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v44z" fill="' + T + '"/><circle cx="156" cy="132" r="3" fill="' + A + '"/>'; },
    grafico: function (s) { return '<rect x="48" y="104" width="38" height="50" rx="8" fill="' + B + '"/><rect x="154" y="34" width="38" height="120" rx="8" fill="' + Z + '"/><rect x="94" y="62" width="52" height="92" rx="10" fill="' + L + '"/>' + olhos(120, 90, 11, 13) + boca(120, 114, 9, s) + '<path d="M36 158h168" stroke="' + T + '" stroke-width="7" stroke-linecap="round"/>'; },
    globo: function (s) { return '<ellipse cx="120" cy="92" rx="102" ry="26" transform="rotate(-24 120 92)" fill="none" stroke="' + A + '" stroke-width="8"/><circle cx="120" cy="90" r="60" fill="' + Z + '"/><path d="M74 52c20-4 34 6 28 20s-30 8-39 20a60 60 0 0 1 11-40zM142 34c24 10 38 32 38 56-14 4-30-4-26-20s-18-18-12-36zM96 145c2-14 20-16 34-12s14 12 8 15a60 60 0 0 1-42-3z" fill="' + V + '"/>' + olhos(120, 88, 14, 21) + boca(120, 115, 12, s); },
    carta: function (s) { return '<rect x="42" y="42" width="156" height="106" rx="14" fill="' + B + '"/><path d="M46 48l66 48a14 14 0 0 0 16 0l66-48a14 14 0 0 0-10-6H56a14 14 0 0 0-10 6z" fill="' + L + '"/>' + olhos(120, 78, 13, 20) + boca(120, 122, 12, s); },
    cone: function (s) { return '<rect x="50" y="144" width="140" height="18" rx="8" fill="' + T + '"/><path d="M104 24a8 8 0 0 1 8-6h16a8 8 0 0 1 8 6l36 120H68z" fill="' + L + '"/><path d="M94 58h52l9 30H85zM77 114h86l9 30H68z" fill="' + B + '"/>' + olhos(120, 88, 13, 17) + boca(120, 128, 10, s); },
    chave: function (s) { return '<g transform="rotate(-16 120 90) translate(-22 -14) scale(1.16)"><circle cx="86" cy="90" r="46" fill="' + A + '"/><path d="M128 78h76a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-6v20h-18v-20h-12v14h-18v-14h-22z" fill="' + A + '"/>' + olhos(86, 84, 13, 18) + boca(86, 110, 11, s) + '</g>'; }
  };

  // A primeira regra que bater manda; o tema serve de reserva.
  var REGRAS = [
    [/falha|interrup|queda|avaria|indispon|apag[ãa]o|em baixo/i, "cone"],
    [/ciberataq|malware|malicios|v[íi]rus|pirat|hacker|vulnerab|ransom/i, "cadeado"],
    [/encripta|palavra-passe|autentica|credenci|chaves?\b/i, "chave"],
    [/seguran[çc]a|privacidade|rgpd/i, "cadeado"],
    [/nuvem|cloud|azure|aws|alojamento|servidor/i, "nuvem"],
    [/e-?mail|correio|newsletter|\bspf\b/i, "carta"],
    [/\bchips?\b|nvidia|processador|semicondutor|\bgpu/i, "chip"],
    [/telem[óo]ve|iphone|android|smartphone|whatsapp|aplica[çc][ãa]o m[óo]vel/i, "telemovel"],
    [/receita|fatura[çc]|lucro|vendas|crescimento|abrandamento|a[çc][õo]es|bolsa/i, "grafico"],
    [/pagament|milh[õo]|investiment|pre[çc]o|financ|d[óo]lar|euros?\b|taxa/i, "moeda"],
    [/loja|com[ée]rcio|retalho|amazon|shopify/i, "loja"],
    [/browser|navegador|chrome|firefox|safari|site|google/i, "janela"],
    [/c[óo]digo|programador|github|open source|software/i, "portatil"],
    [/europ|\beua\b|china|govern|lei\b|regula/i, "globo"],
    [/intelig[êe]ncia artificial|\bia\b|openai|chatgpt|gemini|claude|agentes/i, "robo"]
  ];
  var POR_TEMA = { ia: ["robo", "chip"], web: ["janela", "globo"], software: ["portatil", "janela"], negocios: ["loja", "grafico", "moeda"] };
  var GRAVE = /mort[eo]|v[íi]tima|despedi|crime|guerra|suic|abus|falha|ataque|malicios/i;
  var FUNDOS = ["#FFD3BA", "#C9DBFF", "#BFEBD6", "#FFE39A", "#DCD3FF"];

  // Desenho e cor de cada notícia: evita repetir o mesmo enquanto houver alternativa.
  function distribuir(noticias) {
    var usados = {};
    noticias.forEach(function (n, i) {
      var texto = n.titulo + " " + n.resumo;
      var opcoes = REGRAS.filter(function (r) { return r[0].test(n.titulo); }).concat(REGRAS.filter(function (r) { return r[0].test(n.resumo); }))
        .map(function (r) { return r[1]; }).concat(POR_TEMA[n.tema] || ["portatil"]);
      var melhor = opcoes[0];
      opcoes.forEach(function (o) { if ((usados[o] || 0) < (usados[melhor] || 0)) melhor = o; });
      usados[melhor] = (usados[melhor] || 0) + 1;
      n.desenho = melhor; n.fundo = FUNDOS[i % FUNDOS.length]; n.grave = GRAVE.test(texto);
    });
  }

  function svg(miolo, caixa) { return '<svg viewBox="' + (caixa || "0 0 240 180") + '" aria-hidden="true" focusable="false">' + miolo + "</svg>"; }
  function cto() {
    return svg('<circle cx="50" cy="50" r="50" fill="' + L + '"/><path d="M16 42C16 20 32 10 50 10s34 10 34 32c-12-2-20-8-24-14-8 8-26 14-44 14z" fill="' + T + '"/>' +
      '<g fill="' + B + '" stroke="' + T + '" stroke-width="5"><rect x="17" y="41" width="28" height="22" rx="7"/><rect x="55" y="41" width="28" height="22" rx="7"/><path d="M45 50h10"/></g>' +
      '<circle class="pupila" cx="31" cy="52" r="5" fill="' + T + '"/><circle class="pupila" cx="69" cy="52" r="5" fill="' + T + '"/><path d="M39 74q11 10 22 0" fill="none" stroke="' + T + '" stroke-width="5" stroke-linecap="round"/>', "0 0 100 100");
  }

  return { distribuir: distribuir, noticia: function (n) { return svg(D[n.desenho](n.grave)); }, cto: cto, todos: Object.keys(D) };
})();
