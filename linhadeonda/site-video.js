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

// ================= Menu, topo fixo, paralaxe e animações (v6) =================
(function () {
  var parado = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Menu em ecrã inteiro ----
  var botao = document.querySelector(".topo__abrir"), menu = document.getElementById("menu-tel");
  function abrir(sim) {
    if (!menu) return;
    botao.setAttribute("aria-expanded", sim); botao.setAttribute("aria-label", sim ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-aberto", sim);
    if (sim) { menu.hidden = false; requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add("aberto"); }); }); setTimeout(function () { var a = menu.querySelector(".menu-tel__fechar"); if (a) a.focus({ preventScroll: true }); }, 350); }
    else { menu.classList.remove("aberto"); setTimeout(function () { if (!menu.classList.contains("aberto")) menu.hidden = true; }, parado ? 0 : 700); }
  }
  if (botao && menu) {
    botao.addEventListener("click", function () { abrir(botao.getAttribute("aria-expanded") !== "true"); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) abrir(false); if (e.target.closest(".menu-tel__fechar")) { abrir(false); botao.focus(); } });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("aberto")) { abrir(false); botao.focus(); } });
  }

  // ---- Topo fixo, vídeo em paralaxe e título a sair ao descer ----
  var hero = document.querySelector(".hero"), topo = document.querySelector(".topo"), video = document.querySelector(".hero__video"),
      corpo = document.querySelector(".hero__corpo"), fundos = document.querySelectorAll("[data-paralaxe]"), pedido = false;
  function aoDescer() {
    pedido = false;
    var y = scrollY, h = hero ? hero.offsetHeight : innerHeight;
    if (topo && !document.body.classList.contains("menu-aberto")) topo.classList.toggle("fixo", y > h * 0.7);
    if (!parado && y < h) {
      if (video) video.style.translate = "0 " + (y * 0.35).toFixed(1) + "px";
      if (corpo) { corpo.style.opacity = Math.max(0, 1 - y / (h * 0.55)).toFixed(3); corpo.style.translate = "0 " + (y * 0.18).toFixed(1) + "px"; }
    }
    if (!parado) fundos.forEach(function (f) {
      var r = f.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) f.style.setProperty("--py", ((r.top + r.height / 2 - innerHeight / 2) * -0.15).toFixed(1) + "px");
    });
  }
  addEventListener("scroll", function () { if (!pedido) { pedido = true; requestAnimationFrame(aoDescer); } }, { passive: true });
  addEventListener("resize", aoDescer); aoDescer();

  // ---- Títulos das secções: palavras atrás de máscaras ----
  var titulos = [].slice.call(document.querySelectorAll("h2.titulo"));
  titulos.forEach(function (t) {
    var w = 0;
    (function partir(el) {
      [].slice.call(el.childNodes).forEach(function (no) {
        if (no.nodeType === 1) { if (no.tagName !== "BR") partir(no); return; }
        if (no.nodeType !== 3 || !no.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        no.textContent.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
          var m = document.createElement("span"), s = document.createElement("span");
          m.className = "masc"; s.className = "pal"; s.textContent = p; s.style.setProperty("--w", w++);
          m.appendChild(s); frag.appendChild(m);
        });
        no.replaceWith(frag);
      });
    })(t);
  });

  // ---- Números a contar ----
  function contar(b) {
    var txt = b.textContent, m = txt.match(/^([^\d]*)([\d][\d,.]*)(.*)$/);
    if (!m || /since/i.test(txt)) return;
    var alvo = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length, virg = m[2].indexOf(",") >= 0, t0 = performance.now();
    function fmt(v) { var s = v.toFixed(dec); return virg ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s; }
    (function passo(t) {
      var p = Math.min(1, (t - t0) / 1600), e = 1 - Math.pow(1 - p, 4);
      b.textContent = m[1] + fmt(alvo * e) + m[3];
      if (p < 1) requestAnimationFrame(passo);
    })(t0);
  }

  // ---- Disparar animações quando cada coisa entra no ecrã (verificação direta, fiável mesmo a descer depressa) ----
  var pend = [];
  titulos.forEach(function (t) { pend.push([t, function () { t.classList.add("mostra"); }]); });
  document.querySelectorAll(".foto-revela").forEach(function (f) { pend.push([f, function () { f.classList.add("visivel"); }]); });
  document.querySelectorAll(".numeros b").forEach(function (b) { pend.push([b, function () { if (!parado) contar(b); }]); });
  document.querySelectorAll(".cartoes").forEach(function (c) { pend.push([c, function () { c.classList.add("visivel-grupo"); }]); });
  function verificar() {
    var lim = innerHeight * 0.9;
    pend = pend.filter(function (p) {
      var r = p[0].getBoundingClientRect();
      if (r.top < lim && r.bottom > 0 || r.bottom <= 0) { p[1](); return false; }
      return true;
    });
  }
  var pv = false;
  addEventListener("scroll", function () { if (!pv) { pv = true; requestAnimationFrame(function () { pv = false; verificar(); }); } }, { passive: true });
  addEventListener("resize", verificar);
  if (document.documentElement.classList.contains("a-carregar")) setTimeout(verificar, 1800); else verificar();
  setTimeout(verificar, 300);
})();
