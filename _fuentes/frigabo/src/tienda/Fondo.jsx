// Fondo animado de temporada (Navidad): nieve que cae y Santa con sus renos cruzando el cielo.
// Sólo decorativo: detrás del contenido, sin clics, y se apaga si el teléfono pide "reducir movimiento".
import { useMemo } from 'react';
import { useStore } from './store.jsx';
import { temaActivo } from '../lib/temas.js';

const Copo = () => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true"><g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
    <path d="M0-10V10M-8.7-5 8.7 5M-8.7 5 8.7-5M-3-7 0-4 3-7M-3 7 0 4 3 7" /></g></svg>
);

const Reno = ({ x, y, nariz }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse rx="18" ry="7" />
    <path d="M12-3 20-14 25-12 18 2Z" />
    <ellipse cx="26" cy="-14" rx="6.5" ry="3.6" />
    <g fill="none" strokeWidth="2.2" strokeLinecap="round">
      <path d="M21-17l-3-9m1.4 4-4.4-1M24-17l1-9m-.5 4 3.6-2.5" />
      <path className="pata-a" d="M13 4l9 7M10 5l5 10M-13 4l-10 5M-11 5l-6 9" />
      <path d="M-18-2l-4-3" />
    </g>
    {nariz && <circle cx="32.5" cy="-14" r="2.6" fill="#ff3b30" stroke="none" />}
  </g>
);

function Santa() {
  return (
    <div className="santa-vuelo" aria-hidden="true">
      <svg className="santa-bob" viewBox="-6 -16 320 110">
        <g fill="currentColor" stroke="currentColor">
          <path d="M98 52Q180 66 236 30M98 52Q190 60 286 24" fill="none" strokeWidth="1" opacity=".7" />
          <g transform="translate(0 30)">
            <circle cx="24" cy="6" r="13" />
            <ellipse cx="52" cy="8" rx="12" ry="13" />
            <circle cx="56" cy="-9" r="6.5" />
            <path d="M50-12Q57-28 69-19L62-13Z" />
            <circle cx="69" cy="-19" r="2.8" fill="#fff" stroke="none" />
            <path d="M0 16 70 16Q84 16 88 0L97-2Q95 26 72 30L8 30Q0 30 0 22Z" />
            <path d="M-4 40H84Q96 40 99 31M14 30v10M62 30v10" fill="none" strokeWidth="3" strokeLinecap="round" />
          </g>
          <Reno x={140} y={62} />
          <Reno x={190} y={54} />
          <Reno x={240} y={46} nariz />
        </g>
      </svg>
    </div>
  );
}

export default function FondoTemporada() {
  const { ajustes } = useStore();
  const tema = temaActivo(ajustes);
  const copos = useMemo(() => {
    let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 34 }, () => ({
      left: (r() * 100).toFixed(1) + '%', size: Math.round(7 + r() * 11) + 'px',
      dur: (9 + r() * 12).toFixed(1) + 's', delay: (-r() * 20).toFixed(1) + 's',
      dx: Math.round(-40 + r() * 80) + 'px', op: (0.45 + r() * 0.5).toFixed(2),
    }));
  }, []);
  if (tema !== 'navidad') return null;
  return (<>
    <div className="fondo-temporada" aria-hidden="true">
      {copos.map((c, i) => (
        <span key={i} className="copo" style={{ left: c.left, width: c.size, height: c.size, animationDuration: c.dur, animationDelay: c.delay, '--dx': c.dx, opacity: c.op }}><Copo /></span>
      ))}
    </div>
    <div className="cielo-santa" aria-hidden="true"><Santa /></div>
  </>);
}
