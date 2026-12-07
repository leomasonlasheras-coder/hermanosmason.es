/* La cabecera se suelta del borde de arriba cuando acaba de esconderse (ver suelta.css):
   base.js pone cabecera-oculta; 650 ms después, si sigue oculta, cabecera-suelta. Al
   quitar cabecera-oculta se quita a la vez, y la cabecera baja enganchada. */
(function () {
  var raiz = document.documentElement, espera = null;
  function mira() {
    if (raiz.classList.contains("cabecera-oculta")) {
      if (!espera && !raiz.classList.contains("cabecera-suelta")) {
        espera = setTimeout(function () {
          espera = null;
          if (raiz.classList.contains("cabecera-oculta")) raiz.classList.add("cabecera-suelta");
        }, 650);
      }
    } else {
      clearTimeout(espera);
      espera = null;
      // Solo si la tiene: quitar una clase que no está también cuenta como cambio y
      // volvería a llamar a mira() sin fin.
      if (raiz.classList.contains("cabecera-suelta")) raiz.classList.remove("cabecera-suelta");
    }
  }
  new MutationObserver(mira).observe(raiz, { attributes: true, attributeFilter: ["class"] });
})();
