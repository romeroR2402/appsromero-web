import { useEffect, useState } from 'react';
import { sb, useStore } from './store.jsx';
import { errMsg } from '../lib/db.js';
import { Header, Img, Spinner } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';

const ETIQUETAS = ['', 'Malo', 'Regular', 'Bueno', 'Muy bueno', '¡Excelente!'];
const SUGERENCIAS = ['Muy buena atención', 'Vendedora de confianza', 'Entrega puntual', 'El producto tal como en las fotos', 'Buen precio', '¡Los recomiendo!', 'Volvería a comprar'];
const fecha = (d) => new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

/** Estrellas de solo lectura (admite medias estrellas en el promedio) */
export function Estrellas({ n, size = 16 }) {
  const v = Math.max(0, Math.min(5, Number(n) || 0));
  return (
    <span className="estrellas" role="img" aria-label={`${v.toFixed(1)} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="est" style={{ width: size, height: size }}>
          <I.Star size={size} className="est-off" />
          <span className="est-on" style={{ width: `${Math.max(0, Math.min(1, v - i + 1)) * 100}%` }}><I.Star size={size} /></span>
        </span>
      ))}
    </span>
  );
}

function Opinion({ r, conProducto, compacta }) {
  return (
    <li className={`opinion ${compacta ? 'compacta' : ''}`}>
      <div className="op-head">
        <span className="op-avatar" aria-hidden="true">{r.nombre.trim()[0]?.toUpperCase()}</span>
        <div className="grow"><b>{r.nombre}</b><small className="muted">{fecha(r.creado)}</small></div>
        <Estrellas n={r.estrellas} size={14} />
      </div>
      <p>{r.texto}</p>
      {compacta && r.producto_nombre && <small className="op-compro">Compró {r.producto_nombre}</small>}
      {conProducto && r.producto_nombre && (
        <div className="op-prod"><Img src={r.producto_imagen} alt="" className="thumb xs" /><small className="muted">Compró {r.producto_nombre}</small></div>
      )}
    </li>
  );
}

const resumen = (lista) => (lista.length ? lista.reduce((s, r) => s + r.estrellas, 0) / lista.length : 0);

/** Opiniones de un producto (en su ficha) */
export function OpinionesProducto({ productoId }) {
  const [lista, setLista] = useState(null);
  useEffect(() => {
    sb.from('fg_resenas').select('id,nombre,texto,estrellas,creado').eq('producto_id', productoId).order('creado', { ascending: false }).limit(30)
      .then(({ data }) => setLista(data || []));
  }, [productoId]);
  if (!lista?.length) return null;
  return (
    <section className="opiniones" aria-label="Opiniones">
      <h2 className="lbl">Opiniones de clientes</h2>
      <div className="op-resumen"><strong>{resumen(lista).toFixed(1)}</strong><Estrellas n={resumen(lista)} /><small className="muted">{lista.length === 1 ? '1 opinión' : `${lista.length} opiniones`}</small></div>
      <ul className="op-list">{lista.map((r) => <Opinion key={r.id} r={r} />)}</ul>
    </section>
  );
}

/** Hasta arriba del inicio: opiniones de clientes reales sobre la tienda, para dar confianza */
export function OpinionesTienda({ go }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    Promise.all([
      sb.from('fg_resenas').select('id,nombre,texto,estrellas,creado,producto_nombre,producto_imagen').order('creado', { ascending: false }).limit(10),
      sb.from('fg_resenas').select('estrellas'),
    ]).then(([a, b]) => { if (!a.error && !b.error) setD({ ultimas: a.data, todas: b.data }); });
  }, []);
  if (!d?.ultimas.length) return null;
  const prom = resumen(d.todas);
  const n = d.todas.length;
  return (
    <section className="confianza" aria-label="Opiniones de nuestros clientes">
      <h2 className="conf-titulo">Opiniones de nuestros clientes</h2>
      <div className="conf-fila">
        <button className="conf-score" onClick={() => go('/opiniones')} aria-label={`Calificación ${prom.toFixed(1)} de 5, ${n} opiniones. Ver todas`}>
          <strong>{prom.toFixed(1)}</strong>
          <Estrellas n={prom} size={13} />
          <small>{n === 1 ? '1 opinión' : `${n} opiniones`}</small>
        </button>
        <ul className="op-list conf-cards">{d.ultimas.map((r) => <Opinion key={r.id} r={r} compacta />)}</ul>
      </div>
    </section>
  );
}

/** Todas las opiniones de la tienda */
export function TodasOpinionesScreen({ back }) {
  const [lista, setLista] = useState(null);
  useEffect(() => {
    sb.from('fg_resenas').select('id,nombre,texto,estrellas,creado,producto_nombre,producto_imagen').order('creado', { ascending: false }).limit(200)
      .then(({ data }) => setLista(data || []));
  }, []);
  if (!lista) return <div className="screen narrow"><Spinner /></div>;
  const prom = resumen(lista);
  return (
    <div className="screen narrow">
      <Header title="Opiniones de clientes" onBack={back} />
      {lista.length > 0 && <div className="op-resumen"><strong>{prom.toFixed(1)}</strong><Estrellas n={prom} /><small className="muted">{lista.length === 1 ? '1 opinión' : `${lista.length} opiniones`} de personas que ya nos compraron</small></div>}
      <ul className="op-list">{lista.map((r) => <Opinion key={r.id} r={r} conProducto />)}</ul>
    </div>
  );
}

/** Página del enlace que se manda al cliente: opina sin registrarse */
export function OpinarScreen({ token, go }) {
  const { notify } = useStore();
  const [info, setInfo] = useState(null);
  const [estrellas, setEstrellas] = useState(0);
  const [nombre, setNombre] = useState('');
  const [texto, setTexto] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    sb.rpc('fg_resena_info', { p_token: String(token || '').slice(0, 64) })
      .then(({ data, error }) => setInfo(error ? { estado: 'error' } : data));
  }, [token]);

  const sugerir = (s) => setTexto((t) => {
    if (t.includes(s)) return t;
    const base = t.trim();
    return (base ? `${base}${/[.!]$/.test(base) ? '' : '.'} ${s}` : s).slice(0, 500);
  });

  const enviar = async (e) => {
    e.preventDefault(); setErr('');
    if (!estrellas) return setErr('Toca las estrellas para calificar.');
    if (nombre.trim().length < 2) return setErr('Escribe tu nombre.');
    if (texto.trim().length < 3) return setErr('Escribe tu opinión o elige una frase.');
    setBusy(true);
    const { error } = await sb.rpc('fg_resena_enviar', { p_token: token, p_nombre: nombre.trim(), p_texto: texto.trim(), p_estrellas: estrellas });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    setListo(true); notify('¡Gracias por tu opinión!');
  };

  if (!info) return <div className="screen narrow"><Spinner /></div>;
  if (listo) return (
    <div className="screen narrow opinar">
      <div className="opinar-ok">
        <span className="ok-icon"><I.Check size={34} /></span>
        <h1>¡Gracias, {nombre.trim().split(' ')[0]}!</h1>
        <p className="muted">Tu opinión ya está publicada en la tienda.</p>
        <Estrellas n={estrellas} size={26} />
        <button className="btn full" onClick={() => go('/')}>Ver más productos</button>
      </div>
    </div>
  );
  if (info.estado !== 'ok') {
    const msg = { usado: ['Este enlace ya se usó', '¡Gracias! Tu opinión ya fue publicada.'], vencido: ['Este enlace ya venció', 'Pide uno nuevo por WhatsApp a la tienda.'] }[info.estado]
      || ['Enlace no válido', 'Revisa que hayas abierto el enlace completo que te mandamos.'];
    return (
      <div className="screen narrow opinar">
        <div className="opinar-ok"><span className="ok-icon neutral"><I.Star size={30} /></span><h1>{msg[0]}</h1><p className="muted">{msg[1]}</p>
          <button className="btn full" onClick={() => go('/')}>Ir a la tienda</button></div>
      </div>
    );
  }

  return (
    <div className="screen narrow opinar">
      <Header title="Tu opinión" />
      <div className="opinar-prod"><Img src={info.imagen} alt="" className="thumb" prioridad /><div><small className="muted">Compraste</small><b>{info.nombre}</b></div></div>
      <form onSubmit={enviar} noValidate>
        <label className="lbl" id="cal-lbl">¿Cómo fue tu experiencia comprando con Fri & Gabo?</label>
        <div className="star-pick" role="radiogroup" aria-labelledby="cal-lbl">
          {[1, 2, 3, 4, 5].map((i) => (
            <button type="button" key={i} role="radio" aria-checked={estrellas === i} aria-label={`${i} estrella${i > 1 ? 's' : ''}`}
              className={i <= estrellas ? 'on' : ''} onClick={() => { setEstrellas(i); setErr(''); }}><I.Star size={40} /></button>
          ))}
        </div>
        <p className="star-label" aria-live="polite">{ETIQUETAS[estrellas] || 'Toca una estrella'}</p>

        <label className="lbl" htmlFor="op-nombre">Tu nombre</label>
        <input id="op-nombre" className="input" maxLength={40} autoComplete="given-name" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Laura M." />
        <p className="hint">Así aparecerá en la tienda. Puedes poner sólo tu nombre o tus iniciales.</p>

        <label className="lbl" htmlFor="op-texto">Tu opinión</label>
        <div className="chips wrap op-sug">
          {SUGERENCIAS.map((s) => <button type="button" key={s} className={`chip ${texto.includes(s) ? 'on' : ''}`} onClick={() => sugerir(s)}>{s}</button>)}
        </div>
        <textarea id="op-texto" className="input" rows={4} maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Elige frases arriba o escribe lo que quieras…" />
        <p className="hint right">{texto.length}/500</p>

        {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Publicando…' : 'Publicar mi opinión'}</button>
        <p className="hint center">No necesitas cuenta. Tu opinión se publica en la tienda con tu nombre; no pedimos teléfono ni correo.</p>
      </form>
    </div>
  );
}
