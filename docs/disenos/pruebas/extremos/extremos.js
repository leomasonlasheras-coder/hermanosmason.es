/* Prueba "del color de lo que pasa" (07-12-2026).

   Safari 26 pinta la franja de la hora (arriba) y la de la dirección (abajo) con el
   fondo de un elemento fijo, opaco y de lado a lado que toque ese borde; si no hay
   ninguno, con el fondo de la página. Aquí, dos tiras de 12 px pegadas a los bordes,
   que asoman 4 px y toman el color de lo que hay en ese borde: la sección, la
   cabecera, la foto de la portada con su velo o el cristal de la barra de reservar.
   Safari las vuelve a mirar al desplazar. */
(function () {
  var raiz = document.documentElement;
  var arriba = document.querySelector(".extremo--arriba");
  var abajo = document.querySelector(".extremo--abajo");
  if (!arriba || !abajo) return;

  // Cualquier color de CSS (también var() y color-mix) a [r, g, b, a], con a de 0 a 1.
  var lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = 1;
  var ctx = lienzo.getContext("2d", { willReadFrequently: true });
  var sonda = document.createElement("i");
  sonda.style.display = "none";
  document.body.appendChild(sonda);
  function pixel(computado) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "rgba(0, 0, 0, 0)";
    ctx.fillStyle = computado;
    ctx.fillRect(0, 0, 1, 1);
    var d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  }
  function color(css) {
    sonda.style.backgroundColor = "";
    sonda.style.backgroundColor = css;
    return pixel(getComputedStyle(sonda).backgroundColor);
  }
  function conAlfa(c, a) { return [c[0], c[1], c[2], a]; }
  // Las capas van de arriba abajo; se pintan sobre la base, de la de abajo a la de arriba.
  function componer(base, capas) {
    var r = base.slice(0, 3);
    for (var i = capas.length - 1; i >= 0; i--) {
      var c = capas[i], a = c[3];
      r = [r[0] * (1 - a) + c[0] * a, r[1] * (1 - a) + c[1] * a, r[2] * (1 - a) + c[2] * a];
    }
    return "rgb(" + r.map(Math.round).join(", ") + ")";
  }

  // El color de la foto a esa altura de la pantalla (object-fit: cover), media de una
  // franja de lado a lado.
  function colorFoto(img, y) {
    if (!img || !img.complete || !img.naturalWidth) return null;
    try {
      var r = img.getBoundingClientRect(), nw = img.naturalWidth, nh = img.naturalHeight;
      var escala = Math.max(r.width / nw, r.height / nh);
      var fy = parseFloat(getComputedStyle(img).objectPosition.split(" ")[1] || "50%") / 100;
      var desplazado = (r.height - nh * escala) * (isNaN(fy) ? .5 : fy);
      var alto = Math.max(4, 24 / escala);
      var iy = (y - r.top - desplazado) / escala;
      iy = Math.min(Math.max(iy - alto / 2, 0), nh - alto);
      var c = document.createElement("canvas");
      c.width = 8; c.height = 2;
      var x = c.getContext("2d");
      x.drawImage(img, 0, iy, nw, alto, 0, 0, 8, 2);
      var d = x.getImageData(0, 0, 8, 2).data, s = [0, 0, 0];
      for (var i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; }
      var n = d.length / 4;
      return [s[0] / n, s[1] / n, s[2] / n, 1];
    } catch (e) { return null; }
  }

  // La portada de la base (data-portada="velo"): la foto con su velo, más espeso arriba
  // (14rem) y abajo.
  function colorPortada(foto, y, capas) {
    var velo = color("var(--velo)");
    var r = foto.getBoundingClientRect();
    var rem = parseFloat(getComputedStyle(raiz).fontSize) || 16;
    var desdeArriba = Math.max(0, y - r.top);
    var desdeAbajo = Math.max(0, (r.bottom - y) / r.height);
    var aArriba = .5 * Math.max(0, 1 - desdeArriba / (14 * rem));
    var aAbajo = desdeAbajo < .4 ? .4 - desdeAbajo / .4 * .2 : Math.max(0, .2 - (desdeAbajo - .4) / .3 * .2);
    var base = colorFoto(foto.querySelector("img"), y) || conAlfa(velo, 1);
    return componer(base, capas.concat([conAlfa(velo, aArriba), conAlfa(velo, aAbajo), conAlfa(velo, .46)]));
  }

  function colorEn(y) {
    var pila = document.elementsFromPoint(innerWidth / 2, y);
    var capas = [];
    for (var i = 0; i < pila.length; i++) {
      var el = pila[i];
      if (el.classList.contains("extremo")) continue;
      if (el.classList.contains("reservar-fijo")) {
        // El cristal, en el borde de abajo: el papel al 65 %.
        capas.push(conAlfa(color("var(--papel)"), .65));
        continue;
      }
      var foto = el.closest && el.closest(".portada__foto");
      if (foto) return colorPortada(foto, y, capas);
      // Solo cuenta lo que va casi de lado a lado (como mira Safari): un botón, una
      // tarjeta o una foto que pase por el centro no tiñe la franja entera.
      if (el.getBoundingClientRect().width < innerWidth * .8) continue;
      var c = pixel(getComputedStyle(el).backgroundColor);
      if (c[3] === 0) continue;
      if (c[3] < 1) { capas.push(c); continue; }
      return componer(c, capas);
    }
    return componer(color("var(--papel)"), capas);
  }

  var pendiente = false;
  function actualiza() {
    pendiente = false;
    arriba.style.backgroundColor = colorEn(1);
    abajo.style.backgroundColor = colorEn(innerHeight - 2);
  }
  function pide() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(actualiza);
  }
  actualiza();
  addEventListener("scroll", pide, { passive: true });
  addEventListener("resize", pide);
  addEventListener("load", pide);
  document.querySelectorAll("img").forEach(function (img) { img.addEventListener("load", pide); });
  // La cabecera y la barra se mueven con clases en <html>: al cambiar y al acabar.
  new MutationObserver(function () { pide(); setTimeout(pide, 700); })
    .observe(raiz, { attributes: true, attributeFilter: ["class"] });
})();
