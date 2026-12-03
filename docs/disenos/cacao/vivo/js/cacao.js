/* Cacao: el movimiento solo si la visitante no pide menos, y el menú del móvil. */
(function () {
  var raiz = document.documentElement;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    raiz.classList.add("con-movimiento");
  }

  var boton = document.querySelector(".cabecera__menu");
  var menu = document.getElementById("menu");
  if (!boton || !menu) return;

  function abrir(si) {
    boton.setAttribute("aria-expanded", String(si));
    boton.textContent = si ? "Cerrar" : "Menú";
    raiz.classList.toggle("menu-abierto", si);
  }
  boton.addEventListener("click", function () {
    abrir(boton.getAttribute("aria-expanded") !== "true");
  });
  menu.addEventListener("click", function (e) {
    if (e.target.closest("a")) abrir(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && raiz.classList.contains("menu-abierto")) {
      abrir(false);
      boton.focus();
    }
  });
})();
