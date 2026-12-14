/* Cacao: el movimiento solo si la visitante no pide menos, la cabecera que se aclara
   sobre la foto y se aparta al bajar, el botón de reservar del móvil (no sale en la
   portada ni al final, y "Llamar" solo en horario), las mayúsculas con tildes y palabras largas,
   y el menú del móvil. */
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

  /* El botón de reservar del móvil (regla 16 de la galería, 05-12-2026). Sale con
     barra-a-la-vista en <html> cuando no se ve ni el "Reservar cita" de arriba de la
     página (el de la portada: así nunca hay dos a la vez) ni el bloque de reservar o
     el pie, que ya llevan los dos; con el menú abierto lo aparta el CSS. Al bajar no se
     esconde, como la cabecera: la cabecera es para moverse por la web, y esto es a lo
     que se viene. Sin IntersectionObserver, siempre a la vista. */
  var barra = document.querySelector(".reservar-fijo");
  if (barra) {
    var aparte = document.querySelectorAll('[data-pieza="portada-boton"], .cabeza-pagina .boton, #cita, .pie');
    if ("IntersectionObserver" in window && aparte.length) {
      var vistos = [];
      var aparta = new IntersectionObserver(function (cambios) {
        cambios.forEach(function (c) {
          var i = vistos.indexOf(c.target);
          if (c.isIntersecting && i < 0) vistos.push(c.target);
          if (!c.isIntersecting && i >= 0) vistos.splice(i, 1);
        });
        raiz.classList.toggle("barra-a-la-vista", vistos.length === 0);
      });
      [].forEach.call(aparte, function (el) { aparta.observe(el); });
    } else {
      raiz.classList.add("barra-a-la-vista");
    }

    /* "Llamar", solo en horario: el del JSON-LD de la página (regla 20), a la hora de
       España. Con el salón cerrado se quita y queda reservar, que por WhatsApp o por
       la plataforma de reservas vale a cualquier hora. Sin horario (las páginas sin
       JSON-LD, o la muestra, de 00:00 a 00:00), siempre a la vista. */
    var llamar = barra.querySelector(".reservar-fijo__llamar");
    var tramos = horario();
    if (llamar && tramos.length) {
      var mirarHora = function () { llamar.hidden = !abierto(tramos); };
      mirarHora();
      setInterval(mirarHora, 60000);
    }
  }

  function horario() {
    var tramos = [];
    [].forEach.call(document.querySelectorAll('script[type="application/ld+json"]'), function (s) {
      var datos;
      try { datos = JSON.parse(s.textContent); } catch (e) { return; }
      [].concat(datos["@graph"] || datos).forEach(function (cosa) {
        [].concat((cosa && cosa.openingHoursSpecification) || []).forEach(function (t) {
          var abre = minutos(t.opens), cierra = minutos(t.closes);
          if (abre === null || cierra === null || abre === cierra) return;
          [].concat(t.dayOfWeek || []).forEach(function (dia) {
            tramos.push({ dia: String(dia).replace(/^.*\//, ""), abre: abre, cierra: cierra });
          });
        });
      });
    });
    return tramos;
  }
  function minutos(hora) {
    var m = /^(\d{1,2}):(\d{2})/.exec(hora || "");
    return m ? +m[1] * 60 + +m[2] : null;
  }
  /* Un tramo que cierra antes de abrir ("closes": "00:00") vale hasta medianoche. */
  function abierto(tramos) {
    var p = {};
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", weekday: "long", hour: "numeric", minute: "numeric", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    } catch (e) { return true; }
    var ahora = (+p.hour % 24) * 60 + +p.minute;
    return tramos.some(function (t) {
      return t.dia === p.weekday && ahora >= t.abre && (t.cierra < t.abre || ahora < t.cierra);
    });
  }

  /* Las mayúsculas con los textos de verdad (regla 10 de la galería). La muestra no
     lleva tildes ni palabras largas; las clientas, sí ("ESTÉTICA PEÑA", "EXFOLIACIÓN",
     "SEMIPERMANENTE"). Con las letras ya cargadas, y otra vez al cambiar el ancho o con
     el evento cacao:textos (si se cambian los textos en vivo):
     - Una palabra que no cabe en su sitio (la tarjeta, la columna) encoge hasta caber.
     - Si una tilde de la primera línea cae debajo de la cursiva de arriba, la cursiva
       sube lo que mide la tilde (--tilde en el CSS): como si la letra fuera más alta.
       En la portada no hay nada encima: la tilde muerde la foto.
     - El nombre de la portada no pasa de dos líneas: si no, encoge.
     - Si una tilde cae en la segunda línea o más abajo, la mayúscula lleva su hueco del
       color del fondo (tilde-abajo) y la tilde muerde la línea de arriba, como en la
       portada, en vez de fundirse con ella. */
  var CAJAS = ".rotulo__mayus, .servicio__mayus, .persona__nombre";
  var TILDE = /[À-ÖØ-Ýà-öø-ý]/g; /* Á, Ñ, Ü, À… */
  var ALTO_TILDE = .25; /* Anton: la tilde sube 0,242 em sobre la mayúscula */

  function letras(caja) {
    /* Cada letra con tilde, con su caja en la pantalla; y la de la primera letra. */
    var paseo = document.createTreeWalker(caja, NodeFilter.SHOW_TEXT);
    var rango = document.createRange();
    var primera = null;
    var conTilde = [];
    while (paseo.nextNode()) {
      var t = paseo.currentNode;
      var i = t.data.search(/\S/);
      if (i < 0) continue;
      if (!primera) { rango.setStart(t, i); rango.setEnd(t, i + 1); primera = rango.getBoundingClientRect(); }
      var m;
      TILDE.lastIndex = 0;
      while ((m = TILDE.exec(t.data))) {
        rango.setStart(t, m.index);
        rango.setEnd(t, m.index + 1);
        conTilde.push(rango.getBoundingClientRect());
      }
    }
    return { primera: primera, conTilde: conTilde };
  }

  function ultimaLinea(cursiva) {
    /* Lo que ocupa a lo ancho la última línea de la cursiva, la que pisa la mayúscula. */
    var rango = document.createRange();
    rango.selectNodeContents(cursiva);
    var cajas = [].slice.call(rango.getClientRects()).filter(function (r) { return r.width > 0; });
    if (!cajas.length) return null;
    var abajo = Math.max.apply(null, cajas.map(function (r) { return r.bottom; }));
    cajas = cajas.filter(function (r) { return r.bottom > abajo - 2; });
    return {
      izquierda: Math.min.apply(null, cajas.map(function (r) { return r.left; })),
      derecha: Math.max.apply(null, cajas.map(function (r) { return r.right; }))
    };
  }

  function medirMayusculas() {
    var cajas = [].slice.call(document.querySelectorAll(CAJAS));
    var rotulos = [].slice.call(document.querySelectorAll(".rotulo, .servicio__nombre"));
    /* Todo como lo pide el CSS, antes de medir. */
    cajas.forEach(function (c) { c.style.fontSize = ""; c.classList.remove("tilde-abajo"); });
    rotulos.forEach(function (r) { r.style.removeProperty("--tilde"); });
    [].forEach.call(document.querySelectorAll(".portada__texto"), function (b) { b.style.removeProperty("--media-letra"); });

    /* 1. Las palabras que no caben. El sitio es la primera caja de alrededor que no crece
       con la palabra (la tarjeta, la columna): las que se ajustan a lo que llevan
       dentro crecen con ella. Se mide todo y luego se cambia todo. */
    var cambios = cajas.map(function (c) {
      var empieza = c.getBoundingClientRect().left;
      var acaba = empieza + c.scrollWidth;
      for (var a = c.parentElement, n = 0; a && n < 6; a = a.parentElement, n++) {
        var estilo = getComputedStyle(a);
        var borde = a.getBoundingClientRect().right - parseFloat(estilo.paddingRight) - parseFloat(estilo.borderRightWidth);
        if (acaba > borde + 1) {
          return Math.floor(parseFloat(getComputedStyle(c).fontSize) * (borde - empieza) / (acaba - empieza) * 10) / 10 + "px";
        }
        if (estilo.containerType === "inline-size") break; /* la tarjeta o el bloque */
      }
      return null;
    });
    cajas.forEach(function (c, i) { if (cambios[i]) c.style.fontSize = cambios[i]; });

    /* 1b. El nombre de la portada, en dos líneas como mucho (06-12-2026): con tres o
       más ("ESTUDIO DE UÑAS PATRICIA ESTRADA") el bloque se comería la foto. Encoge
       hasta caber en dos. */
    var nombre = document.querySelector(".rotulo--portada .rotulo__mayus");
    if (nombre) {
      for (var vuelta = 0; vuelta < 15; vuelta++) {
        var tam = parseFloat(getComputedStyle(nombre).fontSize);
        var interlinea = parseFloat(getComputedStyle(nombre).lineHeight) || tam * .93;
        if (nombre.getBoundingClientRect().height <= interlinea * 2 + 1) break;
        nombre.style.fontSize = Math.floor(tam * .93 * 10) / 10 + "px";
      }
    }

    /* 2. Las tildes. */
    rotulos.forEach(function (r) {
      var mayus = r.querySelector(".rotulo__mayus, .servicio__mayus");
      if (!mayus || mayus.textContent.search(TILDE) < 0) return;
      var tamano = parseFloat(getComputedStyle(mayus).fontSize);
      var alto = parseFloat(getComputedStyle(mayus).lineHeight) || tamano * .9;
      var l = letras(mayus);
      var enLaPrimera = l.conTilde.filter(function (t) { return t.top < l.primera.top + alto / 2; });
      if (enLaPrimera.length < l.conTilde.length) mayus.classList.add("tilde-abajo");
      /* En la portada no hay nada encima del nombre, solo la foto: la tilde de la
         primera línea muerde la foto con su contorno, como las letras. */
      if (r.classList.contains("rotulo--portada")) return;
      var cursiva = r.querySelector(".rotulo__cursiva--arriba, .servicio__cursiva");
      var linea = cursiva && ultimaLinea(cursiva);
      /* Sin cursiva encima (el nombre de una categoría de una sola palabra, "UÑAS"), el
         rótulo baja lo que mide la tilde, para que no se meta debajo de la cabecera. */
      if (!cursiva && r.classList.contains("rotulo") && enLaPrimera.length) {
        r.style.setProperty("--tilde", (tamano * ALTO_TILDE).toFixed(1) + "px");
      }
      if (!linea) return;
      var margen = tamano * .1; /* una tilde justo al lado de la cursiva también se lía con ella */
      var debajo = enLaPrimera.some(function (t) {
        return t.left < linea.derecha + margen && t.right > linea.izquierda - margen;
      });
      if (debajo) r.style.setProperty("--tilde", (tamano * ALTO_TILDE).toFixed(1) + "px");
    });

    /* 3. El fondo del bloque de la portada empieza a media altura de la primera línea
       del nombre, con el tamaño que le haya quedado (--media-letra en el CSS). */
    if (nombre) {
      var bloque = nombre.closest(".portada__texto");
      var linea = parseFloat(getComputedStyle(nombre).lineHeight) || parseFloat(getComputedStyle(nombre).fontSize) * .86;
      if (bloque && nombre.style.fontSize) bloque.style.setProperty("--media-letra", (linea / 2).toFixed(1) + "px");
    }
  }

  var medida = false;
  var pedirMedida = function () {
    if (!medida) { medida = true; requestAnimationFrame(function () { medida = false; medirMayusculas(); }); }
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pedirMedida);
  else pedirMedida();
  window.addEventListener("resize", pedirMedida);
  document.addEventListener("cacao:textos", pedirMedida);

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
