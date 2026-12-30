import { useEffect, useMemo, useState } from 'react';
import { ESTADOS, errMsg, fmtDateTime, fmtDay, money } from '../lib/db.js';
import { cleanText } from '../security.js';
import { Chips, ConditionBadge, Field, Img, Sheet, StatusPill } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { sb, useAdmin } from './data.jsx';
import { SeguimientoApartado } from './Seguimiento.jsx';
import { guardarArchivo } from './etiquetasPdf.js';

/** Celda CSV segura: comillas escapadas y sin fórmulas (= + - @) que Excel pudiera ejecutar. */
const celda = (v) => {
  if (v == null) return '';
  if (typeof v === 'number') return String(v);
  let t = String(v).replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[",;]/.test(t) || t !== String(v) ? `"${t.replace(/"/g, '""')}"` : t;
};
const fecha = (d) => {
  if (!d) return '';
  const x = new Date(d), z = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${z(x.getMonth() + 1)}-${z(x.getDate())} ${z(x.getHours())}:${z(x.getMinutes())}`;
};
const ENTREGA = { paqueteria: 'Paquetería', lugar: 'Punto de entrega' };

export function pedidosCsv(lista) {
  const cab = ['Folio', 'Fecha', 'Estado', 'Cliente', 'Teléfono', 'Correo', 'Entrega', 'Lugar o dirección', 'Referencias', 'Día', 'Horario',
    'Pago', 'Artículos', 'Piezas', 'Subtotal', 'Envío', 'Total', 'Guía', 'Nota del cliente', 'Nota interna'];
  const filas = lista.map((o) => {
    const items = o.items || [];
    return [o.folio, fecha(o.creado), ESTADOS[o.estado]?.label || o.estado, o.nombre, o.telefono, o.correo,
      ENTREGA[o.entrega_tipo] || 'Metro', o.entrega_tipo === 'paqueteria' || o.entrega_tipo === 'lugar' ? o.entrega_lugar : (o.entrega_nombre || 'Metro Iztacalco'),
      o.direccion?.referencias, o.entrega_tipo === 'paqueteria' ? '' : o.dia, o.entrega_tipo === 'paqueteria' ? '' : o.horario,
      o.anticipo ? `Apartado 50% (anticipo ${Number(o.anticipo)})` : o.pago === 'transferencia' ? 'Transferencia' : o.pago === 'tarjeta' ? 'Tarjeta' : 'Efectivo',
      items.map((i) => `${i.qty} x ${i.nombre}${i.talla ? ` (talla ${i.talla})` : ''}`).join(' | '),
      items.reduce((n, i) => n + Number(i.qty || 0), 0),
      Number(o.subtotal || 0), Number(o.envio || 0), Number(o.total || 0), o.guia, o.nota, o.nota_admin].map(celda).join(',');
  });
  return '\uFEFF' + [cab.map(celda).join(','), ...filas].join('\r\n');
}

const FILTROS = [
  { value: 'activos', label: 'Activos' }, { value: 'personalizados', label: 'Personalizados' }, { value: 'pago_pendiente', label: 'Esperando pago' },
  { value: 'por_confirmar', label: 'Por confirmar' }, { value: 'pagado', label: 'Pagados' }, { value: 'listo', label: 'Listos' },
  { value: 'entregado', label: 'Entregados' }, { value: 'cancelado', label: 'Cancelados' }, { value: 'todos', label: 'Todos' },
];

export function Pedidos({ go, param }) {
  const { orders, notify } = useAdmin();
  const [filtro, setFiltro] = useState(param === 'personalizados' ? 'personalizados' : 'activos');
  useEffect(() => { if (param === 'personalizados') setFiltro('personalizados'); }, [param]);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return orders.filter((o) =>
      (filtro === 'todos' || (filtro === 'personalizados' ? o.diseno && o.estado !== 'cancelado' : filtro === 'activos' ? !['entregado', 'cancelado'].includes(o.estado) : o.estado === filtro)) &&
      (!t || `${o.folio} ${o.nombre} ${o.telefono} ${o.correo}`.toLowerCase().includes(t)));
  }, [orders, filtro, q]);
  const o = orders.find((x) => x.id === sel);
  const vencido = (x) => x.estado === 'pago_pendiente' && x.vence && new Date(x.vence) < new Date();
  const descargar = async () => {
    const nombre = `pedidos-${FILTROS.find((f) => f.value === filtro)?.label.toLowerCase().replace(/\s+/g, '-') || 'todos'}-${fecha(new Date()).slice(0, 10)}.csv`;
    const r = await guardarArchivo(new Blob([pedidosCsv(list)], { type: 'text/csv;charset=utf-8' }), nombre, 'text/csv');
    if (r === 'descargado') notify(`Descargados ${list.length} pedidos`);
  };

  return (
    <>
      <div className="toolbar">
        <label className="search-input"><I.Search size={18} /><input type="search" placeholder="Folio, nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar pedidos" /></label>
      </div>
      <Chips label="Filtro" options={FILTROS} value={filtro} onChange={setFiltro} />
      <div className="pedidos-bar">
        <small>{list.length} {list.length === 1 ? 'pedido' : 'pedidos'}</small>
        <button className="btn ghost sm" onClick={descargar} disabled={!list.length}><I.Download size={16} /> Descargar en Excel</button>
      </div>
      {!list.length ? <p className="muted pad">No hay pedidos con este filtro.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Folio</th><th>Cliente</th><th>Entrega</th><th>Pago</th><th className="num">Total</th><th>Estado</th></tr></thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id} onClick={() => setSel(x.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSel(x.id)}>
                  <td><b className="mono">{x.folio}</b><small className="muted">{fmtDateTime(x.creado)}</small></td>
                  <td>{x.nombre}<small className="muted">{x.telefono}</small></td>
                  <td>{x.entrega_tipo === 'paqueteria' ? <>Paquetería<small className="muted">{x.guia ? `Guía ${x.guia}` : 'Sin guía'}</small></> : <>{fmtDay(x.dia)} · {x.horario}<small className="muted">{x.entrega_tipo === 'lugar' ? x.entrega_lugar : (x.entrega_nombre || 'Metro Iztacalco')}{Number(x.envio) > 0 ? ` · +${money(x.envio)}` : ''}</small></>}</td>
                  <td>{x.diseno ? <>Personalizado<small className="muted">Anticipo {money(x.anticipo)}</small></> : x.anticipo ? <>Apartado 50%<small className="muted">SPEI {money(x.anticipo)}</small></> : x.pago === 'transferencia' ? 'SPEI' : x.pago === 'tarjeta' ? 'Tarjeta' : 'Efectivo'}{vencido(x) && <small className="err">Vencido</small>}</td>
                  <td className="num"><b>{money(x.total)}</b></td>
                  <td><StatusPill s={x.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {o && <PedidoDetalle o={o} onClose={() => setSel(null)} go={go} />}
    </>
  );
}

function PedidoDetalle({ o, onClose, go }) {
  const { refresh, notify, ajustes } = useAdmin();
  const [code, setCode] = useState('');
  const [nota, setNota] = useState(o.nota_admin);
  const [guia, setGuia] = useState(o.guia || '');
  const paq = o.entrega_tipo === 'paqueteria';
  const copiar = async (t) => { try { await navigator.clipboard.writeText(t); notify('Copiado'); } catch { notify('No se pudo copiar'); } };
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const update = async (patch, ok) => {
    setBusy(true);
    const { error } = await sb.from('fg_pedidos').update(patch).eq('id', o.id);
    setBusy(false); setConfirm(null);
    if (error) return notify(errMsg(error));
    // Personalizado aprobado: ya no necesitamos la foto del comprobante (datos mínimos)
    if (patch.estado === 'pagado' && o.comprobante) {
      const r = await sb.storage.from('fg-personalizados').remove([o.comprobante]);
      if (!r.error) await sb.from('fg_pedidos').update({ comprobante: null }).eq('id', o.id);
    }
    notify(ok); refresh();
  };
  const [imgs, setImgs] = useState({});
  useEffect(() => {
    const rutas = [o.diseno, o.comprobante].filter(Boolean);
    if (!rutas.length) return;
    sb.storage.from('fg-personalizados').createSignedUrls(rutas, 3600).then(({ data }) => {
      const m = {}; (data || []).forEach((x) => { if (x.signedUrl) m[x.path] = x.signedUrl; }); setImgs(m);
    });
  }, [o.diseno, o.comprobante]);
  const codeOk = code === o.codigo_entrega;
  const waMsg = `Hola ${o.nombre.split(' ')[0]}, te escribimos de Fri & Gabo sobre tu pedido ${o.folio}.`;
  const cerrado = ['entregado', 'cancelado'].includes(o.estado);

  const acciones = [];
  if (['pago_pendiente', 'por_confirmar'].includes(o.estado)) {
    acciones.push(o.pago === 'transferencia'
      ? { label: o.diseno ? 'Aprobar pedido (anticipo recibido)' : o.anticipo ? 'Marcar anticipo recibido' : 'Marcar pago verificado', run: () => setConfirm('pagado') }
      : { label: 'Confirmar pedido', run: () => update({ estado: 'pagado' }, 'Pedido confirmado') });
  }
  if (o.estado === 'pagado' && !paq) acciones.push({ label: 'Marcar listo para entregar', run: () => update({ estado: 'listo' }, 'Pedido listo') });

  return (
    <Sheet open onClose={onClose} title={o.folio} wide>
      <div className="detail-grid">
        <div>
          <div className="row-between"><StatusPill s={o.estado} /><small className="muted">Creado {fmtDateTime(o.creado)}</small></div>
          <section className="box">
            <div className="box-head"><I.User size={18} /><b>{o.nombre}</b></div>
            <p className="small">{o.correo}<br />WhatsApp {o.telefono}</p>
<div className="row-btns">
                          <a className="btn wa sm" href={`https://wa.me/52${o.telefono}?text=${encodeURIComponent(waMsg)}`} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
              {o.correo && <a className="btn ghost sm" href={`mailto:${o.correo}?subject=${encodeURIComponent(`Tu pedido ${o.folio} · Fri & Gabo`)}&body=${encodeURIComponent(`${waMsg}\n\n`)}`}>Escribir por correo</a>}
            </div>
          </section>
          <section className="box">
            {paq ? (<>
              <div className="box-head"><I.Box size={18} /><b className="grow">Envío por paquetería</b><button className="link small" onClick={() => copiar(`${o.nombre}\nTel. ${o.telefono}\n${o.entrega_lugar}${o.direccion?.referencias ? `\nRef: ${o.direccion.referencias}` : ''}`)}>Copiar dirección</button></div>
              <p className="small">{o.entrega_lugar}{o.direccion?.referencias && <><br /><span className="muted">Referencias: {o.direccion.referencias}</span></>}</p>
              <p className="hint">El cliente paga la guía aparte. Cotízala, mándale el costo por WhatsApp y captura aquí el número de guía al enviarlo.</p>
            </>) : (<>
              <div className="box-head"><I.Pin size={18} /><b>Entrega {fmtDay(o.dia)} · {o.horario}</b></div>
              <p className="small"><b>{o.entrega_nombre || 'Metro Iztacalco'}</b>{o.entrega_tipo === 'lugar' && <> · {o.entrega_lugar}</>}{Number(o.envio) > 0 && <span className="muted"> · envío {money(o.envio)}</span>}</p>
            </>)}
            {o.nota && <p className="note">Nota del cliente: “{o.nota}”</p>}
          </section>
          <div className="summary">
            {o.items.map((i, k) => (
              <button key={k} type="button" className="sum-item linkable" title="Abrir y editar este artículo" onClick={() => { onClose(); go(`productos/${i.id}`); }}>
                <Img src={i.imagen} alt="" className="thumb xs" />
                <div className="grow"><span>{i.qty} × {i.nombre}</span><small className="muted"><ConditionBadge c={i.condicion} /> {i.talla && `Talla ${i.talla}`} · <span className="link inline">Editar artículo</span></small></div>
                <span>{money(i.precio * i.qty)}</span></button>
            ))}
            {(Number(o.envio) > 0 || paq) && (<>
              <div className="sum-row sub"><span>Subtotal</span><span>{money(o.subtotal ?? o.total)}</span></div>
              <div className="sum-row"><span>Entrega · {o.entrega_nombre}</span><span>{paq ? 'Guía a cargo del cliente' : money(o.envio)}</span></div>
            </>)}
            <div className="sum-row total"><span>Total · {o.anticipo ? 'Apartado 50%' : o.pago === 'transferencia' ? 'SPEI' : o.pago === 'tarjeta' ? 'Tarjeta' : 'Efectivo'}</span><span>{money(o.total)}</span></div>
            {o.anticipo && (<>
              <div className="sum-row"><span>Anticipo SPEI{['pago_pendiente', 'por_confirmar'].includes(o.estado) ? ' · por verificar' : o.estado === 'cancelado' ? '' : ' · recibido'}</span><span>{money(o.anticipo)}</span></div>
              <div className="sum-row apartado-hoy"><span>Cobrar al entregar</span><span>{money(o.total - o.anticipo)}</span></div>
            </>)}
          </div>
        </div>
        <div>
          {o.diseno && (
            <section className="box pz-adm">
              <div className="box-head"><I.Camera size={18} /><b className="grow">Diseño del cliente</b>
                {imgs[o.diseno] && <a className="link small" href={imgs[o.diseno]} target="_blank" rel="noopener noreferrer" download>Descargar</a>}</div>
              {imgs[o.diseno] ? <a href={imgs[o.diseno]} target="_blank" rel="noopener noreferrer"><img src={imgs[o.diseno]} alt="Diseño del cliente" /></a> : <p className="muted small">Cargando…</p>}
              <p className="small">{o.items.map((i) => `${i.qty} × ${i.nombre}${i.talla ? ` · Talla ${i.talla}` : ''}`).join(', ')}
                {o.items[0]?.color && <> · Color <span className="pz-color" style={{ background: o.items[0].color }} aria-label={o.items[0].color} /></>}</p>
              {o.nota && <p className="small"><b>Indicaciones:</b> {o.nota}</p>}
              {o.comprobante ? (<>
                <div className="box-head"><I.Receipt size={18} /><b>Comprobante del anticipo ({money(o.anticipo)})</b></div>
                {imgs[o.comprobante] ? <a href={imgs[o.comprobante]} target="_blank" rel="noopener noreferrer"><img src={imgs[o.comprobante]} alt="Comprobante" /></a> : <p className="muted small">Cargando…</p>}
                <p className="warn-box"><I.Shield size={16} /> La foto <b>no es prueba</b>: antes de aprobar, confirma en <b>tu app del banco</b> que llegó {money(o.anticipo)}. Al aprobar se borra la foto.</p>
              </>) : o.estado !== 'por_confirmar' && <p className="muted small">Anticipo aprobado (la foto del comprobante ya se borró).</p>}
            </section>
          )}
          {o.estado === 'pago_pendiente' && (
            <p className="warn-box"><I.Shield size={16} /> Marca el pago sólo cuando veas en <b>tu app del banco</b> un depósito de <b>{money(o.total)}</b> con concepto <b>{o.folio}</b>. Una captura de pantalla no es prueba.
              {o.vence && <><br />Apartado vence: {fmtDateTime(o.vence)}</>}</p>
          )}
          {!cerrado && paq && (
            <section className="box">
              <div className="box-head"><I.Box size={18} /><b>Enviar por paquetería</b></div>
              <Field label="Número de guía (paquetería y número)" hint="El cliente lo verá en su pedido para rastrear su paquete.">
                <input className="input mono" maxLength={120} placeholder="Ej. Estafeta 1234567890" value={guia} onChange={(e) => setGuia(e.target.value)} />
              </Field>
              <button className="btn full" disabled={busy || o.estado === 'pago_pendiente' || cleanText(guia, 120).length < 4}
                onClick={() => update({ guia: cleanText(guia, 120), estado: o.estado === 'pagado' ? 'listo' : o.estado }, 'Guía guardada: pedido enviado')}><I.Box size={18} /> Guardar guía y marcar enviado</button>
              {o.estado === 'pago_pendiente' && <p className="hint">Primero verifica el pago del pedido.</p>}
              {o.estado === 'listo' && <button className="btn ghost full" disabled={busy} onClick={() => update({ estado: 'entregado' }, 'Pedido entregado')}><I.Check size={18} /> El paquete ya fue entregado</button>}
            </section>
          )}
          {!cerrado && !paq && (
            <section className="box">
              <div className="box-head"><I.Lock size={18} /><b>{o.entrega_lugar ? `Entregar en ${o.entrega_lugar}` : 'Entregar en el metro'}</b></div>
              <p className="small muted">Pide al cliente su código de 4 dígitos.{o.pago === 'efectivo' && ' Cobra en efectivo antes de entregar.'}{o.pago === 'tarjeta' && o.entrega_id !== 'tianguis' && ' Cobra con tu terminal Clip (sin cargo extra) antes de entregar.'}{o.anticipo && <b> Cobra {money(o.total - o.anticipo)} (resto del apartado) antes de entregar.</b>}</p>
              <input className="input center mono" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="0000" aria-label="Código de entrega" />
              {code.length === 4 && <p className={codeOk ? 'ok-text' : 'err'}>{codeOk ? '✓ Código correcto' : '✗ No coincide. No entregues.'}</p>}
              <button className="btn full" disabled={!codeOk || busy || (o.pago === 'transferencia' && o.estado === 'pago_pendiente')}
                onClick={() => update({ estado: 'entregado' }, 'Pedido entregado')}><I.Check size={18} /> Marcar entregado</button>
              {o.pago === 'transferencia' && o.estado === 'pago_pendiente' && <p className="hint">Primero verifica el pago.</p>}
            </section>
          )}
          {!cerrado && !paq && o.anticipo && o.entrega_id !== 'directa' && (
            <SeguimientoApartado venta={{ id: o.id, folio: o.folio, total: Number(o.total), anticipo: Number(o.anticipo) }} producto={{ nombre: o.items.map((i) => i.nombre).join(', ') }} />
          )}
          <div className="status-actions">
            {acciones.map((a) => <button key={a.label} className="btn sm" disabled={busy} onClick={a.run}>{a.label}</button>)}
            {!cerrado && <button className="btn ghost sm danger" disabled={busy} onClick={() => setConfirm('cancelado')}>Cancelar pedido</button>}
          </div>
          <label className="lbl">Nota interna (sólo tú la ves)</label>
          <textarea className="input" rows={2} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} />
          <button className="btn ghost sm" disabled={busy || nota === o.nota_admin} onClick={() => update({ nota_admin: cleanText(nota, 300) }, 'Nota guardada')}>Guardar nota</button>
          <label className="lbl">Historial</label>
          <ol className="history">
            {o.historial.map((h, i) => <li key={i}><StatusPill s={h.estado} /> <small className="muted">{fmtDateTime(h.fecha)}</small></li>)}
          </ol>
        </div>
      </div>
      {confirm && (
        <div className="confirm-bar">
          <p>{confirm === 'pagado' ? (o.diseno ? `¿Ya viste en tu app del banco el anticipo de ${money(o.anticipo)}? El pedido queda aprobado y el cliente verá que está en proceso.` : `¿Confirmas que ya ves ${money(o.anticipo || o.total)}${o.anticipo ? ' (anticipo del 50%)' : ''} con concepto ${o.folio} en tu banco?`) : '¿Cancelar este pedido? Se devuelve el stock y no se puede reactivar.'}</p>
          <div className="row2"><button className="btn ghost" onClick={() => setConfirm(null)}>No</button>
            <button className="btn" disabled={busy} onClick={() => update({ estado: confirm }, confirm === 'pagado' ? 'Pago verificado' : 'Pedido cancelado')}>Sí, confirmar</button></div>
        </div>
      )}
    </Sheet>
  );
}

export { ESTADOS };
