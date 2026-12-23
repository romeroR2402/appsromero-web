import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { StoreProvider } from './store.jsx';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '../styles.css';
import { aplicarTema, temaActivo } from '../lib/temas.js';

// Tema de temporada guardado en el teléfono, para que se vea desde el primer instante
try { aplicarTema(temaActivo(JSON.parse(localStorage.getItem('fg_cache_ajustes') || 'null'))); } catch { /* sin caché */ }

createRoot(document.getElementById('root')).render(
  <React.StrictMode><StoreProvider><App /></StoreProvider></React.StrictMode>
);

// Caché de la tienda en el teléfono (no aplica al panel, que tiene el suyo)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {}));
}
