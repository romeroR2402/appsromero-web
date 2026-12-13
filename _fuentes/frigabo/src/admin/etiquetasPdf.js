// Etiquetas descargables (PDF para imprimir y PNG para impresoras de etiquetas).
// jsPDF se carga sólo cuando se usa, para no hacer más pesado el panel.
import { CONDITIONS, money } from '../lib/db.js';

const NAVY = [30, 42, 90], TEAL = [0, 121, 107], GRIS = [84, 93, 120], CLARO = [142, 149, 170];
const COND = { nuevo: [[232, 240, 254], [31, 95, 209]], usado: [[241, 236, 230], [107, 91, 75]], caja: [[253, 238, 228], [181, 84, 27]] };

// Tamaños en milímetros (hoja carta 215.9 × 279.4)
export const FORMATOS = {
  tarjeta: { label: 'Tarjeta con foto (6 por hoja)', w: 95, h: 82, cols: 2, rows: 3, foto: true },
  mini: { label: 'Sticker chico (18 por hoja)', w: 63, h: 40, cols: 3, rows: 6, foto: false },
  grande: { label: 'Grande (1 por hoja)', w: 150, h: 140, cols: 1, rows: 1, foto: true },
};

function cargar(src) {
  return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
/** Recorta la foto al centro con la proporción pedida y la regresa como JPEG (data URL). */
async function fotoRecortada(src, ratio, px = 700) {
  const im = await cargar(src);
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px / ratio);
  const g = c.getContext('2d'); g.fillStyle = '#F1F6F6'; g.fillRect(0, 0, c.width, c.height);
  const k = Math.max(c.width / im.width, c.height / im.height);
  g.drawImage(im, (c.width - im.width * k) / 2, (c.height - im.height * k) / 2, im.width * k, im.height * k);
  return c.toDataURL('image/jpeg', 0.8);
}

function etiquetaPdf(doc, p, qr, foto, x, y, f) {
  const pad = f.w > 100 ? 7 : 4;
  doc.setDrawColor(200, 208, 208); doc.setLineDashPattern([1.2, 1.2], 0); doc.setLineWidth(0.25);
  doc.roundedRect(x, y, f.w, f.h, 3, 3, 'S'); doc.setLineDashPattern([], 0);
  const grande = f.w > 100;
  let cy = y + pad;
  // Marca
  doc.setFont('helvetica', 'bold'); doc.setFontSize(grande ? 14 : f.foto ? 9 : 7);
  doc.setTextColor(...NAVY); doc.text('Fri', x + pad, cy + (grande ? 4 : 3));
  const wFri = doc.getTextWidth('Fri ');
  doc.setTextColor(...TEAL); doc.text('&', x + pad + wFri, cy + (grande ? 4 : 3));
  doc.setTextColor(...NAVY); doc.text('Gabo', x + pad + wFri + doc.getTextWidth('& '), cy + (grande ? 4 : 3));
  cy += grande ? 8 : f.foto ? 6 : 4.5;
  // Foto
  if (f.foto) {
    const fh = grande ? 70 : 34;
    if (foto) doc.addImage(foto, 'JPEG', x + pad, cy, f.w - pad * 2, fh, undefined, 'FAST');
    else { doc.setFillColor(241, 246, 246); doc.rect(x + pad, cy, f.w - pad * 2, fh, 'F'); }
    cy += fh + (grande ? 5 : 3);
  }
  // QR a la derecha
  const qrS = grande ? 42 : f.foto ? 26 : 25;
  const qx = x + f.w - pad - qrS, qy = y + f.h - pad - qrS - (grande ? 6 : 3.5);
  doc.addImage(qr, 'PNG', qx, qy, qrS, qrS, undefined, 'FAST');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(grande ? 8 : 5); doc.setTextColor(...GRIS);
  doc.text('Escanéame para ver', qx + qrS / 2, qy + qrS + (grande ? 3.5 : 2), { align: 'center' });
  doc.text('fotos y comprarlo', qx + qrS / 2, qy + qrS + (grande ? 6.5 : 3.8), { align: 'center' });
  // Nombre, estado y precio a la izquierda del QR
  const ancho = qx - (x + pad) - 3;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(grande ? 15 : f.foto ? 9 : 8); doc.setTextColor(...NAVY);
  const maxL = f.foto ? 2 : 3;
  const todas = doc.splitTextToSize(p.nombre, ancho);
  const lineas = todas.slice(0, maxL);
  if (todas.length > maxL) { let u = lineas[maxL - 1]; while (u.length && doc.getTextWidth(u + '…') > ancho) u = u.slice(0, -1); lineas[maxL - 1] = u.trimEnd() + '…'; }
  const lh = grande ? 6 : f.foto ? 3.8 : 3.4;
  lineas.forEach((l, i) => doc.text(l, x + pad, cy + 3 + i * lh));
  cy += 3 + lineas.length * lh + 1;
  const [bg, fg] = COND[p.condicion] || [[238, 238, 238], [60, 60, 60]];
  const cond = CONDITIONS[p.condicion]?.label || '';
  doc.setFontSize(grande ? 10 : 6.5); const cw = doc.getTextWidth(cond) + (grande ? 5 : 3);
  doc.setFillColor(...bg); doc.roundedRect(x + pad, cy, cw, grande ? 6 : 4, 1, 1, 'F');
  doc.setTextColor(...fg); doc.text(cond, x + pad + (grande ? 2.5 : 1.5), cy + (grande ? 4.2 : 2.8));
  // Precio abajo
  const py = y + f.h - pad - (grande ? 2 : 1);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(grande ? 30 : f.foto ? 17 : 15); doc.setTextColor(...NAVY);
  const precio = money(p.precio); doc.text(precio, x + pad, py);
  if (p.precio_antes) {
    const pw = doc.getTextWidth(precio);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(grande ? 11 : 7); doc.setTextColor(...CLARO);
    const t = money(p.precio_antes); const tx = x + pad + pw + 2;
    if (tx + doc.getTextWidth(t) < qx - 1) { doc.text(t, tx, py); doc.setDrawColor(...CLARO); doc.setLineWidth(0.2); doc.line(tx, py - (grande ? 1.3 : 0.9), tx + doc.getTextWidth(t), py - (grande ? 1.3 : 0.9)); }
  }
}

const HOJA = { w: 215.9, h: 279.4 }; // carta, en mm

/** Posición de cada etiqueta en las hojas. `inicio` salta espacios ya usados de la primera hoja. */
export function acomodo(n, formato, inicio = 0) {
  const f = FORMATOS[formato];
  const gx = f.cols > 1 ? (HOJA.w - f.cols * f.w) / (f.cols + 1) : (HOJA.w - f.w) / 2;
  const gy = f.rows > 1 ? (HOJA.h - f.rows * f.h) / (f.rows + 1) : (HOJA.h - f.h) / 2;
  const porHoja = f.cols * f.rows;
  const ini = Math.max(0, Math.min(porHoja - 1, inicio));
  return Array.from({ length: n }, (_, i) => {
    const pos = i + ini, k = pos % porHoja, col = k % f.cols, row = Math.floor(k / f.cols);
    return { hoja: Math.floor(pos / porHoja), x: gx + col * (f.w + gx), y: gy + row * (f.h + gy) };
  });
}

async function fotoDe(p, f) {
  if (!f.foto || !p.imagenes[0]) return null;
  return fotoRecortada(p.imagenes[0], (f.w - (f.w > 100 ? 14 : 8)) / (f.w > 100 ? 70 : 34)).catch(() => null);
}

/** PDF tamaño carta con todas las etiquetas juntas en cuadrícula. Regresa un Blob. */
export async function etiquetasPdf(productos, formato, qrDe, alAvanzar, inicio = 0) {
  const { jsPDF } = await import('jspdf');
  const f = FORMATOS[formato];
  const doc = new jsPDF({ unit: 'mm', format: 'letter', orientation: 'portrait', compress: true });
  const pos = acomodo(productos.length, formato, inicio);
  let hoja = 0;
  for (let i = 0; i < productos.length; i++) {
    while (pos[i].hoja > hoja) { doc.addPage(); hoja++; }
    const p = productos[i];
    etiquetaPdf(doc, p, await qrDe(p), await fotoDe(p, f), pos[i].x, pos[i].y, f);
    alAvanzar?.(i + 1);
  }
  return doc.output('blob');
}

/** Lienzo (canvas) con la misma interfaz que usa etiquetaPdf, para producir JPG idénticos al PDF. */
function lienzo(wMm, hMm, dpi) {
  const s = dpi / 25.4; // px por mm
  const c = document.createElement('canvas'); c.width = Math.round(wMm * s); c.height = Math.round(hMm * s);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  const imgs = new Map(); let pt = 10, peso = 'normal', dash = [];
  const rgb = (a) => `rgb(${a.join(',')})`;
  const fuente = () => { g.font = `${peso === 'bold' ? 700 : 400} ${pt * 0.3528 * s}px Helvetica, Arial, sans-serif`; };
  const api = {
    canvas: c, imgs, ox: 0, oy: 0,
    setDrawColor: (...a) => { g.strokeStyle = rgb(a); }, setFillColor: (...a) => { g.fillStyle = rgb(a); }, setTextColor: (...a) => { api._txt = rgb(a); },
    setLineWidth: (w) => { g.lineWidth = w * s; }, setLineDashPattern: (d) => { dash = d.map((x) => x * s); },
    setFont: (_f, st) => { peso = st; fuente(); }, setFontSize: (n) => { pt = n; fuente(); },
    getTextWidth: (t) => g.measureText(t).width / s,
    splitTextToSize: (t, ancho) => { const out = []; let l = ''; t.split(/\s+/).forEach((w) => { const x = l ? `${l} ${w}` : w; if (g.measureText(x).width / s > ancho && l) { out.push(l); l = w; } else l = x; }); if (l) out.push(l); return out; },
    text: (t, x, y, o = {}) => { g.save(); g.fillStyle = api._txt || '#000'; g.textAlign = o.align === 'center' ? 'center' : 'left'; g.fillText(t, (x + api.ox) * s, (y + api.oy) * s); g.restore(); },
    rect: (x, y, w, h) => { g.fillRect((x + api.ox) * s, (y + api.oy) * s, w * s, h * s); },
    roundedRect: (x, y, w, h, r, _r2, estilo) => { g.save(); g.setLineDash(estilo === 'S' ? dash : []); g.beginPath(); g.roundRect((x + api.ox) * s, (y + api.oy) * s, w * s, h * s, r * s); estilo === 'S' ? g.stroke() : g.fill(); g.restore(); },
    line: (x1, y1, x2, y2) => { g.beginPath(); g.moveTo((x1 + api.ox) * s, (y1 + api.oy) * s); g.lineTo((x2 + api.ox) * s, (y2 + api.oy) * s); g.stroke(); },
    addImage: (src, _t, x, y, w, h) => { const im = imgs.get(src); if (im) g.drawImage(im, (x + api.ox) * s, (y + api.oy) * s, w * s, h * s); },
    jpg: () => new Promise((res) => c.toBlob(res, 'image/jpeg', 0.92)),
  };
  fuente();
  return api;
}

/**
 * Etiquetas como JPG.
 *  - modo 'hojas': una imagen por hoja carta (200 dpi), con todas las etiquetas juntas, lista para imprimir.
 *  - modo 'etiquetas': una imagen por etiqueta (300 dpi), para impresoras de etiquetas.
 * Regresa [{ blob, nombre }].
 */
export async function etiquetasJpg(productos, formato, qrDe, alAvanzar, { modo = 'hojas', inicio = 0, base = 'etiquetas' } = {}) {
  await document.fonts?.ready;
  const f = FORMATOS[formato];
  const preparar = async (cv, p) => {
    const qr = await qrDe(p); const foto = await fotoDe(p, f);
    cv.imgs.set(qr, await cargar(qr)); if (foto) cv.imgs.set(foto, await cargar(foto));
    return { qr, foto };
  };
  const out = [];
  if (modo === 'etiquetas') {
    for (let i = 0; i < productos.length; i++) {
      const p = productos[i]; const cv = lienzo(f.w + 2, f.h + 2, 300);
      const { qr, foto } = await preparar(cv, p);
      etiquetaPdf(cv, p, qr, foto, 1, 1, f);
      out.push({ blob: await cv.jpg(), nombre: `${base}-${String(i + 1).padStart(2, '0')}.jpg` });
      alAvanzar?.(i + 1);
    }
    return out;
  }
  const pos = acomodo(productos.length, formato, inicio);
  const totalHojas = pos.length ? pos[pos.length - 1].hoja + 1 : 0;
  for (let h = 0; h < totalHojas; h++) {
    const cv = lienzo(HOJA.w, HOJA.h, 200);
    for (let i = 0; i < productos.length; i++) {
      if (pos[i].hoja !== h) continue;
      const { qr, foto } = await preparar(cv, productos[i]);
      etiquetaPdf(cv, productos[i], qr, foto, pos[i].x, pos[i].y, f);
      alAvanzar?.(i + 1);
    }
    out.push({ blob: await cv.jpg(), nombre: `${base}-hoja-${h + 1}.jpg` });
  }
  return out;
}

/** Guardar varios archivos: en celular, un solo "Compartir"; en computadora, se descargan uno tras otro. */
export async function guardarArchivos(lista, tipo) {
  if (lista.length === 1) return guardarArchivo(lista[0].blob, lista[0].nombre, tipo);
  const archivos = lista.map((x) => new File([x.blob], x.nombre, { type: tipo }));
  if (/android|iphone|ipad|ipod/i.test(navigator.userAgent) && navigator.canShare?.({ files: archivos })) {
    try { await navigator.share({ files: archivos, title: 'Etiquetas Fri & Gabo' }); return 'compartido'; } catch (e) { if (e?.name === 'AbortError') return 'cancelado'; }
  }
  for (const x of lista) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(x.blob); a.download = x.nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    await new Promise((r) => setTimeout(r, 350));
  }
  return 'descargado';
}

/** Sticker como imagen PNG en alta resolución (63 × 40 mm a 300 dpi) para impresoras de etiquetas. */
export async function stickerPng(p, qr) {
  const dpm = 300 / 25.4, W = Math.round(63 * dpm), H = Math.round(40 * dpm);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  await document.fonts?.ready;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const pad = 4 * dpm, qrS = 25 * dpm;
  g.drawImage(await cargar(qr), W - pad - qrS, pad, qrS, qrS);
  g.fillStyle = '#545d78'; g.font = `500 ${2.2 * dpm}px Outfit, sans-serif`; g.textAlign = 'center';
  g.fillText('Escanéame para ver fotos', W - pad - qrS / 2, pad + qrS + 3.2 * dpm); g.fillText('y comprarlo', W - pad - qrS / 2, pad + qrS + 5.6 * dpm);
  g.textAlign = 'left';
  g.font = `700 ${3.4 * dpm}px Fredoka, sans-serif`; g.fillStyle = '#1E2A5A'; g.fillText('Fri', pad, pad + 3 * dpm);
  const w1 = g.measureText('Fri ').width; g.fillStyle = '#00796B'; g.fillText('&', pad + w1, pad + 3 * dpm);
  g.fillStyle = '#1E2A5A'; g.fillText('Gabo', pad + w1 + g.measureText('& ').width, pad + 3 * dpm);
  const ancho = W - pad * 2 - qrS - 3 * dpm;
  g.font = `600 ${3.3 * dpm}px Outfit, sans-serif`;
  const palabras = p.nombre.split(/\s+/); const lineas = []; let l = '';
  palabras.forEach((w) => { const t = l ? `${l} ${w}` : w; if (g.measureText(t).width > ancho && l) { lineas.push(l); l = w; } else l = t; }); if (l) lineas.push(l);
  lineas.slice(0, 3).forEach((t, i) => g.fillText(t, pad, pad + 8.5 * dpm + i * 4 * dpm));
  const [bg, fg] = (COND[p.condicion] || [[238, 238, 238], [60, 60, 60]]).map((a) => `rgb(${a.join(',')})`);
  const cond = CONDITIONS[p.condicion]?.label || ''; g.font = `600 ${2.6 * dpm}px Outfit, sans-serif`;
  const cy = pad + 8.5 * dpm + Math.min(3, lineas.length) * 4 * dpm - 1 * dpm;
  g.fillStyle = bg; g.fillRect(pad, cy, g.measureText(cond).width + 2.4 * dpm, 3.8 * dpm); g.fillStyle = fg; g.fillText(cond, pad + 1.2 * dpm, cy + 2.8 * dpm);
  g.fillStyle = '#1E2A5A'; g.font = `700 ${6.6 * dpm}px Fredoka, sans-serif`; g.fillText(money(p.precio), pad, H - pad);
  g.strokeStyle = '#c8d0d0'; g.setLineDash([12, 12]); g.lineWidth = 3; g.strokeRect(2, 2, W - 4, H - 4);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

/** Guardar/compartir un archivo: en celular abre "Compartir" (guardar en Archivos, WhatsApp, imprimir); en computadora lo descarga. */
export async function guardarArchivo(blob, nombre, tipo) {
  const archivo = new File([blob], nombre, { type: tipo });
  if (/android|iphone|ipad|ipod/i.test(navigator.userAgent) && navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: nombre }); return 'compartido'; } catch (e) { if (e?.name === 'AbortError') return 'cancelado'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'descargado';
}
