/* firma.js · Pauta (3. el cuestionario de reservar, al final)
   1. Le dice al navegador el ancho real de las fotos de las cartas (y, desde el 17-12-2026,
   de los retratos del equipo), para que elija bien el
   archivo. El sizes del HTML es el de la base, igual en todos los diseños, y cuenta con
   fotos pequeñas (104 px en el móvil): aquí van a todo el ancho de la carta y se verían
   borrosas. Son fotos en lazy: se hace antes de que se carguen. Sin JS, se quedan con el
   sizes de la base. No mueve nada (regla 3). */
(function () {
  document.querySelectorAll(".servicio__foto, .lamina img, .persona__foto").forEach(function (foto) {
    if (foto.offsetWidth) foto.sizes = Math.ceil(foto.offsetWidth) + "px";
  });
})();

/* 1 bis. La foto de la fachada, de fondo de «Reserva tu cita» y del pie a la vez
   (firma.css; del 07-12-2026, quitado el 14 y vuelto el 16-12-2026 a petición del
   usuario): mide el bloque de reservar y el pie, y pone en <html> el alto del bloque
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

/* 3. El cuestionario de reservar (16-12-2026, el usuario). «Reservar cita» ya no va
   directo a WhatsApp: abre, a toda la pantalla y sin la cabecera, un cuestionario que
   avanza siempre de lado (1, el tratamiento; 2, el servicio) y acaba en la pantalla de
   WhatsApp, con el mensaje escrito abajo, listo para enviar. Lo que ya se sabe se salta:
   en la página de un tratamiento empieza en el servicio, y desde un precio, en WhatsApp.
   La flecha de arriba a la izquierda vuelve un paso; en el primero, a la web. (El mismo
   16-12-2026 hubo un paso de "cuándo", entre el servicio y WhatsApp; lo quitó el usuario.)
   - Sus textos están en reservar.html (una pieza, con su data-pieza), que se trae al
     primer uso. Los tratamientos salen del menú de la cabecera y los servicios, de la
     lista de precios de cada tratamiento (se lee de su página).
   - Cada paso es una entrada del historial (#reservar/tratamiento/servicio): el
     «atrás» del móvil vuelve un paso, y un enlace con ese # abre el cuestionario ahí.
   - Sin JS, o si el enlace de reservar no es un WhatsApp (una plataforma de reservas),
     no cambia nada: los botones llevan directo, como dice la regla 16.
   - El contador (timbre) apunta el toque al pulsar «Enviar por WhatsApp», con el sitio
     de donde vino (data-desde en el cuestionario; los precios, "precios"). Abrir el
     cuestionario no cuenta: los botones llevan a #reservar, que no es un WhatsApp. */
(function () {
  var script = document.currentScript;
  var raiz = document.documentElement;
  var botones = Array.prototype.filter.call(
    document.querySelectorAll("a.boton:not(.boton--secundario)[href]"),
    function (a) { return /^https:\/\/wa\.me\/\d+/.test(a.getAttribute("href")); });
  if (!botones.length || !script || !window.fetch || !window.Promise || !window.HTMLDialogElement) return;

  var enlace = botones[0].getAttribute("href");          // el de reservar, con su saludo
  var whatsapp = enlace.split("?")[0];
  var textoReservar = (document.querySelector('[data-pieza="reservar-texto"]') || botones[0]).textContent.trim();

  function clave(url) {
    var partes = new URL(url, location.href).pathname.split("/").filter(Boolean);
    return partes[partes.length - 1] || "";
  }
  var tratamientos = Array.prototype.map.call(document.querySelectorAll(".cabecera__nav ul a[href]"), function (a) {
    return { nombre: a.textContent.trim(), url: a.href, clave: clave(a.href), aqui: a.hasAttribute("aria-current") };
  });
  var aqui = tratamientos.filter(function (t) { return t.aqui; })[0];
  function buscar(c) { return tratamientos.filter(function (t) { return t.clave === c; })[0]; }

  /* ---- el # de cada paso */
  function hash(e) {
    var p = ["reservar"];
    if (e.tratamiento) p.push(e.tratamiento);
    if (e.tratamiento && e.servicio) p.push(encodeURIComponent(e.servicio));
    return "#" + p.join("/");
  }
  function leerHash() {
    if (!/^#reservar(\/|$)/.test(location.hash)) return null;
    var p = location.hash.slice(1).split("/").slice(1).map(function (s) {
      try { return decodeURIComponent(s); } catch (err) { return s; }
    });
    return { tratamiento: p[0] || "", servicio: p[1] || "" };
  }

  /* ---- los botones: a #reservar (en la página de un tratamiento, ya con él) */
  botones.forEach(function (a) { a.setAttribute("href", hash({ tratamiento: aqui ? aqui.clave : "" })); });

  /* ---- en la página de un tratamiento, cada precio lleva el suyo, ya con el servicio:
     «Reservar cita» dentro de la carta, a la derecha, y toda la carta se pulsa
     (firma.css). Lo de la carta va en una caja, para que el botón tenga su columna. */
  if (aqui) {
    document.querySelectorAll(".lista-precios .linea").forEach(function (linea) {
      var nombre = linea.querySelector(".linea__nombre");
      if (!nombre) return;
      var a = document.createElement("a");
      a.className = "linea__reservar";
      a.href = hash({ tratamiento: aqui.clave, servicio: nombre.textContent.trim() });
      a.textContent = textoReservar;
      a.setAttribute("aria-label", textoReservar + ": " + nombre.textContent.trim());
      var datos = document.createElement("div");
      datos.className = "linea__datos";
      while (linea.firstChild) datos.appendChild(linea.firstChild);
      linea.appendChild(datos);
      linea.appendChild(a);
    });
  }

  /* ---- los servicios de cada tratamiento, de su lista de precios */
  var servicios = {};
  function leerServicios(doc) {
    return Array.prototype.map.call(doc.querySelectorAll(".lista-precios .linea__nombre"), function (n) {
      return n.textContent.trim();
    }).filter(Boolean);
  }
  function pedirServicios(t) {
    if (!servicios[t.clave]) {
      servicios[t.clave] = t.aqui ? Promise.resolve(leerServicios(document)) :
        fetch(t.url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
          .then(function (html) { return leerServicios(new DOMParser().parseFromString(html, "text/html")); })
          .catch(function () { return []; });
    }
    return servicios[t.clave];
  }

  /* ---- el cuestionario, de reservar.html */
  var dialogo = null, cargando = null, desde = "", pasoVisto = 0, ultimoMensaje = "";
  function cargar() {
    if (!cargando) {
      cargando = fetch(new URL("../reservar.html", script.src)).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }).then(function (html) {
        var d = new DOMParser().parseFromString(html, "text/html").querySelector(".cuestionario");
        if (!d) throw new Error("sin cuestionario");
        dialogo = document.importNode(d, true);
        document.body.appendChild(dialogo);
        montar();
        return dialogo;
      });
    }
    return cargando;
  }
  function el(s) { return dialogo.querySelector(s); }
  function opcion(texto, href) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.className = "cuestionario__opcion";
    a.href = href;
    a.textContent = texto;
    li.appendChild(a);
    return li;
  }
  function montar() {
    var lista = el('[data-opciones="tratamientos"]');
    tratamientos.forEach(function (t) { lista.appendChild(opcion(t.nombre, hash({ tratamiento: t.clave }))); });
    el(".cuestionario__volver").addEventListener("click", volver);
    dialogo.addEventListener("cancel", function (ev) { ev.preventDefault(); salir(); });
    var texto = el(".cuestionario__texto");
    texto.addEventListener("input", function () { crecer(); enviarA(texto.value); });
    // La cabecera del chat, con los de la página: el icono de la web, el nombre y el
    // teléfono (el primer enlace de llamar que lo enseña).
    el(".chat__foto").src = new URL("../favicon.svg", script.src).href;
    var nombre = document.querySelector('[data-pieza="negocio-nombre"]');
    if (nombre) el(".chat__nombre").textContent = nombre.textContent.trim();
    var telefono = Array.prototype.filter.call(document.querySelectorAll('a[href^="tel:"]'), function (a) {
      return /\d/.test(a.textContent);
    })[0];
    if (telefono) el(".chat__telefono").textContent = telefono.textContent.trim();
    else el(".chat__telefono").remove();
  }
  // El mensaje crece con lo que lleva, como en WhatsApp (hasta un tope, en firma.css).
  function crecer() {
    var texto = el(".cuestionario__texto");
    texto.style.height = "auto";
    texto.style.height = texto.scrollHeight + "px";
  }
  function enviarA(mensaje) {
    el(".cuestionario__enviar").href = whatsapp + "?text=" + encodeURIComponent(mensaje.trim());
  }

  /* ---- moverse: cada paso, una entrada del historial */
  function profundidad() { return (history.state && history.state.reservar) || 0; }
  function ir(h) {
    history.pushState({ reservar: profundidad() + 1 }, "", h);
    pintar();
  }
  function sinHash() { return location.pathname + location.search; }
  function padre(e) {
    if (e.servicio) return hash({ tratamiento: e.tratamiento });
    if (e.tratamiento) return hash({});
    return sinHash();
  }
  function volver() {
    if (profundidad() > 0) { history.back(); return; }
    history.replaceState(null, "", padre(leerHash() || {}));   // entró ya con el # (un enlace)
    pintar();
  }
  function salir() {
    var p = profundidad();
    if (p > 0) { history.go(-p); return; }
    history.replaceState(null, "", sinHash());
    pintar();
  }

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#reservar"]');
    if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault();
    if (!dialogo || !dialogo.open) {
      var sitio = a.closest("[data-desde]");
      desde = a.classList.contains("linea__reservar") ? "precios" : sitio ? sitio.getAttribute("data-desde") : "";
    }
    ir(a.getAttribute("href"));
  });
  window.addEventListener("popstate", pintar);

  function pintar() {
    var e = leerHash();
    if (!e) { cerrar(); return; }
    cargar().then(function () { mostrar(e); }, function () {
      location.replace(enlace);   // sin el cuestionario: directo a WhatsApp, como antes
    });
  }

  function mostrar(e) {
    var t = buscar(e.tratamiento);
    var paso = !t ? 1 : !e.servicio ? 2 : 3;
    var eleccion = t ? (e.servicio && e.servicio !== "-" ? e.servicio + " · " + t.nombre : t.nombre) : "";

    if (paso === 1) tratamientos.forEach(pedirServicios);   // para que el paso 2 salga ya
    if (paso === 2) {
      var lista = el('[data-opciones="servicios"]');
      lista.setAttribute("aria-busy", "true");
      pedirServicios(t).then(function (nombres) {
        var ahora = leerHash();
        if (!ahora || ahora.tratamiento !== t.clave || ahora.servicio) return;   // ya está en otro paso
        if (nombres.length < 2) {          // uno solo, o no se pudo leer: este paso sobra
          history.replaceState(history.state, "", hash({ tratamiento: t.clave, servicio: nombres[0] || "-" }));
          pintar();
          return;
        }
        lista.textContent = "";
        nombres.forEach(function (n) { lista.appendChild(opcion(n, hash({ tratamiento: t.clave, servicio: n }))); });
        lista.removeAttribute("aria-busy");
      });
    }
    if (paso === 3) {
      var muestra = el(".cuestionario__muestra").cloneNode(true);
      muestra.querySelector('[data-hueco="servicio"]').textContent =
        e.servicio && e.servicio !== "-" ? e.servicio + " (" + t.nombre + ")" : t.nombre;
      var mensaje = muestra.textContent.replace(/\s+/g, " ").trim();
      var texto = el(".cuestionario__texto");
      if (mensaje !== ultimoMensaje) { texto.value = mensaje; ultimoMensaje = mensaje; }   // si lo ha retocado, se queda
      enviarA(texto.value);
    }
    dialogo.querySelectorAll('.cuestionario__paso [data-eleccion]').forEach(function (p) { p.textContent = eleccion; });

    // Los pasos que no se ven, fuera del teclado y de los lectores de pantalla.
    dialogo.querySelectorAll(".cuestionario__paso").forEach(function (s) {
      s.inert = Number(s.getAttribute("data-paso")) !== paso;
    });
    dialogo.setAttribute("aria-labelledby", "cuestionario-paso-" + paso);
    if (desde) dialogo.setAttribute("data-desde", desde); else dialogo.removeAttribute("data-desde");

    var pista = el(".cuestionario__pista");
    var abriendo = !dialogo.open;
    if (abriendo) {
      pista.classList.add("al-momento");      // entra ya en su paso, sin pasar por los otros
      dialogo.classList.remove("cuestionario--sale");
      dialogo.showModal();
      raiz.classList.add("cuestionario-abierto");
    }
    pista.style.setProperty("--paso", paso - 1);
    if (abriendo) { pista.offsetWidth; pista.classList.remove("al-momento"); }
    var seccion = dialogo.querySelector('[data-paso="' + paso + '"]');
    if (paso !== pasoVisto) seccion.scrollTop = 0;
    pasoVisto = paso;
    if (paso === 3) crecer();
    seccion.querySelector(".cuestionario__titulo").focus({ preventScroll: true });
  }

  function cerrar() {
    if (!dialogo || !dialogo.open) return;
    var fin = function () {
      if (leerHash()) return;                 // ha vuelto a entrar mientras salía
      dialogo.close();
      dialogo.classList.remove("cuestionario--sale");
      raiz.classList.remove("cuestionario-abierto");
      pasoVisto = 0;
    };
    if (raiz.classList.contains("con-movimiento")) {
      dialogo.classList.add("cuestionario--sale");
      dialogo.addEventListener("animationend", fin, { once: true });
    } else fin();
  }

  // Se trae en cuanto el navegador está libre, para que abra sin esperar.
  (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(function () { cargar().catch(function () {}); });
  if (leerHash()) pintar();
})();

/* 4. La tira que lee Safari bajo la barra del móvil (firma.css, "la barra del móvil, sin
   corte"): fija, sólida y fuera de la barra, como hermana. Sin JS, la barra va igual,
   con el degradado, y Safari lee el papel de la página. */
(function () {
  var barra = document.querySelector(".reservar-fijo");
  if (!barra) return;
  var tira = document.createElement("div");
  tira.className = "reservar-fijo__tira";
  tira.setAttribute("aria-hidden", "true");
  barra.after(tira);
})();


/* 5. Dónde estamos: en el horario, la fila de hoy, resaltada (el usuario, 16-12-2026; el
   aspecto, en firma.css). El día, a la hora de España, como "Llamar" en la base; cada
   fila lleva el suyo en inglés, como el JSON-LD (data-dia). La marca es aria-current,
   que los lectores de pantalla leen como "fecha actual". Vuelve a mirar cada diez
   minutos, por si la página se queda abierta a medianoche. Sin JS, ninguna resaltada.
   No mueve nada (regla 3). */
(function () {
  var filas = document.querySelectorAll(".horario [data-dia]");
  if (!filas.length) return;

  function hoy() {
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", weekday: "long" }).format(new Date());
    } catch (e) { return ""; }
  }

  function marcar() {
    var dia = hoy();
    [].forEach.call(filas, function (fila) {
      if (fila.getAttribute("data-dia") === dia) fila.setAttribute("aria-current", "date");
      else fila.removeAttribute("aria-current");
    });
  }

  marcar();
  setInterval(marcar, 600000);
})();
