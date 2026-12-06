/* firma.js · Folio: el titulillo
   Como en un libro, la cabecera dice en qué capítulo estás: "III · Equipo". Mete el
   nombre de la cabecera y el titulillo en un mismo hueco y, al bajar, pone el número y
   el titular del bloque que cruza el 40 % de la pantalla. Los números son los mismos
   que pone el CSS (firma.css): los titulares de bloque menos el prólogo, en orden. El
   titulillo es aria-hidden: repite lo que ya se lee. Sin IntersectionObserver, no sale. */
(function () {
  var logo = document.querySelector(".cabecera .logo");
  if (!logo || !("IntersectionObserver" in window)) return;

  var hueco = document.createElement("div");
  hueco.className = "cabecera__titulillo";
  logo.parentNode.insertBefore(hueco, logo);
  hueco.appendChild(logo);
  var titulillo = document.createElement("span");
  titulillo.className = "cabecera__capitulo";
  titulillo.setAttribute("aria-hidden", "true");
  hueco.appendChild(titulillo);

  var romano = function (n) {
    var cifras = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]], r = "";
    cifras.forEach(function (c) { while (n >= c[0]) { r += c[1]; n -= c[0]; } });
    return r;
  };

  var partes = [], textos = [], n = 0;
  [].forEach.call(document.querySelectorAll("main > section"), function (s) {
    var titulo = s.matches(".nosotros, .cabeza-pagina") ? null : s.querySelector("h2.titulo");
    partes.push(s);
    textos.push(titulo ? romano(++n) + " · " + titulo.textContent.trim() : "");
  });

  var dentro = [];
  var mirar = new IntersectionObserver(function (cambios) {
    cambios.forEach(function (c) {
      var i = dentro.indexOf(c.target);
      if (c.isIntersecting && i < 0) dentro.push(c.target);
      if (!c.isIntersecting && i >= 0) dentro.splice(i, 1);
    });
    var actual = partes.filter(function (p) { return dentro.indexOf(p) >= 0; }).pop();
    var texto = actual ? textos[partes.indexOf(actual)] : "";
    if (texto) titulillo.textContent = texto;
    titulillo.classList.toggle("esta", !!texto);
  }, { rootMargin: "-40% 0px -59% 0px" });
  partes.forEach(function (p) { mirar.observe(p); });
})();
