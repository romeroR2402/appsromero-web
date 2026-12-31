import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, CONDITIONS, errMsg, fmtDateTime, fmtDay, money, seQuitaEl } from '../lib/db.js';
import { cleanText, prepareImage, readJSON, writeJSON } from '../security.js';
import { Chips, ConditionBadge, Field, Img, Sheet, SearchBox } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { sb, subirMiniatura, useAdmin } from './data.jsx';
import { EtiquetasSheet, QrDetalle } from './Etiquetas.jsx';
import { EditorFoto } from './EditorFoto.jsx';
import { OpinionesAdmin } from './Opiniones.jsx';
import { SeguimientoApartado } from './Seguimiento.jsx';

const EMPTY = { nombre: '', categoria: CATEGORIES[0], condicion: 'nuevo', precio: '', precio_antes: '', costo: '', stock: '1', descripcion: '', imagenes: [], colores: [], tallas: '', activo: true };

export function Productos({ param, go }) {
  const { products, orders, refresh, notify } = useAdmin();
  const guardado = (() => { try { return JSON.parse(sessionStorage.getItem('fg-adm-filtros')) || {}; } catch { return {}; } })();
  const [q, setQ] = useState(guardado.q || '');
  const [cond, setCond] = useState(guardado.cond || 'all'); // estado rápido: all | disponibles | apartados | agotados | ocultos | bajo
  const [fil, setFil] = useState({ condicion: '', categoria: '', min: '', max: '', orden: 'recientes', ...guardado.fil });
  const [verFiltros, setVerFiltros] = useState(false);
  // Barra de búsqueda fija: sombra cuando ya se despegó de su lugar al hacer scroll
  const stickyRef = useRef(null);
  const [pegado, setPegado] = useState(false);
  useEffect(() => {
    const el = stickyRef.current; if (!el) return;
    const io = new IntersectionObserver(([en]) => setPegado(!en.isIntersecting), { rootMargin: `-${(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--m-top-h')) || 0) + 1}px 0px 0px 0px` });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => { sessionStorage.setItem('fg-adm-filtros', JSON.stringify({ q, cond, fil })); }, [q, cond, fil]);
  const setF = (k) => (v) => setFil((x) => ({ ...x, [k]: v }));
  const nFiltros = [fil.condicion, fil.categoria, fil.min, fil.max].filter(Boolean).length + (fil.orden !== 'recientes' ? 1 : 0);
  const limpiar = () => { setQ(''); setCond('all'); setFil({ condicion: '', categoria: '', min: '', max: '', orden: 'recientes' }); };
  const [edit, setEditState] = useState(null);
  // Selección múltiple
  const [selMode, setSelMode] = useState(false);
  const [sel, setSel] = useState(() => new Set());
  const [confirmar, setConfirmar] = useState(null); // 'eliminar' | 'ocultar'
  const [etiquetas, setEtiquetas] = useState(null); // productos para generar etiquetas QR
  const [recien, setRecien] = useState(false); // la etiqueta es de un producto recién publicado
  // Etiquetas por imprimir: se juntan para imprimirlas en las mismas hojas (guardado en este teléfono)
  const [cola, setColaState] = useState(() => readJSON('fg_cola_etiquetas', []));
  const [verCola, setVerCola] = useState(false);
  const setCola = (fn) => setColaState((c) => { const n = typeof fn === 'function' ? fn(c) : fn; writeJSON('fg_cola_etiquetas', n); return n; });
  const toggleCola = (id) => setCola((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  // Lo vendido o agotado no lleva etiqueta: sale solo de la hoja por imprimir
  const enCola = products.filter((p) => cola.includes(p.id) && p.stock > 0);
  useEffect(() => {
    if (!products.length) return;
    const sin = cola.filter((id) => products.find((p) => p.id === id)?.stock === 0);
    if (sin.length) setCola((c) => c.filter((id) => !sin.includes(id)));
  }, [products]);
  const [busy, setBusy] = useState(false);
  // Abrir un producto directo desde un enlace (#productos/<id>), por ejemplo desde un pedido o desde la tienda
  const setEdit = (v) => { setEditState(v); if (!v && param) go('productos'); };
  useEffect(() => {
    if (!param) return;
    if (param === 'nuevo') { setEditState({ ...EMPTY }); return; }
    const [pid, accion] = param.split('/');
    const p = products.find((x) => x.id === pid);
    if (p && accion === 'qr' && p.stock > 0) { setEtiquetas([p]); go('productos'); return; }
    if (p && accion === 'qr') notify(`“${p.nombre}” ya está ${p.vendidos > 0 ? 'vendido' : 'agotado'}: no se imprime etiqueta.`);
    if (p) setEditState({ ...toForm(p), _vender: accion === 'vender' && p.stock > 0 });
  }, [param, products]);
  const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const categorias = useMemo(() => [...new Set(products.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, 'es')), [products]);
  const list = useMemo(() => {
    const palabras = sinAcentos(q).split(/\s+/).filter(Boolean);
    // Apartados: productos con un pedido pagado/confirmado que aún no se entrega (apartado en persona o en línea)
    const apartados = new Set();
    if (cond === 'apartados') orders.filter((o) => !['entregado', 'cancelado'].includes(o.estado)).forEach((o) => o.items.forEach((i) => apartados.add(i.id)));
    const min = Number(fil.min) || 0, max = Number(fil.max) || Infinity;
    const r = products.filter((p) => {
      if (cond === 'disponibles' && !(p.activo && p.stock > 0)) return false;
      if (cond === 'apartados' && !apartados.has(p.id)) return false;
      if (cond === 'agotados' && p.stock !== 0) return false;
      if (cond === 'ocultos' && p.activo) return false;
      if (cond === 'bajo' && !(p.stock > 0 && p.stock <= 2)) return false;
      if (fil.condicion && p.condicion !== fil.condicion) return false;
      if (fil.categoria && p.categoria !== fil.categoria) return false;
      if (p.precio < min || p.precio > max) return false;
      if (!palabras.length) return true;
      // Busca en nombre, categoría, descripción, condición, precio y el código del producto (el de la etiqueta QR)
      const texto = sinAcentos(`${p.nombre} ${p.categoria} ${p.descripcion} ${CONDITIONS[p.condicion]?.label} $${p.precio} ${p.id.slice(0, 8)}`);
      return palabras.every((w) => texto.includes(w));
    });
    const orden = {
      recientes: (a, b) => b.creado.localeCompare(a.creado), antiguos: (a, b) => a.creado.localeCompare(b.creado),
      precio_asc: (a, b) => a.precio - b.precio, precio_desc: (a, b) => b.precio - a.precio,
      nombre: (a, b) => a.nombre.localeCompare(b.nombre, 'es'), stock: (a, b) => b.stock - a.stock, vendidos: (a, b) => b.vendidos - a.vendidos,
    }[fil.orden];
    return orden ? r.sort(orden) : r;
  }, [products, orders, q, cond, fil]);
  const valorInv = products.filter((p) => p.activo).reduce((s, p) => s + p.precio * p.stock, 0);

  // Productos con pedidos sin terminar: no se pueden borrar (el cliente está esperando su entrega)
  const enCurso = useMemo(() => {
    const ids = new Set();
    orders.filter((o) => !['entregado', 'cancelado'].includes(o.estado)).forEach((o) => o.items.forEach((i) => ids.add(i.id)));
    return ids;
  }, [orders]);
  // Última venta (no cancelada) de cada producto, para mostrar "Vendido"/"Apartado" y el registro
  const ventaDe = useMemo(() => {
    const m = {};
    [...orders].filter((o) => o.estado !== 'cancelado').sort((a, b) => a.creado.localeCompare(b.creado)).forEach((o) => o.items.forEach((i) => {
      const entregado = o.historial?.find((h) => h.estado === 'entregado')?.fecha;
      m[i.id] = { id: o.id, folio: o.folio, estado: o.estado, fecha: entregado || o.creado, precio: i.precio, qty: i.qty, total: o.total, anticipo: o.anticipo ? Number(o.anticipo) : null, pago: o.pago, directa: o.entrega_id === 'directa', comprador: o.nombre };
    }));
    return m;
  }, [orders]);
  const vendidosAlgunaVez = useMemo(() => {
    const ids = new Set(); orders.forEach((o) => o.items.forEach((i) => ids.add(i.id))); return ids;
  }, [orders]);

  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const todosVisiblesSel = list.length > 0 && list.every((p) => sel.has(p.id));
  const toggleTodos = () => setSel((s) => { const n = new Set(s); if (todosVisiblesSel) list.forEach((p) => n.delete(p.id)); else list.forEach((p) => n.add(p.id)); return n; });
  const salirSel = () => { setSelMode(false); setSel(new Set()); setConfirmar(null); };
  const elegidos = products.filter((p) => sel.has(p.id));
  const bloqueados = elegidos.filter((p) => enCurso.has(p.id) || esUnicoVendido(p));
  const borrables = elegidos.filter((p) => !enCurso.has(p.id) && !esUnicoVendido(p));
  const abrir = (p) => (selMode ? toggle(p.id) : setEdit(toForm(p)));
  const imprimibles = elegidos.filter((p) => p.stock > 0);
  const sinPiezas = elegidos.length - imprimibles.length;
  const avisoOmitidos = () => sinPiezas && notify(`Se omitieron ${sinPiezas} vendido(s) o agotado(s): no llevan etiqueta.`);

  const ocultar = async () => {
    setBusy(true);
    const { error } = await sb.from('fg_productos').update({ activo: false }).in('id', elegidos.map((p) => p.id));
    setBusy(false);
    if (error) return notify(errMsg(error));
    notify(`${elegidos.length} producto(s) ocultos de la tienda`); salirSel(); refresh();
  };
  const eliminar = async () => {
    if (!borrables.length) return;
    setBusy(true);
    const ids = borrables.map((p) => p.id);
    const { data, error } = await sb.from('fg_productos').delete().in('id', ids).select('id');
    if (error) { setBusy(false); return notify(errMsg(error)); }
    // Borrar fotos sólo de productos que nunca aparecieron en un pedido (los pedidos viejos siguen mostrando su foto)
    const rutas = borrables.filter((p) => !vendidosAlgunaVez.has(p.id)).flatMap((p) => p.imagenes)
      .map((u) => (u.split('/object/public/fg-fotos/')[1] || '')).filter(Boolean).map(decodeURIComponent);
    if (rutas.length) await sb.storage.from('fg-fotos').remove(rutas);
    setBusy(false);
    notify(`Se eliminaron ${data?.length ?? ids.length} producto(s)`); salirSel(); refresh();
  };

  const Check = ({ p }) => selMode && (
    <span className={`sel-box ${sel.has(p.id) ? 'on' : ''}`} aria-hidden="true">{sel.has(p.id) && <I.Check size={14} />}</span>
  );

  const solicitudes = orders.filter((o) => o.diseno && o.estado === 'por_confirmar').length;
  return (
    <>
      {solicitudes > 0 && (
        <button className="pz-aviso" onClick={() => go('pedidos/personalizados')}>
          <span className="pz-aviso-ico"><I.Camera size={20} /></span>
          <span className="grow"><b>Tienes {solicitudes === 1 ? '1 solicitud' : `${solicitudes} solicitudes`} de playera personalizada</b><small>Revisa el diseño y el comprobante del anticipo para aprobar{solicitudes === 1 ? 'la' : 'las'}.</small></span>
          <I.Arrow size={18} />
        </button>
      )}
      <div className="kpis compact">
        <div className="kpi"><small>Productos activos</small><b>{products.filter((p) => p.activo).length}</b></div>
        <div className="kpi"><small>Unidades en stock</small><b>{products.reduce((s, p) => s + (p.activo ? p.stock : 0), 0)}</b></div>
        <div className="kpi"><small>Valor de inventario</small><b>{money(valorInv)}</b></div>
      </div>
      <div className="toolbar">
        {!selMode && <button className="btn" onClick={() => setEdit({ ...EMPTY })}><I.Plus size={18} /> Nuevo producto</button>}
        {!selMode && enCola.length > 0 && <button className="btn cola-btn" onClick={() => setVerCola(true)}><I.Qr size={18} /> Etiquetas por imprimir <b>{enCola.length}</b></button>}
        <button className={`btn ${selMode ? '' : 'ghost'}`} onClick={() => (selMode ? salirSel() : setSelMode(true))}>
          {selMode ? <><I.Close size={18} /> Terminar selección</> : <><I.Check size={18} /> Seleccionar</>}
        </button>
      </div>
      <div ref={stickyRef} className="inv-centinela" aria-hidden="true" />
      <div className={`inv-sticky ${pegado ? 'pegado' : ''}`}>
        <div className="inv-buscar">
          <SearchBox placeholder="Buscar producto, precio o código…" value={q} onChange={setQ} aria-label="Buscar productos" />
          <button className={`btn ${verFiltros || nFiltros ? '' : 'ghost'} inv-filtros-btn`} onClick={() => setVerFiltros((v) => !v)} aria-expanded={verFiltros}>
            <I.Filter size={18} /> Filtros{nFiltros > 0 && <b className="inv-badge">{nFiltros}</b>}
          </button>
        </div>
        {verFiltros && (
          <div className="inv-panel" role="region" aria-label="Filtros de inventario">
            <div className="inv-grid">
              <Field label="Categoría">
                <select className="input" value={fil.categoria} onChange={(e) => setF('categoria')(e.target.value)}>
                  <option value="">Todas</option>{categorias.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Condición">
                <select className="input" value={fil.condicion} onChange={(e) => setF('condicion')(e.target.value)}>
                  <option value="">Todas</option>{Object.entries(CONDITIONS).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
                </select>
              </Field>
              <Field label="Precio">
                <div className="inv-rango">
                  <input className="input" inputMode="numeric" placeholder="Mín." value={fil.min} onChange={(e) => setF('min')(e.target.value.replace(/\D/g, '').slice(0, 7))} aria-label="Precio mínimo" />
                  <span>a</span>
                  <input className="input" inputMode="numeric" placeholder="Máx." value={fil.max} onChange={(e) => setF('max')(e.target.value.replace(/\D/g, '').slice(0, 7))} aria-label="Precio máximo" />
                </div>
              </Field>
              <Field label="Ordenar por">
                <select className="input" value={fil.orden} onChange={(e) => setF('orden')(e.target.value)}>
                  <option value="recientes">Más recientes</option><option value="antiguos">Más antiguos</option>
                  <option value="precio_asc">Precio: menor a mayor</option><option value="precio_desc">Precio: mayor a menor</option>
                  <option value="nombre">Nombre (A-Z)</option><option value="stock">Más piezas en stock</option><option value="vendidos">Más vendidos</option>
                </select>
              </Field>
            </div>
            <button type="button" className="btn full inv-listo" onClick={() => setVerFiltros(false)}>Ver {list.length} {list.length === 1 ? 'producto' : 'productos'}</button>
          </div>
        )}
        <Chips label="Estado" value={cond} onChange={setCond} options={[{ value: 'all', label: 'Todos' }, { value: 'disponibles', label: 'Disponibles' },
          { value: 'apartados', label: 'Apartados' }, { value: 'bajo', label: 'Quedan pocas' }, { value: 'agotados', label: 'Vendidos / agotados' }, { value: 'ocultos', label: 'Ocultos' }]} />
        <div className="inv-resultado">
          <span><b>{list.length}</b> {list.length === 1 ? 'producto' : 'productos'}{list.length !== products.length && ` de ${products.length}`}</span>
          {(q || cond !== 'all' || nFiltros > 0) && <button className="link small" onClick={limpiar}><I.Close size={14} /> Limpiar búsqueda y filtros</button>}
        </div>
      </div>
      {selMode && (
        <div className="sel-bar inv-selbar" role="region" aria-label="Productos seleccionados">
          <label className="check sel-all">
            <input type="checkbox" checked={todosVisiblesSel} onChange={toggleTodos} />
            <span>{todosVisiblesSel ? 'Quitar todos' : `Seleccionar todos (${list.length})`}</span>
          </label>
          <b>{sel.size} seleccionado(s)</b>
          <div className="sel-actions">
            <button className="btn ghost sm" disabled={!imprimibles.length || busy} onClick={() => { avisoOmitidos(); setEtiquetas(imprimibles); }} title={sinPiezas ? 'Los vendidos o agotados no llevan etiqueta' : undefined}>Etiquetas QR{sinPiezas ? ` (${imprimibles.length})` : ''}</button>
            <button className="btn ghost sm" disabled={!imprimibles.length || busy} onClick={() => { setCola((c) => [...new Set([...c, ...imprimibles.map((p) => p.id)])]); notify(`${imprimibles.length} agregada(s) a etiquetas por imprimir${sinPiezas ? ` · ${sinPiezas} vendido(s)/agotado(s) omitidos` : ''}`); salirSel(); }}>+ Por imprimir</button>
            <button className="btn ghost sm" disabled={!sel.size || busy} onClick={() => setConfirmar('ocultar')}>Ocultar</button>
            <button className="btn sm danger-solid" disabled={!sel.size || busy} onClick={() => setConfirmar('eliminar')}><I.Trash size={16} /> Eliminar</button>
          </div>
        </div>
      )}

      {!list.length && <p className="muted pad">No encontramos productos{q ? ` con “${q}”` : ''} con estos filtros. <button className="link inline" onClick={limpiar}>Limpiar filtros</button></p>}
      <ul className="prod-cards">
        {list.map((p) => (
          <li key={p.id}><button className={selMode && sel.has(p.id) ? 'picked' : ''} onClick={() => abrir(p)} aria-pressed={selMode ? sel.has(p.id) : undefined}>
            <Check p={p} />
            <Img src={p.imagenes[0]} alt="" className="thumb sm" />
            <div className="grow">
              <b>{p.nombre}</b>
              <div className="pc-meta"><ConditionBadge c={p.condicion} solid />{!p.activo && <span className="status bad">Oculto</span>}<EtiquetaVenta p={p} v={ventaDe[p.id]} />{selMode && enCurso.has(p.id) && <span className="status warn">Pedido en curso</span>}</div>
              <div className="pc-price"><strong>{money(p.precio)}</strong>{p.precio_antes && <s className="muted small">{money(p.precio_antes)}</s>}<span className="muted small">· Stock {p.stock}</span></div>
            </div>
            {!selMode && <span className="pc-edit" aria-hidden="true">Editar</span>}
          </button></li>
        ))}
      </ul>
      <div className="table-wrap">
        <table className="table">
          <thead><tr>
            {selMode && <th className="sel-col"><input type="checkbox" aria-label="Seleccionar todos" checked={todosVisiblesSel} onChange={toggleTodos} /></th>}
            <th>Producto</th><th>Estado</th><th className="num">Precio</th><th className="num">Margen</th><th className="num">Stock</th><th className="num">Vendidos</th><th>Visible</th>
          </tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className={selMode && sel.has(p.id) ? 'picked' : ''} onClick={() => abrir(p)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && abrir(p)}>
                {selMode && <td className="sel-col" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Seleccionar ${p.nombre}`} checked={sel.has(p.id)} onChange={() => toggle(p.id)} /></td>}
                <td><div className="prod-cell"><Img src={p.imagenes[0]} alt="" className="thumb xs" /><div><b>{p.nombre}</b><small className="muted">{p.categoria}{selMode && enCurso.has(p.id) ? ' · pedido en curso' : ''}</small></div></div></td>
                <td><ConditionBadge c={p.condicion} solid /></td>
                <td className="num">{money(p.precio)}</td>
                <td className="num">{p.costo != null ? `${Math.round(((p.precio - p.costo) / p.precio) * 100)}%` : <span className="muted">—</span>}</td>
                <td className={`num ${p.stock === 0 ? 'err' : p.stock <= 1 ? 'warn-t' : ''}`}>{p.stock}<EtiquetaVenta p={p} v={ventaDe[p.id]} /></td>
                <td className="num">{p.vendidos}</td>
                <td>{p.activo ? <span className="status ok">Sí</span> : <span className="status bad">Oculto</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet open={confirmar === 'eliminar'} onClose={() => setConfirmar(null)} title="Eliminar productos">
        <div className="danger-alert" role="alertdialog" aria-live="assertive">
          <I.Alert size={22} />
          <div>
            <b>{borrables.length ? `Se eliminarán ${borrables.length} producto${borrables.length === 1 ? '' : 's'}.` : 'No se puede eliminar ninguno.'}</b>
            {borrables.length > 0 && <p>Esta acción <b>no se puede deshacer</b>: los productos y sus fotos no podrán recuperarse. Los pedidos ya hechos conservan su registro.</p>}
          </div>
        </div>
        {borrables.length > 0 && <ul className="del-list">{borrables.slice(0, 8).map((p) => <li key={p.id}>{p.nombre}</li>)}{borrables.length > 8 && <li className="muted">y {borrables.length - 8} más…</li>}</ul>}
        {bloqueados.length > 0 && (
          <p className="warn-box"><b>{bloqueados.length} no se eliminará{bloqueados.length === 1 ? '' : 'n'}</b> porque ya se vendi{bloqueados.length === 1 ? 'ó' : 'eron'} (se conserva{bloqueados.length === 1 ? '' : 'n'} como registro) o tiene{bloqueados.length === 1 ? '' : 'n'} un pedido en curso: {bloqueados.map((p) => p.nombre).join(', ')}. Puedes ocultarlo{bloqueados.length === 1 ? '' : 's'}.</p>
        )}
        <p className="hint">¿Sólo quieres que ya no se vean? Usa <b>Ocultar</b>: no se pierde nada y puedes volver a mostrarlos.</p>
        <div className="row2 sheet-actions">
          <button className="btn ghost" onClick={() => setConfirmar(null)}>Cancelar</button>
          <button className="btn danger-solid" disabled={busy || !borrables.length} onClick={eliminar}>{busy ? 'Eliminando…' : `Sí, eliminar ${borrables.length}`}</button>
        </div>
      </Sheet>
      <Sheet open={confirmar === 'ocultar'} onClose={() => setConfirmar(null)} title="Ocultar productos">
        <p>Se ocultarán <b>{elegidos.length}</b> producto(s) de la tienda. No se borra nada: puedes volver a mostrarlos desde el filtro “Ocultos”.</p>
        <div className="row2 sheet-actions">
          <button className="btn ghost" onClick={() => setConfirmar(null)}>Cancelar</button>
          <button className="btn" disabled={busy} onClick={ocultar}>Sí, ocultar {elegidos.length}</button>
        </div>
      </Sheet>
      {edit && <Editor initial={edit} producto={products.find((x) => x.id === edit.id)} venta={ventaDe[edit.id]} go={go} onClose={() => setEdit(null)}
        onEtiqueta={(p) => setEtiquetas([p])} onPublicado={(p) => { setCola((c) => [...new Set([...c, p.id])]); setRecien(true); setEtiquetas([p]); }}
        enCola={cola.includes(edit.id)} onToggleCola={() => toggleCola(edit.id)} />}
      {verCola && <EtiquetasSheet productos={enCola} cola onClose={() => setVerCola(false)} onVaciarCola={() => { setCola([]); setVerCola(false); notify('Lista de etiquetas vaciada'); }} />}
      {etiquetas && <EtiquetasSheet productos={etiquetas} publicado={recien} onClose={() => { setEtiquetas(null); setRecien(false); }}
        onOtro={() => { setEtiquetas(null); setRecien(false); setEditState({ ...EMPTY }); }} />}
    </>
  );
}

const toForm = (p) => ({ ...p, precio: String(p.precio), precio_antes: p.precio_antes ? String(p.precio_antes) : '', costo: p.costo != null ? String(p.costo) : '', stock: String(p.stock), tallas: p.tallas.join(', ') });

function Editor({ initial, producto, venta, go, onClose, onEtiqueta, onPublicado, enCola, onToggleCola }) {
  const { refresh, notify } = useAdmin();
  const [f, setF] = useState(initial);
  const bloqueado = !!producto && esUnicoVendido(producto);
  const [vender, setVender] = useState(initial._vender ? 'vendido' : null); // 'vendido' | 'apartado'
  const [deshacer, setDeshacer] = useState(false);
  const toggleVisible = async () => {
    setBusy(true);
    const { error } = await sb.from('fg_productos').update({ activo: !producto.activo }).eq('id', producto.id);
    setBusy(false);
    if (error) return setErr(errMsg(error));
    notify(producto.activo ? 'Producto oculto de la tienda' : 'Producto visible en la tienda'); refresh(); onClose();
  };
  const deshacerVenta = async () => {
    setBusy(true);
    const { error } = await sb.from('fg_pedidos').update({ estado: 'cancelado', nota_admin: 'Venta directa deshecha desde el panel' }).eq('folio', venta.folio);
    setBusy(false); setDeshacer(false);
    if (error) return setErr(errMsg(error));
    notify('Venta deshecha: el producto vuelve a estar disponible'); refresh(); onClose();
  };
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newColor, setNewColor] = useState('#1E2A5A');
  const [confirmDel, setConfirmDel] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const num = (v) => v.replace(/[^\d.]/g, '').slice(0, 10);

  // Cada foto nueva pasa por el editor (recortar, luz, quitar fondo con IA) antes de subirse
  const [cola, setCola] = useState([]); // [{ fuente: File | url, idx?: número de foto a reemplazar }]
  const [colaTotal, setColaTotal] = useState(0);
  const onFiles = (files) => {
    setErr('');
    const lista = [...files].slice(0, 6 - f.imagenes.length).map((fuente) => ({ fuente }));
    if (!lista.length) return;
    setCola(lista); setColaTotal(lista.length);
  };
  const subir = async (blob) => {
    if (blob.size > 2 * 1024 * 1024) throw new Error('La foto quedó muy pesada; recórtala un poco más.');
    const path = `productos/${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from('fg-fotos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (error) throw error;
    return sb.storage.from('fg-fotos').getPublicUrl(path).data.publicUrl;
  };
  const siguiente = () => setCola((c) => c.slice(1));
  const guardarEditada = async (blob, actual) => {
    setErr(''); setUploading(true);
    try {
      const url = await subir(blob);
      setF((x) => {
        if (actual.idx != null) { const a = [...x.imagenes]; a[actual.idx] = url; return { ...x, imagenes: a }; }
        return { ...x, imagenes: [...x.imagenes, url].slice(0, 6) };
      });
      siguiente();
    } catch (e) { setErr(errMsg(e)); siguiente(); }
    setUploading(false);
  };
  const usarOriginal = async (actual) => {
    if (!(actual.fuente instanceof Blob)) return siguiente(); // foto ya subida: se queda igual
    try { await guardarEditada(await prepareImage(actual.fuente), actual); } catch (e) { setErr(errMsg(e)); siguiente(); }
  };
  const move = (i, d) => setF((x) => { const a = [...x.imagenes]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, imagenes: a }; });

  const save = async () => {
    setErr('');
    const nombre = cleanText(f.nombre, 80);
    const precio = Number(f.precio);
    const precio_antes = f.precio_antes ? Number(f.precio_antes) : null;
    const costo = f.costo !== '' ? Number(f.costo) : null;
    if (nombre.length < 2) return setErr('Escribe el nombre.');
    if (!(precio > 0) || precio > 1e6) return setErr('Precio inválido.');
    if (precio_antes != null && precio_antes <= precio) return setErr('“Precio antes” debe ser mayor al precio de venta. Bórralo si ya no hay descuento.');
    if (f.condicion !== 'nuevo' && cleanText(f.descripcion, 1000).length < 15) return setErr('Para usados o caja dañada, describe el estado real (mín. 15 caracteres).');
    const row = {
      nombre, categoria: f.categoria, condicion: f.condicion, precio, precio_antes, costo,
      stock: Math.max(0, Math.min(9999, parseInt(f.stock, 10) || 0)), descripcion: cleanText(f.descripcion, 1000),
      imagenes: f.imagenes, colores: f.colores, tallas: f.tallas.split(',').map((s) => cleanText(s, 10)).filter(Boolean), activo: f.activo,
    };
    // Miniatura ligera para la tienda: se rehace si cambió la foto de portada
    if (row.imagenes[0] && (row.imagenes[0] !== initial.imagenes?.[0] || !initial.miniatura)) {
      try { row.miniatura = await subirMiniatura(row.imagenes[0]); } catch { row.miniatura = null; }
    } else if (!row.imagenes[0]) row.miniatura = null;
    setBusy(true);
    const { data: nuevo, error } = f.id ? await sb.from('fg_productos').update(row).eq('id', f.id).then((r) => ({ ...r, data: null }))
      : await sb.from('fg_productos').insert(row).select('id').single();
    setBusy(false);
    if (error) return setErr(errMsg(error));
    notify(f.id ? 'Producto actualizado' : 'Producto publicado'); refresh(); onClose();
    if (!f.id && nuevo?.id) onPublicado?.({ ...row, id: nuevo.id, vendidos: 0, miniatura: row.miniatura || null });
  };
  const remove = async () => {
    setBusy(true);
    const { error } = await sb.from('fg_productos').delete().eq('id', f.id);
    setBusy(false);
    if (error) return setErr('No se puede borrar (puede tener pedidos). Mejor ocúltalo.');
    notify('Producto eliminado'); refresh(); onClose();
  };

  return (
    <Sheet open onClose={onClose} title={bloqueado ? (venta && !['entregado', 'cancelado'].includes(venta.estado) ? 'Producto apartado' : 'Producto vendido') : f.id ? 'Editar producto' : 'Nuevo producto'} wide>
      {bloqueado && (
        <div className={`sold-banner ${venta && venta.estado !== 'entregado' ? 'apartado' : ''}`}>
          <I.Lock size={20} />
          <div className="grow">
            {venta && venta.estado !== 'entregado'
              ? <><b>Apartado · folio {venta.folio}{venta.directa && venta.comprador && !/^Apartado|^Venta directa/.test(venta.comprador) ? ` · ${venta.comprador}` : ''}</b>
                  <small>{venta.anticipo ? <>Anticipo {money(venta.anticipo)} · <b className="resta">Le resta {money(venta.total - venta.anticipo)}</b> de {money(venta.total)}</> : `Total ${money(venta.total)} · sin anticipo registrado`}. Si se cancela, vuelve a estar disponible.</small></>
              : <><b>Vendido{venta ? ` el ${fmtDateTime(venta.fecha)}` : ''}</b>
                  <small>{venta ? `${venta.qty} × ${money(venta.precio)} · folio ${venta.folio}${venta.directa && venta.comprador && !/^Venta directa/.test(venta.comprador) ? ` · ${venta.comprador}` : ''}` : 'Registro de venta'} · Producto único: queda como registro y ya no se puede modificar ni eliminar.</small></>}
          </div>
          {venta && !(venta.directa && venta.estado !== 'entregado') && <button className="btn ghost sm" onClick={() => { onClose(); go('pedidos'); }}>Ver pedidos</button>}
        </div>
      )}
      <fieldset className="plain-fs" disabled={bloqueado}>
      <div className="detail-grid">
        {f.id && producto && <QrDetalle p={producto} onMas={() => onEtiqueta(producto)} enCola={enCola} onCola={onToggleCola} />}
        <div className="price-first">
          <Field label="Nombre"><input className="input" maxLength={80} value={f.nombre} onChange={(e) => set('nombre')(e.target.value)} /></Field>
          <div className="row3">
            <Field label="Precio de venta"><input className="input big" inputMode="decimal" value={f.precio} onChange={(e) => set('precio')(num(e.target.value))} /></Field>
            <Field label="Precio antes"><input className="input" inputMode="decimal" placeholder="Opcional" value={f.precio_antes} onChange={(e) => set('precio_antes')(num(e.target.value))} /></Field>
            <Field label="Stock"><input className="input" inputMode="numeric" value={f.stock} onChange={(e) => set('stock')(e.target.value.replace(/\D/g, '').slice(0, 4))} /></Field>
          </div>
          <p className="hint">“Precio antes” se muestra tachado; debe ser mayor al precio de venta. Déjalo vacío si no hay descuento.</p>
        </div>
        <div>
          <label className="lbl">Fotos (hasta 6 · la primera es la portada)</label>
          <div className="photos">
            {f.imagenes.map((src, i) => (
              <div key={src} className="photo"><Img src={src} alt="" />
                <div className="photo-tools">
                  <button type="button" aria-label="Mover a la izquierda" onClick={() => move(i, -1)}>‹</button>
                  <button type="button" aria-label="Editar foto" onClick={() => { setCola([{ fuente: src, idx: i }]); setColaTotal(1); }}><I.Pencil size={12} /></button>
                  <button type="button" aria-label="Quitar foto" onClick={() => set('imagenes')(f.imagenes.filter((_, k) => k !== i))}><I.Close size={12} /></button>
                  <button type="button" aria-label="Mover a la derecha" onClick={() => move(i, 1)}>›</button>
                </div>
              </div>
            ))}
            {f.imagenes.length < 6 && (<>
              <label className={`photo add cam ${uploading ? 'busy' : ''}`} title="Tomar foto con la cámara">{uploading ? '…' : <><I.Camera size={22} /><small>Cámara</small></>}
                <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden disabled={uploading} onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
              </label>
              <label className={`photo add ${uploading ? 'busy' : ''}`} title="Elegir fotos de la galería">{uploading ? '…' : <><I.Plus size={22} /><small>Galería</small></>}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={uploading} onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
              </label>
            </>)}
          </div>
          <p className="hint">Al subir una foto se abre el editor: recórtala, mejora la luz o quita el fondo con IA. Se les quita la ubicación GPS antes de subirlas.</p>
          {cola[0] && (
            <EditorFoto key={String(colaTotal - cola.length) + (cola[0].idx ?? '')} fuente={cola[0].fuente}
              titulo={colaTotal > 1 ? `Editar foto ${colaTotal - cola.length + 1} de ${colaTotal}` : 'Editar foto'}
              onListo={(b) => guardarEditada(b, cola[0])} onOriginal={() => usarOriginal(cola[0])} onCerrar={siguiente} />
          )}
          <label className="lbl">Estado del producto</label>
          <Chips wrap label="Estado" value={f.condicion} onChange={set('condicion')} options={Object.entries(CONDITIONS).map(([value, c]) => ({ value, label: c.label }))} />
          <label className="lbl">Categoría</label>
          <Chips wrap label="Categoría" value={f.categoria} onChange={set('categoria')} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
        </div>
        <div>
          <Field label="Tu costo (privado)" hint={f.costo && f.precio ? `Ganancia ${money(f.precio - f.costo)} por pieza` : 'Sólo tú lo ves'}>
            <input className="input" inputMode="decimal" value={f.costo} onChange={(e) => set('costo')(num(e.target.value))} /></Field>
          <Field label="Descripción" hint={f.condicion === 'nuevo' ? '' : 'Detalla golpes, rayones o señales de uso: evita devoluciones.'}>
            <textarea className="input" rows={4} maxLength={1000} value={f.descripcion} onChange={(e) => set('descripcion')(e.target.value)} />
          </Field>
          <Field label="Tallas (separadas por coma)"><input className="input" value={f.tallas} onChange={(e) => set('tallas')(e.target.value)} placeholder="S, M, L" /></Field>
          <label className="lbl">Colores</label>
          <div className="colors edit">
            {f.colores.map((c) => <button type="button" key={c} style={{ background: c }} aria-label={`Quitar color ${c}`} onClick={() => set('colores')(f.colores.filter((x) => x !== c))}><I.Close size={12} /></button>)}
            <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} aria-label="Elegir color" />
            <button type="button" className="btn ghost sm" onClick={() => !f.colores.includes(newColor) && f.colores.length < 8 && set('colores')([...f.colores, newColor])}>Agregar color</button>
          </div>
          <label className="check"><input type="checkbox" checked={f.activo} onChange={(e) => set('activo')(e.target.checked)} /><span>Visible en la tienda</span></label>
        </div>
      </div>
      </fieldset>
      {venta?.directa && !['entregado', 'cancelado'].includes(venta.estado) && <SeguimientoApartado venta={venta} producto={producto} />}
      {f.id && producto && <OpinionesAdmin producto={producto} />}
      {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
      {bloqueado ? (
        deshacer ? (
          <div className="confirm-bar"><p>¿Deshacer la venta {venta?.folio}? El registro se marca como cancelado y el producto vuelve a estar disponible (stock 1).</p>
            <div className="row2"><button className="btn ghost" onClick={() => setDeshacer(false)}>No</button><button className="btn" disabled={busy} onClick={deshacerVenta}>Sí, deshacer</button></div></div>
        ) : (
          <div className="sheet-actions sold-actions">
            {venta?.directa && !['entregado', 'cancelado'].includes(venta.estado) && <ApartadoAcciones venta={venta} onDone={onClose} />}
            <button className="btn ghost" disabled={busy} onClick={toggleVisible}>{producto.activo ? 'Ocultar de la tienda' : 'Mostrar en la tienda'}</button>
            {venta?.directa && venta.estado === 'entregado' && <button className="btn ghost danger" onClick={() => setDeshacer(true)}>Deshacer venta</button>}
            <button className="btn" onClick={onClose}>Cerrar</button>
          </div>
        )
      ) : confirmDel ? (
        <div className="confirm-bar"><p>¿Eliminar “{f.nombre}” para siempre?</p>
          <div className="row2"><button className="btn ghost" onClick={() => setConfirmDel(false)}>No</button><button className="btn" disabled={busy} onClick={remove}>Sí, eliminar</button></div></div>
      ) : (
        <div className="sheet-actions editor-actions">
          {f.id && producto?.stock > 0 && <button className="btn ea-sec ea-vender" onClick={() => setVender('vendido')}><I.Check size={17} /><span className="ea-l">Marcar como vendido</span><span className="ea-c">Vendido</span></button>}
          {f.id && producto?.stock > 0 && <button className="btn ea-sec ea-apartar" onClick={() => setVender('apartado')}><I.Clock size={17} /><span className="ea-l">Apartar</span><span className="ea-c">Apartar</span></button>}
          {f.id && producto && <button className="btn ea-sec" onClick={() => onEtiqueta(producto)}><I.Qr size={17} /><span className="ea-l">Etiqueta QR</span><span className="ea-c">Etiqueta</span></button>}
          {f.id ? <button className="btn ea-sec ea-borrar" onClick={() => setConfirmDel(true)}><I.Trash size={17} /><span>Eliminar</span></button> : <button className="btn ea-sec" onClick={onClose}>Cancelar</button>}
          <button className="btn ea-main" disabled={busy || uploading} onClick={save}>{busy ? 'Guardando…' : f.id ? 'Guardar cambios' : 'Publicar'}</button>
        </div>
      )}
      {vender && <VentaSheet producto={producto} modoInicial={vender} onClose={() => setVender(null)} onDone={() => { setVender(null); onClose(); }} />}
    </Sheet>
  );
}

/** Producto único ya vendido: 1 pieza en total y vendida → se conserva como registro. */
export const esUnicoVendido = (p) => p.stock === 0 && p.vendidos === 1;

function EtiquetaVenta({ p, v }) {
  if (p.stock > 0) return null;
  if (p.vendidos > 0 && v && v.estado !== 'entregado') return <span className="status warn">Apartado</span>;
  if (p.vendidos > 0) { const q = seQuitaEl(p); return <span className="status sold" title={q ? (q < new Date() ? 'Ya no aparece en la tienda' : `Visible en la tienda hasta el ${fmtDay(q.toLocaleDateString('en-CA'))}`) : undefined}>{q && q < new Date() ? 'Vendido · fuera de tienda' : 'Vendido'}</span>; }
  return <span className="status bad">Agotado</span>;
}

/** Registrar una venta hecha fuera de la tienda (en persona, Marketplace, WhatsApp…) */
export function VentaSheet({ producto, onClose, onDone, modoInicial = 'vendido' }) {
  const { refresh, notify } = useAdmin();
  const unico = producto.stock === 1;
  const [modo, setModo] = useState(modoInicial); // 'vendido' | 'apartado'
  const apartar = modo === 'apartado';
  const [f, setF] = useState({ qty: '1', precio: String(producto.precio), pago: 'efectivo', comprador: '', nota: '', anticipo: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const qty = Math.max(1, Math.min(producto.stock, parseInt(f.qty, 10) || 1));
  const precio = Number(f.precio) || 0;
  const total = Math.round(precio * qty * 100) / 100;
  const anticipo = f.anticipo === '' ? Math.ceil(total / 2) : Number(f.anticipo) || 0;
  const resta = Math.max(0, total - anticipo);
  const registrar = async () => {
    setErr('');
    if (!(precio > 0)) return setErr(`Escribe el precio al que se ${apartar ? 'apartó' : 'vendió'}.`);
    if (apartar && !(anticipo > 0)) return setErr('Escribe cuánto te dejaron de anticipo.');
    if (apartar && anticipo >= total) return setErr('El anticipo cubre todo el precio: mejor elige “Vendido”.');
    setBusy(true);
    const base = { p_producto: producto.id, p_qty: qty, p_precio: precio, p_pago: f.pago, p_comprador: cleanText(f.comprador, 80), p_nota: cleanText(f.nota, 200) };
    const { data, error } = apartar
      ? await sb.rpc('fg_apartar_directo', { ...base, p_anticipo: anticipo })
      : await sb.rpc('fg_venta_directa', base);
    setBusy(false);
    if (error) return setErr(errMsg(error));
    notify(apartar ? `Apartado registrado · le resta ${money(resta)} · folio ${data}` : `Venta registrada · folio ${data}`); refresh(); onDone();
  };
  return (
    <Sheet open onClose={onClose} title={apartar ? 'Apartar artículo' : 'Marcar como vendido'}>
      <Chips wrap label="Tipo" value={modo} onChange={setModo} options={[{ value: 'vendido', label: 'Vendido (pagó todo)' }, { value: 'apartado', label: 'Apartado (dejó anticipo)' }]} />
      <div className="venta-prod"><Img src={producto.imagenes[0]} alt="" className="thumb sm" /><div><b>{producto.nombre}</b><small className="muted">{unico ? 'Pieza única' : `${producto.stock} piezas disponibles`}</small></div></div>
      <div className="row2">
        <Field label={apartar ? 'Piezas' : 'Piezas vendidas'}>{unico ? <input className="input" value="1" disabled /> :
          <input className="input" inputMode="numeric" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value.replace(/\D/g, '').slice(0, 3) })} />}</Field>
        <Field label="Precio por pieza" hint={precio !== Number(producto.precio) ? `Precio publicado: ${money(producto.precio)}` : 'Cámbialo si negociaste otro precio'}>
          <input className="input" inputMode="decimal" value={f.precio} onChange={(e) => setF({ ...f, precio: e.target.value.replace(/[^\d.]/g, '').slice(0, 10) })} /></Field>
      </div>
      {apartar && (
        <Field label="Anticipo que te dejaron" hint={`Sugerido: la mitad (${money(Math.ceil(total / 2))}). Puedes poner cualquier cantidad.`}>
          <input className="input big" inputMode="decimal" placeholder={String(Math.ceil(total / 2))} value={f.anticipo}
            onChange={(e) => setF({ ...f, anticipo: e.target.value.replace(/[^\d.]/g, '').slice(0, 10) })} /></Field>
      )}
      <label className="lbl">{apartar ? '¿Cómo te pagaron el anticipo?' : '¿Cómo te pagaron?'}</label>
      <Chips wrap label="Pago" value={f.pago} onChange={(v) => setF({ ...f, pago: v })} options={[{ value: 'efectivo', label: 'Efectivo' }, { value: 'transferencia', label: 'Transferencia' }, ...(apartar ? [{ value: 'tarjeta', label: 'Tarjeta' }] : [])]} />
      <div className="row2">
        <Field label="Comprador (opcional)"><input className="input" maxLength={80} value={f.comprador} onChange={(e) => setF({ ...f, comprador: e.target.value })} placeholder="Ej. Laura" /></Field>
        <Field label="Nota (opcional)"><input className="input" maxLength={200} value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} placeholder="Ej. vendido por Marketplace" /></Field>
      </div>
      <div className="summary">
        {apartar ? (<>
          <div className="sum-row"><span>Precio total</span><span>{money(total)}</span></div>
          <div className="sum-row"><span>Anticipo</span><span>− {money(anticipo)}</span></div>
          <div className="sum-row total apartado-hoy"><span>Le resta por pagar</span><span>{money(resta)}</span></div>
        </>) : <div className="sum-row total"><span>Total de la venta</span><span>{money(total)}</span></div>}
      </div>
      {apartar ? <p className="hint">El artículo se aparta (deja de estar a la venta) y sin fecha límite. Cuando te liquiden, ábrelo y toca <b>“Ya me liquidó”</b>.</p>
      : unico && <p className="warn-box"><I.Lock size={16} /> Es una pieza única: al registrarla quedará como <b>vendida</b> y ya no se podrá modificar ni eliminar (sólo ocultar, o deshacer la venta si fue un error).</p>}
      {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
      <div className="row2 sheet-actions"><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn sold-btn" disabled={busy} onClick={registrar}>{busy ? 'Registrando…' : apartar ? `Apartar (anticipo ${money(anticipo)})` : `Registrar venta (${money(total)})`}</button></div>
    </Sheet>
  );
}

/** Apartado hecho desde el panel: liquidar, cambiar el anticipo (abonos) o cancelar */
function ApartadoAcciones({ venta, onDone }) {
  const { refresh, notify } = useAdmin();
  const [paso, setPaso] = useState(null); // 'liquidar' | 'anticipo' | 'cancelar'
  const [monto, setMonto] = useState(venta.anticipo ? String(venta.anticipo) : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const resta = venta.total - (venta.anticipo || 0);
  const guardar = async (patch, ok) => {
    setBusy(true); setErr('');
    const { error } = await sb.from('fg_pedidos').update(patch).eq('folio', venta.folio);
    setBusy(false);
    if (error) return setErr(errMsg(error));
    notify(ok); refresh(); onDone();
  };
  const nuevoAnticipo = Number(monto) || 0;
  return (
    <div className="apartado-acc">
      {paso === 'liquidar' ? (
        <div className="confirm-bar"><p>¿Ya te pagaron los <b>{money(resta)}</b> que restaban? El artículo quedará como <b>vendido</b>.</p>
          <div className="row2"><button className="btn ghost" onClick={() => setPaso(null)}>No</button>
            <button className="btn sold-btn" disabled={busy} onClick={() => guardar({ estado: 'entregado' }, `Apartado liquidado: ${venta.folio} quedó como vendido`)}>Sí, ya me liquidó</button></div></div>
      ) : paso === 'anticipo' ? (
        <div className="confirm-bar">
          <Field label="Total que te han dado (anticipo + abonos)" hint={nuevoAnticipo > 0 && nuevoAnticipo < venta.total ? `Le restarían ${money(venta.total - nuevoAnticipo)}` : `Debe ser menor a ${money(venta.total)}`}>
            <input className="input big" inputMode="decimal" autoFocus value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^\d.]/g, '').slice(0, 10))} /></Field>
          <div className="row2"><button className="btn ghost" onClick={() => setPaso(null)}>Cancelar</button>
            <button className="btn" disabled={busy || !(nuevoAnticipo > 0 && nuevoAnticipo < venta.total)}
              onClick={() => guardar({ anticipo: Math.round(nuevoAnticipo * 100) / 100 }, `Anticipo actualizado: le resta ${money(venta.total - nuevoAnticipo)}`)}>Guardar</button></div></div>
      ) : paso === 'cancelar' ? (
        <div className="confirm-bar"><p>¿Cancelar el apartado {venta.folio}? El artículo vuelve a estar <b>a la venta</b>. Si te dejaron anticipo, acuérdate de devolverlo o acordarlo con el cliente.</p>
          <div className="row2"><button className="btn ghost" onClick={() => setPaso(null)}>No</button>
            <button className="btn danger-solid" disabled={busy} onClick={() => guardar({ estado: 'cancelado', nota_admin: 'Apartado cancelado desde el panel' }, 'Apartado cancelado: el artículo vuelve a estar a la venta')}>Sí, cancelar</button></div></div>
      ) : (
        <div className="apartado-btns">
          <button className="btn sold-btn" onClick={() => setPaso('liquidar')}><I.Check size={18} /> Ya me liquidó ({money(resta)})</button>
          <button className="btn ghost" onClick={() => setPaso('anticipo')}><I.Pencil size={16} /> {venta.anticipo ? 'Cambiar anticipo / abono' : 'Registrar anticipo'}</button>
          <button className="btn ghost danger" onClick={() => setPaso('cancelar')}>Cancelar apartado</button>
        </div>
      )}
      {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
    </div>
  );
}
