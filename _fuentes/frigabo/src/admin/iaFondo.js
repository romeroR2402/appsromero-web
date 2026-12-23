// IA para quitar el fondo de las fotos, 100 % dentro del teléfono (la foto no se manda a ningún servicio).
// Modelo U²-Net pequeño (u2netp, licencia Apache-2.0) ejecutado con ONNX Runtime Web. Se carga sólo al usarlo.
const N = 320;
let listo = null;

export function cargarIA() {
  if (!listo) {
    listo = (async () => {
      const ort = await import('onnxruntime-web/wasm');
      ort.env.wasm.wasmPaths = new URL('./ort/', location.href).href;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      const r = await fetch('./modelos/u2netp.onnx');
      if (!r.ok) throw new Error('No se pudo descargar la IA. Revisa tu conexión.');
      const modelo = new Uint8Array(await r.arrayBuffer());
      const sesion = await ort.InferenceSession.create(modelo, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
      return { ort, sesion };
    })().catch((e) => { listo = null; throw e; });
  }
  return listo;
}

/** Recibe un canvas con la foto y regresa un canvas del mismo tamaño cuyo canal alfa es la máscara del producto. */
export async function mascaraProducto(foto) {
  const { ort, sesion } = await cargarIA();
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(foto, 0, 0, N, N);
  const px = ctx.getImageData(0, 0, N, N).data;
  let max = 1; for (let i = 0; i < px.length; i += 4) max = Math.max(max, px[i], px[i + 1], px[i + 2]);
  const media = [0.485, 0.456, 0.406]; const desv = [0.229, 0.224, 0.225];
  const x = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) x[k * N * N + i] = (px[i * 4 + k] / max - media[k]) / desv[k];
  const salida = await sesion.run({ [sesion.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, N, N]) });
  const m = salida[sesion.outputNames[0]].data;
  let lo = Infinity; let hi = -Infinity; for (const v of m) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const img = ctx.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = Math.round(((m[i] - lo) / (hi - lo || 1)) * 255); }
  ctx.putImageData(img, 0, 0);
  const out = document.createElement('canvas'); out.width = foto.width; out.height = foto.height;
  const o = out.getContext('2d', { willReadFrequently: true }); o.imageSmoothingQuality = 'high';
  o.drawImage(c, 0, 0, foto.width, foto.height);
  return out;
}
