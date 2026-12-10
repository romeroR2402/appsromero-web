---
name: seguridad
description: Reglas de seguridad de Fri & Gabo para clientes y vendedor (Supabase RLS, pedidos, pagos SPEI, cuentas, panel, fotos, entregas en Metro Iztacalco). Úsala antes de tocar base de datos, pedidos, pagos, autenticación, formularios, panel o publicación.
---

# Seguridad · Fri & Gabo

## Arquitectura
- Frontend estático (GitHub Pages, HTTPS) + Supabase (proyecto compartido con otras apps: **todo lo de esta tienda usa el prefijo `fg_`**; no tocar tablas de otros prefijos).
- En el frontend sólo va la clave **publishable**. Nunca `service_role`/secret, tokens ni contraseñas.
- La seguridad real vive en **RLS**: cada cambio de esquema debe mantener RLS activo y revisarse con los advisors de Supabase.

## Reglas de datos (no romper)
- `fg_productos`: lectura pública sólo de activos; escritura sólo admin. La columna `costo` NO es legible por anon/authenticated (permiso por columnas); el admin la lee con `fg_productos_admin()`.
- `fg_pedidos`: el cliente sólo ve los suyos; **no hay INSERT directo**. Se crean únicamente con `fg_crear_pedido()` (SECURITY DEFINER) que recalcula precios, valida stock/día/horario/teléfono, bloquea filas (`for update`), limita 3 pedidos sin pagar, genera folio y código de entrega con `gen_random_bytes`. Nunca confiar en precios del navegador.
- Cancelar: cliente sólo vía `fg_cancelar_pedido()` y sólo sin pagar; el trigger devuelve stock y registra historial. Un cancelado no se reactiva.
- `fg_casos`: el cliente sólo crea casos de SUS pedidos pagados/entregados, sin poder fijar estado ni respuesta.
- `fg_admins` define quién es admin (`fg_es_admin()` por email del JWT).
- Fotos: bucket `fg-fotos` público para leer; subir/borrar sólo admin; ≤ 2 MB, sólo jpeg/png/webp; el navegador re-codifica (quita EXIF/GPS).

## Cliente
- Cuenta con correo + contraseña (≥ 8, letras y números). Recuperar contraseña con mensaje neutro (no revelar si el correo existe).
- Se pide lo mínimo: nombre, correo, WhatsApp. Nada de dirección, INE ni datos bancarios del cliente.
- Avisos visibles: transferir sólo a la CLABE/titular del pedido, folio como concepto, nunca pedimos NIP/SMS/tarjeta.
- Código de 4 dígitos para recoger en el metro.

## Vendedor
- Panel separado (`admin.html`, `noindex`), sesión independiente (`fg-admin`), verificación `fg_es_admin` al entrar, cierre por 30 min de inactividad.
- "Pago verificado" sólo viendo el depósito en la app del banco (no capturas). "Entregado" exige el código correcto.
- CLABE validada con dígito verificador; si es inválida, la tienda oculta la transferencia.

## Frontend
- CSP estricta en ambos HTML (sólo self, Supabase, Unsplash, Google Fonts). Si agregas un dominio, actualiza la CSP.
- Prohibido `dangerouslySetInnerHTML`. Texto libre pasa por `cleanText` y límites de longitud (también en la BD con `check`).
- Redirecciones `?next=` sólo a rutas internas que empiezan con `/`.

## Pendientes recomendados (configuración de Supabase, no de código)
Activar "Leaked password protection"; agregar `https://www.appsromero.com/frigabo/` a Redirect URLs de Auth.

## Privacidad de datos (LFPDPPP 2025)
- Aviso de privacidad en `#/privacidad` (src/tienda/Privacidad.jsx). Si cambias finalidades o datos, sube `AVISO_VERSION` (src/lib/db.js): a los clientes se les pide aceptar de nuevo antes de comprar.
- Consentimiento: casilla obligatoria al registrarse (finalidades necesarias) y casilla separada opcional para promociones. Se guarda fecha y versión en `fg_perfiles`.
- Derechos ARCO: el cliente envía solicitudes (`fg_solicitudes_datos`); el admin responde en Panel → Privacidad. Cancelación = `fg_anonimizar_cliente()` (borra perfil, anonimiza pedidos, conserva montos por obligación fiscal). No borres cuentas de `auth.users`: el proyecto Supabase es compartido con otras tiendas.
- No agregar analítica, píxeles ni recursos de terceros sin actualizar el aviso (sección 4 y 7) y la CSP. Las fuentes se sirven desde el propio sitio.
- Datos mínimos: no pedir dirección, INE, fecha de nacimiento ni datos bancarios del cliente.

## Ventas directas y productos vendidos
- Las ventas fuera de la tienda se registran con `fg_venta_directa()` (sólo admin): descuenta stock, suma vendidos y crea un pedido `entregado` con `entrega_id = 'directa'`.
- Producto ÚNICO vendido (`stock = 0` y `vendidos = 1`) queda bloqueado por el trigger `fg_producto_bloqueo`: no se edita ni se borra; sólo se oculta/muestra. Para corregir un error se "deshace la venta" cancelando ese pedido (el trigger de pedidos devuelve el stock).
