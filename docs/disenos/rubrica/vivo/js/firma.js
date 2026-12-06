/* firma.js · Rúbrica: la pluma (la mecánica común está en base.js). */
(function () {
  /* ---------------------------------------------------------------- la pluma
     La primera letra de cada titular va en Great Vibes, a la altura de la
     mayúscula de Inter Tight y con el trazo grueso tan grueso como su palo, como la B de
     "BEAUTY" en la lámina de Bickham y Helvetica que trajo el usuario (06-12-2026). Vale
     para cualquier texto: el JS mete la letra en un <span class="ini">, así que el
     nombre de cada clienta sale solo. Lo medido, con medir-tinta.py sobre los archivos:
     - el tamaño (--pluma-tam en el CSS): 0,922 em, para que su mayúscula mida lo que la
       de Inter Tight (0,728 em);
     - el contorno (--pluma-contorno): 0,064 em del color de la letra, que la engorda
       hasta 0,9 veces el palo de Inter Tight en negrita, como en la lámina;
     - lo que se sale cada mayúscula por la derecha de su hueco, en la altura de la
       mayúscula de palo seco (los adornos de abajo no cuentan, pueden pasar por debajo
       de la letra siguiente): ese hueco se le da, para que se toquen sin pisarse. Las
       que llevan barra arriba (F, I, Í, J, T, Z) se miden solo hasta el 70 % de la
       altura: su barra roza la letra siguiente por arriba, como el lazo de la G sobre
       la N en la lámina; medida entera, dejaba un hueco que se leía como un espacio
       ("T U NOMBRE"). Probado con el alfabeto entero delante de una E. En em de la
       letra de pluma. */
  var SALE = {
    A: .18, B: .08, C: .17, D: .04, E: .08, F: .09, G: .13, H: .18, I: .12, J: .14,
    K: .46, L: .24, M: .16, N: .18, O: .21, P: .21, Q: .05, R: .12, S: .1, T: .11,
    U: .1, V: .11, W: .07, X: .32, Y: .08, Z: .14,
    "Á": .18, "É": .08, "Í": .12, "Ó": .21, "Ú": .16, "Ñ": .18
  };
  /* Una mayúscula de pluma metida en la palabra (como la G de "DESIGN" en la lámina):
     [dónde empieza su tinta, lo que se sale por la derecha]. Va a mano, en un
     <span class="dentro">, y solo en rótulos fijos. */
  var DENTRO = { G: [-.002, .129] };

  /* Dónde va: los titulares, el nombre (cabecera, portada y pie) y los nombres de
     Quiénes somos y del equipo. Son clases de la base: el HTML no se toca. */
  var CON_PLUMA = ".logo, .portada__nombre, .titulo, .persona__nombre, .nosotros__nombre, .pie__nombre";

  [].forEach.call(document.querySelectorAll(CON_PLUMA), function (el) {
    var paso = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return /\S/.test(n.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; }
    });
    var nodo = paso.nextNode();
    if (!nodo || nodo.parentNode.closest(".ini, .dentro")) return;
    var i = nodo.textContent.search(/\S/);
    nodo.splitText(i + 1);
    var letra = i > 0 ? nodo.splitText(i) : nodo;
    var ini = document.createElement("span");
    ini.className = "ini";
    ini.textContent = letra.textContent;
    letra.parentNode.replaceChild(ini, letra);
    var sale = SALE[ini.textContent.toUpperCase()];
    if (sale !== undefined) ini.style.marginRight = sale + "em";
  });
  [].forEach.call(document.querySelectorAll(".dentro"), function (el) {
    var d = DENTRO[el.textContent.trim().toUpperCase()];
    if (d) { el.style.marginLeft = -d[0] + "em"; el.style.marginRight = d[1] + "em"; }
  });
})();
