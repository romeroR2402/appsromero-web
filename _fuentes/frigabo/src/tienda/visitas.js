import { sb } from './store.jsx';

// Estadística anónima de visitas: un número al azar por navegador (sin IP, sin cuenta, sin cookies).
// Respeta "No rastrear" / Global Privacy Control y no cuenta robots ni al administrador.
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|headless|lighthouse/i;
let primera = true;
const vistas = new Map();

function visitante() {
  try {
    let v = localStorage.getItem('fg_visitante');
    if (!/^[a-f0-9]{32}$/.test(v || '')) {
      v = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('fg_visitante', v);
    }
    return v;
  } catch { return null; }
}

export function registrarVisita(path, esAdmin) {
  if (esAdmin || navigator.webdriver || BOT.test(navigator.userAgent)) return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  if (!/^https:/.test(location.protocol)) return;
  // El enlace para opinar lleva un código secreto: se cuenta la visita sin guardarlo
  const ruta = (path || '/').split('?')[0].replace(/^\/opinar\/.*/, '/opinar').replace(/^\/entrega\/.*/, '/entrega').slice(0, 120);
  if (/^\/(cuenta|mis-datos|pedido)/.test(ruta)) return; // páginas privadas: no se registran
  const ahora = Date.now();
  if (ahora - (vistas.get(ruta) || 0) < 30 * 60_000) return; // misma página en 30 min = 1 vista
  vistas.set(ruta, ahora);
  const v = visitante(); if (!v) return;
  let ref = '';
  if (primera) { try { const h = new URL(document.referrer).hostname; if (h && h !== location.hostname) ref = h.replace(/^www\./, ''); } catch { /* sin referencia */ } }
  primera = false;
  sb.rpc('fg_visita', { p_visitante: v, p_ruta: ruta, p_ref: ref, p_movil: /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) }).then(() => {}, () => {});
}
