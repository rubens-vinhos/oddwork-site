// Ecrã de carregamento (ver carregador.css). Corre logo a seguir ao .carregador.
(function () {
  var d = document.documentElement, el = document.querySelector("[data-carregador]");
  if (!el) return;
  var simbolo = el.querySelector(".carregador__simbolo"), onda = el.querySelector(".carregador__onda");
  var inicio = performance.now(), minimo = 1700;
  function fim() { d.classList.remove("a-carregar", "a-revelar"); }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return fim();

  var p = 0, pronta = false;
  (function avancar() {
    if (!d.classList.contains("a-carregar")) return;
    p = pronta ? 1 : p + (0.9 - p) * 0.05;
    onda.style.setProperty("--p", p.toFixed(3));
    if (p < 1) requestAnimationFrame(avancar);
  })();

  // Espera que o logo 3D desenhe o primeiro frame (no máximo 2 s).
  function esperarLogo(feito) {
    var palco = document.getElementById("palco"), limite = performance.now() + 2000;
    if (!palco) return feito();
    (function ver() { if (palco.classList.contains("pronto") || performance.now() > limite) feito(); else setTimeout(ver, 60); })();
  }
  function voar() {
    var palco = document.querySelector(".topo__marca img"), a = simbolo.getBoundingClientRect();
    if (!palco || !a.width) return;
    var b = palco.getBoundingClientRect();
    if (!b.width || b.bottom < 0 || b.top > innerHeight) return;
    simbolo.style.setProperty("--tx", (b.left + b.width / 2 - (a.left + a.width / 2)) + "px");
    simbolo.style.setProperty("--ty", (b.top + b.height / 2 - (a.top + a.height / 2)) + "px");
    simbolo.style.setProperty("--s", (b.width / a.width).toFixed(3));
  }
  function revelar() {
    if (pronta) return; pronta = true;
    var falta = Math.max(0, minimo - (performance.now() - inicio));
    setTimeout(function () { voar(); d.classList.add("a-revelar"); setTimeout(fim, 1200); }, falta + 200);
  }
  function aoCarregar() { esperarLogo(revelar); }
  if (document.readyState === "complete") aoCarregar(); else addEventListener("load", aoCarregar, { once: true });
  setTimeout(revelar, 6000); // rede lenta: mostra o site na mesma
})();
