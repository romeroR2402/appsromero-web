import { useCallback, useEffect, useState } from 'react';
import { errMsg, fmtDateTime } from '../lib/db.js';
import * as I from '../components/Icons.jsx';
import { sb, useAdmin } from './data.jsx';

const Est = ({ n }) => <span className="adm-est" aria-label={`${n} de 5 estrellas`}>{'★'.repeat(n)}<span>{'★'.repeat(5 - n)}</span></span>;

/** Dentro de cada artículo: enlace para que el cliente opine (sin registrarse) y las opiniones recibidas */
export function OpinionesAdmin({ producto }) {
  const { notify } = useAdmin();
  const [lista, setLista] = useState(null);
  const [enlaces, setEnlaces] = useState({ total: 0, usados: 0 });
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [borrar, setBorrar] = useState(null);

  const cargar = useCallback(async () => {
    const [r, e] = await Promise.all([
      sb.from('fg_resenas').select('id,nombre,texto,estrellas,visible,creado').eq('producto_id', producto.id).order('creado', { ascending: false }),
      sb.from('fg_resena_enlaces').select('usado_en').eq('producto_id', producto.id),
    ]);
    if (!r.error) setLista(r.data);
    if (!e.error) setEnlaces({ total: e.data.length, usados: e.data.filter((x) => x.usado_en).length });
  }, [producto.id]);
  useEffect(() => { cargar(); }, [cargar]);

  const crear = async () => {
    setBusy(true);
    const { data, error } = await sb.rpc('fg_resena_crear_enlace', { p_producto: producto.id });
    setBusy(false);
    if (error) return notify(errMsg(error));
    setLink(`${new URL('./', location.href).href}#/opinar/${data}`);
    setEnlaces((x) => ({ ...x, total: x.total + 1 }));
  };
  const mensaje = `¡Hola! Gracias por tu compra en Fri & Gabo 💛 ¿Nos regalas tu opinión sobre tu compra con nosotros (${producto.nombre})? Nos ayuda mucho a que más personas confíen en la tienda. Sólo toca el enlace, elige las estrellas y escribe tu nombre (no necesitas registrarte): ${link}`;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(link); notify('Enlace copiado'); } catch { notify('No se pudo copiar; mantén presionado el enlace'); }
  };
  const compartir = async () => {
    try { await navigator.share({ title: 'Tu opinión · Fri & Gabo', text: mensaje.replace(link, '').trim(), url: link }); } catch { /* cancelado */ }
  };
  const visible = async (r) => {
    const { error } = await sb.from('fg_resenas').update({ visible: !r.visible }).eq('id', r.id);
    if (error) return notify(errMsg(error));
    notify(r.visible ? 'Opinión oculta de la tienda' : 'Opinión publicada'); cargar();
  };
  const eliminar = async () => {
    const { error } = await sb.from('fg_resenas').delete().eq('id', borrar.id);
    setBorrar(null);
    if (error) return notify(errMsg(error));
    notify('Opinión eliminada'); cargar();
  };

  const visibles = (lista || []).filter((r) => r.visible);
  const prom = visibles.length ? visibles.reduce((s, r) => s + r.estrellas, 0) / visibles.length : 0;

  return (
    <section className="box opiniones-adm">
      <div className="box-head"><I.Star size={18} /><b className="grow">Opiniones de clientes</b>
        {visibles.length > 0 && <span className="pill">★ {prom.toFixed(1)} · {visibles.length}</span>}</div>
      <p className="small muted">Manda un enlace a quien te compró: elige las estrellas, pone su nombre y su opinión, sin registrarse. Cada enlace sirve para <b>una</b> opinión y dura 60 días.</p>

      {!link ? (
        <button className="btn full" disabled={busy} onClick={crear}><I.Chat size={18} /> {busy ? 'Creando…' : 'Crear enlace para opinar'}</button>
      ) : (
        <div className="op-link">
          <input className="input mono" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Enlace para opinar" />
          <div className="op-link-btns">
            <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer"><I.Chat size={18} /> WhatsApp</a>
            <button className="btn ghost" onClick={copiar}><I.Copy size={18} /> Copiar</button>
            {typeof navigator.share === 'function' && <button className="btn ghost" onClick={compartir}><I.Arrow size={18} /> Compartir</button>}
          </div>
          <button className="btn ghost sm" onClick={crear} disabled={busy}><I.Plus size={16} /> Otro enlace (para otro cliente)</button>
        </div>
      )}
      {enlaces.total > 0 && <p className="hint">{enlaces.total} enlace{enlaces.total > 1 ? 's' : ''} creado{enlaces.total > 1 ? 's' : ''} · {enlaces.usados} con opinión</p>}

      {lista?.length > 0 && (
        <ul className="op-adm-list">
          {lista.map((r) => (
            <li key={r.id} className={r.visible ? '' : 'oculta'}>
              <div className="row-between"><b>{r.nombre}</b><Est n={r.estrellas} /></div>
              <p>{r.texto}</p>
              <div className="row-between">
                <small className="muted">{fmtDateTime(r.creado)}{!r.visible && ' · Oculta'}</small>
                {borrar?.id === r.id ? (
                  <span className="op-acc"><small>¿Eliminar?</small><button className="btn ghost sm" onClick={() => setBorrar(null)}>No</button><button className="btn sm danger-solid" onClick={eliminar}>Sí</button></span>
                ) : (
                  <span className="op-acc">
                    <button className="btn ghost sm" onClick={() => visible(r)}><I.Eye size={15} /> {r.visible ? 'Ocultar' : 'Mostrar'}</button>
                    <button className="btn ghost sm danger" aria-label="Eliminar opinión" onClick={() => setBorrar(r)}><I.Trash size={15} /></button>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
