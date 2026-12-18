// Tooltips de los planos: cada punto, caja o boca muestra a qué corresponde.
// Toma el <title> de cada elemento del SVG y lo muestra en un cartel grande,
// al pasar el mouse o al tocarlo con el dedo (en el celular el <title> no se ve).
(function () {
  var CIRC = {
    'IUG 1': 'Luces y tomas de entrada de la zona social',
    'IUG 2': 'Luces y tomas de entrada del pasillo y las habitaciones',
    'IUG 3': 'Luces exteriores',
    'IUG 4': 'Luces y tomas de entrada de Baño, Antebaño y Lavadero',
    'TUG 1': 'Tomas Living-Comedor',
    'TUG 2': 'Tomas habitaciones, Antebaño y Baño',
    'TUG 3': 'Tomas de la Cocina',
    'TUG 4': 'Tomas del fondo (Lavadero y galería)'
  };
  var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function formato(t) {
    var ab = t.match(/^(VL|V|P) (\d+)\.(\d+)(.*)$/);
    if (ab) {
      var tipo = { V: 'Ventana', VL: 'Ventiluz', P: 'Puerta' }[ab[1]];
      t = tipo + (ab[4].trim() ? ' ' + ab[4].trim() : '') + ' de ' + ab[2] + ',' + ab[3] + ' m de ancho';
    }
    var linea = function (s) { return '<span class="tt-c">' + esc(s) + '</span>'; };
    var etapa = '';
    if (/^Etapa galería — /.test(t)) { t = t.replace(/^Etapa galería — /, ''); etapa = '<span class="tt-e">Se hace después, con la galería</span>'; }
    // Caños y cajas del techo: "K1 — Luz central…: IUG 1 + TUG 3"
    var caja = t.match(/^([A-Z]+\d*) — (.*): ((?:IUG|TUG|TUE)[^:]*)$/);
    if (caja) return '<b>Caja ' + esc(caja[1]) + ' · ' + esc(caja[2]) + '</b>' + linea('Pasan los circuitos: ' + caja[3]);
    var baj = t.match(/^(Bajada por la pared: .*?)\. (Viene d.*)$/);
    if (baj) return '<b>' + esc(baj[1]) + '</b>' + linea(baj[2]);
    // Puntos de luz, llaves y tomas: "Descripción — IUG 2[ — nombre del circuito]"
    var p = t.split(' — ');
    var i = -1;
    for (var k = p.length - 1; k > 0; k--) if (/^(IUG|TUG) ?\d|^TUE/.test(p[k])) { i = k; break; }
    if (i < 0) return '<b>' + esc(t) + '</b>' + etapa;
    var cuerpo = p.slice(0, i).join(' — ');
    var cod = p[i];
    var nombre = p.slice(i + 1).join(' — ');
    if (!nombre && !/\+/.test(cod)) nombre = CIRC[cod.replace(/\s*\(.*\)$/, '')] || '';
    // " | " separa renglones de medidas (dibujos del amoblamiento): el primero va en negrita
    var reng = cuerpo.split(' | ');
    var medidas = reng.slice(1).map(function (r) { return '<span class="tt-l">' + esc(r) + '</span>'; }).join('');
    return '<b>' + esc(reng[0]) + '</b>' + medidas + linea('Circuito ' + cod + (nombre ? ' · ' + nombre : '')) + etapa;
  }

  function preparar() {
    var svgs = document.querySelectorAll('svg');
    svgs.forEach(function (svg) {
      svg.querySelectorAll('title').forEach(function (ti) {
        var el = ti.parentNode;
        if (!el || el === svg) return;
        var t = ti.textContent.trim();
        if (!t) return;
        el.setAttribute('data-tip', t);
        el.classList.add('tt-el');
        ti.remove();
      });
      // Los números y rótulos sin descripción no tapan el punto que tienen abajo.
      svg.querySelectorAll('text').forEach(function (tx) {
        if (!tx.closest('[data-tip]')) tx.style.pointerEvents = 'none';
      });
    });

    var css = document.createElement('style');
    css.textContent =
      '.tt-box{position:fixed;z-index:9999;max-width:min(330px,88vw);background:#23231f;color:#fff;' +
      'font:14px/1.4 "Segoe UI",system-ui,sans-serif;padding:8px 11px;border-radius:7px;' +
      'box-shadow:0 4px 14px rgba(0,0,0,.28);pointer-events:none;display:none}' +
      '.tt-box b{font-weight:600}.tt-box .tt-l{display:block;margin-top:3px;font-size:12.5px;color:#e6e3da}.tt-box .tt-c{display:block;margin-top:4px;font-size:12.5px;color:#f2c744}' +
      '.tt-box .tt-e{display:inline-block;margin-top:5px;font-size:11.5px;background:#5a4a2a;color:#ffd98a;padding:1px 6px;border-radius:4px}' +
      '.tt-el{cursor:pointer}.tt-on{filter:drop-shadow(0 0 2.5px #e8590c) drop-shadow(0 0 1px #e8590c)}';
    document.head.appendChild(css);
    var box = document.createElement('div');
    box.className = 'tt-box';
    box.setAttribute('role', 'tooltip');
    document.body.appendChild(box);

    var actual = null, fijo = false, y0 = 0;
    function mostrar(el, x, y) {
      if (actual && actual !== el) actual.classList.remove('tt-on');
      actual = el;
      el.classList.add('tt-on');
      box.innerHTML = formato(el.getAttribute('data-tip'));
      box.style.display = 'block';
      y0 = window.scrollY;
      ubicar(x, y);
    }
    function ubicar(x, y) {
      var w = box.offsetWidth, h = box.offsetHeight, m = 8;
      var left = Math.min(Math.max(m, x - w / 2), window.innerWidth - w - m);
      var top = y - h - 14;
      if (top < m) top = y + 18;
      box.style.left = left + 'px';
      box.style.top = top + 'px';
    }
    function ocultar() {
      box.style.display = 'none';
      if (actual) actual.classList.remove('tt-on');
      actual = null; fijo = false;
    }
    var buscar = function (t) { return t && t.closest ? t.closest('svg [data-tip]') : null; };

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || fijo) return;
      var el = buscar(e.target);
      if (el) mostrar(el, e.clientX, e.clientY); else if (actual) ocultar();
    });
    // En el celular los puntos son chicos: si el toque no cae justo encima,
    // se toma el punto más cercano a menos de 22 px.
    function cercano(e) {
      var svg = e.target && e.target.closest ? e.target.closest('svg') : null;
      if (!svg) return null;
      var mejor = null, dmin = 22;
      svg.querySelectorAll('[data-tip]').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (!r.width && !r.height) return;
        var dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
        var dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < dmin && r.width < 120 && r.height < 120) { dmin = d; mejor = el; }
      });
      return mejor;
    }
    document.addEventListener('click', function (e) {
      var el = buscar(e.target) || cercano(e);
      if (!el) { ocultar(); return; }
      var r = el.getBoundingClientRect();
      mostrar(el, r.left + r.width / 2, r.top);
      fijo = e.pointerType !== 'mouse' && e.pointerType !== undefined ? true : fijo;
    });
    window.addEventListener('scroll', function () { if (actual && Math.abs(window.scrollY - y0) > 40) ocultar(); }, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ocultar(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preparar);
  else preparar();
})();
