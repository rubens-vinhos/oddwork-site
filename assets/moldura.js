// Páginas da equipa: não funcionam dentro de outro site (evita cliques enganados por cima do painel).
if (self !== top) {
  document.documentElement.style.display = "none";
  try { top.location = self.location.href; } catch (e) { /* o outro site não deixa sair: fica escondida */ }
}
