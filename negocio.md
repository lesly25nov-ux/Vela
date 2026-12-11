# VELA — ficha del negocio (Fase 0)

Fuente: sitio web en PDF (`vela-sitio-web.pdf` y `vela-sitio-web_merged.pdf`, con 10 fichas de catálogo),
plantilla Excel de la marca y respuestas del usuario. Estado: **boceto de presentación**.
Regla: no se inventan datos; lo que falta aparece en la web como **[PENDIENTE]**.

## A · Identidad
| Tema | Dato |
|---|---|
| Nombre comercial | VELA |
| Eslogan | «Tu estilo, tu esencia» |
| Qué vende | Vestidos casuales para mujer (y un conjunto y un enterizo) |
| Propuesta | Vestidos que combinan comodidad, elegancia y personalidad, para el día a día y ocasiones especiales |
| Operación | Riobamba, Chimborazo, Ecuador. Tienda en línea con envíos a todo el país |
| Valores (PDF) | Elegancia, Feminidad, Comodidad, Confianza (más Modernidad en la cinta de inicio) |
| Logotipo | Redibujado en SVG desde el PDF (`frontend/public/img/marca/`, script `scripts/generar_logo.py`). Archivo original [PENDIENTE] |
| Colores (medidos del PDF) | Vino #5C1F26, fondo crema #F9F8F4, negro #121212, oro #C5A059 (solo decorativo), bandas #F4EFEB |
| Tipografías | Cormorant Garamond (títulos) y Manrope (texto) |

## B · Operación
| Tema | Dato |
|---|---|
| Venta | Carrito y pago en la tienda web (decisión del usuario) |
| Formas de pago | Tarjeta (pasarela [PENDIENTE]) y transferencia (datos bancarios [PENDIENTE]) |
| Envíos | A todo Ecuador. Courier, costos y tiempos [PENDIENTE]: en la web se muestra «por confirmar» y no se suma |
| Retiro | «Retiro en Riobamba» gratis; punto y horario [PENDIENTE] (¿hay local físico?) |
| Devoluciones | Política y plazo [PENDIENTE] |
| Tallas | S, M, L y XL; tabla de medidas [PENDIENTE] |
| Precios | $24.99 a $39.99, en USD. Se asumen con IVA incluido (15 %) [POR CONFIRMAR] |
| WhatsApp | Número [PENDIENTE] (el del PDF, +593 99 123 4567, parece de ejemplo). Palabras clave sugeridas: TALLA, ESTILO, LOOK |

## C · Catálogo
20 productos en 5 estilos agrupados (decisión del usuario):

| Estilo | Productos |
|---|---|
| Casuales | P01 Camisero, P03 Mezclilla, P05 Punto rib, P07 Playera oversize |
| Frescos y fluidos | P04 Midi de lino, P06 Bohemio de niveles, P10 Smock, P15 Violeta |
| Románticos | P02 Cruzado floral, P09 Midi de lunares, P12 Zoe, P13 Mía, P18 Aurora |
| Elegantes | P08 Slip dress de satén, P11 Perla, P14 Alma, P16 Lía, P19 Marisol |
| Conjuntos y enterizos | P17 Conjunto Camila, P20 Enterizo Lezly |

## Decisiones del boceto
- Fotos: genéricas de referencia, recortadas del PDF (el ícono de corazón se quitó y se amplió la resolución). Parecen generadas por IA: **reemplazar por fotos propias antes de vender**.
- Stock: de demostración (5 por variante). En el Excel el stock queda vacío, a propósito.
- Pago: simulado (`VITE_DEMO=1`). Nada se cobra.
- Diseño: sigue el sitio en PDF (hero con arco, cinta de valores, tendencias, favoritos, estilos, mini blogs, bloque vino).

## [PENDIENTE]
La lista viva está en `content/negocio.json` → `pendientes`.
