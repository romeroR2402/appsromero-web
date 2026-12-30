import { useCallback, useEffect, useState } from 'react';
import { sb, useStore } from './store.jsx';
import { fmtDateTime, money } from '../lib/db.js';
import { ETAPAS, eventoTexto } from '../lib/seguimiento.js';
import { Header, Img, Spinner } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';

const diaLargo = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

/** Página que abre el cliente con su enlace: cómo va su apartado y cuándo/dónde se entrega */
export function EntregaScreen({ token, go }) {
  const { ajustes } = useStore();
  const [d, setD] = useState(null);
  const cargar = useCallback(async () => {
    const { data, error } = await sb.rpc('fg_seguimiento_ver', { p_token: token || '' });
    if (!error) setD(data); else setD((x) => x || { estado: 'error' });
  }, [token]);
  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 60000);
    const vis = () => document.visibilityState === 'visible' && cargar();
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [cargar]);

  if (!d) return <div className="screen narrow"><Spinner /></div>;
  if (d.estado !== 'ok') {
    const [t, m] = d.estado === 'cancelado' ? ['Este apartado se canceló', `Si tienes dudas sobre el folio ${d.folio}, escríbenos por WhatsApp.`]
      : d.estado === 'error' ? ['No pudimos cargar tu entrega', 'Revisa tu conexión e inténtalo de nuevo.']
        : ['Enlace no válido', 'Revisa que hayas abierto el enlace completo que te mandamos.'];
    return (
      <div className="screen narrow opinar">
        <div className="opinar-ok"><span className="ok-icon neutral"><I.Box size={30} /></span><h1>{t}</h1><p className="muted">{m}</p>
          <button className="btn full" onClick={() => go('/')}>Ir a la tienda</button></div>
      </div>
    );
  }

  const paso = ETAPAS.findIndex((e) => e.value === d.etapa);
  const resta = Math.max(0, Number(d.total) - Number(d.anticipo || 0));
  const entregado = d.etapa === 'entregado';
  const wa = ajustes?.whatsapp ? `https://wa.me/52${ajustes.whatsapp}?text=${encodeURIComponent(`Hola, tengo una duda sobre mi apartado ${d.folio}`)}` : null;
  const eventos = [...(d.eventos || [])].reverse().filter((e) => eventoTexto(e));

  return (
    <div className="screen narrow seg">
      <Header title="Tu entrega" />
      <p className="seg-hola">{d.nombre ? `Hola ${d.nombre}, aquí` : 'Aquí'} ves cómo va tu apartado <b>{d.folio}</b>.</p>
      <ul className="seg-items">
        {d.items?.map((it, i) => (
          <li key={i}><Img src={it.imagen} alt="" className="thumb" prioridad={i === 0} /><div><b>{it.nombre}</b><small className="muted">{it.qty > 1 ? `${it.qty} piezas · ` : ''}{money(it.precio * it.qty)}</small></div></li>
        ))}
      </ul>

      {d.retraso ? (
        <div className="seg-alerta" role="alert"><I.Alert size={20} /><div><b>Hubo un cambio con tu entrega</b><p>{d.aviso || 'Te escribiremos por WhatsApp con los detalles.'}</p></div></div>
      ) : d.aviso && !entregado ? (
        <div className="seg-aviso"><I.Chat size={18} /><p>{d.aviso}</p></div>
      ) : null}

      {entregado ? (
        <div className="seg-cita ok"><I.Check size={22} /><div><b>¡Entregado!</b><p className="muted">Gracias por comprar en Fri &amp; Gabo 💛</p></div></div>
      ) : (d.fecha || d.hora || d.lugar) ? (
        <div className="seg-cita">
          <I.Pin size={22} />
          <div>
            <small className="muted">Tu entrega</small>
            {d.fecha && <b className="seg-dia">{diaLargo(d.fecha)}</b>}
            {d.hora && <span><I.Clock size={14} /> {d.hora}</span>}
            {d.lugar && <span>{d.lugar}</span>}
          </div>
        </div>
      ) : (
        <div className="seg-cita pend"><I.Clock size={22} /><div><b>Pronto te confirmamos el día y lugar</b><p className="muted">Te avisaremos por WhatsApp y aquí mismo.</p></div></div>
      )}

      <ol className="seg-pasos" aria-label="Estado del apartado">
        {ETAPAS.map((e, i) => (
          <li key={e.value} className={i < paso ? 'hecho' : i === paso ? 'actual' : ''} aria-current={i === paso ? 'step' : undefined}>
            <span className="seg-punto">{i < paso || entregado ? <I.Check size={14} /> : i + 1}</span><span>{e.label}</span>
          </li>
        ))}
      </ol>

      <div className="seg-pago">
        <div><span>Precio total</span><b>{money(d.total)}</b></div>
        {d.anticipo && !d.pagado && <div><span>Tu anticipo</span><b>− {money(d.anticipo)}</b></div>}
        <div className="total">{d.pagado || entregado ? <><span>Pagado</span><b><I.Check size={16} /> Completo</b></> : <><span>Pagas al recibir</span><b>{money(resta)}</b></>}</div>
      </div>

      {eventos.length > 0 && (
        <section className="seg-hist">
          <h2 className="lbl">Movimientos</h2>
          <ul>{eventos.map((e, i) => <li key={i} className={e.tipo === 'retraso' ? 'warn' : ''}><span>{eventoTexto(e)}</span><small className="muted">{fmtDateTime(e.fecha)}</small></li>)}</ul>
        </section>
      )}

      <p className="muted seg-act">Actualizado {fmtDateTime(d.actualizado)} · esta página se actualiza sola.</p>
      {wa && <a className="btn wa full" href={wa} target="_blank" rel="noopener noreferrer"><I.Chat size={18} /> ¿Dudas? Escríbenos</a>}
      <button className="btn ghost full" onClick={() => go('/')}>Ver más productos</button>
    </div>
  );
}
