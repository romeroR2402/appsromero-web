import { useEffect, useRef, useState } from 'react';
import { AVISO_VERSION, errMsg, money } from '../lib/db.js';
import { cleanText, formatClabe, isValidClabe, isValidPhone, onlyDigits, prepareImage } from '../security.js';
import { ConsentimientoPendiente } from './Privacidad.jsx';
import { sb, useStore } from './store.jsx';
import { Empty, Field, Header, Qty, Spinner } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';

export const esPersonalizable = (p) => p?.categoria === 'Personalizados' && /personalizad/i.test(p.nombre);

/** Selector de imagen: re-codifica en el navegador (quita datos de ubicación de la foto) y muestra la vista previa */
function SubirImagen({ id, label, hint, max, calidad, value, onChange, icon: Icono }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const url = useRef('');
  useEffect(() => () => url.current && URL.revokeObjectURL(url.current), []);
  const elegir = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setErr(''); setBusy(true);
    try {
      const blob = await prepareImage(file, max, calidad);
      if (blob.size > 6 * 1024 * 1024) throw new Error('La imagen es muy pesada; prueba con otra.');
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = URL.createObjectURL(blob);
      onChange({ blob, preview: url.current });
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="pz-subir">
      <label className="lbl" htmlFor={id}>{label}</label>
      <label htmlFor={id} className={`pz-drop ${value ? 'lleno' : ''}`}>
        {value ? <img src={value.preview} alt="" /> : <span className="pz-vacio"><Icono size={28} /><b>{busy ? 'Preparando…' : 'Toca para elegir la imagen'}</b><small className="muted">JPG, PNG o WebP</small></span>}
      </label>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={elegir} />
      {value && <label htmlFor={id} className="btn ghost sm pz-cambiar"><I.Camera size={16} /> Cambiar imagen</label>}
      {hint && <p className="hint">{hint}</p>}
      {err && <p className="err">{err}</p>}
    </div>
  );
}

/** #/personalizar/<producto>: el cliente sube su diseño, paga el 50% por transferencia y sube su comprobante */
export function PersonalizarScreen({ id, go, back }) {
  const { byId, loading, ajustes, user, authReady, perfil, notify, loadProducts } = useStore();
  const p = byId(id);
  const [talla, setTalla] = useState();
  const [color, setColor] = useState();
  const [qty, setQty] = useState(1);
  const [nota, setNota] = useState('');
  const [diseno, setDiseno] = useState(null);
  const [comprobante, setComprobante] = useState(null);
  const [paso, setPaso] = useState(1);
  const [enviando, setEnviando] = useState('');
  const [err, setErr] = useState('');
  const [nombre, setNombre] = useState('');
  const [tel, setTel] = useState('');
  const [tocado, setTocado] = useState(false);
  useEffect(() => { if (perfil) { setNombre((n) => n || perfil.nombre || ''); setTel((t) => t || perfil.telefono || ''); } }, [perfil]);
  useEffect(() => { if (p) { setTalla((t) => t ?? p.tallas[0]); setColor((c) => c ?? p.colores[0]); } }, [p]);
  useEffect(() => { if (authReady && !user) go(`/cuenta?next=/personalizar/${id}`, { replace: true }); }, [authReady, user]);
  useEffect(() => { window.scrollTo(0, 0); }, [paso]);

  if (loading || !authReady || !user || !ajustes) return <div className="screen narrow"><Header title="Tu diseño" onBack={back} /><Spinner /></div>;
  if (!esPersonalizable(p)) return <div className="screen narrow"><Header title="Tu diseño" onBack={back} /><Empty title="Producto no disponible" text="Este artículo no acepta diseños propios." /></div>;
  const transferOk = isValidClabe(ajustes.clabe);
  const total = p.precio * qty;
  const anticipo = Math.ceil(total / 2);
  const concepto = `DISENO ${(nombre || perfil?.nombre || '').split(' ')[0]}`.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').slice(0, 30);
  const errNombre = cleanText(nombre, 80).length < 3 ? 'Escribe tu nombre (mínimo 3 letras).' : '';
  const errTel = !isValidPhone(tel) ? 'Escribe tu WhatsApp de 10 dígitos.' : '';
  const copiar = async (t) => { try { await navigator.clipboard.writeText(t); notify('Copiado'); } catch { notify('No se pudo copiar'); } };

  const subir = async (img, tipo) => {
    const ruta = `${user.id}/${tipo}-${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from('fg-personalizados').upload(ruta, img.blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    return ruta;
  };
  const enviar = async () => {
    setErr('');
    if (!comprobante) return setErr('Sube la foto de tu comprobante de transferencia.');
    if (perfil?.aviso_version !== AVISO_VERSION) return setErr('Acepta el aviso de privacidad (arriba) para continuar.');
    try {
      setEnviando('Subiendo tu diseño…');
      const d = await subir(diseno, 'diseno');
      setEnviando('Subiendo tu comprobante…');
      const c = await subir(comprobante, 'comprobante');
      setEnviando('Enviando tu pedido…');
      const { data, error } = await sb.rpc('fg_personalizado_crear', {
        p_producto: p.id, p_talla: talla || '', p_color: color || '', p_qty: qty, p_nota: cleanText(nota, 300), p_diseno: d, p_comprobante: c,
        p_nombre: cleanText(nombre, 80), p_telefono: onlyDigits(tel),
      });
      if (error) throw error;
      loadProducts(); notify('¡Recibimos tu pedido!');
      go(`/pedido/${data}`, { replace: true });
    } catch (x) { setErr(errMsg(x)); setEnviando(''); }
  };

  return (
    <div className="screen narrow pz">
      <Header title={paso === 1 ? 'Tu diseño' : 'Anticipo del 50%'} onBack={paso === 1 ? back : () => setPaso(1)} />
      <ConsentimientoPendiente go={go} />
      <ol className="pz-pasos" aria-label={`Paso ${paso} de 3`}>
        {['Tu diseño', 'Anticipo', 'Revisión'].map((t, i) => (
          <li key={t} className={i + 1 < paso ? 'hecho' : i + 1 === paso ? 'actual' : ''} aria-current={i + 1 === paso ? 'step' : undefined}>
            <span className="pz-num">{i + 1 < paso ? <I.Check size={14} /> : i + 1}</span><span className="pz-txt">{t}</span>
          </li>
        ))}
      </ol>

      {paso === 1 ? (<>
        <div className="pz-prod"><img src={p.miniatura || p.imagenes[0]} alt="" /><div><b>{p.nombre}</b><small className="muted">{money(p.precio)} c/u · se hace en 2 a 3 días</small></div></div>
        <SubirImagen id="pz-diseno" label="Sube tu diseño" icon={I.Camera} max={2400} calidad={0.92} value={diseno} onChange={setDiseno}
          hint="Usa la imagen con mejor calidad que tengas. Te mandamos una prueba por WhatsApp antes de imprimir." />
        {p.tallas.length > 0 && (<><h2 className="lbl">Talla</h2>
          <div className="sizes">{p.tallas.map((s) => <button key={s} aria-pressed={talla === s} className={talla === s ? 'on' : ''} onClick={() => setTalla(s)}>{s}</button>)}</div></>)}
        {p.colores.length > 0 && (<><h2 className="lbl">Color de la {/taza/i.test(p.nombre) ? 'taza' : 'playera'}</h2>
          <div className="colors">{p.colores.map((c) => (
            <button key={c} aria-label={`Color ${c}`} aria-pressed={color === c} style={{ background: c }} className={color === c ? 'on' : ''} onClick={() => setColor(c)}>{color === c && <I.Check size={16} />}</button>))}
          </div></>)}
        <div className="qty-row"><h2 className="lbl">Cantidad</h2><Qty value={qty} max={Math.max(1, Math.min(10, p.stock))} onChange={setQty} /></div>
        <Field label="Indicaciones (opcional)" hint="Ej. al frente, tamaño grande, agregar un nombre o frase.">
          <textarea className="input" rows={3} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} />
        </Field>
        <h2 className="lbl pz-sec">Tus datos para contactarte</h2>
        <Field label="Nombre" error={tocado && errNombre}>
          <input className="input" autoComplete="name" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </Field>
        <Field label="WhatsApp (10 dígitos)" error={tocado && errTel} hint="Por aquí te mandamos la prueba de tu diseño y te avisamos cuando esté lista.">
          <input className="input" inputMode="tel" autoComplete="tel-national" maxLength={14} value={tel} placeholder="55 1234 5678" onChange={(e) => setTel(e.target.value.replace(/[^\d ]/g, ''))} />
        </Field>
        <p className="muted small pz-info"><I.Chat size={14} /><span>La confirmación de tu pedido también te llega a tu correo <b>{user.email}</b>.</span></p>
        <div className="pz-resumen"><div><span>Total</span><b>{money(total)}</b></div><div className="ant"><span>Anticipo para empezar (50%)</span><b>{money(anticipo)}</b></div><div><span>Pagas al recibir</span><b>{money(total - anticipo)}</b></div></div>
        {!transferOk && <p className="err-box"><I.Alert size={16} /> Por ahora no podemos recibir transferencias. Escríbenos por WhatsApp para pedir tu diseño.</p>}
        <button className="btn full" disabled={!diseno || !transferOk} onClick={() => { setTocado(true); if (!errNombre && !errTel) setPaso(2); }}>{diseno ? <>Continuar al anticipo <I.Arrow size={18} /></> : 'Sube tu diseño para continuar'}</button>
      </>) : (<>
        <div className="pz-mini"><img src={diseno.preview} alt="Tu diseño" /><div><b>{qty} × {p.nombre}</b><small className="muted">{[talla && `Talla ${talla}`, nota && 'con indicaciones'].filter(Boolean).join(' · ')}</small><small className="muted">{cleanText(nombre, 80)} · WhatsApp {onlyDigits(tel)}</small></div></div>
        <section className="box">
          <div className="box-head"><I.Shield size={18} /><b>Transfiere el 50% para empezar</b></div>
          <div className="pz-monto"><small>Monto del anticipo</small><b>{money(anticipo)}</b><button className="btn ghost sm" onClick={() => copiar(anticipo.toFixed(2))}><I.Copy size={14} /> Copiar</button></div>
          {[['CLABE', ajustes.clabe, formatClabe(ajustes.clabe)], ['Titular', ajustes.titular], ['Banco', ajustes.banco], ['Concepto', concepto]].map(([l, v, d]) => (
            <div key={l} className="pz-dato"><small>{l}</small><b className={l === 'CLABE' ? 'mono' : ''}>{d || v}</b><button className="btn ghost sm" aria-label={`Copiar ${l}`} onClick={() => copiar(v)}><I.Copy size={14} /></button></div>
          ))}
          <p className="note small">Transfiere sólo a esta CLABE y a este titular. Nunca te pediremos NIP, códigos SMS ni datos de tu tarjeta.</p>
        </section>
        <SubirImagen id="pz-comprobante" label="Foto o captura de tu comprobante" icon={I.Receipt} max={1600} calidad={0.85} value={comprobante} onChange={setComprobante}
          hint="Que se vean el monto, la fecha y la clave de rastreo. Si aparece tu número de cuenta, puedes taparlo." />
        <p className="muted small pz-info"><I.Clock size={14} /><span>Revisamos que tu anticipo haya llegado a nuestra cuenta y aprobamos tu pedido. Verás el avance en <b>Mis pedidos</b> y te avisamos por WhatsApp.</span></p>
        {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
        <button className="btn full" disabled={!!enviando || !comprobante} onClick={enviar}>{enviando || 'Enviar mi pedido'}</button>
      </>)}
    </div>
  );
}
