/* base.js · la mecánica común de los diseños de la galería de Hermanos Mason
   (06-12-2026, sacada de Rúbrica). NO SE EDITA DENTRO DE UN DISEÑO: se copia de
   _base\js\base.js (`py -3 herramientas/nuevo-diseno.py --base`). Lo propio del diseño
   va en js/firma.js.

   El movimiento solo si la visitante no pide menos, el menú del móvil, la cabecera que
   se aclara sobre la foto y se aparta al bajar (regla 15 de la galería) y la barra de
   reservar del móvil, con "Llamar" solo en horario (regla 16). */
(function () {
  var raiz = document.documentElement;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    raiz.classList.add("con-movimiento");
  }

  /* ---------------------------------------------------------------- el menú del móvil */
  var boton = document.querySelector(".cabecera__menu");
  var menu = document.getElementById("menu");
  if (boton && menu) {
    var abrir = function (si) {
      boton.setAttribute("aria-expanded", String(si));
      boton.textContent = si ? "Cerrar" : "Menú";
      raiz.classList.toggle("menu-abierto", si);
    };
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
  }

  /* ---------------------------------------------------------------- la cabecera
     Regla 15 de la galería: sin fondo en lo alto de la página (los primeros 10 px),
     sobre la foto de la portada; más abajo, con su fondo. Al bajar se esconde y al subir
     vuelve. El fondo no cambia mientras se mueve: se le pone cuando ya está escondida
     (el retraso va en el CSS) y se le quita antes de que vuelva. En lo alto, con el
     menú abierto o con el foco del teclado dentro, a la vista; con menos movimiento,
     no se esconde. */
  var cabecera = document.querySelector(".cabecera");
  var conFoto = !!document.querySelector(".portada__foto");
  if (cabecera) {
    var esconde = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var antes = window.scrollY;
    var pedido = false;
    var mirarCabecera = function () {
      pedido = false;
      var y = window.scrollY;
      var alto = cabecera.offsetHeight;
      var enLoAlto = function (v) { return conFoto ? v < 10 : v <= alto; };
      if (enLoAlto(y)) {
        if (conFoto && raiz.classList.contains("cabecera-oculta")) {
          raiz.classList.add("cabecera-al-momento");
          setTimeout(function () { raiz.classList.remove("cabecera-al-momento"); }, 700);
        }
        raiz.classList.remove("cabecera-oculta");
        raiz.classList.toggle("cabecera-sobre-foto", conFoto);
        antes = y;
        return;
      }
      /* El rebote del final en el iPhone no cuenta. */
      if (y > document.documentElement.scrollHeight - window.innerHeight) return;
      /* Para cambiar de sentido hay que mover 20 px. */
      var desdeArriba = enLoAlto(antes);
      if (!desdeArriba && Math.abs(y - antes) < 20) return;
      var baja = y > antes;
      antes = y;
      if (!baja) raiz.classList.remove("cabecera-oculta");
      else if (esconde && !raiz.classList.contains("menu-abierto") && !cabecera.querySelector(":focus-visible")) {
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

  /* ---------------------------------------------------------------- la barra del móvil
     Regla 16 de la galería: sale (barra-a-la-vista en <html>) cuando no se ve ni el
     "Reservar cita" de arriba de la página ni el bloque de reservar o el pie, que ya
     llevan los dos; con el menú abierto la aparta el CSS. Al bajar no se esconde. Sin
     IntersectionObserver, siempre a la vista. "Llamar", solo en horario. */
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

    var llamar = barra.querySelector(".reservar-fijo__llamar");
    var tramos = horario();
    if (llamar && tramos.length) {
      var mirarHora = function () { llamar.hidden = !abierto(tramos); };
      mirarHora();
      setInterval(mirarHora, 60000);
    }
  }

  /* El horario del JSON-LD de la página (regla 20), a la hora de España. Sin horario, o
     de 00:00 a 00:00 como en la muestra, no hay tramos y "Llamar" se queda siempre. */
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
})();
