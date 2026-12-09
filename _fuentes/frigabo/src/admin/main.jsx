import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '../styles.css';
import './admin.css';

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);

// App instalable: el service worker sólo controla el panel (admin.html), no la tienda
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => navigator.serviceWorker.register('./admin-sw.js', { scope: './admin.html' }).catch(() => {}));
}
