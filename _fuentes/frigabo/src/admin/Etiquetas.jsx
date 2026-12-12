import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { CONDITIONS, money } from '../lib/db.js';
import { Chips, ConditionBadge, Img, Sheet, LogoMark } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { useAdmin } from './data.jsx';

/** Enlace público del producto en la tienda (lo que abre el QR) */
export const urlProducto = (id) => {
  const base = location.origin + location.pathname.replace(/admin\.html.*$/, '');
  return `${base}#/p/${id}`;
};
const qrDataUrl = (texto, px = 480) => QRCode.toDataURL(texto, { errorCorrectionLevel: 'M', margin: 1, width: px, color: { dark: '#1E2A5A', light: '#FFFFFF' } });

const TAMANOS = [
  { value: 'tarjeta', label: 'Tarjeta (6 por hoja)' },
  { value: 'grande', label: 'Grande (1 por hoja)' },
];

/** Etiqueta para vender en persona: foto, nombre, estado, precio y QR a la tienda */
function Etiqueta({ p, qr, tam }) {
  return (
    <div className={`etq etq-${tam}`}>
      <div className="etq-top"><LogoMark size={tam === 'grande' ? 44 : 26} /><b className="etq-marca">Fri <em>&amp;</em> Gabo</b></div>
      <div className="etq-foto"><Img src={p.imagenes[0]} alt={p.nombre} /></div>
      <div className="etq-info">
        <span className="etq-nombre">{p.nombre}</span>
        <span className={`etq-cond etq-${p.condicion}`}>{CONDITIONS[p.condicion]?.label}</span>
        <span className="etq-precio">{money(p.precio)}{p.precio_antes && <s>{money(p.precio_antes)}</s>}</span>
      </div>
      <div className="etq-qr">
        {qr ? <img src={qr} alt="Código QR del producto" /> : <span className="etq-qr-cargando" />}
        <small>Escanéame para ver fotos y comprarlo</small>
      </div>
    </div>
  );
}

export function EtiquetasSheet({ productos, onClose }) {
  const { notify } = useAdmin();
  const [tam, setTam] = useState(productos.length === 1 ? 'grande' : 'tarjeta');
  const [qrs, setQrs] = useState({});
  const [imprimiendo, setImprimiendo] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let vivo = true;
    Promise.all(productos.map(async (p) => [p.id, await qrDataUrl(urlProducto(p.id))])).then((pares) => { if (vivo) setQrs(Object.fromEntries(pares)); });
    return () => { vivo = false; };
  }, [productos]);

  // Imprimir: se monta una hoja sólo con las etiquetas y se llama al diálogo de impresión del navegador
  useEffect(() => {
    if (!imprimiendo) return;
    const fin = () => setImprimiendo(false);
    addEventListener('afterprint', fin);
    const t = setTimeout(() => window.print(), 350); // da tiempo a que carguen las fotos
    return () => { clearTimeout(t); removeEventListener('afterprint', fin); };
  }, [imprimiendo]);

  const listos = Object.keys(qrs).length === productos.length;
  const uno = productos.length === 1 ? productos[0] : null;

  const generarImagen = async (p) => {
    await document.fonts?.ready;
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#E9FBF8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#FFFFFF'; redondo(g, 40, 40, W - 80, H - 80, 48); g.fill();
    // Foto del producto (cuadrada, recortada al centro)
    const foto = await cargarImagen(p.imagenes[0]).catch(() => null);
    const fx = 80, fy = 80, fw = W - 160, fh = 700;
    g.save(); redondo(g, fx, fy, fw, fh, 32); g.clip(); g.fillStyle = '#F1F6F6'; g.fillRect(fx, fy, fw, fh);
    if (foto) { const k = Math.max(fw / foto.width, fh / foto.height); const w = foto.width * k, h = foto.height * k; g.drawImage(foto, fx + (fw - w) / 2, fy + (fh - h) / 2, w, h); }
    g.restore();
    // Textos
    g.fillStyle = '#1E2A5A'; g.font = '600 52px Fredoka, Outfit, sans-serif';
    const lineas = partir(g, p.nombre, 560).slice(0, 3);
    lineas.forEach((l, i) => g.fillText(l, 80, 860 + i * 62));
    let y = 860 + lineas.length * 62 + 20;
    const cond = CONDITIONS[p.condicion]?.label || '';
    const colores = { nuevo: ['#e8f0fe', '#1f5fd1'], usado: ['#f1ece6', '#6b5b4b'], caja: ['#fdeee4', '#b5541b'] }[p.condicion] || ['#eee', '#333'];
    g.font = '600 32px Outfit, sans-serif'; const cw = g.measureText(cond).width + 40;
    g.fillStyle = colores[0]; redondo(g, 80, y - 38, cw, 52, 14); g.fill(); g.fillStyle = colores[1]; g.fillText(cond, 100, y);
    y += 110;
    g.fillStyle = '#1E2A5A'; g.font = '700 96px Fredoka, Outfit, sans-serif'; g.fillText(money(p.precio), 80, y);
    if (p.precio_antes) { const pw = g.measureText(money(p.precio)).width; g.font = '400 40px Outfit, sans-serif'; g.fillStyle = '#8e95aa'; const t = money(p.precio_antes); g.fillText(t, 100 + pw, y); const tw = g.measureText(t).width; g.fillRect(100 + pw, y - 14, tw, 3); }
    // QR
    const qr = await cargarImagen(qrs[p.id] || await qrDataUrl(urlProducto(p.id)));
    g.drawImage(qr, W - 80 - 320, 820, 320, 320);
    g.fillStyle = '#545d78'; g.font = '500 26px Outfit, sans-serif'; g.textAlign = 'center';
    g.fillText('Escanéame para ver', W - 80 - 160, 1180); g.fillText('fotos y comprarlo', W - 80 - 160, 1214);
    g.textAlign = 'left'; g.fillStyle = '#00796B'; g.font = '700 34px Fredoka, Outfit, sans-serif'; g.fillText('Fri & Gabo · Todo a un clic', 80, H - 90);
    return new Promise((res) => c.toBlob(res, 'image/png'));
  };

  const descargar = async () => {
    setBusy(true);
    try {
      const blob = await generarImagen(uno);
      const nombre = `etiqueta-${uno.nombre.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.png`;
      const archivo = new File([blob], nombre, { type: 'image/png' });
      if (navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({ files: [archivo], title: uno.nombre, text: `${uno.nombre} · ${money(uno.precio)} · ${urlProducto(uno.id)}` }).catch(() => {});
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        notify('Imagen descargada');
      }
    } catch { notify('No se pudo generar la imagen. Revisa tu conexión e intenta de nuevo.'); }
    setBusy(false);
  };
  const copiarEnlace = async () => { try { await navigator.clipboard.writeText(urlProducto(uno.id)); notify('Enlace copiado'); } catch { notify('No se pudo copiar'); } };

  const hojas = useMemo(() => {
    const porHoja = tam === 'grande' ? 1 : 6;
    const out = []; for (let i = 0; i < productos.length; i += porHoja) out.push(productos.slice(i, i + porHoja));
    return out;
  }, [productos, tam]);

  return (
    <>
      <Sheet open onClose={onClose} title={uno ? 'Etiqueta con QR' : `Etiquetas con QR (${productos.length})`} wide>
        <p className="hint">El QR abre este producto en tu tienda con todas sus fotos y precio. Pégala en el artículo o en tu puesto para vender en persona.</p>
        {!uno && <Chips label="Tamaño" value={tam} onChange={setTam} options={TAMANOS} />}
        <div className={`etq-preview ${uno ? 'uno' : ''}`}>
          {(uno ? [uno] : productos.slice(0, 6)).map((p) => <Etiqueta key={p.id} p={p} qr={qrs[p.id]} tam={uno ? 'grande' : tam} />)}
        </div>
        {!uno && productos.length > 6 && <p className="muted small center">… y {productos.length - 6} más en la impresión ({hojas.length} hoja{hojas.length === 1 ? '' : 's'}).</p>}
        {uno && <p className="small center etq-url"><span className="muted">Enlace:</span> {urlProducto(uno.id)} <button className="link inline" onClick={copiarEnlace}>Copiar</button></p>}
        <div className="sheet-actions etq-actions">
          {uno && <button className="btn ghost" disabled={!listos || busy} onClick={descargar}><I.Arrow size={18} /> {busy ? 'Generando…' : navigator.share ? 'Compartir imagen' : 'Descargar imagen'}</button>}
          <button className="btn" disabled={!listos} onClick={() => setImprimiendo(true)}><I.Receipt size={18} /> Imprimir{!uno ? ` ${productos.length}` : ''}</button>
        </div>
      </Sheet>
      {imprimiendo && createPortal(
        <div id="print-root">
          {hojas.map((h, i) => (
            <div key={i} className={`print-hoja print-${tam}`}>
              {h.map((p) => <Etiqueta key={p.id} p={p} qr={qrs[p.id]} tam={tam} />)}
            </div>
          ))}
        </div>, document.body)}
    </>
  );
}

function cargarImagen(src) {
  return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
function redondo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function partir(g, texto, ancho) {
  const palabras = texto.split(/\s+/); const lineas = []; let l = '';
  palabras.forEach((w) => { const t = l ? `${l} ${w}` : w; if (g.measureText(t).width > ancho && l) { lineas.push(l); l = w; } else l = t; });
  if (l) lineas.push(l);
  return lineas;
}

export { ConditionBadge };
