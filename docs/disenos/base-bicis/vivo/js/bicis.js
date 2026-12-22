/* bicis.js · La mecánica de los talleres de bicis (estructura\bicis.md)
   Corre después de base.js y antes de firma.js, en el sitio de taller.js. No se toca en
   cada diseño: se copia de _base-bicis con nuevo-diseno.py --base.

   1. Los cuestionarios (cita, tasación y aviso): escriben un mensaje y abren WhatsApp.
      La web no guarda nada. Cada campo con data-linea es una línea («Talla: M.»); los de
      data-si="tipo=Eléctrica" solo salen (y cuentan) si se elige eso.
   2. «Pedir cita», en un diálogo (en Contacto, a la vista). Sin JS, abre WhatsApp.
   3. El horario, con hoy resaltado.
   4. El listado: filtros y orden, con la dirección de la página al día (?talla=M).
      Sin JS salen todas las bicis y ningún filtro.
   5. La galería de la ficha: el contador, las flechas y las fotos en grande. */

(function () {
  "use strict";
  var raiz = document.documentElement;
  var todos = function (que, donde) { return [].slice.call((donde || document).querySelectorAll(que)); };

  /* ---------------------------------------------------------------- 1. los cuestionarios */
  var limpio = function (s) { return (s || "").trim().replace(/[\s.]+$/, ""); };
  todos("form.cita").forEach(function (form) {
    var enviar = form.querySelector(".cita__enviar");
    var hecho = form.querySelector(".cita__hecho");
    var whatsapp = enviar.getAttribute("href").split("?")[0];
    var campos = todos("[data-linea]", form);

    var fecha = form.querySelector('input[type="date"]');
    if (fecha) {
      var hoy = new Date();
      fecha.min = hoy.getFullYear() + "-" + ("0" + (hoy.getMonth() + 1)).slice(-2) + "-" + ("0" + hoy.getDate()).slice(-2);
    }
    var valor = function (c) {
      if (c.type === "date" && c.value) {
        var d = c.value.split("-");
        return new Date(+d[0], +d[1] - 1, +d[2]).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
      }
      return c.tagName === "TEXTAREA" ? c.value.trim() : limpio(c.value);
    };
    var mensaje = function () {
      var saludo = form.getAttribute("data-saludo");
      var lineas = [];
      campos.forEach(function (c) {
        if (c.closest("[hidden]") || !c.value) return;
        if (c.hasAttribute("data-en-saludo")) {
          saludo = form.getAttribute("data-saludo-con").replace("%", c.selectedOptions[0].getAttribute("data-frase"));
          return;
        }
        var v = valor(c), antes = c.getAttribute("data-linea");
        if (!v) return;
        lineas.push(!antes ? v : c.type === "date" ? antes + " " + v + "." : antes + ": " + v + ".");
      });
      return [saludo].concat(lineas, form.getAttribute("data-cierre") || []).join("\n");
    };
    var escribir = function () {
      todos("[data-si]", form).forEach(function (c) {
        var si = c.getAttribute("data-si").split("=");
        c.hidden = form.elements[si[0]].value !== si[1];
      });
      enviar.setAttribute("href", whatsapp + "?text=" + encodeURIComponent(mensaje()));
    };
    form.addEventListener("input", escribir);
    form.addEventListener("change", escribir);
    form.addEventListener("submit", function (e) { e.preventDefault(); enviar.click(); });
    enviar.addEventListener("click", function () {
      escribir();
      setTimeout(function () { hecho.hidden = false; }, 400);
    });
    escribir();
  });

  /* ---------------------------------------------------------------- 2. pedir cita */
  var destino = document.getElementById("pedir-cita");
  if (destino && destino.tagName === "DIALOG") {
    var dialogo = destino, form = dialogo.querySelector("form");
    todos('[data-enlace="cita"]').forEach(function (a) { a.setAttribute("href", "#pedir-cita"); });
    var abrir = function (desde) {
      if (desde) dialogo.setAttribute("data-desde", desde); else dialogo.removeAttribute("data-desde");
      if (!dialogo.open) dialogo.showModal();
      raiz.classList.add("cita-abierta");
      form.querySelector(".cita__hecho").hidden = true;
      var primero = form.querySelector("select, input, textarea");
      if (primero && matchMedia("(hover: hover)").matches) primero.focus();
    };
    var conEstado = function () { return history.state && history.state.cita; };
    var cerrarYa = function () {
      if (dialogo.open) dialogo.close();
      raiz.classList.remove("cita-abierta");
    };
    var salir = function () { if (conEstado()) history.back(); else cerrarYa(); };
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href="#pedir-cita"]');
      if (!a) return;
      e.preventDefault();
      var sitio = a.closest("[data-desde]");
      history.pushState({ cita: true }, "", "#pedir-cita");
      abrir(sitio ? sitio.getAttribute("data-desde") : "");
    });
    dialogo.querySelector(".cita-dialogo__cerrar").addEventListener("click", salir);
    dialogo.addEventListener("cancel", function (e) { e.preventDefault(); salir(); });
    dialogo.addEventListener("click", function (e) { if (e.target === dialogo) salir(); });
    window.addEventListener("popstate", function () { if (!conEstado()) cerrarYa(); else if (!dialogo.open) abrir(""); });
    if (location.hash === "#pedir-cita") {
      history.replaceState(null, "", location.pathname + location.search);
      history.pushState({ cita: true }, "", "#pedir-cita");
      abrir("");
    }
  } else if (destino) {
    todos('[data-enlace="cita"]').forEach(function (a) { a.setAttribute("href", "#pedir-cita"); });
  }

  /* Con un cuestionario a la vista, la barra del móvil se aparta. */
  var sueltos = todos("form.cita").filter(function (f) { return !f.closest("dialog"); });
  if (sueltos.length && "IntersectionObserver" in window) {
    var vistos = new Set();
    var ojo = new IntersectionObserver(function (cambios) {
      cambios.forEach(function (c) { vistos[c.isIntersecting ? "add" : "delete"](c.target); });
      raiz.classList.toggle("cita-a-la-vista", vistos.size > 0);
    });
    sueltos.forEach(function (f) { ojo.observe(f); });
  }

  /* ---------------------------------------------------------------- 3. el horario */
  var dias = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
  var hoyEs = dias[new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", weekday: "long" }).format(new Date())];
  todos(".horario tr[data-dia]").forEach(function (f) {
    f.classList.toggle("horario__hoy", +f.getAttribute("data-dia") === hoyEs);
  });

  /* ---------------------------------------------------------------- 4. los filtros */
  var filtros = document.querySelector(".filtros");
  if (filtros) {
    var sitio = document.querySelector(".filtros-sitio");
    var panel = document.querySelector(".filtros-dialogo");
    var lista = document.querySelector(".bicis:not(.bicis--cuatro)");
    var bicis = todos(".bici", lista);
    var ninguna = document.querySelector("[data-ninguna]");
    var claves = ["talla", "tipo", "precio", "electrica", "orden"];
    var dato = function (b, k) { return b.getAttribute("data-" + k); };

    var aplicar = function () {
      var f = {};
      claves.forEach(function (k) { f[k] = filtros.elements[k] ? filtros.elements[k].value : ""; });
      var n = 0;
      bicis.forEach(function (b) {
        var va = (!f.talla || dato(b, "talla") === f.talla) && (!f.tipo || dato(b, "tipo") === f.tipo) &&
          (!f.precio || +dato(b, "precio") <= +f.precio) && (!f.electrica || dato(b, "electrica") === f.electrica);
        b.hidden = !va;
        if (va) n++;
      });
      var orden = bicis.slice();
      if (f.orden) orden.sort(function (a, b) { return (dato(a, "precio") - dato(b, "precio")) * (f.orden === "caro" ? -1 : 1); });
      orden.forEach(function (b) { lista.appendChild(b); });
      todos("[data-cuantas]").forEach(function (s) { s.textContent = n + (n === 1 ? " bici" : " bicis"); });
      ninguna.hidden = n > 0;
      var q = new URLSearchParams();
      claves.forEach(function (k) { if (f[k]) q.set(k, f[k]); });
      history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
    };
    new URLSearchParams(location.search).forEach(function (v, k) {
      var c = claves.indexOf(k) >= 0 && filtros.elements[k];
      if (!c) return;
      var antes = c.value;
      c.value = v;
      if (c.value !== v) c.value = antes; // un valor que ya no está
    });
    filtros.addEventListener("change", aplicar);
    filtros.addEventListener("submit", function (e) { e.preventDefault(); });

    /* En el móvil, en un panel desde abajo; en el ordenador, encima del listado. */
    var ancho = matchMedia("(min-width: 900px)");
    var colocar = function () {
      if (ancho.matches) { if (panel.open) panel.close(); sitio.appendChild(filtros); } else panel.appendChild(filtros);
      sitio.hidden = !ancho.matches;
    };
    colocar();
    ancho.addEventListener("change", colocar);
    var barra = document.querySelector(".filtros-barra");
    barra.hidden = false;
    var cerrar = function () { panel.close(); };
    barra.querySelector(".filtros-abrir").addEventListener("click", function () { panel.showModal(); });
    panel.querySelector(".cita-dialogo__cerrar").addEventListener("click", cerrar);
    filtros.querySelector(".filtros-ver").addEventListener("click", cerrar);
    panel.addEventListener("click", function (e) { if (e.target === panel) cerrar(); });
    aplicar();
  }

  /* ---------------------------------------------------------------- 5. la galería */
  var galeria = document.querySelector("[data-galeria]");
  if (galeria) {
    var tira = galeria.querySelector(".galeria__tira");
    var fotos = todos("li", tira);
    var minis = todos(".galeria__minis a");
    var antes = galeria.querySelector(".galeria__ir--antes"), despues = galeria.querySelector(".galeria__ir--despues");
    var actual = 0;
    var suave = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    var ir = function (i, como) {
      i = Math.max(0, Math.min(fotos.length - 1, i));
      tira.scrollTo({ left: i * tira.clientWidth, behavior: como || suave });
    };
    var pintar = function () {
      actual = Math.round(tira.scrollLeft / (tira.clientWidth || 1));
      galeria.querySelector("[data-actual]").textContent = actual + 1;
      antes.disabled = actual === 0;
      despues.disabled = actual === fotos.length - 1;
      minis.forEach(function (m, i) { if (i === actual) m.setAttribute("aria-current", "true"); else m.removeAttribute("aria-current"); });
    };
    antes.hidden = despues.hidden = fotos.length < 2;
    antes.addEventListener("click", function () { ir(actual - 1); });
    despues.addEventListener("click", function () { ir(actual + 1); });
    tira.addEventListener("scroll", pintar, { passive: true });
    window.addEventListener("resize", function () { ir(actual, "auto"); });
    minis.forEach(function (m, i) { m.addEventListener("click", function (e) { e.preventDefault(); ir(i); }); });
    todos("a[data-foto]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); grande(+a.getAttribute("data-foto") - 1); });
    });
    pintar();

    /* En grande: todas, una debajo de otra, a lo ancho (se amplían con los dedos). */
    var visor = document.createElement("dialog");
    visor.className = "visor";
    visor.setAttribute("aria-label", "Fotos en grande");
    visor.innerHTML = '<button class="visor__cerrar" type="button">Cerrar</button><ul></ul>';
    document.body.appendChild(visor);
    var grande = function (i) {
      var ul = visor.querySelector("ul");
      if (!ul.children.length) {
        fotos.forEach(function (li, n) {
          var otra = document.createElement("li"), img = li.querySelector("img").cloneNode();
          img.sizes = "100vw";
          img.loading = n === i ? "eager" : "lazy";
          img.removeAttribute("fetchpriority");
          var pie = document.createElement("p");
          pie.textContent = (n + 1) + " / " + fotos.length + " · " + img.alt.replace(/^[^:]*: /, "").replace(/^./, function (c) { return c.toUpperCase(); });
          otra.appendChild(img);
          otra.appendChild(pie);
          ul.appendChild(otra);
        });
      }
      visor.showModal();
      raiz.classList.add("cita-abierta");
      ul.children[i].scrollIntoView();
    };
    visor.addEventListener("close", function () { raiz.classList.remove("cita-abierta"); });
    visor.querySelector("button").addEventListener("click", function () { visor.close(); });
    fotos.forEach(function (li, i) { li.querySelector("button").addEventListener("click", function () { grande(i); }); });
  }
})();
