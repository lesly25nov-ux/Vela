# Errores que aparecieron durante el proyecto y cómo se resolvieron

| Síntoma | Causa | Solución |
|---|---|---|
| TypeScript no encuentra `virtual:catalogo` | Los módulos virtuales de Vite no tienen tipos | Archivo `src/tipos-virtuales/catalogo.d.ts` y `paths` en `tsconfig.json` |
| Tailwind v4: `@apply` de una clase propia falla | En la v4 no se puede aplicar una clase personalizada | Definirla con `@utility enlace { ... }` |
| La página de pago de prueba no vuelve a la tienda | La CSP `form-action` bloqueaba la redirección | Agregar `FRONTEND_URL` a `form-action` |
| Aviso de hidratación de React al abrir una ruta inexistente | El HTML prerenderizado era de otra ruta (404.html) | Atributo `data-ruta`: hidratar solo si coincide; si no, montar desde cero |
| React error #419 en la consola del prototipo | Un componente con `lazy()` se renderizaba en el prerender | Montar el panel solo en el navegador (después del primer `useEffect`) |
| `page_view` aparecía después de `view_item_list` | Orden de los efectos de React | `useLayoutEffect` en `<Seo>` y en el registro de páginas, colocado después de `<main>` |
| El panel GA4 perdía eventos al recargar | El panel carga después que la página | Guardar el registro en `sessionStorage` desde `analytics.ts` |
| Esc no cerraba el panel en el celular | El menú móvil cerrado tenía `role="dialog"` y foco | Atributo `inert` en el menú cerrado |
| Botones flotantes tapaban «Agregar al carrito» o «Pagar» a 360 px | Los botones de compra ocupan todo el ancho | Atributo `data-protegido` y ocultar el flotante mientras se cruzan |
| `add_shipping_info` con `value: 0` | La cotización aún no llegaba | Usar la suma de prendas como respaldo |
| Contraste 2,62 en los pasos del checkout | Color con transparencia (`text-piedra/60`) | Color sólido `text-piedra` |
| Docker no podía instalar paquetes (error SSL) | Proxy del entorno de Claude | Solo pasa en ese entorno; en Railway no sucede |
| «No encuentro build» en Cloudflare | Se había creado un Worker, no Pages | Worker → Settings → Build: root `frontend`, build `npm run build`, deploy `npx wrangler deploy` y `wrangler.jsonc` |
| Una foto quedaba «flotando» tras quitar el fondo | El original cortaba los pies | Alinear la figura al borde inferior si toca el borde |
| El repositorio de GitHub estaba público | Opción por defecto al crearlo | Cambiarlo a privado **antes** de subir fotos y Excel |
