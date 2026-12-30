// Rastreo de entregas de apartados (compartido por la tienda y el panel)
import { fmtDay } from './db.js';

export const ETAPAS = [
  { value: 'apartado', label: 'Apartado', evento: 'Apartaste tu artículo' },
  { value: 'preparando', label: 'Preparando', evento: 'Estamos preparando tu artículo' },
  { value: 'listo', label: 'Listo para entregar', evento: 'Tu artículo está listo para entregarse' },
  { value: 'en_camino', label: 'En camino', evento: 'Vamos en camino a tu punto de entrega' },
  { value: 'entregado', label: 'Entregado', evento: '¡Entregado! Gracias por tu compra' },
];
export const etapaDe = (v) => ETAPAS.find((e) => e.value === v) || ETAPAS[0];

export const citaTexto = ({ dia, fecha, hora, lugar }) => {
  const d = dia || fecha;
  return [d && fmtDay(d), hora, lugar].filter(Boolean).join(' · ');
};

export function eventoTexto(e) {
  switch (e.tipo) {
    case 'etapa': return etapaDe(e.etapa).evento;
    case 'cita': return `Se agendó tu entrega: ${citaTexto(e)}`;
    case 'cambio': return `Cambió tu entrega: ${citaTexto(e)}`;
    case 'retraso': return e.texto ? `Aviso de retraso: ${e.texto}` : 'Hubo un retraso con tu entrega';
    case 'aviso': return e.texto;
    case 'resuelto': return 'Todo en orden de nuevo con tu entrega';
    default: return '';
  }
}

export const enlaceSeguimiento = (token) => `${new URL('./', location.href).href}#/entrega/${token}`;
