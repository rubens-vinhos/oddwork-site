// Linha de Onda · interações da página
(function () {
  document.documentElement.classList.add("js");

  // Título do topo: partir em letras para a entrada em onda.
  var t = document.querySelector(".titulo"), n = 0;
  if (t) t.querySelectorAll(".linha").forEach(function (linha) {
    (function partir(el) {
      [].slice.call(el.childNodes).forEach(function (no) {
        if (no.nodeType === 1) { partir(no); return; }
        var frag = document.createDocumentFragment();
        no.textContent.split(/(\s+)/).forEach(function (pal) {
          if (!pal) return;
          if (/^\s+$/.test(pal)) { frag.appendChild(document.createTextNode(" ")); return; }
          var w = document.createElement("span"); w.className = "palavra"; w.setAttribute("aria-hidden", "true");
          pal.split("").forEach(function (ch) {
            var l = document.createElement("span"); l.className = "letra"; l.textContent = ch;
            l.style.setProperty("--i", n++); w.appendChild(l);
          });
          frag.appendChild(w);
        });
        no.replaceWith(frag);
      });
    })(linha);
  });

  // Revelar secções ao descer, com pequeno atraso entre irmãos.
  var els = document.querySelectorAll(".revela");
  els.forEach(function (el) {
    var irmaos = [].filter.call(el.parentElement.children, function (x) { return x.classList.contains("revela"); });
    el.style.setProperty("--atraso", (irmaos.indexOf(el) % 4) * 0.08 + "s");
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visivel"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  } else els.forEach(function (el) { el.classList.add("visivel"); });

  // Enchimento dos botões a partir do ponto onde o rato entra.
  document.addEventListener("pointerover", function (e) {
    var b = e.target.closest && e.target.closest(".botao");
    if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty("--x", ((e.clientX - r.left) / r.width * 100) + "%");
    b.style.setProperty("--y", ((e.clientY - r.top) / r.height * 100) + "%");
  });

  // Reflexo dos botões de vidro segue o rato.
  document.addEventListener("pointermove", function (e) {
    var v = e.target.closest && e.target.closest(".vidro");
    if (!v) return;
    var r = v.getBoundingClientRect();
    v.style.setProperty("--x", (e.clientX - r.left) + "px");
    v.style.setProperty("--y", (e.clientY - r.top) + "px");
  }, { passive: true });

  // Bandeiras: escolher a língua (protótipo: marca a escolhida; a tradução das páginas vem depois).
  var linguas = document.querySelector(".topo__lingua");
  if (linguas) linguas.querySelectorAll("button").forEach(function (b, i) {
    b.addEventListener("click", function () {
      linguas.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      linguas.style.setProperty("--i", i);
      b.animate([{ transform: "scale(.8) rotate(0)" }, { transform: "scale(1.25) rotate(-10deg)" }, { transform: "scale(1)" }], { duration: 500, easing: "cubic-bezier(.34,1.56,.64,1)" });
    });
  });

  // Vídeo a abrir com o scroll (--f: 1 = janela pequena, 0 = ecrã inteiro).
  var filme = document.querySelector(".filme"), jan = filme && filme.querySelector(".filme__janela");
  if (filme) {
    var abrir = function () {
      var r = filme.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 1.4)));
      jan.style.setProperty("--f", (1 - p * p * (3 - 2 * p)).toFixed(4));
    };
    addEventListener("scroll", abrir, { passive: true }); addEventListener("resize", abrir); abrir();
  }

  // Setas das avaliações.
  var car = document.getElementById("carrossel");
  document.querySelectorAll("[data-seta]").forEach(function (b) {
    b.addEventListener("click", function () {
      var passo = car.querySelector(".opiniao").getBoundingClientRect().width + 16;
      car.scrollBy({ left: +b.dataset.seta * passo * 2, behavior: "smooth" });
    });
  });

  // Uma pergunta aberta de cada vez.
  var det = document.querySelectorAll(".perguntas__lista details");
  det.forEach(function (d) {
    d.addEventListener("toggle", function () { if (d.open) det.forEach(function (o) { if (o !== d) o.open = false; }); });
  });

  // Newsletter (protótipo: só confirma no ecrã).
  var f = document.getElementById("novidades");
  if (f) f.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = f.email.value.trim(), msg = f.querySelector(".novidades__msg");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Please enter a valid email."; f.email.focus(); return; }
    msg.textContent = "Thanks! You’re on the list.";
    f.reset();
  });
})();
