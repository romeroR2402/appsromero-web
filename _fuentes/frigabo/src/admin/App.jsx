import { useEffect, useRef, useState } from 'react';
import { errMsg } from '../lib/db.js';
import { isValidEmail } from '../security.js';
import { LogoMark, Sheet, Spinner, Wordmark, Field } from '../components/UI.jsx';
import * as I from '../components/Icons.jsx';
import { AdminProvider, sb, useAdmin } from './data.jsx';
import { Resumen } from './Resumen.jsx';
import { Pedidos } from './Pedidos.jsx';
import { Productos } from './Productos.jsx';
import { Clientes, Casos, Ajustes, Privacidad } from './Otros.jsx';
import { Vender } from './Vender.jsx';

const IDLE_MS = 30 * 60_000;

export default function App() {
  const [state, setState] = useState('cargando'); // cargando | fuera | admin
  const [msg, setMsg] = useState('');

  const verify = async (session) => {
    if (!session) return setState('fuera');
    const { data, error } = await sb.rpc('fg_es_admin');
    if (error || !data) {
      await sb.auth.signOut();
      setMsg('Esta cuenta no tiene permiso de administrador.');
      return setState('fuera');
    }
    setState('admin');
  };
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => verify(data.session));
    const { data } = sb.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') setState('fuera'); });
    return () => data.subscription.unsubscribe();
  }, []);

  // Cierre de sesión por inactividad
  useEffect(() => {
    if (state !== 'admin') return;
    let t = setTimeout(() => sb.auth.signOut(), IDLE_MS);
    const reset = () => { clearTimeout(t); t = setTimeout(() => sb.auth.signOut(), IDLE_MS); };
    ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, reset));
    return () => { clearTimeout(t); ['pointerdown', 'keydown'].forEach((ev) => window.removeEventListener(ev, reset)); };
  }, [state]);

  if (state === 'cargando') return <div className="login-wrap"><Spinner /></div>;
  if (state === 'fuera') return <Login msg={msg} onOk={(s) => { setMsg(''); verify(s); }} />;
  return <AdminProvider><Shell /></AdminProvider>;
}

function Login({ msg, onOk }) {
  const [f, setF] = useState({ email: '', pass: '' });
  const [err, setErr] = useState(msg);
  const [busy, setBusy] = useState(false);
  const [pasos, setPasos] = useState(false);
  const inst = useInstalar();
  useEffect(() => setErr(msg), [msg]);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!isValidEmail(f.email) || !f.pass) return setErr('Escribe tu correo y contraseña.');
    setBusy(true);
    const { data, error } = await sb.auth.signInWithPassword({ email: f.email.trim().toLowerCase(), password: f.pass });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    onOk(data.session);
  };
  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <LogoMark size={110} />
        <Wordmark />
        <p className="muted">Panel de administración</p>
        <Field label="Correo"><input className="input" type="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Contraseña"><input className="input" type="password" autoComplete="current-password" value={f.pass} onChange={(e) => setF({ ...f, pass: e.target.value })} /></Field>
        {err && <p className="err-box" role="alert"><I.Alert size={16} /> {err}</p>}
        <button className="btn full" disabled={busy}><I.Lock size={18} /> {busy ? 'Verificando…' : 'Entrar'}</button>
        <a className="link small" href="./">← Ir a la tienda</a>
      </form>
      {!inst.instalada && (inst.puede || inst.movil) && (
        <div className="install-card login-install">
          <LogoMark size={40} />
          <div className="grow"><b>Descarga el panel como app</b><small>Gestiona tus pedidos y publica productos desde tu pantalla de inicio.</small></div>
          <button type="button" className="btn sm" onClick={async () => { if (!(await inst.instalar())) setPasos(true); }}><I.Download size={16} /> Instalar</button>
        </div>
      )}
      <PasosInstalar open={pasos} onClose={() => setPasos(false)} ios={inst.ios} />
    </div>
  );
}

const NAV = [
  { k: 'resumen', label: 'Resumen', icon: I.Chart },
  { k: 'vender', label: 'Vender', icon: I.Bag },
  { k: 'pedidos', label: 'Pedidos', icon: I.Receipt },
  { k: 'productos', label: 'Productos', icon: I.Box },
  { k: 'clientes', label: 'Clientes', icon: I.Users },
  { k: 'casos', label: 'Resolución', icon: I.Chat },
  { k: 'privacidad', label: 'Privacidad', icon: I.Shield },
  { k: 'ajustes', label: 'Ajustes', icon: I.Gear },
];

// Menú inferior en celular: Vender, Pedidos, botón central para publicar, Productos y "Más" (ahí está Resumen)
const MOVIL = ['vender', 'pedidos', 'productos'];

/** Botón/aviso para instalar el panel como app (Android/Chrome: aviso nativo; iPhone: instrucciones) */
// Android avisa "se puede instalar" una sola vez y muy pronto (antes de iniciar sesión): se guarda aquí.
let avisoInstalar = null;
const oyentesInstalar = new Set();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); avisoInstalar = e; oyentesInstalar.forEach((f) => f()); });
addEventListener('appinstalled', () => { avisoInstalar = null; oyentesInstalar.forEach((f) => f()); });

function useInstalar() {
  const [, forzar] = useState(0);
  useEffect(() => { const f = () => forzar((n) => n + 1); oyentesInstalar.add(f); return () => oyentesInstalar.delete(f); }, []);
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const movil = ios || /android/i.test(navigator.userAgent);
  const instalar = async () => {
    const ev = avisoInstalar;
    if (!ev) return false;
    ev.prompt(); await ev.userChoice.catch(() => null); avisoInstalar = null; forzar((n) => n + 1); return true;
  };
  return { instalada, ios, movil, puede: !!avisoInstalar, instalar };
}

function PasosInstalar({ open, onClose, ios }) {
  return (
    <Sheet open={open} onClose={onClose} title="Instalar el panel en tu teléfono">
      {ios ? (
        <ol className="pasos-ios">
          <li>Abre esta página en <b>Safari</b>.</li>
          <li>Toca el botón <b>Compartir</b> (el cuadrito con flecha hacia arriba).</li>
          <li>Elige <b>“Agregar a pantalla de inicio”</b> y luego <b>Agregar</b>.</li>
          <li>Abre <b>F&amp;G Panel</b> desde tu pantalla de inicio.</li>
        </ol>
      ) : (
        <ol className="pasos-ios">
          <li>Abre esta página en <b>Chrome</b>.</li>
          <li>Toca el menú <b>⋮</b> (arriba a la derecha).</li>
          <li>Elige <b>“Instalar app”</b> o <b>“Agregar a pantalla principal”</b>.</li>
          <li>Abre <b>F&amp;G Panel</b> desde tu pantalla de inicio.</li>
        </ol>
      )}
      <button className="btn full" onClick={onClose}>Entendido</button>
    </Sheet>
  );
}

function Shell() {
  const [ruta, setRuta] = useState(() => decodeURIComponent(location.hash.replace('#', '')) || 'resumen');
  const mTopRef = useRef(null);
  useEffect(() => {
    const el = mTopRef.current; if (!el) return;
    const set = () => document.documentElement.style.setProperty('--m-top-h', `${el.offsetHeight}px`);
    set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect();
  }, []);
  const [tab, param] = [ruta.split('/')[0], ruta.split('/').slice(1).join('/')];
  const setTab = setRuta;
  const [mas, setMas] = useState(false);
  const [guiaIos, setGuiaIos] = useState(false);
  const inst = useInstalar();
  const { orders, casos, solicitudes, loading, error, refresh, toast } = useAdmin();
  useEffect(() => { location.replace('#' + ruta); }, [ruta]);
  useEffect(() => { window.scrollTo(0, 0); setMas(false); }, [tab]);
  useEffect(() => { const on = () => setRuta(decodeURIComponent(location.hash.replace('#', '')) || 'resumen'); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  const badge = {
    pedidos: orders.filter((o) => ['pago_pendiente', 'por_confirmar'].includes(o.estado)).length,
    casos: casos.filter((c) => ['abierto', 'en_revision'].includes(c.estado)).length,
    privacidad: solicitudes.filter((s) => ['recibida', 'en_proceso'].includes(s.estado)).length,
  };
  const badgeMas = NAV.filter((n) => !MOVIL.includes(n.k)).reduce((t, n) => t + (badge[n.k] || 0), 0);
  const Page = { resumen: Resumen, vender: Vender, pedidos: Pedidos, productos: Productos, clientes: Clientes, casos: Casos, privacidad: Privacidad, ajustes: Ajustes }[tab] || Resumen;
  const pedirInstalar = async () => { if (!(await inst.instalar())) setGuiaIos(true); };
  const mostrarInstalar = !inst.instalada && (inst.puede || inst.movil);

  return (
    <div className="admin">
      <aside className="side">
        <div className="side-brand"><LogoMark size={44} /><div><Wordmark small /><small>Administrador</small></div></div>
        <nav aria-label="Secciones">
          {NAV.map(({ k, label, icon: Ic }) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              <Ic size={20} /><span>{label}</span>{badge[k] > 0 && <b>{badge[k]}</b>}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          {mostrarInstalar && <button onClick={pedirInstalar}><I.Plus size={18} /> Instalar app</button>}
          <a href="./" target="_blank" rel="noopener"><I.Bag size={18} /> Ver tienda</a>
          <button onClick={() => sb.auth.signOut()}><I.LogOut size={18} /> Salir</button>
        </div>
      </aside>

      {/* Encabezado compacto en celular */}
      <header className="m-top" ref={mTopRef}>
        <LogoMark size={34} />
        <h1>{NAV.find((n) => n.k === tab)?.label}</h1>
        <button className="icon-btn" aria-label="Actualizar" onClick={refresh}><I.Refresh size={20} /></button>
      </header>

      <main className="admin-main">
        <div className="admin-top">
          <h1>{NAV.find((n) => n.k === tab)?.label}</h1>
          <button className="btn ghost sm" onClick={refresh}>Actualizar</button>
        </div>
        {mostrarInstalar && tab === 'resumen' && (
          <div className="install-card">
            <LogoMark size={40} />
            <div className="grow"><b>Instala el panel en tu teléfono</b><small>Ábrelo desde tu pantalla de inicio, como una app, y publica productos con la cámara.</small></div>
            <button className="btn sm" onClick={pedirInstalar}>Instalar</button>
          </div>
        )}
        {error && <p className="err-box"><I.Alert size={16} /> {error}</p>}
        {loading ? <Spinner /> : <Page go={setTab} param={param} />}
      </main>

      {/* Menú inferior (sólo celular) */}
      <nav className="m-nav" aria-label="Menú">
        {NAV.filter((n) => MOVIL.includes(n.k)).slice(0, 2).map(({ k, label, icon: Ic }) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
            <span className="mn-ico"><Ic size={22} />{badge[k] > 0 && <b>{badge[k]}</b>}</span>{label}
          </button>
        ))}
        <button className="m-fab" aria-label="Publicar producto" onClick={() => setTab('productos/nuevo')}><span><I.Plus size={26} /></span>Publicar</button>
        {NAV.filter((n) => n.k === 'productos').map(({ k, label, icon: Ic }) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
            <span className="mn-ico"><Ic size={22} /></span>{label}
          </button>
        ))}
        <button className={!MOVIL.includes(tab) ? 'on' : ''} onClick={() => setMas(true)} aria-haspopup="dialog">
          <span className="mn-ico"><I.Gear size={22} />{badgeMas > 0 && <b>{badgeMas}</b>}</span>Más
        </button>
      </nav>

      <Sheet open={mas} onClose={() => setMas(false)} title="Más opciones">
        <ul className="mas-list">
          {NAV.filter((n) => !MOVIL.includes(n.k)).map(({ k, label, icon: Ic }) => (
            <li key={k}><button className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Ic size={22} /><span className="grow">{label}</span>{badge[k] > 0 && <b className="mas-badge">{badge[k]}</b>}<I.Arrow size={16} /></button></li>
          ))}
          {mostrarInstalar && <li><button onClick={() => { setMas(false); pedirInstalar(); }}><I.Plus size={22} /><span className="grow">Instalar app en este teléfono</span><I.Arrow size={16} /></button></li>}
          <li><a href="./" target="_blank" rel="noopener"><I.Bag size={22} /><span className="grow">Ver tienda</span><I.Arrow size={16} /></a></li>
          <li><button onClick={() => sb.auth.signOut()}><I.LogOut size={22} /><span className="grow">Cerrar sesión</span></button></li>
        </ul>
      </Sheet>
      <PasosInstalar open={guiaIos} onClose={() => setGuiaIos(false)} ios={inst.ios} />
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
