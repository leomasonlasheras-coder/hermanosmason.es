/* taller.js · La mecánica de los talleres (estructura\taller.md)
   Corre después de base.js y antes de firma.js. Como base.js, no se toca en cada
   diseño: se copia de _base-taller con nuevo-diseno.py --base.

   1. «Pedir cita»: el cuestionario que acaba en WhatsApp con el mensaje escrito.
      - Sin JS, cada «Pedir cita» abre WhatsApp con el saludo («Hola, quería pedir cita
        para…»): el contador lo cuenta como WhatsApp.
      - Con JS, van a #pedir-cita: en la página de contacto, el formulario a la vista;
        en las demás, el diálogo (con su entrada en el historial: atrás lo cierra). El
        contador solo cuenta el «Enviar por WhatsApp» del final, con el sitio de donde
        se abrió (data-desde) en el diálogo.
      - El mensaje se escribe con lo que se rellene: el servicio, el coche, el día y lo
        que le pasa. Con un servicio de chapa (data-fotos), la invitación a mandar fotos.
      - La web no guarda nada: el mensaje se manda desde el WhatsApp de cada uno.
   2. El horario: la fila de hoy, resaltada (hora de Madrid).
   3. Con el formulario de contacto a la vista, la barra del móvil se aparta. */

(function () {
  "use strict";
  var raiz = document.documentElement;

  /* ---------------------------------------------------------------- 1. pedir cita */
  var destino = document.getElementById("pedir-cita");
  var form = document.querySelector("form.cita");
  if (destino && form) {
    var dialogo = destino.tagName === "DIALOG" ? destino : null;
    var enviar = form.querySelector(".cita__enviar");
    var hecho = form.querySelector(".cita__hecho");
    var fotos = form.querySelector(".cita__fotos");
    var servicio = form.elements.servicio;
    var whatsapp = enviar.getAttribute("href").split("?")[0];

    document.querySelectorAll('[data-enlace="cita"]').forEach(function (a) {
      a.setAttribute("href", "#pedir-cita");
    });

    var fecha = form.elements.fecha;
    if (fecha) {
      var hoy = new Date();
      fecha.min = hoy.getFullYear() + "-" + ("0" + (hoy.getMonth() + 1)).slice(-2) + "-" + ("0" + hoy.getDate()).slice(-2);
    }

    var limpio = function (s) { return (s || "").trim().replace(/[\s.]+$/, ""); };
    var mensaje = function () {
      var op = servicio && servicio.selectedOptions[0];
      var para = op && op.value ? op.getAttribute("data-frase") || op.textContent.trim() : "";
      var partes = ["Hola, quería pedir cita" + (para ? " para " + para : "") + "."];
      var coche = limpio(form.elements.coche && form.elements.coche.value);
      if (coche) partes.push("Coche: " + coche + ".");
      if (fecha && fecha.value) {
        var d = fecha.value.split("-");
        var dia = new Date(+d[0], +d[1] - 1, +d[2]).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
        partes.push("Me vendría bien el " + dia + ".");
      }
      var texto = (form.elements.mensaje && form.elements.mensaje.value || "").trim();
      if (texto) partes.push(texto);
      return partes.join("\n");
    };
    var escribir = function () {
      enviar.setAttribute("href", whatsapp + "?text=" + encodeURIComponent(mensaje()));
      var op = servicio && servicio.selectedOptions[0];
      if (fotos) fotos.hidden = !(op && op.hasAttribute("data-fotos"));
    };
    form.addEventListener("input", escribir);
    form.addEventListener("change", escribir);
    form.addEventListener("submit", function (e) { e.preventDefault(); enviar.click(); });
    enviar.addEventListener("click", function () {
      escribir();
      setTimeout(function () { if (hecho) hecho.hidden = false; }, 400);
    });
    escribir();

    if (dialogo) {
      var cerrar = dialogo.querySelector(".cita-dialogo__cerrar");
      var abrir = function (desde) {
        if (desde) dialogo.setAttribute("data-desde", desde); else dialogo.removeAttribute("data-desde");
        if (!dialogo.open) dialogo.showModal();
        raiz.classList.add("cita-abierta");
        if (hecho) hecho.hidden = true;
        var primero = form.querySelector("select, input, textarea");
        if (primero && matchMedia("(hover: hover)").matches) primero.focus();
      };
      var conEstado = function () { return history.state && history.state.cita; };
      var salir = function () {
        if (conEstado()) { history.back(); return; }
        cerrarYa();
      };
      var cerrarYa = function () {
        if (dialogo.open) dialogo.close();
        raiz.classList.remove("cita-abierta");
      };
      document.addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest('a[href="#pedir-cita"]');
        if (!a || a.closest("#pedir-cita")) return;
        e.preventDefault();
        var sitio = a.closest("[data-desde]");
        history.pushState({ cita: true }, "", "#pedir-cita");
        abrir(sitio ? sitio.getAttribute("data-desde") : "");
      });
      cerrar.addEventListener("click", salir);
      dialogo.addEventListener("cancel", function (e) { e.preventDefault(); salir(); });
      dialogo.addEventListener("click", function (e) { if (e.target === dialogo) salir(); });
      window.addEventListener("popstate", function () { if (!conEstado()) cerrarYa(); else if (!dialogo.open) abrir(""); });
      // Entrar ya con #pedir-cita (un enlace de fuera): se abre, y atrás lo cierra sin salir.
      if (location.hash === "#pedir-cita") {
        history.replaceState(null, "", location.pathname + location.search);
        history.pushState({ cita: true }, "", "#pedir-cita");
        abrir("");
      }
    } else {
      // En la página de contacto: el formulario ya está; «Pedir cita» baja hasta él.
      destino.setAttribute("data-desde", destino.getAttribute("data-desde") || "contacto");
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (e) {
          raiz.classList.toggle("cita-a-la-vista", e[0].isIntersecting);
        }).observe(form);
      }
    }
  }

  /* ---------------------------------------------------------------- 2. el horario */
  var filas = document.querySelectorAll(".horario tr[data-dia]");
  if (filas.length) {
    var dias = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
    var hoyEs = dias[new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", weekday: "long" }).format(new Date())];
    filas.forEach(function (f) { f.classList.toggle("horario__hoy", +f.getAttribute("data-dia") === hoyEs); });
  }
})();
