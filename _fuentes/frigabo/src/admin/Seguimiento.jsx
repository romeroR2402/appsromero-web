import { useCallback, useEffect, useState } from 'react';
import { errMsg, fmtDateTime, money } from '../lib/db.js';
import { ETAPAS, citaTexto, enlaceSeguimiento, etapaDe } from '../lib/seguimiento.js';
import { Chips, Field } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { sb, useAdmin } from './data.jsx';

// Horas cada media hora, de las 12:00 am a las 11:30 pm
const HORAS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2), m = i % 2 ? '30' : '00';
  return `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`;
});
const vacio = { etapa: 'apartado', fecha: '', hora: '', lugar: '', aviso: '', retraso: false, telefono: '' };
const deFila = (s) => ({ etapa: s.etapa, fecha: s.fecha || '', hora: s.hora, lugar: s.lugar, aviso: s.aviso, retraso: s.retraso, telefono: s.telefono });

/** Apartado: día, hora y lugar de entrega + enlace de rastreo para el cliente y aviso por WhatsApp */
export function SeguimientoApartado({ venta, producto }) {
  const { notify, ajustes } = useAdmin();
  const [fila, setFila] = useState(undefined); // undefined = cargando, null = sin rastreo
  const [f, setF] = useState(vacio);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const cargar = useCallback(async () => {
    const { data, error } = await sb.from('fg_seguimientos').select('*').eq('pedido_id', venta.id).maybeSingle();
    if (error) return setErr(errMsg(error));
    setFila(data); if (data) setF(deFila(data));
  }, [venta.id]);
  useEffect(() => { cargar(); }, [cargar]);

  const crear = async () => {
    setBusy(true); setErr('');
    const { error } = await sb.rpc('fg_seguimiento_crear', { p_folio: venta.folio });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    notify('Rastreo creado: pon el día y lugar de entrega'); cargar();
  };
  const tel = f.telefono.replace(/\D/g, '');
  const guardar = async () => {
    if (tel && tel.length !== 10) return setErr('El WhatsApp del cliente debe tener 10 dígitos');
    if (f.retraso && !f.aviso.trim()) return setErr('Escribe al cliente qué pasó y cuándo se lo entregas');
    setBusy(true); setErr('');
    const { data, error } = await sb.rpc('fg_seguimiento_guardar', {
      p_folio: venta.folio, p_etapa: f.etapa, p_fecha: f.fecha || null, p_hora: f.hora, p_lugar: f.lugar,
      p_aviso: f.aviso, p_retraso: f.retraso, p_telefono: tel,
    });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    setFila((x) => ({ ...x, ...data })); setF(deFila(data));
    notify('Entrega actualizada: ahora avísale por WhatsApp');
  };

  if (fila === undefined) return null;
  if (fila === null) {
    return (
      <section className="seg-adm" aria-label="Rastreo de entrega">
        <h3><I.Box size={18} /> Entrega del apartado</h3>
        <p className="muted">Crea un enlace para que tu cliente vea el día, la hora y el lugar de entrega, y si su artículo ya está listo. Si algo cambia, lo actualizas y le avisas por WhatsApp.</p>
        <button className="btn" disabled={busy} onClick={crear}><I.Plus size={18} /> Crear rastreo de entrega</button>
        {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
      </section>
    );
  }

  const cambios = JSON.stringify(f) !== JSON.stringify(deFila(fila));
  const link = enlaceSeguimiento(fila.token);
  const resta = venta.total - (venta.anticipo || 0);
  const cita = citaTexto(fila);
  const prod = producto?.nombre || 'tu artículo';
  const msg = fila.retraso
    ? `Hola 👋 Te escribo de Fri & Gabo por tu apartado ${venta.folio} (${prod}). ⚠️ ${fila.aviso}${cita ? `\n\n📍 Nueva entrega: ${cita}` : ''}\n\nPerdón por el cambio. Aquí puedes ver tu entrega en todo momento: ${link}`
    : `Hola 👋 Te escribo de Fri & Gabo por tu apartado ${venta.folio} (${prod}).\n\n📦 Estado: ${etapaDe(fila.etapa).label}${cita ? `\n📍 Entrega: ${cita}` : ''}${fila.aviso ? `\n💬 ${fila.aviso}` : ''}${resta > 0 ? `\n💵 Restan ${money(resta)} al recibir` : ''}\n\nSigue tu entrega aquí: ${link}`;
  const wa = `https://wa.me/${fila.telefono ? '52' + fila.telefono : ''}?text=${encodeURIComponent(msg)}`;
  const sugerencias = [...new Set([ajustes?.punto, 'Metro Chabacano'].filter(Boolean))];
  const copiar = async () => { try { await navigator.clipboard.writeText(link); notify('Enlace copiado'); } catch { notify('No se pudo copiar'); } };

  return (
    <section className={`seg-adm ${f.retraso ? 'retraso' : ''}`} aria-label="Rastreo de entrega">
      <h3><I.Box size={18} /> Entrega del apartado</h3>
      <label className="lbl">¿Cómo va?</label>
      <Chips wrap label="Etapa" value={f.etapa} onChange={set('etapa')} options={ETAPAS.filter((e) => e.value !== 'entregado')} />
      <div className="seg-adm-cita">
        <Field label="Día de entrega"><input className="input" type="date" value={f.fecha} onChange={(e) => set('fecha')(e.target.value)} /></Field>
        <Field label="Hora">
          <select className="input" value={f.hora} onChange={(e) => set('hora')(e.target.value)}>
            <option value="">Elige la hora</option>
            {f.hora && !HORAS.includes(f.hora) && <option value={f.hora}>{f.hora}</option>}
            {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Lugar de entrega">
        <input className="input" maxLength={120} value={f.lugar} placeholder="Ej. Metro Iztacalco, salida al mercado" onChange={(e) => set('lugar')(e.target.value)} />
      </Field>
      {sugerencias.length > 0 && <div className="seg-sug">{sugerencias.map((s) => <button type="button" key={s} className="chip" onClick={() => set('lugar')(s)}>{s}</button>)}</div>}
      <label className="check seg-retraso"><input type="checkbox" checked={f.retraso} onChange={(e) => set('retraso')(e.target.checked)} /><span><b>Hay un retraso o problema</b> · el cliente lo verá resaltado</span></label>
      <Field label={f.retraso ? 'Explícale qué pasó y cuándo se lo entregas' : 'Mensaje para el cliente (opcional)'}>
        <textarea className="input" rows={2} maxLength={300} value={f.aviso}
          placeholder={f.retraso ? 'Ej. Tuve un contratiempo, te lo entrego mañana a la misma hora' : 'Ej. Te espero junto a los torniquetes'} onChange={(e) => set('aviso')(e.target.value)} />
      </Field>
      <Field label="WhatsApp del cliente (10 dígitos, opcional)" hint="Para que el aviso se abra directo en su chat">
        <input className="input" inputMode="tel" maxLength={14} value={f.telefono} placeholder="55 1234 5678" onChange={(e) => set('telefono')(e.target.value.replace(/[^\d ]/g, ''))} />
      </Field>
      {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
      <button className="btn block" disabled={busy || !cambios} onClick={guardar}>{busy ? 'Guardando…' : cambios ? 'Guardar cambios' : 'Sin cambios por guardar'}</button>
      <div className="seg-enviar">
        {cambios
          ? <p className="muted">Guarda los cambios para poder avisarle.</p>
          : <a className="btn wa block" href={wa} target="_blank" rel="noopener noreferrer"><I.Chat size={18} /> Avisar al cliente por WhatsApp</a>}
        <div className="seg-link"><code>{link}</code><button className="btn ghost sm" onClick={copiar}><I.Copy size={16} /> Copiar</button></div>
        <small className="muted">Última actualización: {fmtDateTime(fila.actualizado)} · el cliente ve el estado, el día, la hora, el lugar y lo que resta por pagar; no ve sus datos ni tus notas.</small>
      </div>
    </section>
  );
}
