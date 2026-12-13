import { useEffect, useState } from 'react';
import { LogoMark, Sheet } from '../components/UI.jsx';
import { readJSON, writeJSON } from '../security.js';
import * as I from '../components/Icons.jsx';

// El navegador avisa "se puede instalar" una sola vez y muy pronto: se guarda aquí aunque la pantalla aún no exista.
let aviso = null;
const oyentes = new Set();
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; oyentes.forEach((f) => f()); });
  addEventListener('appinstalled', () => { aviso = null; writeJSON('fg_app_instalada', true); oyentes.forEach((f) => f()); });
}

const esInstalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function useInstalarApp() {
  const [, forzar] = useState(0);
  const [pasos, setPasos] = useState(false);
  useEffect(() => { const f = () => forzar((n) => n + 1); oyentes.add(f); return () => oyentes.delete(f); }, []);
  const instalada = esInstalada() || readJSON('fg_app_instalada', false);
  const ios = esIOS();
  const disponible = !instalada && (!!aviso || ios);
  const instalar = async () => {
    if (aviso) { aviso.prompt(); await aviso.userChoice.catch(() => null); aviso = null; forzar((n) => n + 1); }
    else setPasos(true);
  };
  const Pasos = () => (
    <Sheet open={pasos} onClose={() => setPasos(false)} title="Instala Fri & Gabo">
      {ios ? (
        <ol className="pasos-app">
          <li>Abre esta página en <b>Safari</b>.</li>
          <li>Toca el botón <b>Compartir</b> <span className="ico-compartir" aria-hidden="true">⬆︎</span> (abajo o arriba de la pantalla).</li>
          <li>Elige <b>“Agregar a pantalla de inicio”</b> y toca <b>Agregar</b>.</li>
          <li>Listo: abre <b>Fri &amp; Gabo</b> desde tu pantalla de inicio.</li>
        </ol>
      ) : (
        <ol className="pasos-app">
          <li>Abre esta página en <b>Chrome</b> o <b>Edge</b>.</li>
          <li>Toca el menú <b>⋮</b> y elige <b>“Instalar app”</b> o <b>“Agregar a pantalla principal”</b>.</li>
        </ol>
      )}
      <button className="btn full" onClick={() => setPasos(false)}>Entendido</button>
    </Sheet>
  );
  return { disponible, instalada, instalar, Pasos };
}

/** Tarjeta "Instala la app" para la pantalla de inicio (se puede ocultar). */
export function InstalarCard() {
  const { disponible, instalar, Pasos } = useInstalarApp();
  const [oculto, setOculto] = useState(() => readJSON('fg_instalar_oculto', false));
  if (!disponible || oculto) return <Pasos />;
  return (
    <>
      <div className="instalar-card" role="region" aria-label="Instalar la app">
        <LogoMark size={40} />
        <div className="grow"><b>Instala la app</b><small>Ábrela desde tu pantalla de inicio.</small></div>
        <button className="btn sm" onClick={instalar}><I.Download size={16} /> Instalar</button>
        <button className="icon-btn sm" aria-label="Ocultar" onClick={() => { setOculto(true); writeJSON('fg_instalar_oculto', true); }}><I.Close size={16} /></button>
      </div>
      <Pasos />
    </>
  );
}
