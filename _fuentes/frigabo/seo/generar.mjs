// Genera páginas estáticas para buscadores (Google, Bing) y vistas previas al compartir (WhatsApp, Facebook):
//   frigabo/p/<slug>/index.html   una página real por producto disponible, con datos estructurados Product/Offer
//   frigabo/catalogo/index.html   catálogo navegable por categoría
//   frigabo/sitemap.xml           mapa del sitio
// La tienda (React) usa rutas con "#", que Google no indexa; estas páginas son la puerta de entrada desde los buscadores.
// Uso: node _fuentes/frigabo/seo/generar.mjs <carpeta frigabo>   (sólo lee datos públicos con la llave publicable)
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const SB = 'https://vsmseukmtshfkswlhdmq.supabase.co';
const KEY = 'sb_publishable_J6IcD8ARpQ6oxaNwzfUnzw_0nR8rW6_'; // llave publicable (pública por diseño; RLS protege los datos)
const SITIO = 'https://www.appsromero.com/frigabo/';
const OUT = process.argv[2];
if (!OUT) { console.error('Falta la carpeta de salida (frigabo)'); process.exit(1); }

const api = async (path) => {
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${await r.text()}`);
  return r.json();
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (p) => `${p.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)}-${p.id.slice(0, 6)}`;
const precio = (n) => '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const COND = {
  nuevo: { label: 'Nuevo', schema: 'https://schema.org/NewCondition', txt: 'Nuevo, sellado y sin uso' },
  usado: { label: 'Usado', schema: 'https://schema.org/UsedCondition', txt: 'Usado, funciona perfecto' },
  caja: { label: 'Caja dañada', schema: 'https://schema.org/NewCondition', txt: 'Nuevo; sólo la caja tiene golpes' },
};
const resumen = (t, n = 155) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : s; };
// Sin scripts: la página no ejecuta nada; las fotos vienen del almacenamiento de la tienda
const CSP = "default-src 'none'; img-src 'self' https://vsmseukmtshfkswlhdmq.supabase.co https://www.appsromero.com; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

const CSS = `*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1e2a5a;background:#f7f8fb;line-height:1.5}
a{color:inherit}.top{display:flex;align-items:center;gap:10px;padding:12px 18px;background:#fff;border-bottom:1px solid #e6e8f0}.top img{width:40px;height:40px}
.top b{font-size:20px}.top small{display:block;font-size:10px;letter-spacing:.25em;color:#0f8b7d}.wrap{max-width:1040px;margin:0 auto;padding:18px}
.ficha{display:grid;gap:22px;grid-template-columns:minmax(0,1fr)}@media(min-width:800px){.ficha{grid-template-columns:1fr 1fr}}
.fotos{display:grid;gap:8px}.fotos img{width:100%;border-radius:16px;background:#eef0f5;object-fit:cover}.fotos .mini{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.fotos .mini img{aspect-ratio:1}h1{font-size:24px;line-height:1.25;margin:0 0 8px}.precio{font-size:30px;font-weight:800;margin:6px 0}
.antes{text-decoration:line-through;color:#8a90a6;font-size:16px;margin-left:8px;font-weight:400}.badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:700;background:#e8f0ff}
.b-caja{background:#fdeee3;color:#b4541a}.b-usado{background:#f1ebe4;color:#7a5a3a}.b-nuevo{background:#e8f0ff;color:#2457c5}
.desc{white-space:pre-line;margin:14px 0}.btn{display:block;text-align:center;background:#1e2a5a;color:#fff;text-decoration:none;font-weight:700;padding:14px;border-radius:999px;margin:14px 0 8px}
.btn.wa{background:#1f8a4c}.nota{font-size:13px;color:#5b6280}.puntos{background:#fff;border:1px solid #e6e8f0;border-radius:14px;padding:12px 14px;font-size:14px;margin-top:12px}
.puntos li{margin:3px 0}h2{font-size:18px;margin:28px 0 10px}.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));list-style:none;padding:0;margin:0}
.grid a{display:block;background:#fff;border:1px solid #e6e8f0;border-radius:14px;overflow:hidden;text-decoration:none;height:100%}.grid img{width:100%;aspect-ratio:1;object-fit:cover;background:#eef0f5;display:block}
.grid span{display:block;padding:8px 10px 0;font-size:14px;line-height:1.3}.grid b{display:block;padding:4px 10px 10px}.cats{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}
.cats a{display:inline-block;padding:6px 14px;border-radius:999px;background:#fff;border:1px solid #d7dbe8;text-decoration:none;font-size:14px}footer{padding:24px 18px;text-align:center;font-size:13px;color:#5b6280}`;

const pagina = ({ titulo, desc, canon, img, jsonld, cuerpo, base }) => `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(titulo)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canon}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Fri &amp; Gabo"><meta property="og:locale" content="es_MX">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canon}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" type="image/svg+xml" href="${base}logo.svg"><meta name="theme-color" content="#1E2A5A">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
<style>${CSS}</style></head><body>
<header class="top"><a href="${base}" style="display:flex;align-items:center;gap:10px;text-decoration:none"><img src="${base}logo.svg" alt="" width="40" height="40"><span><b>Fri &amp; Gabo</b><small>TODO A UN CLIC</small></span></a></header>
<main class="wrap">${cuerpo}</main>
<footer>Fri &amp; Gabo · Nuevos, usados y caja dañada en la CDMX · <a href="${base}catalogo/">Catálogo</a> · <a href="${base}">Tienda</a></footer>
</body></html>`;

const tarjeta = (p, base) => `<li><a href="${base}p/${slug(p)}/"><img src="${esc(p.miniatura || p.imagenes[0] || '')}" alt="${esc(p.nombre)}" loading="lazy" width="200" height="200"><span>${esc(p.nombre)}</span><b>${precio(p.precio)}</b></a></li>`;

const [productos, [ajustes]] = await Promise.all([
  api('fg_productos?select=id,nombre,categoria,condicion,descripcion,precio,precio_antes,stock,vendidos,calificacion,imagenes,miniatura,creado&activo=eq.true&order=creado.desc'),
  api('fg_ajustes?select=punto,whatsapp&id=eq.1'),
]);
const resenas = await api('fg_resenas?select=producto_id,estrellas').catch(() => []);
const disponibles = productos.filter((p) => p.stock > 0);
const punto = ajustes?.punto || 'Metro Iztacalco';
const tienda = { '@type': 'OnlineStore', name: 'Fri & Gabo', url: SITIO, logo: `${SITIO}logo.svg`, areaServed: { '@type': 'City', name: 'Ciudad de México' } };

await rm(join(OUT, 'p'), { recursive: true, force: true });
for (const p of disponibles) {
  const c = COND[p.condicion] || COND.nuevo;
  const url = `${SITIO}p/${slug(p)}/`;
  const desc = resumen(`${p.nombre} – ${c.txt}. ${precio(p.precio)}. Entrega en ${punto}, CDMX. ${p.descripcion || ''}`);
  const propias = resenas.filter((r) => r.producto_id === p.id);
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, image: p.imagenes.slice(0, 6), description: resumen(p.descripcion, 4000) || p.nombre,
    sku: p.id.slice(0, 8), category: p.categoria, itemCondition: c.schema,
    ...(propias.length ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: (propias.reduce((s, r) => s + r.estrellas, 0) / propias.length).toFixed(1), reviewCount: propias.length } } : {}),
    offers: { '@type': 'Offer', url, priceCurrency: 'MXN', price: Number(p.precio).toFixed(2), availability: 'https://schema.org/InStock', itemCondition: c.schema, seller: { '@type': 'Organization', name: 'Fri & Gabo' } },
  }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Fri & Gabo', item: SITIO },
    { '@type': 'ListItem', position: 2, name: p.categoria, item: `${SITIO}catalogo/#${encodeURIComponent(p.categoria)}` },
    { '@type': 'ListItem', position: 3, name: p.nombre, item: url }] }];
  const relacionados = disponibles.filter((x) => x.id !== p.id && x.categoria === p.categoria).slice(0, 8);
  const cuerpo = `<article class="ficha">
<div class="fotos">${p.imagenes[0] ? `<img src="${esc(p.imagenes[0])}" alt="${esc(p.nombre)}" width="600" height="600">` : ''}
${p.imagenes.length > 1 ? `<div class="mini">${p.imagenes.slice(1, 5).map((u, i) => `<img src="${esc(u)}" alt="${esc(p.nombre)} – foto ${i + 2}" loading="lazy" width="150" height="150">`).join('')}</div>` : ''}</div>
<div><span class="badge b-${esc(p.condicion)}">${c.label}</span> <span class="nota">${esc(p.categoria)}</span>
<h1>${esc(p.nombre)}</h1><div class="precio">${precio(p.precio)}${p.precio_antes && Number(p.precio_antes) > Number(p.precio) ? `<span class="antes">${precio(p.precio_antes)}</span>` : ''}</div>
<p class="nota">${c.txt}. ${p.stock > 1 ? `${p.stock} disponibles.` : 'Pieza única.'}</p>
<a class="btn" href="${SITIO}#/p/${p.id}">Ver y comprar en la tienda</a>
${ajustes?.whatsapp ? `<a class="btn wa" href="https://wa.me/52${esc(ajustes.whatsapp)}?text=${encodeURIComponent(`Hola, me interesa: ${p.nombre} (${precio(p.precio)}) ${url}`)}">Preguntar por WhatsApp</a>` : ''}
<ul class="puntos"><li>Entrega en ${esc(punto)} (CDMX) o envío por paquetería</li><li>Apártalo con el 50% y paga el resto al recibir</li><li>Paga por transferencia, en efectivo o con tarjeta al recibir</li></ul>
<div class="desc">${esc(p.descripcion)}</div></div></article>
${relacionados.length ? `<h2>Más en ${esc(p.categoria)}</h2><ul class="grid">${relacionados.map((x) => tarjeta(x, '../../')).join('')}</ul>` : ''}
<p class="nota" style="margin-top:20px"><a href="../../catalogo/">Ver todo el catálogo</a></p>`;
  const dir = join(OUT, 'p', slug(p));
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), pagina({ titulo: `${p.nombre} – ${precio(p.precio)} | Fri & Gabo CDMX`, desc, canon: url, img: p.imagenes[0], jsonld, cuerpo, base: '../../' }));
}

// Catálogo por categoría
const cats = [...new Set(disponibles.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, 'es'));
const catBody = `<h1>Catálogo Fri &amp; Gabo</h1>
<p>Productos nuevos, usados y con caja dañada a precio especial. Entregas en ${esc(punto)} y otros puntos del Metro de la CDMX, o envío por paquetería. Apártalos con el 50%.</p>
<ul class="cats">${cats.map((c) => `<li><a href="#${encodeURIComponent(c)}">${esc(c)}</a></li>`).join('')}</ul>
${cats.map((c) => `<h2 id="${encodeURIComponent(c)}">${esc(c)}</h2><ul class="grid">${disponibles.filter((p) => p.categoria === c).map((p) => tarjeta(p, '../')).join('')}</ul>`).join('\n')}
<a class="btn" href="${SITIO}">Ir a la tienda</a>`;
await mkdir(join(OUT, 'catalogo'), { recursive: true });
await writeFile(join(OUT, 'catalogo', 'index.html'), pagina({
  titulo: 'Catálogo: nuevos, usados y caja dañada en CDMX | Fri & Gabo', desc: resumen(`Compra ${cats.join(', ').toLowerCase()} nuevos, usados y con caja dañada a precio especial. Entrega en ${punto}, CDMX. Apártalo con el 50%.`),
  canon: `${SITIO}catalogo/`, img: disponibles[0]?.imagenes[0], base: '../',
  jsonld: [{ '@context': 'https://schema.org', ...tienda }, { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: disponibles.slice(0, 100).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITIO}p/${slug(p)}/` })) }],
  cuerpo: catBody,
}));

// Mapa del sitio
const hoy = new Date().toISOString().slice(0, 10);
const urls = [[SITIO, hoy, '1.0'], [`${SITIO}catalogo/`, hoy, '0.9'], ...disponibles.map((p) => [`${SITIO}p/${slug(p)}/`, String(p.creado).slice(0, 10), '0.8'])];
await writeFile(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d, pr]) => `  <url><loc>${u}</loc><lastmod>${d}</lastmod><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`Listo: ${disponibles.length} páginas de producto, catálogo con ${cats.length} categorías y sitemap con ${urls.length} direcciones.`);
