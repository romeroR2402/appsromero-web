// Editor de fotos del panel: recortar, girar, mejorar luz/color y quitar el fondo con IA (dentro del teléfono).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Sheet } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { mascaraProducto } from './iaFondo.js';

const MAX_TRABAJO = 1600; // resolución de trabajo
const MAX_SALIDA = 1200; // la tienda usa fotos de hasta 1200 px
const PROPORCIONES = [['libre', 'Libre', 0], ['1:1', 'Cuadrada', 1], ['3:4', 'Vertical 3:4', 3 / 4], ['4:3', 'Horizontal 4:3', 4 / 3]];
const FONDOS = [['#ffffff', 'Blanco'], ['#f1f3f5', 'Gris claro'], ['#fff6ea', 'Crema'], ['#e9fbf8', 'Menta'], ['#1e2a5a', 'Azul marino']];
const AJ0 = { brillo: 0, contraste: 0, color: 0 };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function cargarImagen(fuente) {
  return new Promise((resolve, reject) => {
    if (fuente instanceof Blob) {
      if (!/^image\/(jpeg|png|webp)$/.test(fuente.type)) return reject(new Error('Sólo JPG, PNG o WebP.'));
      if (fuente.size > 15 * 1024 * 1024) return reject(new Error('La foto pesa más de 15 MB.'));
    }
    const url = fuente instanceof Blob ? URL.createObjectURL(fuente) : fuente;
    const im = new Image();
    if (!(fuente instanceof Blob)) im.crossOrigin = 'anonymous';
    im.onload = () => {
      const k = Math.min(1, MAX_TRABAJO / Math.max(im.naturalWidth, im.naturalHeight));
      const c = lienzo(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      if (fuente instanceof Blob) URL.revokeObjectURL(url);
      resolve(c);
    };
    im.onerror = () => reject(new Error('No se pudo abrir la foto.'));
    im.src = url;
  });
}

function girar90(c) {
  if (!c) return c;
  const o = lienzo(c.height, c.width); const x = o.getContext('2d');
  x.translate(o.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0);
  return o;
}

/** Dibuja la foto final: recorte → luz/contraste/color → fondo (si hay máscara). */
function pintar(trabajo, mascara, recorte, aj, fondo, precision, maxLado) {
  const W = trabajo.width; const H = trabajo.height;
  const sx = recorte.x * W; const sy = recorte.y * H; const sw = Math.max(1, recorte.w * W); const sh = Math.max(1, recorte.h * H);
  const k = Math.min(1, maxLado / Math.max(sw, sh));
  const out = lienzo(Math.max(1, Math.round(sw * k)), Math.max(1, Math.round(sh * k)));
  const ctx = out.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(trabajo, sx, sy, sw, sh, 0, 0, out.width, out.height);
  const img = ctx.getImageData(0, 0, out.width, out.height); const d = img.data;
  let alfa = null;
  if (mascara) {
    const m = lienzo(out.width, out.height).getContext('2d', { willReadFrequently: true });
    m.drawImage(mascara, sx, sy, sw, sh, 0, 0, out.width, out.height);
    alfa = m.getImageData(0, 0, out.width, out.height).data;
  }
  const f = 1 + aj.contraste / 100; const b = aj.brillo * 1.6; const s = 1 + aj.color / 100;
  const [fr, fg, fb] = hex(fondo);
  const t = precision / 100; const lo = clamp(t - 0.22, 0, 1); const hi = clamp(t + 0.22, 0, 1);
  const tocar = aj.brillo || aj.contraste || aj.color;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i]; let g = d[i + 1]; let bl = d[i + 2];
    if (tocar) {
      r = (r - 128) * f + 128 + b; g = (g - 128) * f + 128 + b; bl = (bl - 128) * f + 128 + b;
      const l = 0.299 * r + 0.587 * g + 0.114 * bl;
      r = l + (r - l) * s; g = l + (g - l) * s; bl = l + (bl - l) * s;
    }
    if (alfa) {
      const a = clamp((alfa[i + 3] / 255 - lo) / (hi - lo || 1), 0, 1);
      r = r * a + fr * (1 - a); g = g * a + fg * (1 - a); bl = bl * a + fb * (1 - a);
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = bl; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

/** Brillo y contraste automáticos a partir del histograma de luz. */
function autoMejorar(trabajo) {
  const k = Math.min(1, 300 / Math.max(trabajo.width, trabajo.height));
  const c = lienzo(Math.round(trabajo.width * k), Math.round(trabajo.height * k)); const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(trabajo, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data; const h = new Array(256).fill(0); let n = 0;
  for (let i = 0; i < d.length; i += 4) { h[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++; n++; }
  const pct = (p) => { let acc = 0; for (let v = 0; v < 256; v++) { acc += h[v]; if (acc >= n * p) return v; } return 255; };
  const lo = pct(0.01); const hi = pct(0.99); const med = pct(0.5);
  const f = clamp(235 / Math.max(40, hi - lo), 1, 1.5);
  const brillo = clamp(Math.round((128 - ((med - 128) * f + 128)) * 0.45 / 1.6), -30, 30);
  return { contraste: Math.round((f - 1) * 100), brillo, color: 12 };
}

export function EditorFoto({ fuente, titulo, onListo, onOriginal, onCerrar }) {
  const [trabajo, setTrabajo] = useState(null);
  const [mascara, setMascara] = useState(null);
  const [verMascara, setVerMascara] = useState(0); // cambia al pintar con el pincel
  const [recorte, setRecorte] = useState({ x: 0, y: 0, w: 1, h: 1 });
  const [prop, setProp] = useState('libre');
  const [aj, setAj] = useState(AJ0);
  const [fondo, setFondo] = useState('#ffffff');
  const [precision, setPrecision] = useState(50);
  const [tab, setTab] = useState('recortar');
  const [pincel, setPincel] = useState('');
  const [grosor, setGrosor] = useState(28);
  const [ia, setIa] = useState('');
  const [err, setErr] = useState('');
  const [guardando, setGuardando] = useState(false);
  const vista = useRef(null);
  const historial = useRef([]);

  useEffect(() => {
    let vivo = true; setErr(''); setTrabajo(null); setMascara(null); setRecorte({ x: 0, y: 0, w: 1, h: 1 }); setAj(AJ0); setTab('recortar'); setIa(''); setPincel(''); historial.current = [];
    cargarImagen(fuente).then((c) => vivo && setTrabajo(c)).catch((e) => vivo && setErr(e.message));
    return () => { vivo = false; };
  }, [fuente]);

  // Vista previa (en "Recortar" se ve la foto completa con el marco encima)
  useEffect(() => {
    if (!trabajo || !vista.current) return;
    const id = requestAnimationFrame(() => {
      const r = tab === 'recortar' ? { x: 0, y: 0, w: 1, h: 1 } : recorte;
      const c = pintar(trabajo, mascara, r, aj, fondo, precision, 900);
      const v = vista.current; if (!v) return;
      v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0);
    });
    return () => cancelAnimationFrame(id);
  }, [trabajo, mascara, verMascara, recorte, aj, fondo, precision, tab]);

  const relacion = PROPORCIONES.find((p) => p[0] === prop)?.[2] || 0;
  const ajustarProporcion = useCallback((r0, rel) => {
    if (!rel || !trabajo) return r0;
    const W = trabajo.width; const H = trabajo.height;
    let w = r0.w; let h = (w * W) / rel / H;
    if (h > r0.h) { h = r0.h; w = (h * H * rel) / W; }
    return { x: r0.x + (r0.w - w) / 2, y: r0.y + (r0.h - h) / 2, w, h };
  }, [trabajo]);

  const elegirProporcion = (p) => {
    setProp(p[0]);
    if (p[2]) setRecorte(ajustarProporcion({ x: 0, y: 0, w: 1, h: 1 }, p[2]));
  };
  const girar = () => {
    setTrabajo((t) => girar90(t)); setMascara((m) => girar90(m)); historial.current = [];
    setRecorte({ x: 0, y: 0, w: 1, h: 1 }); setProp('libre');
  };

  // Marco de recorte: arrastrar para mover, esquinas para cambiar tamaño
  const arrastre = useRef(null);
  const empezar = (modo) => (e) => {
    e.preventDefault(); e.stopPropagation();
    const caja = e.currentTarget.closest('.ef-lienzo').getBoundingClientRect();
    arrastre.current = { modo, x0: e.clientX, y0: e.clientY, r0: recorte, caja };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const mover = (e) => {
    const a = arrastre.current; if (!a) return;
    const dx = (e.clientX - a.x0) / a.caja.width; const dy = (e.clientY - a.y0) / a.caja.height; const r = a.r0; const MIN = 0.08;
    let n;
    if (a.modo === 'mover') n = { ...r, x: clamp(r.x + dx, 0, 1 - r.w), y: clamp(r.y + dy, 0, 1 - r.h) };
    else {
      let x1 = r.x; let y1 = r.y; let x2 = r.x + r.w; let y2 = r.y + r.h;
      if (a.modo.includes('w')) x1 = clamp(x1 + dx, 0, x2 - MIN); else x2 = clamp(x2 + dx, x1 + MIN, 1);
      if (a.modo.includes('n')) y1 = clamp(y1 + dy, 0, y2 - MIN); else y2 = clamp(y2 + dy, y1 + MIN, 1);
      n = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      if (relacion && trabajo) {
        const h = (n.w * trabajo.width) / relacion / trabajo.height;
        if (a.modo.includes('n')) n = { ...n, y: Math.max(0, n.y + n.h - h), h: Math.min(h, n.y + n.h) }; else n = { ...n, h: Math.min(h, 1 - n.y) };
        n.w = (n.h * trabajo.height * relacion) / trabajo.width;
        if (a.modo.includes('w')) n.x = r.x + r.w - n.w;
      }
    }
    setRecorte(n);
  };
  const soltar = () => { arrastre.current = null; };

  // Pincel para borrar fondo o recuperar producto
  const trazo = useRef(null);
  const puntoEnFoto = (e) => {
    const v = vista.current.getBoundingClientRect();
    const W = trabajo.width; const H = trabajo.height;
    return { x: (recorte.x + ((e.clientX - v.left) / v.width) * recorte.w) * W, y: (recorte.y + ((e.clientY - v.top) / v.height) * recorte.h) * H, escala: (recorte.w * W) / v.width };
  };
  const pintarMascara = (p0, p1) => {
    const x = mascara.getContext('2d');
    x.save(); x.globalCompositeOperation = pincel === 'borrar' ? 'destination-out' : 'source-over';
    x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = grosor * p1.escala;
    x.beginPath(); x.moveTo(p0.x, p0.y); x.lineTo(p1.x + 0.01, p1.y); x.stroke(); x.restore();
    setVerMascara((n) => n + 1);
  };
  const pincelInicio = (e) => {
    if (!pincel || tab !== 'fondo' || !trabajo) return;
    e.preventDefault();
    let m = mascara;
    if (!m) { m = lienzo(trabajo.width, trabajo.height); const x = m.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, m.width, m.height); setMascara(m); }
    historial.current = [...historial.current.slice(-9), m.getContext('2d').getImageData(0, 0, m.width, m.height)];
    const p = puntoEnFoto(e); trazo.current = p;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (mascara) pintarMascara(p, p);
  };
  const pincelMover = (e) => { if (!trazo.current || !mascara) return; const p = puntoEnFoto(e); pintarMascara(trazo.current, p); trazo.current = p; };
  const pincelFin = () => { trazo.current = null; };
  const deshacer = () => {
    const ult = historial.current.pop(); if (!ult || !mascara) return;
    mascara.getContext('2d').putImageData(ult, 0, 0); setVerMascara((n) => n + 1);
  };

  const quitarFondo = async () => {
    setErr(''); setIa('cargando');
    await new Promise((r) => setTimeout(r, 30)); // deja ver el aviso antes de trabajar
    try {
      const m = await mascaraProducto(trabajo);
      historial.current = []; setMascara(m); setIa('listo'); setPrecision(50);
    } catch (e) { setIa(''); setErr(e.message || 'No se pudo usar la IA en este teléfono.'); }
  };
  const centrarProducto = () => {
    if (!mascara) return;
    const k = Math.min(1, 400 / Math.max(mascara.width, mascara.height));
    const c = lienzo(Math.round(mascara.width * k), Math.round(mascara.height * k)); const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(mascara, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let x1 = c.width; let y1 = c.height; let x2 = 0; let y2 = 0;
    for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 128) { x1 = Math.min(x1, xx); x2 = Math.max(x2, xx); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
    if (x2 <= x1 || y2 <= y1) return;
    const m = 0.07;
    const r = { x: x1 / c.width, y: y1 / c.height, w: (x2 - x1) / c.width, h: (y2 - y1) / c.height };
    const n = { x: clamp(r.x - m, 0, 1), y: clamp(r.y - m, 0, 1) };
    n.w = clamp(r.x + r.w + m, 0, 1) - n.x; n.h = clamp(r.y + r.h + m, 0, 1) - n.y;
    // Por defecto lo deja cuadrado (se ve mejor en la tienda) si cabe
    const W = mascara.width; const H = mascara.height; const lado = Math.max(n.w * W, n.h * H);
    if (lado <= W && lado <= H) {
      const w = lado / W; const h = lado / H;
      setRecorte({ x: clamp(n.x + n.w / 2 - w / 2, 0, 1 - w), y: clamp(n.y + n.h / 2 - h / 2, 0, 1 - h), w, h }); setProp('1:1');
    } else { setRecorte(n); setProp('libre'); }
  };

  const usar = async () => {
    setGuardando(true);
    const c = pintar(trabajo, mascara, recorte, aj, fondo, precision, MAX_SALIDA);
    c.toBlob((b) => { setGuardando(false); if (b) onListo(b); else setErr('No se pudo guardar la foto.'); }, 'image/jpeg', 0.86);
  };

  const pct = (v) => `${(v * 100).toFixed(3)}%`;
  return (
    <Sheet open onClose={onCerrar} title={titulo || 'Editar foto'} wide>
      <div className="ef">
        {!trabajo && !err && <p className="muted center pad">Abriendo foto…</p>}
        {trabajo && (
          <div className={`ef-lienzo${tab === 'fondo' && pincel ? ' ef-pincel' : ''}`} onPointerMove={(e) => { mover(e); pincelMover(e); }} onPointerUp={() => { soltar(); pincelFin(); }} onPointerCancel={() => { soltar(); pincelFin(); }}>
            <canvas ref={vista} onPointerDown={pincelInicio} aria-label="Vista previa de la foto" />
            {tab === 'recortar' && (
              <div className="ef-marco" style={{ left: pct(recorte.x), top: pct(recorte.y), width: pct(recorte.w), height: pct(recorte.h) }} onPointerDown={empezar('mover')}>
                {['nw', 'ne', 'sw', 'se'].map((m) => <span key={m} className={`ef-esq ${m}`} onPointerDown={empezar(m)} />)}
                <i className="ef-guia" />
              </div>
            )}
            {ia === 'cargando' && <div className="ef-cargando"><span className="ef-spin" /> La IA está buscando el producto…<small>La primera vez descarga ~16 MB; después ya queda guardada.</small></div>}
          </div>
        )}

        <div className="ef-tabs" role="tablist">
          {[['recortar', 'Recortar', I.Expand], ['ajustar', 'Luz y color', I.Star], ['fondo', 'Fondo (IA)', I.Camera]].map(([k, l, Ic]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); if (k !== 'fondo') setPincel(''); }}><Ic size={16} /> {l}</button>
          ))}
        </div>

        {tab === 'recortar' && (
          <div className="ef-panel">
            <div className="ef-fila">{PROPORCIONES.map((p) => <button key={p[0]} className={`chip${prop === p[0] ? ' on' : ''}`} onClick={() => elegirProporcion(p)}>{p[1]}</button>)}</div>
            <div className="ef-fila">
              <button className="btn ghost sm" onClick={girar}><I.Refresh size={16} /> Girar</button>
              <button className="btn ghost sm" onClick={() => { setRecorte({ x: 0, y: 0, w: 1, h: 1 }); setProp('libre'); }}>Sin recorte</button>
            </div>
            <p className="hint">Arrastra el marco o sus esquinas para dejar fuera lo que no quieres que se vea.</p>
          </div>
        )}

        {tab === 'ajustar' && (
          <div className="ef-panel">
            <div className="ef-fila">
              <button className="btn sm" onClick={() => setAj(autoMejorar(trabajo))}><I.Star size={16} /> Mejorar automático</button>
              <button className="btn ghost sm" onClick={() => setAj(AJ0)}>Restablecer</button>
            </div>
            {[['brillo', 'Brillo'], ['contraste', 'Contraste'], ['color', 'Intensidad del color']].map(([k, l]) => (
              <label key={k} className="ef-slider"><span>{l} <b>{aj[k] > 0 ? '+' : ''}{aj[k]}</b></span>
                <input type="range" min={-50} max={50} value={aj[k]} onChange={(e) => setAj({ ...aj, [k]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
        )}

        {tab === 'fondo' && (
          <div className="ef-panel">
            <button className="btn full ef-ia" disabled={ia === 'cargando'} onClick={quitarFondo}>
              <I.Star size={18} /> {ia === 'cargando' ? 'Quitando fondo…' : mascara ? 'Volver a detectar el producto' : 'Quitar fondo con IA'}
            </button>
            {mascara && (<>
              <div className="ef-fila ef-colores" role="radiogroup" aria-label="Color de fondo">
                {FONDOS.map(([c, n]) => <button key={c} role="radio" aria-checked={fondo === c} aria-label={n} title={n} className={fondo === c ? 'on' : ''} style={{ background: c }} onClick={() => setFondo(c)} />)}
              </div>
              <label className="ef-slider"><span>Recorte <small className="muted">suave ↔ estricto</small></span>
                <input type="range" min={15} max={85} value={precision} onChange={(e) => setPrecision(Number(e.target.value))} />
              </label>
              <div className="ef-fila"><button className="btn ghost sm" onClick={() => { centrarProducto(); setTab('fondo'); }}><I.Expand size={16} /> Centrar producto</button></div>
            </>)}
            <p className="lbl">Retocar a mano</p>
            <div className="ef-fila">
              {[['', 'Sin pincel'], ['borrar', 'Borrar fondo'], ['restaurar', 'Recuperar producto']].map(([k, l]) => <button key={k || 'no'} className={`chip${pincel === k ? ' on' : ''}`} onClick={() => setPincel(k)}>{l}</button>)}
            </div>
            {pincel && (
              <div className="ef-fila">
                <label className="ef-slider grow"><span>Tamaño del pincel</span><input type="range" min={8} max={80} value={grosor} onChange={(e) => setGrosor(Number(e.target.value))} /></label>
                <button className="btn ghost sm" onClick={deshacer} disabled={!historial.current.length}>Deshacer</button>
              </div>
            )}
            {mascara && <button className="link" onClick={() => { setMascara(null); setIa(''); setPincel(''); }}>Quitar el efecto y dejar el fondo original</button>}
            <p className="hint"><I.Shield size={14} /> La IA trabaja dentro de tu teléfono: la foto no se manda a ningún otro servicio.</p>
          </div>
        )}

        {err && <p className="err-box"><I.Alert size={16} /> {err}</p>}
        <div className="ef-acciones">
          {onOriginal && <button className="btn ghost" onClick={onOriginal} disabled={guardando}>Usar sin editar</button>}
          <button className="btn" onClick={usar} disabled={!trabajo || guardando || ia === 'cargando'}>{guardando ? 'Guardando…' : <><I.Check size={18} /> Usar esta foto</>}</button>
        </div>
      </div>
    </Sheet>
  );
}
