import { useMemo, useState } from 'react';
import { CASO_ESTADOS, CASO_TIPOS, SOLICITUD_ESTADOS, SOLICITUD_TIPOS, errMsg, fmtDateTime, money } from '../lib/db.js';
import { cleanText, formatClabe, isValidClabe, isValidEmail, onlyDigits } from '../security.js';
import { CasoPill, Chips, Field, Sheet } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { sb, useAdmin, VENTA } from './data.jsx';
import { TEMAS, temaActivo } from '../lib/temas.js';

export function Clientes() {
  const { perfiles, orders } = useAdmin();
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const by = {};
    orders.forEach((o) => {
      const r = (by[o.cliente_id] = by[o.cliente_id] || { id: o.cliente_id, nombre: o.nombre, telefono: o.telefono, correo: o.correo, pedidos: 0, gastado: 0, ultimo: o.creado });
      r.pedidos += 1; if (VENTA.includes(o.estado)) r.gastado += Number(o.total);
      if (o.creado > r.ultimo) r.ultimo = o.creado;
    });
    perfiles.forEach((p) => { by[p.id] = { pedidos: 0, gastado: 0, ...by[p.id], id: p.id, nombre: p.nombre || by[p.id]?.nombre || '—', telefono: p.telefono || by[p.id]?.telefono, alta: p.creado, promos: p.acepta_promociones }; });
    const t = q.trim().toLowerCase();
    return Object.values(by).filter((r) => !t || `${r.nombre} ${r.telefono} ${r.correo}`.toLowerCase().includes(t)).sort((a, b) => b.gastado - a.gastado);
  }, [perfiles, orders, q]);
  const recurrentes = rows.filter((r) => r.pedidos > 1).length;
  return (
    <>
      <div className="kpis compact">
        <div className="kpi"><small>Clientes</small><b>{rows.length}</b></div>
        <div className="kpi"><small>Compran más de una vez</small><b>{recurrentes}</b></div>
      </div>
      <div className="toolbar"><label className="search-input"><I.Search size={18} /><input type="search" placeholder="Nombre, teléfono o correo" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar clientes" /></label></div>
      {!rows.length ? <p className="muted pad">Aún no hay clientes registrados.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Cliente</th><th>WhatsApp</th><th className="num">Pedidos</th><th className="num">Gastado</th><th>Último pedido</th><th>Promociones</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}>
              <td><b>{r.nombre}</b><small className="muted">{r.correo || ''}</small></td>
              <td>{r.telefono ? <a className="link" href={`https://wa.me/52${r.telefono}`} target="_blank" rel="noopener noreferrer">{r.telefono}</a> : <span className="muted">—</span>}</td>
              <td className="num">{r.pedidos}</td>
              <td className="num"><b>{money(r.gastado)}</b></td>
              <td>{r.ultimo ? fmtDateTime(r.ultimo) : <span className="muted">Sin pedidos</span>}</td>
              <td>{r.promos ? <span className="status ok">Acepta</span> : <span className="muted small">No</span>}</td>
            </tr>))}</tbody>
        </table></div>
      )}
    </>
  );
}

export function Casos() {
  const { casos, refresh, notify } = useAdmin();
  const [filtro, setFiltro] = useState('abiertos');
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ estado: 'en_revision', respuesta: '' });
  const [busy, setBusy] = useState(false);
  const list = casos.filter((c) => filtro === 'todos' || (filtro === 'abiertos' ? ['abierto', 'en_revision'].includes(c.estado) : c.estado === filtro));
  const open = (c) => { setSel(c); setF({ estado: c.estado === 'abierto' ? 'en_revision' : c.estado, respuesta: c.respuesta }); };
  const save = async () => {
    setBusy(true);
    const { error } = await sb.from('fg_casos').update({ estado: f.estado, respuesta: cleanText(f.respuesta, 1000), actualizado: new Date().toISOString() }).eq('id', sel.id);
    setBusy(false);
    if (error) return notify(errMsg(error));
    notify('Caso actualizado'); setSel(null); refresh();
  };
  return (
    <>
      <Chips label="Filtro" value={filtro} onChange={setFiltro} options={[{ value: 'abiertos', label: 'Pendientes' }, { value: 'resuelto', label: 'Resueltos' }, { value: 'rechazado', label: 'Rechazados' }, { value: 'todos', label: 'Todos' }]} />
      {!list.length ? <p className="muted pad">No hay casos aquí. 🎉</p> : (
        <ul className="case-list">{list.map((c) => (
          <li key={c.id}><button onClick={() => open(c)}>
            <div className="grow"><b>{CASO_TIPOS[c.tipo]}</b><small className="muted">{c.fg_pedidos?.folio} · {c.fg_pedidos?.nombre} · {fmtDateTime(c.creado)}</small><p className="small">“{c.mensaje}”</p></div>
            <CasoPill s={c.estado} />
          </button></li>))}
        </ul>
      )}
      <Sheet open={!!sel} onClose={() => setSel(null)} title="Resolver caso">
        {sel && (<>
          <p><b>{CASO_TIPOS[sel.tipo]}</b> · pedido <b className="mono">{sel.fg_pedidos?.folio}</b><br /><small className="muted">{sel.fg_pedidos?.nombre} · WhatsApp {sel.fg_pedidos?.telefono} · Pide: {sel.solucion_deseada}</small></p>
          <p className="note">“{sel.mensaje}”</p>
          <label className="lbl">Estado</label>
          <Chips wrap label="Estado" value={f.estado} onChange={(v) => setF({ ...f, estado: v })} options={Object.entries(CASO_ESTADOS).map(([value, c]) => ({ value, label: c.label }))} />
          <Field label="Respuesta para el cliente" hint="El cliente la verá en su pedido.">
            <textarea className="input" rows={4} maxLength={1000} value={f.respuesta} onChange={(e) => setF({ ...f, respuesta: e.target.value })} placeholder="Ej. Te cambiamos la pieza el jueves en el mismo punto." />
          </Field>
          <div className="row2 sheet-actions"><button className="btn ghost" onClick={() => setSel(null)}>Cancelar</button><button className="btn" disabled={busy} onClick={save}>Guardar</button></div>
        </>)}
      </Sheet>
    </>
  );
}

// Plantillas de temporada: se guardan solas (sólo tema y fecha de fin), sin tocar el resto de ajustes.
function DisenoTienda() {
  const { ajustes, setAjustes, notify } = useAdmin();
  const [hasta, setHasta] = useState(ajustes.tema_hasta || '');
  const [busy, setBusy] = useState('');
  const activo = temaActivo(ajustes);
  const hoy = new Date().toLocaleDateString('en-CA');
  const guardar = async (tema, fin) => {
    if (fin && fin < hoy) return notify('La fecha para volver a Normal ya pasó.');
    setBusy(tema);
    const { data, error } = await sb.from('fg_ajustes').update({ tema, tema_hasta: tema === 'normal' ? null : (fin || null) }).eq('id', 1).select().single();
    setBusy('');
    if (error) return notify(errMsg(error));
    setAjustes(data); setHasta(data.tema_hasta || '');
    notify(tema === 'normal' ? 'La tienda volvió al diseño Normal' : `Diseño “${TEMAS.find((t) => t.id === tema)?.nombre}” activado`);
  };
  return (
    <section className="panel">
      <div className="panel-head"><h2>Diseño de la tienda</h2></div>
      <p className="hint">Elige una plantilla de temporada. Sólo cambia el fondo y los colores; tus productos y precios no se tocan. Se ve en la tienda al instante.</p>
      <div className="temas-grid">
        {TEMAS.map((t) => (
          <button key={t.id} type="button" className={`tema-card${activo === t.id ? ' on' : ''}`} aria-pressed={activo === t.id} disabled={!!busy} onClick={() => activo !== t.id && guardar(t.id, hasta)}>
            <span className="tema-muestra" style={{ background: t.colores[2] }}>{t.colores.slice(0, 2).map((c) => <i key={c} style={{ background: c }} />)}<em aria-hidden="true">{t.icono}</em></span>
            <b>{t.nombre}</b><small>{busy === t.id ? 'Guardando…' : activo === t.id ? 'Activo ahora' : t.descripcion}</small>
          </button>
        ))}
      </div>
      {activo !== 'normal' && (
        <div className="tema-fin">
          <Field label="Volver a Normal automáticamente el día (opcional)" hint={ajustes.tema_hasta ? `Se quita solo después del ${ajustes.tema_hasta.split('-').reverse().join('/')}` : 'Sin fecha: se queda hasta que elijas “Normal”.'}>
            <input className="input" type="date" min={hoy} value={hasta} onChange={(e) => setHasta(e.target.value)} />
          </Field>
          <div className="tema-fin-btns">
            <button className="btn ghost" disabled={!!busy || (hasta || '') === (ajustes.tema_hasta || '')} onClick={() => guardar(ajustes.tema, hasta)}>Guardar fecha</button>
            <button className="btn" disabled={!!busy} onClick={() => guardar('normal')}>Volver a Normal ahora</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function Ajustes() {
  const { ajustes, setAjustes, notify } = useAdmin();
  const [f, setF] = useState({ ...ajustes, horarios: ajustes.horarios.join('\n'), entregas: (ajustes.entregas || []).map((z) => ({ ...z, costo: z.costo == null ? '' : String(z.costo), sugerencias: (z.sugerencias || []).join('\n'), dias: z.dias || [], horas: (z.horarios || []).join('\n'), punto: z.punto || '', detalle: z.detalle || '' })) });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const clabeOk = isValidClabe(f.clabe);

  const save = async () => {
    setErr('');
    if (!clabeOk) return setErr('La CLABE no es válida (revisa los 18 dígitos).');
    if (cleanText(f.titular, 80).length < 5) return setErr('Escribe el titular tal como aparece en tu banco.');
    if (f.whatsapp && !/^\d{10}$/.test(f.whatsapp)) return setErr('WhatsApp de 10 dígitos.');
    const horarios = f.horarios.split('\n').map((h) => cleanText(h, 30)).filter(Boolean);
    if (!horarios.length) return setErr('Agrega al menos un horario.');
    if (f.privacidad_correo && !isValidEmail(f.privacidad_correo)) return setErr('Correo de privacidad inválido.');
    const usados = new Set();
    const entregas = f.entregas.map((z) => {
      const nombre = cleanText(z.nombre, 80);
      let id = z.id || nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'zona';
      while (usados.has(id)) id += '-2';
      usados.add(id);
      return { id, tipo: z.tipo, nombre, descripcion: cleanText(z.descripcion, 160), activo: z.activo !== false,
        costo: z.tipo === 'paqueteria' ? null : Math.round(Math.max(0, Number(z.costo) || 0) * 100) / 100,
        ...(z.tipo !== 'paqueteria' && z.dias?.length && [...new Set(z.dias)].sort().join() !== '1,2,3,4,5,6' ? { dias: [...new Set(z.dias)].filter((d) => d >= 0 && d <= 6).sort() } : {}),
        ...(z.tipo !== 'paqueteria' && z.horas?.trim() ? { horarios: z.horas.split('\n').map((h) => cleanText(h, 30)).filter(Boolean).slice(0, 12) } : {}),
        ...(z.tipo === 'punto' && cleanText(z.punto, 80) ? { punto: cleanText(z.punto, 80), detalle: cleanText(z.detalle, 160) } : {}),
        ...(z.tipo === 'lugar' ? { pregunta: cleanText(z.pregunta, 80) || '¿Dónde te lo entregamos?', sugerencias: z.sugerencias.split('\n').map((x) => cleanText(x, 60)).filter(Boolean).slice(0, 60) } : {}) };
    });
    if (entregas.some((z) => z.nombre.length < 3)) return setErr('Cada opción de entrega necesita un nombre.');
    if (entregas.some((z) => z.tipo !== 'paqueteria' && z.costo > 100000)) return setErr('Revisa el costo de las opciones de entrega.');
    if (!entregas.some((z) => z.activo)) return setErr('Deja al menos una opción de entrega activa.');
    const row = { nombre: cleanText(f.nombre, 60), titular: cleanText(f.titular, 80), banco: cleanText(f.banco, 40), clabe: f.clabe, whatsapp: f.whatsapp,
      punto: cleanText(f.punto, 80), punto_detalle: cleanText(f.punto_detalle, 160), horarios, horas_pago: Math.max(1, Math.min(72, parseInt(f.horas_pago, 10) || 24)),
      entregas,
      responsable_nombre: cleanText(f.responsable_nombre, 120), responsable_domicilio: cleanText(f.responsable_domicilio, 240), privacidad_correo: f.privacidad_correo.trim().toLowerCase(),
      actualizado: new Date().toISOString() };
    setBusy(true);
    const { data, error } = await sb.from('fg_ajustes').update(row).eq('id', 1).select().single();
    setBusy(false);
    if (error) return setErr(errMsg(error));
    setAjustes(data); notify('Ajustes guardados');
  };

  const checks = [
    { ok: isValidClabe(ajustes.clabe) && ajustes.clabe !== '002180700000000008', t: 'CLABE real configurada', f: 'Aún tienes la CLABE de ejemplo. Mientras sea inválida, la transferencia se oculta en la tienda.' },
    { ok: ajustes.titular !== 'NOMBRE DEL TITULAR', t: 'Titular configurado', f: 'Tus clientes comparan este nombre en su app del banco.' },
    { ok: /^\d{10}$/.test(ajustes.whatsapp), t: 'WhatsApp de ventas', f: 'Sin WhatsApp los clientes no pueden mandarte su comprobante.' },
    { ok: location.protocol === 'https:', t: 'Sitio con HTTPS', f: 'Publica sólo por HTTPS.' },
    { ok: !!ajustes.responsable_nombre && !!ajustes.privacidad_correo, t: 'Responsable de datos en el aviso de privacidad', f: 'Escribe tu nombre o razón social y un correo de contacto en “Privacidad” (abajo). Aparecen en el aviso de privacidad.' },
  ];

  return (
    <div className="settings">
      <DisenoTienda />
      <section className="panel">
        <div className="panel-head"><h2>Checklist de seguridad</h2></div>
        <ul className="checks">{checks.map((c) => (
          <li key={c.t} className={c.ok ? 'ok' : 'bad'}><span className="ck">{c.ok ? <I.Check size={16} /> : '!'}</span><div><b>{c.t}</b>{!c.ok && <small>{c.f}</small>}</div></li>
        ))}</ul>
      </section>
      <section className="panel">
        <div className="panel-head"><h2>Datos para recibir transferencias</h2></div>
        <p className="hint"><I.Shield size={14} /> Sólo CLABE, titular y banco. Nunca guardes aquí número de tarjeta, NIP ni contraseñas.</p>
        <Field label="CLABE (18 dígitos)" error={f.clabe.length === 18 && !clabeOk ? 'Dígito verificador incorrecto.' : ''} hint={clabeOk ? `✓ Válida · ${formatClabe(f.clabe)}` : ''}>
          <input className="input mono" inputMode="numeric" maxLength={18} value={f.clabe} onChange={(e) => setF({ ...f, clabe: onlyDigits(e.target.value, 18) })} />
        </Field>
        <div className="row2">
          <Field label="Titular"><input className="input" maxLength={80} value={f.titular} onChange={set('titular')} /></Field>
          <Field label="Banco"><input className="input" maxLength={40} value={f.banco} onChange={set('banco')} /></Field>
        </div>
        <div className="row2">
          <Field label="WhatsApp de ventas"><input className="input" inputMode="numeric" maxLength={10} value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: onlyDigits(e.target.value) })} /></Field>
          <Field label="Horas para pagar (apartado)"><input className="input" inputMode="numeric" maxLength={2} value={f.horas_pago} onChange={(e) => setF({ ...f, horas_pago: onlyDigits(e.target.value, 2) })} /></Field>
        </div>
      </section>
      <EntregasEditor value={f.entregas} onChange={(entregas) => setF({ ...f, entregas })} />
      <section className="panel">
        <div className="panel-head"><h2>Punto principal y horarios</h2></div>
        <Field label="Punto de entrega"><input className="input" maxLength={80} value={f.punto} onChange={set('punto')} /></Field>
        <Field label="Indicaciones"><input className="input" maxLength={160} value={f.punto_detalle} onChange={set('punto_detalle')} /></Field>
        <Field label="Horarios (uno por línea)"><textarea className="input" rows={4} value={f.horarios} onChange={set('horarios')} /></Field>
      </section>
      <section className="panel">
        <div className="panel-head"><h2>Privacidad (aviso de privacidad)</h2><a className="link small" href="./#/privacidad" target="_blank" rel="noopener">Ver aviso</a></div>
        <p className="hint">Estos datos identifican al responsable de los datos personales y aparecen en el aviso de privacidad de la tienda.</p>
        <Field label="Nombre o razón social del responsable"><input className="input" maxLength={120} value={f.responsable_nombre || ''} onChange={set('responsable_nombre')} placeholder="Ej. Tu nombre completo" /></Field>
        <Field label="Domicilio para oír y recibir notificaciones" hint="Puede ser un domicilio fiscal o de contacto; recomendado por la ley."><input className="input" maxLength={240} value={f.responsable_domicilio || ''} onChange={set('responsable_domicilio')} /></Field>
        <Field label="Correo para temas de privacidad"><input className="input" type="email" maxLength={120} value={f.privacidad_correo || ''} onChange={set('privacidad_correo')} /></Field>
      </section>
      {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
      <button className="btn" disabled={busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar ajustes'}</button>
    </div>
  );
}

const diasDesde = (d) => Math.floor((Date.now() - new Date(d)) / 86400000);

export function Privacidad() {
  const { solicitudes, perfiles, orders, refresh, notify } = useAdmin();
  const [filtro, setFiltro] = useState('pendientes');
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ estado: 'en_proceso', respuesta: '' });
  const [busy, setBusy] = useState(false);
  const [confirmBorrar, setConfirmBorrar] = useState(false);
  const quien = (id) => {
    const p = perfiles.find((x) => x.id === id); const o = orders.find((x) => x.cliente_id === id);
    return { nombre: p?.nombre || o?.nombre || 'Cliente', telefono: p?.telefono || o?.telefono || '', correo: o?.correo || '' };
  };
  const list = solicitudes.filter((s) => filtro === 'todas' || (filtro === 'pendientes' ? ['recibida', 'en_proceso'].includes(s.estado) : s.estado === filtro));
  const open = (s) => { setSel(s); setConfirmBorrar(false); setF({ estado: s.estado === 'recibida' ? 'en_proceso' : s.estado, respuesta: s.respuesta }); };
  const save = async () => {
    setBusy(true);
    const { error } = await sb.from('fg_solicitudes_datos').update({ estado: f.estado, respuesta: cleanText(f.respuesta, 1500), actualizado: new Date().toISOString() }).eq('id', sel.id);
    setBusy(false);
    if (error) return notify(errMsg(error));
    notify('Solicitud actualizada'); setSel(null); refresh();
  };
  const borrar = async () => {
    setBusy(true);
    const { error } = await sb.rpc('fg_anonimizar_cliente', { p_cliente: sel.cliente_id });
    if (error) { setBusy(false); setConfirmBorrar(false); return notify(errMsg(error)); }
    const resp = 'Eliminamos tu perfil y quitamos tu nombre, teléfono y correo de tus pedidos. Conservamos sólo montos y productos de tus compras por obligaciones fiscales.';
    await sb.from('fg_solicitudes_datos').update({ estado: 'atendida', respuesta: resp, actualizado: new Date().toISOString() }).eq('id', sel.id);
    setBusy(false); notify('Datos del cliente eliminados'); setSel(null); refresh();
  };
  const c = sel && quien(sel.cliente_id);
  return (
    <>
      <p className="note">Aquí llegan las solicitudes de tus clientes para ver, corregir, borrar sus datos u oponerse a su uso (derechos ARCO). Atiéndelas pronto y siempre deja una respuesta: el cliente la ve en su cuenta y queda registrada con fecha.</p>
      <Chips label="Filtro" value={filtro} onChange={setFiltro} options={[{ value: 'pendientes', label: 'Pendientes' }, { value: 'atendida', label: 'Atendidas' }, { value: 'rechazada', label: 'Rechazadas' }, { value: 'todas', label: 'Todas' }]} />
      {!list.length ? <p className="muted pad">No hay solicitudes aquí.</p> : (
        <ul className="case-list">{list.map((s) => {
          const q = quien(s.cliente_id); const d = diasDesde(s.creado); const pend = ['recibida', 'en_proceso'].includes(s.estado);
          return (
            <li key={s.id}><button onClick={() => open(s)}>
              <div className="grow"><b>{SOLICITUD_TIPOS[s.tipo].label}</b><small className="muted">{q.nombre} · {fmtDateTime(s.creado)}{pend && <> · <span className={d >= 10 ? 'err' : ''}>hace {d} día(s)</span></>}</small>{s.detalle && <p className="small">“{s.detalle}”</p>}</div>
              <span className={`status ${SOLICITUD_ESTADOS[s.estado].tone}`}>{SOLICITUD_ESTADOS[s.estado].label}</span>
            </button></li>
          );
        })}</ul>
      )}
      <Sheet open={!!sel} onClose={() => setSel(null)} title={sel ? `Solicitud de ${SOLICITUD_TIPOS[sel.tipo].label.toLowerCase()}` : ''}>
        {sel && (<>
          <p><b>{c.nombre}</b><br /><small className="muted">{c.correo}{c.telefono && c.telefono !== '0000000000' ? ` · WhatsApp ${c.telefono}` : ''} · recibida {fmtDateTime(sel.creado)}</small></p>
          {sel.detalle && <p className="note">“{sel.detalle}”</p>}
          <p className="hint">{{
            acceso: 'Responde qué datos tienes (nombre, correo, WhatsApp, pedidos, casos) y para qué los usas. El cliente también puede descargarlos él mismo desde su cuenta.',
            rectificacion: 'Corrige el dato y avísale. El cliente puede editar su nombre y WhatsApp desde su cuenta.',
            cancelacion: 'Si no tiene pedidos en curso, usa “Borrar datos del cliente”. Se borra su perfil y se anonimizan sus pedidos; se conservan montos por obligaciones fiscales.',
            oposicion: 'Deja de usar sus datos para el fin indicado (por ejemplo, no enviarle promociones) y confírmaselo.',
            revocacion: 'Deja de usar sus datos para las finalidades voluntarias. Si revoca lo necesario para vender, explica que ya no podrá comprar y ofrécele borrar sus datos.',
          }[sel.tipo]}</p>
          <label className="lbl">Estado</label>
          <Chips wrap label="Estado" value={f.estado} onChange={(v) => setF({ ...f, estado: v })} options={Object.entries(SOLICITUD_ESTADOS).map(([value, x]) => ({ value, label: x.label }))} />
          <Field label="Respuesta para el cliente"><textarea className="input" rows={4} maxLength={1500} value={f.respuesta} onChange={(e) => setF({ ...f, respuesta: e.target.value })} /></Field>
          {sel.tipo === 'cancelacion' && ['recibida', 'en_proceso'].includes(sel.estado) && (
            confirmBorrar ? (
              <div className="confirm-bar"><p>¿Borrar el perfil de {c.nombre} y quitar sus datos de todos sus pedidos? No se puede deshacer.</p>
                <div className="row2"><button className="btn ghost" onClick={() => setConfirmBorrar(false)}>No</button><button className="btn" disabled={busy} onClick={borrar}>Sí, borrar</button></div></div>
            ) : <button className="btn ghost full danger" onClick={() => setConfirmBorrar(true)}><I.Trash size={18} /> Borrar datos del cliente</button>
          )}
          <div className="row2 sheet-actions"><button className="btn ghost" onClick={() => setSel(null)}>Cancelar</button><button className="btn" disabled={busy} onClick={save}>Guardar</button></div>
        </>)}
      </Sheet>
    </>
  );
}

const DIAS_SEMANA = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']];

const TIPOS_ENTREGA = [
  { value: 'punto', label: 'Punto fijo' },
  { value: 'lugar', label: 'El cliente elige el lugar' },
  { value: 'paqueteria', label: 'Paquetería (guía a cargo del cliente)' },
];

function EntregasEditor({ value, onChange }) {
  const upd = (i, k, v) => onChange(value.map((z, j) => (j === i ? { ...z, [k]: v } : z)));
  const mover = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  const quitar = (i) => onChange(value.filter((_, j) => j !== i));
  const agregar = () => onChange([...value, { id: '', tipo: 'lugar', nombre: '', descripcion: '', costo: '0', activo: true, pregunta: '¿Dónde te lo entregamos?', sugerencias: '' }]);
  return (
    <section className="panel">
      <div className="panel-head"><h2>Opciones de entrega</h2><button className="btn ghost sm" onClick={agregar}>+ Agregar opción</button></div>
      <p className="hint">Así aparecen para tus clientes al pagar, en este orden. El costo se suma al total y lo calcula el servidor. Con paquetería el cliente paga la guía aparte.</p>
      <div className="zonas-edit">
        {value.map((z, i) => (
          <div key={i} className={`zona-edit ${z.activo === false ? 'off' : ''}`}>
            <div className="ze-head">
              <b>{z.nombre || 'Nueva opción'}</b>
              <div className="ze-tools">
                <button className="icon-btn sm" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>↑</button>
                <button className="icon-btn sm" aria-label="Bajar" disabled={i === value.length - 1} onClick={() => mover(i, 1)}>↓</button>
                <button className="icon-btn sm" aria-label="Quitar opción" onClick={() => quitar(i)}><I.Trash size={16} /></button>
              </div>
            </div>
            <div className="row2">
              <Field label="Nombre"><input className="input" maxLength={80} value={z.nombre} onChange={(e) => upd(i, 'nombre', e.target.value)} placeholder="Ej. Otra estación de la Línea 8" /></Field>
              <Field label={z.tipo === 'paqueteria' ? 'Costo' : 'Costo de entrega ($)'}>
                {z.tipo === 'paqueteria'
                  ? <input className="input" disabled value="Lo paga el cliente" />
                  : <input className="input" inputMode="decimal" value={z.costo} onChange={(e) => upd(i, 'costo', e.target.value.replace(/[^\d.]/g, '').slice(0, 8))} placeholder="0 = gratis" />}
              </Field>
            </div>
            <label className="lbl">Tipo</label>
            <Chips wrap label="Tipo" value={z.tipo} onChange={(v) => upd(i, 'tipo', v)} options={TIPOS_ENTREGA} />
            <Field label="Descripción para el cliente"><input className="input" maxLength={160} value={z.descripcion} onChange={(e) => upd(i, 'descripcion', e.target.value)} /></Field>
            {z.tipo !== 'paqueteria' && (<>
              <label className="lbl">Días de entrega</label>
              <div className="chips wrap" role="group" aria-label="Días de entrega">
                {DIAS_SEMANA.map(([d, t]) => {
                  const on = z.dias?.length ? z.dias.includes(d) : d !== 0;
                  return <button key={d} type="button" aria-pressed={on} className={`chip ${on ? 'on' : ''}`}
                    onClick={() => { const base = z.dias?.length ? z.dias : [1, 2, 3, 4, 5, 6]; const n = on ? base.filter((x) => x !== d) : [...base, d]; if (n.length) upd(i, 'dias', n); }}>{t}</button>;
                })}
              </div>
              <Field label="Horarios propios (uno por línea, opcional)" hint="Vacío = usa los horarios generales de abajo.">
                <textarea className="input" rows={3} value={z.horas || ''} onChange={(e) => upd(i, 'horas', e.target.value)} placeholder={'Ej.\n11:00 – 12:00\n12:00 – 13:00'} />
              </Field>
            </>)}
            {z.tipo === 'punto' && i > 0 && (
              <div className="row2">
                <Field label="Punto de entrega"><input className="input" maxLength={80} value={z.punto || ''} onChange={(e) => upd(i, 'punto', e.target.value)} placeholder="Ej. Metro Chabacano (Línea 9)" /></Field>
                <Field label="Detalle del punto"><input className="input" maxLength={160} value={z.detalle || ''} onChange={(e) => upd(i, 'detalle', e.target.value)} placeholder="Ej. Junto a los torniquetes" /></Field>
              </div>
            )}
            {z.tipo === 'lugar' && (
              <div className="row2">
                <Field label="Pregunta al cliente"><input className="input" maxLength={80} value={z.pregunta || ''} onChange={(e) => upd(i, 'pregunta', e.target.value)} /></Field>
                <Field label="Sugerencias (una por línea, opcional)"><textarea className="input" rows={3} value={z.sugerencias || ''} onChange={(e) => upd(i, 'sugerencias', e.target.value)} placeholder={'Ej.\nChabacano\nSanta Anita'} /></Field>
              </div>
            )}
            <label className="check"><input type="checkbox" checked={z.activo !== false} onChange={(e) => upd(i, 'activo', e.target.checked)} /><span>Disponible para los clientes</span></label>
          </div>
        ))}
      </div>
    </section>
  );
}
