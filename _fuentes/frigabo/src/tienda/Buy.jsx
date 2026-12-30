import { OpinionesProducto } from './Opiniones.jsx';
import { useEffect, useState } from 'react';
import { AVISO_VERSION, CONDITIONS, errMsg, fmtDay, money } from '../lib/db.js';
import { AvisoCorto, ConsentimientoPendiente } from './Privacidad.jsx';
import { sb, useStore } from './store.jsx';
import { cleanText, isValidClabe, isValidPhone, onlyDigits } from '../security.js';
import { ConditionBadge, Empty, Field, Header, Img, Qty, Sheet, Spinner } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { Gallery } from './Gallery.jsx';
import { esPersonalizable } from './Personalizar.jsx';

export function ProductScreen({ id, go, back }) {
  const { byId, addToCart, favs, toggleFav, notify, loading, esAdmin } = useStore();
  const p = byId(id);
  const [color, setColor] = useState();
  const [talla, setTalla] = useState();
  const [qty, setQty] = useState(1);
  useEffect(() => { if (p) { setColor((c) => c ?? p.colores[0]); setTalla((t) => t ?? p.tallas[0]); } }, [p]);
  useEffect(() => {
    if (!p) return undefined;
    const antes = document.title; document.title = `${p.nombre} | Fri & Gabo`;
    return () => { document.title = antes; };
  }, [p?.nombre]);
  if (loading) return <div className="screen"><Spinner /></div>;
  if (!p) return <div className="screen"><Header title="" onBack={back} /><Empty title="Producto no disponible" text="Puede que ya se haya vendido." /></div>;
  const soldOut = p.stock === 0;
  return (
    <div className="screen detail">
      <Gallery images={p.imagenes} alt={p.nombre} onBack={back} />
      <div className="detail-body">
        {esAdmin && <AdminBar p={p} />}
        <div className="title-row">
          <h1>{p.nombre}</h1>
          <button className="icon-btn" aria-label="Favorito" onClick={() => toggleFav(p.id)}><I.Heart filled={favs.includes(p.id)} /></button>
        </div>
        <div className="meta"><ConditionBadge c={p.condicion} solid /> <span className="pill">{p.vendidos} vendidos</span> <I.Star size={14} /> {Number(p.calificacion).toFixed(1)}</div>
        <div className={`cond-explain cond-${p.condicion}`}><I.Box size={18} /><span><b>{CONDITIONS[p.condicion].label}:</b> {CONDITIONS[p.condicion].hint}</span></div>
        {!soldOut && (
          <div className="apartalo"><I.Clock size={18} /><span><b>Apártalo con el 50%:</b> transfiere {money(Math.ceil((p.precio * qty) / 2))} y paga el resto al recibir. Elige “Apártalo con el 50%” al pagar.</span></div>
        )}
        {esPersonalizable(p) && !soldOut && (
          <button className="pz-cta" onClick={() => go(`/personalizar/${p.id}`)}>
            <span className="pz-cta-ico"><I.Camera size={22} /></span>
            <span className="grow"><b>Sube tu propio diseño</b><small>Carga tu imagen, deja el 50% de anticipo y te avisamos cuando esté en proceso.</small></span>
            <I.Arrow size={18} />
          </button>
        )}
        {p.categoria === 'Personalizados' && !esPersonalizable(p) && (
          <div className="perso-nota"><I.Chat size={18} /><span><b>¿Cómo lo personalizo?</b> Al pagar escribe en la <b>nota</b> el nombre, frase o diseño que quieres, o mándanos tu foto por WhatsApp. Te enviamos una prueba antes de imprimir.</span></div>
        )}
        <h2 className="lbl">Descripción</h2>
        <p className="desc">{p.descripcion}</p>
        <OpinionesProducto productoId={p.id} />
        {p.tallas.length > 0 && (<><h2 className="lbl">Talla</h2>
          <div className="sizes">{p.tallas.map((s) => <button key={s} aria-pressed={talla === s} className={talla === s ? 'on' : ''} onClick={() => setTalla(s)}>{s}</button>)}</div></>)}
        {p.colores.length > 0 && (<><h2 className="lbl">Color</h2>
          <div className="colors">{p.colores.map((c) => (
            <button key={c} aria-label={`Color ${c}`} aria-pressed={color === c} style={{ background: c }} className={color === c ? 'on' : ''} onClick={() => setColor(c)}>{color === c && <I.Check size={16} />}</button>))}
          </div></>)}
        <div className="qty-row">
          <h2 className="lbl">Cantidad</h2>
          <Qty value={qty} max={Math.max(1, Math.min(10, p.stock))} onChange={setQty} />
          <span className="muted small">{soldOut ? (p.vendidos > 0 ? 'Vendido' : 'Agotado') : `${p.stock} disponible${p.stock > 1 ? 's' : ''}`}</span>
        </div>
      </div>
      <div className="buy-bar">
        <div><small className="muted">Total</small><strong>{money(p.precio * qty)}</strong></div>
        {esPersonalizable(p) && !soldOut ? (
          <button className="btn" onClick={() => go(`/personalizar/${p.id}`)}><I.Camera size={18} /> Sube tu diseño</button>
        ) : (
          <button className="btn" disabled={soldOut} onClick={() => { addToCart({ id: p.id, color, talla, qty }); notify('Agregado al carrito'); go('/carrito'); }}>
            <I.Bag size={18} /> {soldOut ? (p.vendidos > 0 ? 'Vendido' : 'Agotado') : 'Agregar al carrito'}
          </button>
        )}
      </div>
    </div>
  );
}

export function CartScreen({ go }) {
  const { cart, cartTotal, setQty, removeFromCart, user } = useStore();
  const [confirm, setConfirm] = useState(null);
  return (
    <div className="screen narrow">
      <Header title="Mi carrito" />
      {cart.length === 0 ? (
        <Empty title="Tu carrito está vacío" text="Explora nuevos, usados y productos con caja dañada a precio especial."
          action={<button className="btn" onClick={() => go('/')}>Ver productos</button>} />
      ) : (<>
        <ul className="cart-list">{cart.map((x) => <CartItem key={x.key} x={x} onQty={(q) => setQty(x.key, q)} onRemove={() => setConfirm(x)} />)}</ul>
        <div className="buy-bar">
          <div><small className="muted">Total</small><strong>{money(cartTotal)}</strong></div>
          <button className="btn" onClick={() => go(user ? '/checkout' : '/cuenta?next=/checkout')}>{user ? 'Continuar' : 'Inicia sesión y paga'} <I.Arrow size={18} /></button>
        </div>
      </>)}
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="¿Quitar del carrito?">
        {confirm && <ul className="cart-list"><CartItem x={confirm} readOnly /></ul>}
        <div className="row2 sheet-actions">
          <button className="btn ghost" onClick={() => setConfirm(null)}>Cancelar</button>
          <button className="btn" onClick={() => { removeFromCart(confirm.key); setConfirm(null); }}>Sí, quitar</button>
        </div>
      </Sheet>
    </div>
  );
}

function CartItem({ x, onQty, onRemove, readOnly }) {
  const p = x.product;
  return (
    <li className="cart-item">
      <Img src={p.miniatura || p.imagenes[0]} alt={p.nombre} className="thumb" />
      <div className="ci-body">
        <div className="ci-top"><b>{p.nombre}</b>{!readOnly && <button className="icon-btn sm" aria-label="Quitar" onClick={onRemove}><I.Trash size={18} /></button>}</div>
        <div className="muted small ci-opts">
          <ConditionBadge c={p.condicion} />
          {x.color && <><span className="swatch" style={{ background: x.color }} /> Color</>}
          {x.talla && <> · Talla {x.talla}</>}
        </div>
        <div className="ci-bottom"><strong>{money(p.precio)}</strong>
          {readOnly ? <span className="muted">x{x.qty}</span> : <Qty value={x.qty} max={Math.min(10, p.stock)} onChange={onQty} />}</div>
      </div>
    </li>
  );
}

function nextDays(n) {
  const out = []; const d = new Date(); d.setHours(12, 0, 0, 0);
  while (out.length < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) out.push(d.toLocaleDateString('en-CA')); }
  return out;
}
/** Días de entrega de una opción: si tiene días propios (ej. sólo sábados), los próximos 14 días que coincidan. */
function diasDeZona(z) {
  if (!z?.dias?.length) return nextDays(6);
  const out = []; const d = new Date(); d.setHours(12, 0, 0, 0);
  for (let i = 1; i <= 14; i++) { d.setDate(d.getDate() + 1); if (z.dias.includes(d.getDay())) out.push(d.toLocaleDateString('en-CA')); }
  return out;
}

export const costoTexto = (z) => (z.tipo === 'paqueteria' ? 'Guía a tu cargo' : Number(z.costo) > 0 ? money(z.costo) : 'Gratis');
const DIR0 = { calle: '', colonia: '', cp: '', ciudad: '', estado: '', referencias: '' };

export function Checkout({ go, back }) {
  const { cart, cartTotal, clearCart, ajustes, perfil, user, loadProducts, loadPerfil } = useStore();
  const transferOk = ajustes && isValidClabe(ajustes.clabe);
  const zonas = (ajustes?.entregas || []).filter((z) => z.activo !== false);
  const [form, setForm] = useState({ nombre: '', telefono: '', dia: '', horario: '', pago: 'transferencia', nota: '', ok: false, zona: '', lugar: '', dir: DIR0 });
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverErr, setServerErr] = useState('');
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const setDir = (k) => (e) => setForm((f) => ({ ...f, dir: { ...f.dir, [k]: k === 'cp' ? onlyDigits(e.target.value, 5) : e.target.value } }));
  useEffect(() => { if (perfil) setForm((f) => ({ ...f, nombre: f.nombre || perfil.nombre, telefono: f.telefono || perfil.telefono })); }, [perfil]);
  useEffect(() => { if (ajustes) setForm((f) => ({ ...f, horario: f.horario || ajustes.horarios[0], pago: transferOk ? f.pago : 'efectivo', zona: f.zona || zonas[0]?.id || '' })); }, [ajustes, transferOk]);

  if (!user) { go('/cuenta?next=/checkout', { replace: true }); return null; }
  if (!cart.length) return <div className="screen narrow"><Header title="Entrega y pago" onBack={back} /><Empty title="No hay nada que pagar" text="Agrega productos a tu carrito." /></div>;
  if (!ajustes) return <div className="screen"><Spinner /></div>;

  const zona = zonas.find((z) => z.id === form.zona) || zonas[0];
  const paq = zona?.tipo === 'paqueteria';
  const days = diasDeZona(zona);
  const horarios = zona?.horarios?.length ? zona.horarios : ajustes.horarios;
  const dia = days.includes(form.dia) ? form.dia : days[0];
  const horario = horarios.includes(form.horario) ? form.horario : horarios[0];
  const envio = zona && !paq ? Number(zona.costo) || 0 : 0;
  const total = cartTotal + envio;
  const modo = paq ? 'transferencia' : form.pago; // transferencia | efectivo | tarjeta | apartado
  const pago = modo === 'efectivo' || modo === 'tarjeta' ? modo : 'transferencia';
  const apartar = modo === 'apartado';
  const anticipo = Math.ceil(total / 2);
  const d = form.dir;
  const errors = {
    nombre: cleanText(form.nombre, 80).length < 3 ? 'Escribe tu nombre (mín. 3 letras).' : '',
    telefono: !isValidPhone(form.telefono) ? 'WhatsApp de 10 dígitos.' : '',
    lugar: zona?.tipo === 'lugar' && cleanText(form.lugar, 120).length < 3 ? 'Escribe la estación o lugar de entrega.' : '',
    dir: paq && (cleanText(d.calle, 120).length < 5 || cleanText(d.colonia, 80).length < 3 || !/^\d{5}$/.test(d.cp) || cleanText(d.ciudad, 80).length < 3 || cleanText(d.estado, 40).length < 3)
      ? 'Completa calle y número, colonia, código postal (5 dígitos), ciudad y estado.' : '',
    pagoPaq: paq && !transferOk ? 'Por ahora no podemos recibir transferencias; elige otra forma de entrega.' : '',
    ok: !form.ok ? 'Necesitamos tu confirmación.' : '',
    aviso: perfil?.aviso_version !== AVISO_VERSION ? 'Acepta el aviso de privacidad (arriba) para continuar.' : '',
  };
  const valid = !Object.values(errors).some(Boolean);

  const submit = async () => {
    setTouched(true); setServerErr('');
    if (!valid || sending) return;
    setSending(true);
    // El servidor recalcula precios y costo de envío, valida stock y genera folio + código de entrega.
    const { data, error } = await sb.rpc('fg_crear_pedido', {
      p_items: cart.map((x) => ({ id: x.id, qty: x.qty, color: x.color || '', talla: x.talla || '' })),
      p_dia: paq ? null : dia, p_horario: paq ? null : horario, p_pago: pago,
      p_nombre: cleanText(form.nombre, 80), p_telefono: onlyDigits(form.telefono), p_nota: cleanText(form.nota, 200),
      p_entrega: {
        id: zona.id,
        apartar,
        lugar: zona.tipo === 'lugar' ? cleanText(form.lugar, 120) : '',
        direccion: paq ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k, cleanText(v, k === 'referencias' ? 200 : 120)])) : null,
      },
    });
    setSending(false);
    if (error) { setServerErr(errMsg(error)); loadProducts(); return; }
    clearCart(); loadProducts(); loadPerfil();
    go(`/pedido/${data}`, { replace: true });
  };

  return (
    <div className="screen narrow checkout">
      <Header title="Entrega y pago" onBack={back} />
      <ConsentimientoPendiente go={go} />

      <label className="lbl">¿Cómo quieres recibirlo?</label>
      <div className="zonas" role="radiogroup" aria-label="Forma de entrega">
        {zonas.map((z) => (
          <button key={z.id} type="button" role="radio" aria-checked={zona?.id === z.id} className={`zona ${zona?.id === z.id ? 'on' : ''}`} onClick={() => set('zona')(z.id)}>
            <span className="zona-radio" aria-hidden="true" />
            <span className="grow"><b>{z.nombre}</b>{z.descripcion && <small>{z.descripcion}</small>}</span>
            <span className={`zona-costo ${z.tipo === 'paqueteria' ? 'paq' : Number(z.costo) > 0 ? '' : 'free'}`}>{costoTexto(z)}</span>
          </button>
        ))}
      </div>

      {zona?.tipo === 'punto' && (
        <section className="box">
          <div className="box-head"><I.Pin size={18} /><b>{zona.punto || ajustes.punto}</b></div>
          <p className="muted small">{zona.punto ? zona.detalle : ajustes.punto_detalle}</p>
        </section>
      )}
      {zona?.tipo === 'lugar' && (
        <Field label={zona.pregunta || '¿Dónde te lo entregamos?'} error={touched && errors.lugar} hint="Lo confirmamos contigo por WhatsApp antes de la entrega.">
          <input className={`input ${touched && errors.lugar ? 'bad' : ''}`} list={`sug-${zona.id}`} maxLength={120} placeholder={zona.sugerencias?.length ? 'Escribe o elige de la lista' : 'Ej. Metro Pantitlán, Línea 1'}
            value={form.lugar} onChange={(e) => set('lugar')(e.target.value)} />
          {zona.sugerencias?.length > 0 && <datalist id={`sug-${zona.id}`}>{zona.sugerencias.map((x) => <option key={x} value={x} />)}</datalist>}
        </Field>
      )}
      {paq && (
        <section className="box envio-box">
          <div className="box-head"><I.Box size={18} /><b>Dirección de envío</b></div>
          <p className="note small">El costo de la guía <b>no está incluido</b>: lo pagas tú. Te mandamos la cotización por WhatsApp y, al pagarla, el número de guía para rastrear tu paquete.</p>
          <Field label="Calle y número"><input className="input" autoComplete="street-address" maxLength={120} value={d.calle} onChange={setDir('calle')} /></Field>
          <div className="row2">
            <Field label="Colonia"><input className="input" maxLength={80} value={d.colonia} onChange={setDir('colonia')} /></Field>
            <Field label="Código postal"><input className="input" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={d.cp} onChange={setDir('cp')} /></Field>
          </div>
          <div className="row2">
            <Field label="Ciudad o municipio"><input className="input" autoComplete="address-level2" maxLength={80} value={d.ciudad} onChange={setDir('ciudad')} /></Field>
            <Field label="Estado"><input className="input" autoComplete="address-level1" maxLength={40} value={d.estado} onChange={setDir('estado')} /></Field>
          </div>
          <Field label="Referencias (opcional)"><input className="input" maxLength={200} placeholder="Ej. portón negro, entre calles…" value={d.referencias} onChange={setDir('referencias')} /></Field>
          {touched && errors.dir && <p className="err">{errors.dir}</p>}
        </section>
      )}

      {!paq && (<>
        <label className="lbl">Día</label>
        <div className="chips" role="radiogroup" aria-label="Día">
          {days.map((x) => <button key={x} role="radio" aria-checked={dia === x} className={`chip ${dia === x ? 'on' : ''}`} onClick={() => set('dia')(x)}>{fmtDay(x)}</button>)}
        </div>
        <label className="lbl">Horario</label>
        <div className="chips" role="radiogroup" aria-label="Horario">
          {horarios.map((x) => <button key={x} role="radio" aria-checked={horario === x} className={`chip ${horario === x ? 'on' : ''}`} onClick={() => set('horario')(x)}>{x}</button>)}
        </div>
      </>)}

      <Field label={paq ? 'Nombre de quien recibe' : 'Nombre de quien recoge'} error={touched && errors.nombre}>
        <input className={`input ${touched && errors.nombre ? 'bad' : ''}`} autoComplete="name" maxLength={80} value={form.nombre} onChange={(e) => set('nombre')(e.target.value)} />
      </Field>
      <Field label="WhatsApp" error={touched && errors.telefono}>
        <input className={`input ${touched && errors.telefono ? 'bad' : ''}`} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="5512345678" maxLength={10}
          value={form.telefono} onChange={(e) => set('telefono')(onlyDigits(e.target.value))} />
      </Field>
      <Field label="Nota (opcional)">
        <input className="input" maxLength={200} placeholder={paq ? 'Ej. horario para recibir' : 'Ej. llevaré playera roja'} value={form.nota} onChange={(e) => set('nota')(e.target.value)} />
      </Field>
      <label className="lbl">Forma de pago</label>
      <div className="pay-opts">
        <button className={`pay ${modo === 'transferencia' ? 'on' : ''}`} disabled={!transferOk} onClick={() => set('pago')('transferencia')} aria-pressed={modo === 'transferencia'}>
          <b>Transferencia SPEI</b><small>{transferOk ? `Pagas el total; tienes ${ajustes.horas_pago} h para transferir` : 'No disponible por ahora'}</small>
        </button>
        <button className={`pay apartar ${modo === 'apartado' ? 'on' : ''}`} disabled={!transferOk || paq} onClick={() => set('pago')('apartado')} aria-pressed={modo === 'apartado'}>
          <b>Apártalo con el 50%</b><small>{paq ? 'Sólo con entrega en persona' : transferOk ? `Transfieres ${money(anticipo)} y el resto al recibir` : 'No disponible por ahora'}</small>
        </button>
        <button className={`pay ${modo === 'efectivo' ? 'on' : ''}`} disabled={paq} onClick={() => set('pago')('efectivo')} aria-pressed={modo === 'efectivo'}>
          <b>Efectivo al recibir</b><small>{paq ? 'No disponible con paquetería' : 'Pagas al recibir, tras revisar'}</small>
        </button>
        <button className={`pay ${modo === 'tarjeta' ? 'on' : ''}`} disabled={paq} onClick={() => set('pago')('tarjeta')} aria-pressed={modo === 'tarjeta'}>
          <b>Tarjeta al recibir</b><small>{paq ? 'No disponible con paquetería' : 'Crédito o débito en terminal, sin costo extra'}</small>
        </button>
      </div>
      {touched && errors.pagoPaq && <p className="err">{errors.pagoPaq}</p>}
      <label className="check">
        <input type="checkbox" checked={form.ok} onChange={(e) => set('ok')(e.target.checked)} />
        <span>Entiendo el estado de cada producto (nuevo, usado o caja dañada) y lo revisaré al recibirlo.</span>
      </label>
      {touched && errors.ok && <p className="err">{errors.ok}</p>}
      {touched && errors.aviso && <p className="err">{errors.aviso}</p>}
      <AvisoCorto go={go} />
      <aside className="checkout-side">
        <div className="summary">
          <b className="side-title">Tu pedido</b>
          {cart.map((x) => <div key={x.key} className="sum-row"><span>{x.qty} × {x.product.nombre}</span><span>{money(x.product.precio * x.qty)}</span></div>)}
          <div className="sum-row sub"><span>Subtotal</span><span>{money(cartTotal)}</span></div>
          <div className="sum-row"><span>Entrega · {zona?.nombre}</span><span>{paq ? 'A tu cargo' : envio ? money(envio) : 'Gratis'}</span></div>
          <div className="sum-row total"><span>Total</span><span>{money(total)}</span></div>
          {paq && <small className="muted">+ costo de la guía de paquetería, que pagas aparte.</small>}
          {apartar && (<>
            <div className="sum-row apartado-hoy"><span>Transfieres hoy para apartar (50%)</span><span>{money(anticipo)}</span></div>
            <div className="sum-row"><span>Pagas al recibir</span><span>{money(total - anticipo)}</span></div>
          </>)}
        </div>
        {serverErr && <p className="err-box" role="alert"><I.Alert size={16} /> {serverErr}</p>}
        <div className="buy-bar">
          <div><small className="muted">{apartar ? `Apartas con · total ${money(total)}` : `Total${paq ? ' sin guía' : ''}`}</small><strong>{money(apartar ? anticipo : total)}</strong></div>
          <button className="btn" onClick={submit} disabled={sending}><I.Lock size={18} /> {sending ? 'Enviando…' : 'Confirmar pedido'}</button>
        </div>
        <p className="muted small side-note"><I.Shield size={14} /> Precio, envío y stock se confirman en el servidor al crear tu pedido.</p>
      </aside>
    </div>
  );
}

/** Sólo para la cuenta administradora: editar precio, stock y visibilidad sin salir de la tienda. */
function AdminBar({ p }) {
  const { loadProducts, notify } = useStore();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const abrir = () => { setF({ precio: String(p.precio), precio_antes: p.precio_antes ? String(p.precio_antes) : '', stock: String(p.stock), activo: true }); setErr(''); setOpen(true); };
  const num = (v) => v.replace(/[^\d.]/g, '').slice(0, 10);
  const guardar = async () => {
    const precio = Number(f.precio); const precio_antes = f.precio_antes ? Number(f.precio_antes) : null;
    if (!(precio > 0) || precio > 1e6) return setErr('Precio inválido.');
    if (precio_antes != null && precio_antes <= precio) return setErr('“Precio antes” debe ser mayor al precio de venta. Bórralo si ya no hay descuento.');
    setBusy(true);
    const { error } = await sb.from('fg_productos').update({ precio, precio_antes, stock: Math.max(0, Math.min(9999, parseInt(f.stock, 10) || 0)), activo: f.activo }).eq('id', p.id);
    setBusy(false);
    if (error) return setErr(errMsg(error));
    await loadProducts(); setOpen(false); notify(f.activo ? 'Producto actualizado' : 'Producto oculto de la tienda');
  };
  return (
    <>
      <div className="admin-bar">
        <span><I.Lock size={14} /> Modo administrador{p.stock === 0 && p.vendidos === 1 ? ' · Vendido (registro bloqueado)' : ''}</span>
        <div>
          {p.stock === 0 && p.vendidos === 1 ? (
            <a className="btn sm" href={`./admin.html#productos/${p.id}`} target="_blank" rel="noopener">Ver registro de venta</a>
          ) : (<>
            <button className="btn sm" onClick={abrir}>Editar precio y stock</button>
            {p.stock > 0 && <a className="btn sm sold" href={`./admin.html#productos/${p.id}/vender`} target="_blank" rel="noopener">Marcar vendido</a>}
            {p.stock > 0 && <a className="btn ghost sm" href={`./admin.html#productos/${p.id}/qr`} target="_blank" rel="noopener">Etiqueta QR</a>}
            <a className="btn ghost sm" href={`./admin.html#productos/${p.id}`} target="_blank" rel="noopener">Editar todo</a>
          </>)}
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Editar rápido">
        {f && (<>
          <p className="muted small">{p.nombre}</p>
          <div className="row2">
            <Field label="Precio de venta"><input className="input" inputMode="decimal" value={f.precio} onChange={(e) => setF({ ...f, precio: num(e.target.value) })} /></Field>
            <Field label="Precio antes (tachado)"><input className="input" inputMode="decimal" placeholder="Opcional" value={f.precio_antes} onChange={(e) => setF({ ...f, precio_antes: num(e.target.value) })} /></Field>
          </div>
          <Field label="Stock" hint="Pon 0 si ya se vendió: se mostrará como agotado."><input className="input" inputMode="numeric" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></Field>
          <label className="check"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /><span>Visible en la tienda</span></label>
          {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
          <div className="row2 sheet-actions"><button className="btn ghost" onClick={() => setOpen(false)}>Cancelar</button><button className="btn" disabled={busy} onClick={guardar}>{busy ? 'Guardando…' : 'Guardar'}</button></div>
        </>)}
      </Sheet>
    </>
  );
}
