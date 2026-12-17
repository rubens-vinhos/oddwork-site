// Páginas sem o aviso de cookies: lê a escolha já guardada.
(function () {
  try {
    var c = JSON.parse(localStorage.getItem("oddwork-cookies"));
    window.oddworkConsentimento = c && c.v === 2 ? c : null;
  } catch (e) { window.oddworkConsentimento = null; }
})();
