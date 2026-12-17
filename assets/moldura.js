// As páginas não funcionam dentro de outro site: evita cliques enganados por cima de formulários e painéis.
if (self !== top) {
  document.documentElement.style.display = "none";
  try { top.location = self.location.href; } catch (e) { /* o outro site não deixa sair: fica escondida */ }
}
