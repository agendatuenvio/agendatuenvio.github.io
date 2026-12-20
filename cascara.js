// Cáscara: trae la pantalla desde Drive (vía Apps Script) y la muestra.
// La guarda en el celular para que la próxima vez abra al instante.
(function () {
  var n = document.documentElement.getAttribute('data-pagina');
  var K = 'pantalla_' + n;
  var CABEZA = Array.prototype.map.call(document.querySelectorAll('head [data-fijo]'), function (e) { return e.outerHTML; }).join('');
  var CONFIG = '<script>var API_URL=' + JSON.stringify(API_URL) + ';var MARCA=' + JSON.stringify(MARCA) +
    ';var CONTACTO_WA=' + JSON.stringify(CONTACTO_WA) + ';<\/script>';

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  function leer() { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } }
  function guardar(d) { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} }

  function mostrar(html) {
    html = html.replace('<!--CONFIG-->', CONFIG).replace(/<head>/i, '<head>' + CABEZA);
    document.open(); document.write(html); document.close();
  }

  function pedir(v) {
    return fetch(API_URL, { method: 'POST', body: JSON.stringify({ action: 'pagina', n: n, v: v || '' }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r.ok) throw new Error(r.error); return r.data; });
  }

  function error(msg) {
    var el = document.getElementById('carga');
    el.innerHTML = '<p>' + msg + '</p><button id="reint">Reintentar</button>';
    document.getElementById('reint').onclick = function () { el.innerHTML = 'Cargando…'; primeraVez(0); };
  }

  function primeraVez(intento) {
    pedir('').then(function (d) { guardar(d); mostrar(d.html); }).catch(function () {
      if (intento < 3) setTimeout(function () { primeraVez(intento + 1); }, 1200 * (intento + 1));
      else error('No se pudo cargar. Revisa tu conexión.');
    });
  }

  var g = leer();
  if (g && g.html) {
    var inicio = Date.now();
    pedir(g.v).then(function (d) {
      if (!d.html) return;            // ya tiene la última versión
      guardar(d);
      // Si llegó rápido y la persona aún no tocó nada, muestra la versión nueva ya
      if (Date.now() - inicio < 2500 && !window.__tocado) mostrar(d.html);
    }).catch(function () {});
    mostrar(g.html);
    ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { window.__tocado = true; }, true); });
  } else {
    primeraVez(0);
  }
})();
