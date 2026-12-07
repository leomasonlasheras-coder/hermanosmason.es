/* firma.js · Pauta
   La foto de la fachada, de fondo de «Reserva tu cita» y del pie a la vez (firma.css):
   mide el bloque de reservar y el pie, y pone en <html> el alto del bloque
   (--cierre-reservar), el de los dos juntos (--cierre-alto) y la clase .cierre-con-foto.
   Vuelve a medir si cambian de alto (la ventana, las letras al cargar). Sin el bloque
   (las legales) o sin ResizeObserver, no hace nada: el pie se queda en negro liso.
   No mueve nada: con movimiento reducido es igual (regla 3). */
(function () {
  var cierre = document.querySelector(".reservar");
  var pie = document.querySelector(".pie");
  if (!cierre || !pie || !window.ResizeObserver) return;
  var raiz = document.documentElement;

  function medir() {
    var a = cierre.getBoundingClientRect();
    var b = pie.getBoundingClientRect();
    raiz.style.setProperty("--cierre-reservar", Math.round(a.height) + "px");
    // A la baja: un píxel de más alargaría la página.
    raiz.style.setProperty("--cierre-alto", Math.floor(b.bottom - a.top) + "px");
  }

  medir();
  raiz.classList.add("cierre-con-foto");
  var observador = new ResizeObserver(medir);
  observador.observe(cierre);
  observador.observe(pie);
})();
