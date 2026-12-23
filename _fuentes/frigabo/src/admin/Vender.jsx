// Punto de venta para el tianguis: buscar o escanear la etiqueta QR, armar el ticket, cobrar y llevar el corte del día.
import { useEffect, useMemo, useRef, useState } from 'react';
import { errMsg, money } from '../lib/db.js';
import { cleanText, formatClabe, isValidClabe, readJSON, writeJSON } from '../security.js';
import { Field, Img, Qty, Sheet } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { sb, useAdmin } from './data.jsx';

const hoy = () => new Date().toLocaleDateString('en-CA');
const normal = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const aNumero = (s) => Math.round(Number(String(s).replace(/[^\d.]/g, '')) * 100) / 100 || 0;
// Comisión de Clip (sólo para que sepas cuánto te queda; al cliente se le cobra el mismo precio)
const CLIP0 = { pct: 3.6, fijo: 0, iva: true };
const leerClip = () => ({ ...CLIP0, ...readJSON('fg_pos_clip', {}) });
const comisionClip = (monto, c) => (monto > 0 ? Math.round(((monto * c.pct) / 100 + c.fijo) * (c.iva ? 1.16 : 1) * 100) / 100 : 0);
const ID_QR = /#\/p\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

export function Vender() {
  const { products, orders, ajustes, refresh, notify } = useAdmin();
  const [ticket, setTicketRaw] = useState(() => readJSON('fg_pos_ticket', []));
  const setTicket = (f) => setTicketRaw((t) => { const n = typeof f === 'function' ? f(t) : f; writeJSON('fg_pos_ticket', n); return n; });
  const [q, setQ] = useState('');
  const [verTicket, setVerTicket] = useState(false);
  const [escanear, setEscanear] = useState(false);
  const [suelto, setSuelto] = useState(false);
  const [hecho, setHecho] = useState(null);

  const enTicket = (id) => ticket.filter((l) => l.id === id).reduce((n, l) => n + l.qty, 0);
  const disponibles = useMemo(() => {
    const t = normal(q).trim();
    return products.filter((p) => p.stock > 0 && (!t || normal(`${p.nombre} ${p.categoria}`).includes(t)))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).slice(0, 80);
  }, [products, q]);

  const agregar = (p) => {
    const libre = p.stock - enTicket(p.id);
    if (libre <= 0) return notify(`Ya no hay más piezas de «${p.nombre}»`);
    setTicket((t) => t.some((l) => l.id === p.id)
      ? t.map((l) => (l.id === p.id ? { ...l, qty: l.qty + 1 } : l))
      : [...t, { key: p.id, id: p.id, nombre: p.nombre, precio: Number(p.precio), lista: Number(p.precio), qty: 1, img: p.miniatura || p.imagenes?.[0] || '' }]);
    notify(`+1 ${p.nombre}`);
  };
  const porQr = (texto) => {
    const id = ID_QR.exec(texto)?.[1];
    const p = id && products.find((x) => x.id === id);
    if (!p) return notify('Esa etiqueta no es de un producto de la tienda');
    if (p.stock <= 0) return notify(`«${p.nombre}» ya está vendido`);
    agregar(p);
  };

  const piezas = ticket.reduce((n, l) => n + l.qty, 0);
  const total = Math.round(ticket.reduce((s, l) => s + l.precio * l.qty, 0) * 100) / 100;

  // Corte de hoy (ventas del tianguis)
  const deHoy = orders.filter((o) => o.entrega_id === 'tianguis' && o.estado !== 'cancelado' && new Date(o.creado).toLocaleDateString('en-CA') === hoy());
  const corte = deHoy.reduce((c, o) => ({ ...c, n: c.n + 1, total: c.total + Number(o.total), [o.pago]: (c[o.pago] || 0) + Number(o.total), clip: c.clip + (o.pago === 'tarjeta' ? comisionClip(Number(o.total), leerClip()) : 0) }), { n: 0, total: 0, efectivo: 0, transferencia: 0, tarjeta: 0, clip: 0 });

  const listo = (r) => { setHecho(r); setTicket([]); setVerTicket(false); refresh(); };

  if (hecho) return <VentaHecha r={hecho} onNueva={() => setHecho(null)} />;

  const panel = <TicketPanel ticket={ticket} setTicket={setTicket} products={products} total={total} piezas={piezas} ajustes={ajustes} onSuelto={() => setSuelto(true)} onListo={listo} />;

  return (
    <div className="pos">
      <div className="pos-main">
        <section className="pos-corte" aria-label="Corte de hoy">
          <div><small>Ventas de hoy</small><b>{corte.n}</b></div>
          <div><small>Total</small><b>{money(corte.total)}</b></div>
          <div><small>Efectivo</small><b>{money(corte.efectivo)}</b></div>
          <div><small>Transferencia</small><b>{money(corte.transferencia)}</b></div>
          <div><small>Tarjeta{corte.clip > 0 ? ` (−${money(corte.clip)} Clip)` : ''}</small><b>{money(corte.tarjeta)}</b></div>
        </section>
        {!navigator.onLine && <p className="err-box"><I.Alert size={16} /> Sin internet: puedes armar el ticket, pero para cobrar necesitas conexión.</p>}
        <div className="pos-buscar">
          <label className="pos-input"><I.Search size={18} /><input className="input" type="search" placeholder="Buscar producto…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar producto" /></label>
          <button className="btn" onClick={() => setEscanear(true)}><I.Qr size={18} /> Escanear</button>
        </div>
        <button className="link pos-suelto-link" onClick={() => setSuelto(true)}><I.Plus size={14} /> Vender algo que no está en el inventario</button>
        <div className="pos-grid">
          {disponibles.map((p) => {
            const libre = p.stock - enTicket(p.id);
            return (
              <button key={p.id} className={`pos-prod${libre <= 0 ? ' sin' : ''}`} onClick={() => agregar(p)} disabled={libre <= 0}>
                <Img src={p.miniatura || p.imagenes?.[0]} alt="" />
                <span className="pos-prod-n">{p.nombre}</span>
                <span className="pos-prod-p"><b>{money(p.precio)}</b><small>{libre <= 0 ? 'En el ticket' : `${libre} disp.`}</small></span>
                {enTicket(p.id) > 0 && <em className="pos-en">{enTicket(p.id)}</em>}
              </button>
            );
          })}
          {!disponibles.length && <p className="muted small">{q ? 'No hay productos disponibles con ese nombre.' : 'No hay productos con piezas disponibles.'}</p>}
        </div>
      </div>

      <aside className="pos-side" aria-label="Ticket">{panel}</aside>

      <div className="pos-bar">
        <button className="btn" onClick={() => setVerTicket(true)} disabled={!piezas}>
          <I.Receipt size={18} /> Ticket ({piezas}) <b className="grow pos-bar-total">{money(total)}</b> Cobrar
        </button>
      </div>
      <Sheet open={verTicket} onClose={() => setVerTicket(false)} title="Ticket">{panel}</Sheet>
      <Escaner open={escanear} onClose={() => setEscanear(false)} onCodigo={porQr} />
      <ArticuloSuelto open={suelto} onClose={() => setSuelto(false)} onAgregar={(l) => { setTicket((t) => [...t, l]); setSuelto(false); notify(`+1 ${l.nombre}`); }} />
    </div>
  );
}

function TicketPanel({ ticket, setTicket, products, total, piezas, ajustes, onSuelto, onListo }) {
  const { notify } = useAdmin();
  const [pago, setPago] = useState('efectivo');
  const [recibido, setRecibido] = useState('');
  const [nota, setNota] = useState('');
  const [clip, setClipRaw] = useState(leerClip);
  const setClip = (c) => { setClipRaw(c); writeJSON('fg_pos_clip', c); };
  const comisionHoy = comisionClip(total, clip);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const rec = aNumero(recibido);
  const cambio = rec - total;
  const billetes = [...new Set([50, 100, 200, 500, 1000].map((b) => Math.ceil(total / b) * b))].filter((b) => b > total).slice(0, 3);
  const cambiar = (key, cambios) => setTicket((t) => t.map((l) => (l.key === key ? { ...l, ...cambios } : l)));
  const quitar = (key) => setTicket((t) => t.filter((l) => l.key !== key));
  const stockDe = (l) => (l.id ? products.find((p) => p.id === l.id)?.stock ?? l.qty : 999);
  const clabeOk = isValidClabe(ajustes?.clabe);

  useEffect(() => { setErr(''); }, [ticket, pago]);

  const cobrar = async () => {
    setErr('');
    if (!ticket.length) return;
    if (ticket.some((l) => !(l.precio > 0))) return setErr('Revisa los precios: todos deben ser mayores a $0.');
    if (pago === 'efectivo' && recibido && rec < total) return setErr('El efectivo recibido no alcanza para el total.');
    const items = ticket.map((l) => (l.id ? { id: l.id, qty: l.qty, precio: l.precio } : { nombre: l.nombre, qty: l.qty, precio: l.precio }));
    setBusy(true);
    const { data, error } = await sb.rpc('fg_venta_pos', { p_items: items, p_pago: pago, p_recibido: pago === 'efectivo' && recibido ? rec : null, p_nota: cleanText(nota, 200) });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    notify('Venta registrada');
    onListo({ ...data, pago, recibido: pago === 'efectivo' && recibido ? rec : null, lineas: ticket });
    setRecibido(''); setNota('');
  };

  if (!ticket.length) return (
    <div className="pos-vacio">
      <I.Receipt size={30} />
      <b>Ticket vacío</b>
      <small>Toca un producto o escanea su etiqueta QR para agregarlo.</small>
      <button className="btn ghost sm" onClick={onSuelto}><I.Plus size={16} /> Artículo suelto</button>
    </div>
  );

  return (
    <div className="pos-ticket">
      <ul className="pos-lineas">
        {ticket.map((l) => (
          <li key={l.key}>
            {l.img ? <Img src={l.img} alt="" className="pos-l-img" /> : <span className="pos-l-img pos-l-suelto"><I.Bag size={18} /></span>}
            <div className="grow">
              <b className="pos-l-n">{l.nombre}</b>
              <label className="pos-precio">
                <span>$</span>
                <input inputMode="decimal" aria-label={`Precio de ${l.nombre}`} value={l.precioTxt ?? String(l.precio)}
                  onChange={(e) => { const txt = e.target.value.replace(/[^\d.]/g, '').slice(0, 9); cambiar(l.key, { precioTxt: txt, precio: aNumero(txt) }); }}
                  onBlur={() => cambiar(l.key, { precioTxt: undefined })} />
                {l.lista && l.precio !== l.lista && <s className="muted">{money(l.lista)}</s>}
              </label>
              {l.lista && l.precio !== l.lista && <button className="link pos-l-restaurar" onClick={() => cambiar(l.key, { precio: l.lista, precioTxt: undefined })}>Precio normal</button>}
            </div>
            <div className="pos-l-der">
              <Qty value={l.qty} max={stockDe(l)} onChange={(v) => cambiar(l.key, { qty: v })} />
              <button className="icon-btn sm" aria-label={`Quitar ${l.nombre}`} onClick={() => quitar(l.key)}><I.Trash size={16} /></button>
            </div>
          </li>
        ))}
      </ul>
      <button className="link pos-suelto-link" onClick={onSuelto}><I.Plus size={14} /> Agregar artículo suelto</button>

      <div className="pos-total"><span>{piezas} pieza{piezas === 1 ? '' : 's'}</span><b>{money(total)}</b></div>

      <div className="pos-pago" role="radiogroup" aria-label="Forma de pago">
        <button role="radio" aria-checked={pago === 'efectivo'} className={pago === 'efectivo' ? 'on' : ''} onClick={() => setPago('efectivo')}>Efectivo</button>
        <button role="radio" aria-checked={pago === 'transferencia'} className={pago === 'transferencia' ? 'on' : ''} onClick={() => setPago('transferencia')}>Transferencia</button>
        <button role="radio" aria-checked={pago === 'tarjeta'} className={pago === 'tarjeta' ? 'on' : ''} onClick={() => setPago('tarjeta')}>Tarjeta</button>
      </div>

      {pago === 'efectivo' ? (
        <div className="pos-efectivo">
          <Field label="¿Con cuánto paga? (opcional)">
            <input className="input" inputMode="decimal" placeholder={money(total)} value={recibido} onChange={(e) => setRecibido(e.target.value.replace(/[^\d.]/g, '').slice(0, 9))} />
          </Field>
          <div className="pos-billetes">
            <button className="chip" onClick={() => setRecibido(String(total))}>Exacto</button>
            {billetes.map((b) => <button key={b} className="chip" onClick={() => setRecibido(String(b))}>{money(b).replace('.00', '')}</button>)}
          </div>
          {recibido && <p className={`pos-cambio${cambio < 0 ? ' falta' : ''}`}>{cambio < 0 ? <>Faltan <b>{money(-cambio)}</b></> : <>Cambio: <b>{money(cambio)}</b></>}</p>}
        </div>
      ) : pago === 'tarjeta' ? (
        <div className="pos-transfer">
          <p className="small">Cobra <b>{money(total)}</b> en tu terminal (Clip, Mercado Pago, etc.) y registra la venta aquí cuando salga <b>aprobada</b>.</p>
          <div className="pos-clip">
            <div><small>Clip te cobra aprox.</small><b>{money(comisionHoy)}</b></div>
            <div><small>Te quedan</small><b>{money(total - comisionHoy)}</b></div>
          </div>
          <p className="hint">El cliente paga <b>{money(total)}</b>, igual que en efectivo: por ley no se le puede cobrar extra por usar tarjeta.</p>
          <details className="pos-tarifa">
            <summary>Tu tarifa de Clip: {clip.pct}%{clip.fijo ? ` + ${money(clip.fijo)}` : ''}{clip.iva ? ' + IVA' : ''}</summary>
            <div className="row2">
              <Field label="% por venta"><input className="input" inputMode="decimal" value={clip.pctTxt ?? clip.pct} onChange={(e) => { const t = e.target.value.replace(/[^\d.]/g, '').slice(0, 5); setClip({ ...clip, pctTxt: t, pct: Math.min(20, aNumero(t)) }); }} /></Field>
              <Field label="Cargo fijo $"><input className="input" inputMode="decimal" value={clip.fijoTxt ?? clip.fijo} onChange={(e) => { const t = e.target.value.replace(/[^\d.]/g, '').slice(0, 5); setClip({ ...clip, fijoTxt: t, fijo: Math.min(50, aNumero(t)) }); }} /></Field>
            </div>
            <label className="check"><input type="checkbox" checked={clip.iva} onChange={(e) => setClip({ ...clip, iva: e.target.checked })} /><span>Sumar IVA (16 %) a la comisión</span></label>
            <p className="hint">Tarifa estándar de Clip: 3.6 % + IVA. Si tienes la promoción (por ejemplo 2.99 % + $1 + IVA), cámbiala aquí. Revisa la tuya en la app de Clip.</p>
          </details>
          <p className="hint"><I.Shield size={14} /> Nunca anotes aquí números de tarjeta: sólo se registra que se pagó con tarjeta.</p>
        </div>
      ) : (
        <div className="pos-transfer">
          {clabeOk ? (<>
            <p className="small muted">Muéstrale estos datos al cliente:</p>
            <p className="pos-clabe mono">{formatClabe(ajustes.clabe)}</p>
            <p className="small">{ajustes.banco} · {ajustes.titular}</p>
          </>) : <p className="small">Configura tu CLABE en Ajustes para mostrarla aquí.</p>}
          <p className="hint"><I.Shield size={14} /> Entrega hasta ver el dinero en tu app del banco. Una captura de pantalla puede ser falsa.</p>
        </div>
      )}

      <Field label="Nota (opcional)"><input className="input" maxLength={200} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej. le di descuento por llevar 2" /></Field>
      {err && <p className="err-box"><I.Alert size={16} /> {err}</p>}
      <button className="btn full pos-cobrar" disabled={busy || (pago === 'efectivo' && !!recibido && cambio < 0)} onClick={cobrar}>
        {busy ? 'Registrando…' : <>Cobrar {money(total)}</>}
      </button>
      <button className="link pos-vaciar" onClick={() => { if (confirm('¿Vaciar el ticket?')) setTicket([]); }}>Vaciar ticket</button>
    </div>
  );
}

function VentaHecha({ r, onNueva }) {
  return (
    <div className="pos-hecha">
      <span className="pos-hecha-ok"><I.Check size={34} /></span>
      <h2>¡Venta registrada!</h2>
      <p className="pos-hecha-total">{money(r.total)}</p>
      <p className="muted">{{ efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta' }[r.pago]} · Folio <b className="mono">{r.folio}</b></p>
      {r.recibido != null && <p className="pos-cambio grande">Cambio: <b>{money(r.recibido - r.total)}</b></p>}
      <ul className="pos-hecha-lista">{r.lineas.map((l) => <li key={l.key}><span>{l.qty} × {l.nombre}</span><b>{money(l.precio * l.qty)}</b></li>)}</ul>
      <p className="small muted">El inventario ya se actualizó. La venta aparece en Pedidos como entregada.</p>
      <button className="btn full" onClick={onNueva}><I.Plus size={18} /> Nueva venta</button>
    </div>
  );
}

function ArticuloSuelto({ open, onClose, onAgregar }) {
  const [f, setF] = useState({ nombre: '', precio: '', qty: 1 });
  const [err, setErr] = useState('');
  useEffect(() => { if (open) { setF({ nombre: '', precio: '', qty: 1 }); setErr(''); } }, [open]);
  const agregar = () => {
    const nombre = cleanText(f.nombre, 80); const precio = aNumero(f.precio);
    if (nombre.length < 2) return setErr('Escribe qué vas a vender.');
    if (!(precio > 0)) return setErr('Escribe el precio.');
    onAgregar({ key: 'suelto-' + crypto.randomUUID(), id: null, nombre, precio, lista: null, qty: f.qty, img: '' });
  };
  return (
    <Sheet open={open} onClose={onClose} title="Artículo suelto">
      <p className="hint">Para algo que no subiste a la tienda. No descuenta inventario, pero sí cuenta en tus ventas del día.</p>
      <Field label="¿Qué es?"><input className="input" maxLength={80} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Ej. Peluche chico" /></Field>
      <div className="row2">
        <Field label="Precio"><input className="input" inputMode="decimal" value={f.precio} onChange={(e) => setF({ ...f, precio: e.target.value.replace(/[^\d.]/g, '').slice(0, 9) })} placeholder="$0" /></Field>
        <Field label="Piezas"><Qty value={f.qty} max={99} onChange={(qty) => setF({ ...f, qty })} /></Field>
      </div>
      {err && <p className="err-box"><I.Alert size={16} /> {err}</p>}
      <button className="btn full" onClick={agregar}>Agregar al ticket</button>
    </Sheet>
  );
}

/** Lector de etiquetas QR con la cámara (BarcodeDetector si existe; si no, jsQR, que se descarga sólo al usarlo). */
function Escaner({ open, onClose, onCodigo }) {
  const video = useRef(null);
  const [estado, setEstado] = useState('');
  const ultimo = useRef({ txt: '', t: 0 });
  const cb = useRef(onCodigo); cb.current = onCodigo;

  useEffect(() => {
    if (!open) return;
    let vivo = true; let stream; let raf; let detector; let jsQR; let lienzo;
    (async () => {
      setEstado('Abriendo cámara…');
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch {
        if (vivo) setEstado('No se pudo abrir la cámara. Revisa que el navegador tenga permiso de usarla.');
        return;
      }
      if (!vivo) return stream.getTracks().forEach((t) => t.stop());
      video.current.srcObject = stream; await video.current.play().catch(() => {});
      try {
        if ('BarcodeDetector' in window && (await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      } catch { /* usa jsQR */ }
      if (!detector) { jsQR = (await import('jsqr')).default; lienzo = document.createElement('canvas'); }
      if (!vivo) return;
      setEstado('Apunta a la etiqueta QR');
      let ocupado = false;
      const paso = async () => {
        if (!vivo) return;
        const v = video.current;
        if (!ocupado && v && v.readyState >= 2) {
          ocupado = true;
          let txt = '';
          try {
            if (detector) txt = (await detector.detect(v))[0]?.rawValue || '';
            else {
              const w = 480; const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360;
              lienzo.width = w; lienzo.height = h;
              const ctx = lienzo.getContext('2d', { willReadFrequently: true }); ctx.drawImage(v, 0, 0, w, h);
              txt = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })?.data || '';
            }
          } catch { /* cuadro ilegible */ }
          const ahora = Date.now();
          if (txt && (txt !== ultimo.current.txt || ahora - ultimo.current.t > 2500)) {
            ultimo.current = { txt, t: ahora };
            navigator.vibrate?.(60);
            cb.current(txt);
          }
          ocupado = false;
        }
        raf = requestAnimationFrame(paso);
      };
      raf = requestAnimationFrame(paso);
    })();
    return () => { vivo = false; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title="Escanear etiqueta">
      <div className="pos-camara"><video ref={video} playsInline muted /><span className="pos-mira" aria-hidden="true" /></div>
      <p className="small muted center" role="status">{estado}</p>
      <p className="hint">Puedes escanear varias etiquetas seguidas; cada una suma una pieza al ticket.</p>
      <button className="btn full" onClick={onClose}>Listo</button>
    </Sheet>
  );
}
