/* Cacao: el movimiento solo si la visitante no pide menos, la cabecera que se aclara
   sobre la foto y se aparta al bajar, y el menú del móvil. */
(function () {
  var raiz = document.documentElement;
  var reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducido) raiz.classList.add("con-movimiento");

  /* La cabecera (regla 15 de la galería): sin fondo en lo alto de la página (los
     primeros 10 px: más abajo, lo de la portada ya le pasa por detrás), sobre la foto
     de la portada, donde la foto va oscurecida; más abajo, con su fondo. Al bajar se esconde y al subir vuelve. El fondo no cambia
     mientras se mueve: se le pone cuando ya está escondida (el retraso va en el CSS) y
     se le quita antes de que vuelva. En lo alto, con el menú abierto o con el foco del
     teclado dentro, a la vista; con menos movimiento, no se esconde. */
  var cabecera = document.querySelector(".cabecera");
  var conFoto = !!document.querySelector(".portada__foto");
  if (cabecera) {
    var antes = window.scrollY;
    var pedido = false;
    var mirarCabecera = function () {
      pedido = false;
      var y = window.scrollY;
      var alto = cabecera.offsetHeight;
      /* Lo alto: con foto, los primeros 10 px; sin foto, el alto de la cabecera. */
      var enLoAlto = function (v) { return conFoto ? v < 10 : v <= alto; };
      if (enLoAlto(y)) {
        /* Vuelve de escondida a lo alto: el fondo se quita antes de que se vea. */
        if (conFoto && raiz.classList.contains("cabecera-oculta")) {
          raiz.classList.add("cabecera-al-momento");
          setTimeout(function () { raiz.classList.remove("cabecera-al-momento"); }, 700);
        }
        raiz.classList.remove("cabecera-oculta");
        raiz.classList.toggle("cabecera-sobre-foto", conFoto);
        antes = y;
        return;
      }
      /* El rebote del final en el iPhone (la página se pasa y vuelve) no cuenta: si no,
         la cabecera salía y se iba de golpe. */
      if (y > document.documentElement.scrollHeight - window.innerHeight) return;
      /* Para cambiar de sentido hay que mover 20 px: los ajustes del dedo no la mueven.
         Al salir de lo alto bajando se esconde a la vez que pierde la foto, sin esperar:
         así el CSS le pone el fondo cuando ya no se ve. */
      var desdeArriba = enLoAlto(antes);
      if (!desdeArriba && Math.abs(y - antes) < 20) return;
      var baja = y > antes;
      antes = y;
      if (!baja) raiz.classList.remove("cabecera-oculta");
      else if (!reducido && !raiz.classList.contains("menu-abierto") && !cabecera.querySelector(":focus-visible")) {
        raiz.classList.add("cabecera-oculta");
      }
      raiz.classList.remove("cabecera-sobre-foto");
    };
    var pedir = function () {
      if (!pedido) { pedido = true; requestAnimationFrame(mirarCabecera); }
    };
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    cabecera.addEventListener("focusin", function () { raiz.classList.remove("cabecera-oculta"); });
    mirarCabecera();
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
