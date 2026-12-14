/* firma.js · Pauta
   1. Le dice al navegador el ancho real de las fotos de las cartas, para que elija bien el
   archivo. El sizes del HTML es el de la base, igual en todos los diseños, y cuenta con
   fotos pequeñas (104 px en el móvil): aquí van a todo el ancho de la carta y se verían
   borrosas. Son fotos en lazy: se hace antes de que se carguen. Sin JS, se quedan con el
   sizes de la base. No mueve nada (regla 3). */
(function () {
  document.querySelectorAll(".servicio__foto, .lamina img").forEach(function (foto) {
    if (foto.offsetWidth) foto.sizes = Math.ceil(foto.offsetWidth) + "px";
  });
})();

/* 2. En la página de cada servicio, la foto va de lado a lado y por detrás de la cabecera:
   en lo alto, la cabecera va sin fondo, como sobre la portada (regla 15). base.js solo lo
   hace con la foto de la portada y aquí quita la clase en cada aviso del scroll; este
   corre después, en el mismo fotograma, y la pone. Con el mismo umbral que usa base.js
   en estas páginas para esconderla (el alto de la cabecera): hasta el nombre hay foto de
   sobra, y el fondo cambia cuando ya se va. Sin JS, la cabecera va con fondo. */
(function () {
  var cabecera = document.querySelector(".cabecera");
  if (!cabecera || !document.querySelector(".categoria__foto")) return;
  var raiz = document.documentElement;
  var estabaOculta = false;
  var pedido = false;
  function mirar() {
    pedido = false;
    var arriba = window.scrollY <= cabecera.offsetHeight;
    if (arriba && estabaOculta) {
      // Vuelve de escondida a lo alto: el fondo se le quita antes de entrar.
      raiz.classList.add("cabecera-al-momento");
      setTimeout(function () { raiz.classList.remove("cabecera-al-momento"); }, 700);
    }
    raiz.classList.toggle("cabecera-sobre-foto", arriba);
    estabaOculta = raiz.classList.contains("cabecera-oculta");
  }
  function pedir() {
    if (!pedido) { pedido = true; requestAnimationFrame(mirar); }
  }
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  mirar();
})();
