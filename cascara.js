// Cáscara: trae la pantalla desde Drive (vía Apps Script) y la muestra.
// La guarda en el celular para que la próxima vez abra al instante.
(function () {
  var n = document.documentElement.getAttribute('data-pagina');
  var K = 'pantalla_' + n;
  var CABEZA = Array.prototype.map.call(document.querySelectorAll('head [data-fijo]'), function (e) { return e.outerHTML; }).join('');
  var CONFIG = '<script>var API_URL=' + JSON.stringify(API_URL) + ';var MARCA=' + JSON.stringify(MARCA) +
    ';var CONTACTO_WA=' + JSON.stringify(CONTACTO_WA) + ';<\/script>';

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(function () {});

  function leer() { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } }
  function guardar(d) { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} }

  function mostrar(html) {
    html = html.replace('<!--CONFIG-->', CONFIG).replace(/<head>/i, '<head>' + CABEZA);
    document.open(); document.write(html); document.close();
  }

  // Cada intento espera como máximo 20 s; así nunca se queda "Cargando…" para siempre.
  function pedir(v) {
    var ctl = window.AbortController ? new AbortController() : null;
    var reloj = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    return fetch(API_URL + (API_URL.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), {
      method: 'POST', cache: 'no-store', body: JSON.stringify({ action: 'pagina', n: n, v: v || '' }),
      signal: ctl ? ctl.signal : undefined
    })
      .then(function (r) { return r.json(); })
      .then(function (r) { clearTimeout(reloj); if (!r.ok) throw new Error(r.error); return r.data; },
        function (e) { clearTimeout(reloj); throw e; });
  }

  function error(msg) {
    var el = document.getElementById('carga');
    el.innerHTML = '<p>' + msg + '</p><button id="reint">Reintentar</button>';
    document.getElementById('reint').onclick = function () { el.innerHTML = 'Cargando…'; primeraVez(0); };
  }

  function primeraVez(intento) {
    var el = document.getElementById('carga');
    var aviso = setTimeout(function () { if (el) el.innerHTML = 'Cargando…<br><small>La primera vez puede tardar unos segundos</small>'; }, 4000);
    pedir('').then(function (d) { clearTimeout(aviso); guardar(d); mostrar(d.html); }).catch(function () {
      clearTimeout(aviso);
      if (intento < 3) setTimeout(function () { primeraVez(intento + 1); }, 1500 * (intento + 1));
      else error('No se pudo cargar. Revisa tu conexión e inténtalo de nuevo.');
    });
  }

  if (typeof API_URL === 'undefined') { error('No se pudo cargar la configuración.'); return; }

  var g = leer();
  if (g && g.html) {
    var inicio = Date.now();
    pedir(g.v).then(function (d) {
      if (!d.html) return;            // ya tiene la última versión
      guardar(d);
      // Si llegó rápido y la persona aún no tocó nada, muestra la versión nueva ya
      if (Date.now() - inicio < 2500 && !window.__tocado) mostrar(d.html);
    }).catch(function () {});
    // Se muestra cuando la página terminó de abrir; si no, quedaba debajo del "Cargando…"
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { mostrar(g.html); }, 0); });
    else setTimeout(function () { mostrar(g.html); }, 0);
    ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { window.__tocado = true; }, true); });
  } else {
    primeraVez(0);
  }
})();
