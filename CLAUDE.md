# VELA — sitio web (boceto de tienda)

Tienda en línea de **VELA**, vestidos casuales para mujer en **Riobamba, Ecuador**. Eslogan: «Tu estilo, tu esencia».
Construida con el **mismo proceso** que Arizz Moda (Ruta A: plantilla de código + datos nuevos; ver `docs/replicar-otra-marca/`).
Identidad, colores, textos y fotos son **solo de VELA**: no reutilizar nada visual ni de contenido de Arizz.

## Estado
- **Boceto de presentación**: `negocio.json → boceto: true`. Fotos genéricas de referencia (del PDF), stock de demostración, pago simulado (`VITE_DEMO=1`).
- Ficha del negocio: `negocio.md`. Datos que lee la web: `content/negocio.json` y `content/catalogo.json`.

## Marca
- Colores (tokens en `frontend/src/estilos.css`): crema #f9f8f4, perla #fff, lino #f3eee8, rosa #f7edeb, noche #161414, humo #5e5653,
  **vino #5c1f26** (acción principal), oro #c5a059 (**solo decorativo**, no para texto), oro-oscuro #7f6129 (texto sobre crema/perla).
- Tipografías: Cormorant Garamond (títulos, cursiva en palabras clave) + Manrope (texto).
- Botones en píldora (`.boton`, `.boton-claro`, `.boton-oscuro`, `.boton-perla` sobre vino). Tarjetas y fotos redondeadas.
- Logo SVG redibujado: `frontend/public/img/marca/` (`scripts/generar_logo.py`).

## Catálogo
- Excel: `catalogo/Catalogo-tienda-completo.xlsx` (se arma con `scripts/preparar_excel_vela.py`).
- Importar: `python3 scripts/importar_catalogo.py --boceto` (sin `--boceto`, los productos sin stock/peso quedan en borrador).
- 5 estilos: Casuales, Frescos y fluidos, Románticos, Elegantes, Conjuntos y enterizos. Tallas S, M, L, XL. Varios colores por prenda.

## Reglas
- No inventar datos del negocio: null → **[PENDIENTE]** visible. Envío sin tarifa → «Por confirmar».
- Sin testimonios inventados, sin «últimas unidades» falsas. Las fotos actuales son de referencia: avisarlo siempre.
- Secretos solo en variables del servidor. Móvil primero, WCAG AA (verificar contraste), CSP sin estilos en línea (`style=` está bloqueado).
- Pruebas: `cd frontend && npm run typecheck && npm test && VITE_DEMO=1 npm run build`; `cd backend && .venv/bin/python -m pytest`.

## Pendiente (no inventar)
WhatsApp, correo, redes, horario y punto de retiro, RUC, pasarela y datos bancarios, courier y tarifas, política de devoluciones,
tabla de medidas, stock real y pesos, confirmar IVA, fotos propias, logo original, ID de GA4.
