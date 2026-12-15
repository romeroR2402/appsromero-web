import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { CONDITIONS, fmtDay, money, seQuitaEl } from '../lib/db.js';
import { Chips, ConditionBadge, Img, Sheet, LogoMark } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { useAdmin } from './data.jsx';
import { FORMATOS, acomodo, etiquetasJpg, etiquetasPdf, guardarArchivo, guardarArchivos, stickerPng } from './etiquetasPdf.js';

/** Enlace público del producto en la tienda (lo que abre el QR) */
export const urlProducto = (id) => {
  const base = location.origin + location.pathname.replace(/admin\.html.*$/, '');
  return `${base}#/p/${id}`;
};
const qrDataUrl = (texto, px = 480) => QRCode.toDataURL(texto, { errorCorrectionLevel: 'M', margin: 1, width: px, color: { dark: '#1E2A5A', light: '#FFFFFF' } });

const TAMANOS = Object.entries(FORMATOS).map(([value, f]) => ({ value, label: f.label }));
const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

/** Etiqueta para vender en persona: foto, nombre, estado, precio y QR a la tienda */
function Etiqueta({ p, qr, tam }) {
  return (
    <div className={`etq etq-${tam}`}>
      <div className="etq-top"><LogoMark size={tam === 'grande' ? 44 : 26} /><b className="etq-marca">Fri <em>&amp;</em> Gabo</b></div>
      {tam !== 'mini' && <div className="etq-foto"><Img src={p.miniatura || p.imagenes[0]} alt={p.nombre} /></div>}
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

export function EtiquetasSheet({ productos, onClose, publicado, onOtro, cola, onVaciarCola }) {
  const { notify } = useAdmin();
  const [tam, setTam] = useState(publicado ? 'mini' : 'tarjeta');
  const [progreso, setProgreso] = useState(null);
  const [archivo, setArchivo] = useState('pdf'); // pdf | jpg-hojas | jpg-etiquetas
  const [inicio, setInicio] = useState(1);        // posición donde empieza la primera etiqueta en la hoja
  const [listo, setListo] = useState(false);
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
      const nombre = `imagen-${slug(uno.nombre)}.png`;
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
  const qrDe = async (p) => qrDataUrl(urlProducto(p.id), 300); // QR ligero para PDF/sticker
  const porHoja = FORMATOS[tam].cols * FORMATOS[tam].rows;
  const ini = Math.max(0, Math.min(porHoja, Number(inicio) || 1) - 1);
  const nHojas = archivo === 'jpg-etiquetas' ? 0 : (acomodo(productos.length, tam, ini).at(-1)?.hoja ?? 0) + 1;
  const base = uno ? `etiqueta-${slug(uno.nombre)}` : `etiquetas-fri-gabo-${productos.length}`;
  const descargarPdf = async (forzarPdf) => {
    setProgreso(0);
    try {
      if (archivo === 'pdf' || forzarPdf === true) {
        const blob = await etiquetasPdf(productos, tam, qrDe, setProgreso, ini);
        const r = await guardarArchivo(blob, `${base}.pdf`, 'application/pdf');
        if (r === 'descargado') notify('PDF descargado: ábrelo e imprímelo');
      } else {
        const lista = await etiquetasJpg(productos, tam, qrDe, setProgreso, { modo: archivo === 'jpg-hojas' ? 'hojas' : 'etiquetas', inicio: ini, base });
        const r = await guardarArchivos(lista, 'image/jpeg');
        if (r === 'descargado') notify(`${lista.length} imagen${lista.length === 1 ? '' : 'es'} JPG descargada${lista.length === 1 ? '' : 's'}`);
      }
      setListo(true);
    } catch { notify('No se pudieron crear las etiquetas. Revisa tu conexión e intenta de nuevo.'); }
    setProgreso(null);
  };
  const descargarSticker = async () => {
    setBusy(true);
    try {
      const blob = await stickerPng(uno, await qrDe(uno));
      const r = await guardarArchivo(blob, `sticker-${slug(uno.nombre)}.png`, 'image/png');
      if (r === 'descargado') notify('Sticker descargado');
    } catch { notify('No se pudo crear el sticker.'); }
    setBusy(false);
  };
  const copiarEnlace = async () => { try { await navigator.clipboard.writeText(urlProducto(uno.id)); notify('Enlace copiado'); } catch { notify('No se pudo copiar'); } };

  const hojas = useMemo(() => {
    const porHoja = FORMATOS[tam].cols * FORMATOS[tam].rows;
    const out = []; for (let i = 0; i < productos.length; i += porHoja) out.push(productos.slice(i, i + porHoja));
    return out;
  }, [productos, tam]);

  return (
    <>
      <Sheet open onClose={onClose} title={publicado ? '¡Producto publicado!' : uno ? 'Etiqueta con QR' : `Etiquetas con QR (${productos.length})`} wide>
        {publicado && (
          <div className="publicado-ok">
            <I.Check size={20} />
            <div className="grow"><b>Ya está en tu tienda.</b><small>Se agregó a tus <b>etiquetas por imprimir</b> para imprimirla junto con otras y no gastar una hoja. O descárgala ahora.</small></div>
            <div className="publicado-btns">
              <button className="btn sm" disabled={!listos || progreso != null} onClick={() => descargarPdf(true)}><I.Download size={16} /> {progreso != null ? 'Creando…' : 'Descargar etiqueta'}</button>
              <a className="btn ghost sm" href={urlProducto(uno.id).replace(location.origin, '')} target="_blank" rel="noopener">Ver en la tienda</a>
            </div>
          </div>
        )}
        <p className="hint">El QR abre este producto en tu tienda con todas sus fotos y precio. Pégala en el artículo o en tu puesto para vender en persona.</p>
        <label className="lbl">Tamaño de la etiqueta</label>
        <Chips wrap label="Tamaño" value={tam} onChange={setTam} options={TAMANOS} />
        <div className={`etq-preview ${uno ? 'uno' : ''} prev-${tam}`}>
          {(uno ? [uno] : productos.slice(0, 6)).map((p) => <Etiqueta key={p.id} p={p} qr={qrs[p.id]} tam={tam} />)}
        </div>
        {!uno && productos.length > 6 && <p className="muted small center">… y {productos.length - 6} más en la impresión ({hojas.length} hoja{hojas.length === 1 ? '' : 's'}).</p>}
        {uno && <p className="small center etq-url"><span className="muted">Enlace:</span> {urlProducto(uno.id)} <button className="link inline" onClick={copiarEnlace}>Copiar</button></p>}
        <label className="lbl">Descargar como</label>
        <Chips wrap label="Archivo" value={archivo} onChange={setArchivo} options={[
          { value: 'pdf', label: 'PDF (hojas carta)' },
          { value: 'jpg-hojas', label: 'JPG por hoja' },
          { value: 'jpg-etiquetas', label: 'JPG por etiqueta' },
        ]} />
        {archivo !== 'jpg-etiquetas' ? (
          <div className="etq-inicio">
            <label htmlFor="etq-ini"><b>Empezar en la posición</b><small>Si tu hoja adhesiva ya tiene etiquetas usadas, salta esos espacios (1 a {porHoja}, de izquierda a derecha).</small></label>
            <input id="etq-ini" className="input" type="number" inputMode="numeric" min={1} max={porHoja} value={inicio} onChange={(e) => setInicio(e.target.value.replace(/\D/g, '').slice(0, 2))} />
          </div>
        ) : <p className="hint">Una imagen JPG por cada etiqueta, en alta resolución (300 dpi): para impresoras de etiquetas o para acomodarlas tú.</p>}
        {archivo !== 'jpg-etiquetas' && <p className="muted small center">{productos.length} etiqueta{productos.length === 1 ? '' : 's'} en {nHojas} hoja{nHojas === 1 ? '' : 's'} carta ({porHoja} por hoja).</p>}
        <div className="sheet-actions etq-actions">
          <button className="btn" disabled={!listos || progreso != null} onClick={descargarPdf}>
            <I.Download size={18} /> {progreso != null ? `Creando… ${progreso}/${productos.length}` : archivo === 'pdf' ? `Descargar PDF${!uno ? ` (${productos.length})` : ''}` : archivo === 'jpg-hojas' ? `Descargar ${nHojas} JPG` : `Descargar ${productos.length} JPG`}
          </button>
          <button className="btn ghost" disabled={!listos} onClick={() => setImprimiendo(true)}><I.Receipt size={18} /> Imprimir aquí</button>
        </div>
        {cola && listo && (
          <div className="cola-listo">
            <span>¿Ya las imprimiste? Vacía la lista para empezar una nueva.</span>
            <button className="btn sm" onClick={onVaciarCola}>Vaciar etiquetas por imprimir</button>
          </div>
        )}
        {uno && (
          <div className="etq-actions etq-extra">
            <button className="btn ghost sm" disabled={!listos || busy} onClick={descargarSticker}>Sticker en imagen (PNG, 300 dpi)</button>
            <button className="btn ghost sm" disabled={!listos || busy} onClick={descargar}>{busy ? 'Generando…' : 'Imagen para redes / WhatsApp'}</button>
          </div>
        )}
        {publicado && onOtro && <button className="btn ghost full" onClick={onOtro}><I.Plus size={18} /> Publicar otro producto</button>}
        <p className="hint center">El PDF y los JPG por hoja son tamaño carta: imprímelos al 100 % (tamaño real) en papel adhesivo, o en papel normal y pégalos con cinta, y recorta por la línea punteada.</p>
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

/** QR del producto visible en su ficha, con descarga rápida del sticker en PDF */
export function QrDetalle({ p, onMas, enCola, onCola }) {
  const { notify } = useAdmin();
  const [qr, setQr] = useState(null);
  const [busy, setBusy] = useState(false);
  const sinPiezas = p.stock === 0;
  useEffect(() => { if (!sinPiezas) qrDataUrl(urlProducto(p.id), 300).then(setQr); }, [p.id, sinPiezas]);
  const bajar = async () => {
    setBusy(true);
    try {
      const blob = await etiquetasPdf([p], 'mini', async () => qr || qrDataUrl(urlProducto(p.id), 300));
      const r = await guardarArchivo(blob, `etiqueta-${slug(p.nombre)}.pdf`, 'application/pdf');
      if (r === 'descargado') notify('Etiqueta descargada');
    } catch { notify('No se pudo crear la etiqueta.'); }
    setBusy(false);
  };
  if (sinPiezas) {
    const q = seQuitaEl(p);
    return (
      <div className="qr-detalle qr-bloqueado">
        <span className="qr-candado" aria-hidden="true"><I.Lock size={22} /></span>
        <div className="grow">
          <b>{p.vendidos > 0 ? 'Vendido' : 'Agotado'}: sin etiqueta QR</b>
          <small>{p.vendidos > 0
            ? (q && q > new Date() ? `Se ve en la tienda como “Vendido” hasta el ${fmtDay(q.toLocaleDateString('en-CA'))}; después desaparece (el registro se queda aquí).` : 'Ya no aparece en la tienda; el registro se queda aquí.')
            : 'Si vuelves a tener piezas, sube el stock y podrás imprimir su etiqueta otra vez.'}</small>
        </div>
      </div>
    );
  }
  return (
    <div className="qr-detalle">
      {qr ? <img src={qr} alt="QR del producto" /> : <span className="etq-qr-cargando" />}
      <div className="grow">
        <b>Código QR de este producto</b>
        <small>Pégalo en el artículo: al escanearlo se abre en tu tienda. Junta varios en “Agregar a la hoja” para no gastar una hoja por etiqueta.</small>
        <div className="qr-detalle-btns">
          <button type="button" className="btn sm" disabled={!qr || busy} onClick={bajar}><I.Download size={16} /> {busy ? 'Creando…' : 'Descargar etiqueta'}</button>
          <button type="button" className={`btn sm ${enCola ? 'ghost' : 'cola-add'}`} onClick={onCola}>{enCola ? '✓ En la hoja por imprimir' : '+ Agregar a la hoja'}</button>
          <button type="button" className="btn ghost sm" onClick={onMas}>Más opciones</button>
        </div>
      </div>
    </div>
  );
}
