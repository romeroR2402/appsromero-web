import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { makeClient } from '../lib/db.js';
import { makeThumb } from '../security.js';

export const sb = makeClient('fg-admin');
const Ctx = createContext(null);

export function AdminProvider({ children }) {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [perfiles, setPerfiles] = useState([]);
  const [casos, setCasos] = useState([]);
  const [ajustes, setAjustes] = useState(null);
  const [solicitudes, setSolicitudes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const t = useRef();
  const notify = useCallback((m) => { setToast(m); clearTimeout(t.current); t.current = setTimeout(() => setToast(null), 2600); }, []);

  const refresh = useCallback(async () => {
    await sb.rpc('fg_liberar_vencidos'); // cancela apartados vencidos y devuelve su stock
    const [o, p, pf, c, a, s] = await Promise.all([
      sb.from('fg_pedidos').select('*').order('creado', { ascending: false }).limit(2000),
      sb.rpc('fg_productos_admin'),
      sb.from('fg_perfiles').select('*'),
      sb.from('fg_casos').select('*, fg_pedidos(folio,nombre,telefono)').order('creado', { ascending: false }),
      sb.from('fg_ajustes').select('*').eq('id', 1).single(),
      sb.from('fg_solicitudes_datos').select('*').order('creado', { ascending: false }),
    ]);
    const err = [o, p, pf, c, a, s].find((r) => r.error)?.error;
    setError(err ? err.message : '');
    if (!o.error) setOrders(o.data);
    if (!p.error) setProducts(p.data);
    if (!pf.error) setPerfiles(pf.data);
    if (!c.error) setCasos(c.data);
    if (!a.error) setAjustes(a.data);
    if (!s.error) setSolicitudes(s.data);
    setLoading(false);
  }, []);

  // Crea en segundo plano las miniaturas que falten (una por una, sin estorbar)
  const optimizando = useRef(false);
  useEffect(() => {
    if (optimizando.current) return;
    const faltan = products.filter((p) => p.imagenes?.[0] && !p.miniatura);
    if (!faltan.length) return;
    optimizando.current = true;
    (async () => {
      for (const p of faltan) {
        try { const url = await subirMiniatura(p.imagenes[0]); await sb.from('fg_productos').update({ miniatura: url }).eq('id', p.id); } catch { /* se reintenta la próxima vez */ }
      }
      optimizando.current = false;
    })();
  }, [products]);

  useEffect(() => {
    refresh();
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), 60_000);
    return () => clearInterval(id);
  }, [refresh]);

  const value = { orders, products, perfiles, casos, solicitudes, ajustes, setAjustes, loading, error, refresh, toast, notify };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useAdmin = () => useContext(Ctx);

// Ventas = pedidos con pago confirmado o entregados
export const VENTA = ['pagado', 'listo', 'entregado'];
export const dayKey = (d) => new Date(d).toLocaleDateString('en-CA');

/** Genera la miniatura de una foto y la sube a Storage; regresa su URL pública. */
export async function subirMiniatura(srcFoto) {
  const blob = await makeThumb(srcFoto);
  const path = `miniaturas/${crypto.randomUUID()}.jpg`;
  const { error } = await sb.storage.from('fg-fotos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from('fg-fotos').getPublicUrl(path).data.publicUrl;
}
