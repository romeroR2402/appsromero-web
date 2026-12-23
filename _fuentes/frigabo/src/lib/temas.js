// Plantillas de diseño de temporada: sólo cambian fondo, colores y un saludo en el inicio.
// La tienda toma el tema de fg_ajustes.tema; si tiene fecha de fin (tema_hasta) y ya pasó, vuelve a "normal".

export const TEMAS = [
  { id: 'normal', icono: '', nombre: 'Normal', descripcion: 'El diseño de siempre de Fri & Gabo.', saludo: '', colores: ['#1E2A5A', '#00796B', '#E9FBF8'], barra: '#1E2A5A' },
  { id: 'navidad', icono: '🎄', nombre: 'Navidad', descripcion: 'Rojo, verde y copos de nieve.', saludo: '¡Felices fiestas! Encuentra aquí tus regalos de Navidad', colores: ['#B3261E', '#1B6E3A', '#FFF4EC'], barra: '#8E1B17' },
  { id: 'anio-nuevo', icono: '🎆', nombre: 'Año Nuevo', descripcion: 'Dorado y azul noche con destellos.', saludo: '¡Feliz Año Nuevo! Empieza el año con algo nuevo', colores: ['#8A6400', '#1E2A5A', '#FFF6DC'], barra: '#1E2A5A' },
  { id: 'san-valentin', icono: '💝', nombre: 'San Valentín', descripcion: 'Rosa y corazones.', saludo: 'Regala amor este 14 de febrero', colores: ['#C2185B', '#E8336B', '#FFEAF1'], barra: '#AD1457' },
  { id: 'dia-nino', icono: '🎈', nombre: 'Día del Niño', descripcion: 'Azul alegre con confeti de colores.', saludo: '¡Feliz Día del Niño! Juguetes para consentirlos', colores: ['#1565C0', '#FFC93C', '#E6F2FF'], barra: '#1565C0' },
  { id: 'patrias', icono: '🇲🇽', nombre: 'Fiestas Patrias', descripcion: 'Verde, blanco y rojo.', saludo: '¡Viva México! Celebra las fiestas patrias', colores: ['#1B7A3A', '#C62828', '#EAF6EC'], barra: '#1B5E20' },
  { id: 'muertos', icono: '🌼', nombre: 'Día de Muertos', descripcion: 'Naranja cempasúchil y morado.', saludo: 'Celebra el Día de Muertos con Fri & Gabo', colores: ['#B4530A', '#6A2C91', '#FFF0E0'], barra: '#5B2580' },
  { id: 'ofertas', icono: '🏷️', nombre: 'Temporada de ofertas', descripcion: 'Morado intenso para tus rebajas.', saludo: 'Temporada de ofertas: aprovecha antes de que se acaben', colores: ['#6A1B9A', '#FF7A1A', '#F3E8FA'], barra: '#4A148C' },
];

const hoyLocal = () => new Date().toLocaleDateString('en-CA');

/** El tema que se debe ver hoy (respeta la fecha de fin). */
export function temaActivo(ajustes) {
  const id = ajustes?.tema || 'normal';
  if (ajustes?.tema_hasta && hoyLocal() > ajustes.tema_hasta) return 'normal';
  return TEMAS.some((t) => t.id === id) ? id : 'normal';
}

export const datosTema = (id) => TEMAS.find((t) => t.id === id) || TEMAS[0];

/** Aplica el tema a la página (atributo en <html> + color de la barra del navegador). */
export function aplicarTema(id) {
  const t = datosTema(id);
  const raiz = document.documentElement;
  if (t.id === 'normal') delete raiz.dataset.tema; else raiz.dataset.tema = t.id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.barra);
}
