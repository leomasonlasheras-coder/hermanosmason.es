/* Folio: el movimiento solo si la visitante no pide menos, el menú del móvil, la
   cabecera que se aclara sobre la foto y se aparta al bajar, el titulillo (dice en
   qué capítulo estás) y el botón de reservar del móvil (no sale en la portada ni al
   final, y "Llamar" solo en horario). */
(function () {
  var raiz = document.documentElement;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    raiz.classList.add("con-movimiento");
  }

  /* El menú del móvil. */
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

  /* La cabecera (regla 15 de la galería): sin fondo en lo alto de la página (los
     primeros 10 px: más abajo, lo de la portada ya le pasa por detrás), sobre la foto
     de la portada, donde la foto va oscurecida; más abajo, con su fondo. Al bajar se esconde y al subir vuelve. El fondo no cambia
     mientras se mueve: se le pone cuando ya está escondida (el retraso va en el CSS) y
     se le quita antes de que vuelva. En lo alto, con el menú abierto o con el foco del
     teclado dentro, a la vista; con menos movimiento, no se esconde. */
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

  if (!("IntersectionObserver" in window)) return;

  /* El titulillo: el capítulo que cruza la línea del 40 % de la pantalla. */
  var titulillo = document.querySelector(".cabecera__capitulo");
  if (titulillo) {
    var partes = [].slice.call(document.querySelectorAll("main > section, main > aside, main article"));
    var dentro = [];
    var leer = function (el) {
      var titulo = el.querySelector(":scope > .pliego .apertura__titulo, :scope > .apertura .apertura__titulo, :scope > .reservar__marco .apertura__titulo, :scope > .grupo__texto .apertura__titulo");
      if (!titulo || titulo.tagName === "H1") return "";
      var numero = titulo.querySelector(".numero");
      var texto = titulo.querySelector("[data-pieza]");
      return [numero ? numero.textContent : "", texto ? texto.textContent : ""].filter(Boolean).join(" · ");
    };
    var mirar = new IntersectionObserver(function (cambios) {
      cambios.forEach(function (c) {
        var i = dentro.indexOf(c.target);
        if (c.isIntersecting && i < 0) dentro.push(c.target);
        if (!c.isIntersecting && i >= 0) dentro.splice(i, 1);
      });
      var actual = partes.filter(function (p) { return dentro.indexOf(p) >= 0; }).pop();
      var texto = actual ? leer(actual) : "";
      if (texto) titulillo.textContent = texto;
      titulillo.classList.toggle("esta", !!texto);
    }, { rootMargin: "-40% 0px -59% 0px" });
    partes.forEach(function (p) { mirar.observe(p); });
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
})();
