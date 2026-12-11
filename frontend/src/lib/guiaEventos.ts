/** Guía de los eventos GA4 de VELA: qué significa cada uno para la marca y cómo provocarlo en el boceto.
 *  La usan el panel «Eventos GA4» del prototipo y el documento PDF de eventos (scripts/generar_pdf_eventos.mjs). */
import type { Evento } from "./analytics";

export type Etapa = "Descubrir" | "Elegir" | "Comprar" | "Asesoría y contacto" | "Después de comprar" | "Campañas";

export interface GuiaEvento {
  evento: Evento;
  titulo: string;          // nombre en español
  etapa: Etapa;
  queMide: string;         // qué nos dice sobre la clienta de VELA
  pruebalo: string;        // pasos para verlo en el boceto
  ruta?: string;           // dónde empezar
  parametros: string;      // lo que envía (sin datos personales)
  clave?: boolean;         // evento clave (conversión) en GA4
}

export const ETAPAS: Etapa[] = ["Descubrir", "Elegir", "Comprar", "Asesoría y contacto", "Después de comprar", "Campañas"];

export const GUIA_EVENTOS: GuiaEvento[] = [
  // Descubrir
  { evento: "page_view", titulo: "Vista de página", etapa: "Descubrir", ruta: "/",
    queMide: "Qué páginas de VELA se visitan: inicio, estilos, mini blogs, Nosotros.",
    pruebalo: "Acepta las cookies y navega a cualquier página.", parametros: "page_path, page_title" },
  { evento: "view_item_list", titulo: "Ver una lista de vestidos", etapa: "Descubrir", ruta: "/vestidos",
    queMide: "Qué estilo atrae más: Casuales, Frescos y fluidos, Románticos, Elegantes o Conjuntos, y si los Favoritos del inicio funcionan.",
    pruebalo: "Abre «Vestidos» o un estilo desde el menú.", parametros: "item_list_name, items" },
  { evento: "select_item", titulo: "Elegir un vestido de la lista", etapa: "Descubrir", ruta: "/vestidos",
    queMide: "Qué vestido despierta interés y desde qué lista (estilo, Favoritos, Completa tu mirada, búsqueda).",
    pruebalo: "Haz clic en cualquier tarjeta de vestido.", parametros: "item_list_name, items (con posición)" },
  { evento: "search", titulo: "Búsqueda", etapa: "Descubrir", ruta: "/buscar",
    queMide: "Qué buscan las clientas con sus propias palabras (lino, floral, negro…): ideas para nuevos vestidos.",
    pruebalo: "Usa el buscador de la cabecera, por ejemplo «lino».", parametros: "search_term" },
  { evento: "filter_apply", titulo: "Filtrar", etapa: "Descubrir", ruta: "/vestidos",
    queMide: "Qué talla (S, M, L, XL) y qué presupuesto buscan: ayuda a decidir el stock por talla.",
    pruebalo: "En «Vestidos», toca una talla o mueve el precio máximo.", parametros: "tipo_filtro, valor, item_list_name" },
  { evento: "sort_apply", titulo: "Ordenar", etapa: "Descubrir", ruta: "/vestidos",
    queMide: "Si la clienta ordena por precio: sensibilidad al precio (la colección va de $24,99 a $39,99).",
    pruebalo: "En «Vestidos», cambia «Ordenar por».", parametros: "orden, item_list_name" },
  // Elegir
  { evento: "view_item", titulo: "Ver la ficha del vestido", etapa: "Elegir", ruta: "/producto/vestido-perla",
    queMide: "Qué vestidos se miran a detalle: comparado con las ventas muestra si la foto o el precio frenan.",
    pruebalo: "Abre cualquier vestido.", parametros: "value, items" },
  { evento: "select_size", titulo: "Elegir talla", etapa: "Elegir", ruta: "/producto/vestido-perla",
    queMide: "Qué talla y color eligen en cada vestido: la base para comprar stock real.",
    pruebalo: "En la ficha, toca un color y una talla.", parametros: "item_id, item_name, item_variant (talla · color)" },
  { evento: "size_guide_view", titulo: "Abrir la guía de tallas", etapa: "Elegir", ruta: "/producto/vestido-perla",
    queMide: "Cuántas clientas dudan de su talla: si es alto, urge publicar la tabla de medidas.",
    pruebalo: "En la ficha, pulsa «Guía de tallas».", parametros: "item_id, item_name, pagina_origen" },
  // Comprar
  { evento: "add_to_cart", titulo: "Agregar al carrito", etapa: "Comprar", ruta: "/producto/vestido-perla",
    queMide: "Intención real de compra por vestido, talla y color.",
    pruebalo: "En la ficha, elige talla y pulsa «Agregar al carrito».", parametros: "value, items" },
  { evento: "view_cart", titulo: "Ver el carrito", etapa: "Comprar", ruta: "/carrito",
    queMide: "Cuántas llegan a revisar su compra.",
    pruebalo: "Pulsa «Ver carrito» o el ícono de la bolsa.", parametros: "value, items" },
  { evento: "remove_from_cart", titulo: "Quitar del carrito", etapa: "Comprar", ruta: "/carrito",
    queMide: "Vestidos que se abandonan: posible duda de talla o precio.",
    pruebalo: "En el carrito, baja la cantidad o quita un vestido.", parametros: "value, items" },
  { evento: "begin_checkout", titulo: "Iniciar la compra", etapa: "Comprar", ruta: "/carrito", clave: true,
    queMide: "Decisión de compra: la clienta pasa al pago.",
    pruebalo: "En el carrito, pulsa «Continuar con la compra».", parametros: "value, items" },
  { evento: "add_shipping_info", titulo: "Elegir la entrega", etapa: "Comprar", ruta: "/checkout",
    queMide: "Envío a domicilio o retiro en Riobamba, y en qué zona: ayuda a negociar con el courier.",
    pruebalo: "En el checkout, completa tus datos y la entrega.", parametros: "value, shipping_tier, items" },
  { evento: "add_payment_info", titulo: "Elegir forma de pago", etapa: "Comprar", ruta: "/checkout",
    queMide: "Si prefieren tarjeta o transferencia: guía la elección de la pasarela.",
    pruebalo: "En el checkout, elige el pago y confirma el pedido.", parametros: "value, payment_type, items" },
  { evento: "purchase", titulo: "Compra confirmada", etapa: "Comprar", ruta: "/checkout", clave: true,
    queMide: "La venta. Solo se registra con el pago confirmado, nunca antes.",
    pruebalo: "Termina el checkout con tarjeta y pulsa «Simular pago aprobado».", parametros: "transaction_id (VEL-…), value, shipping, items" },
  // Asesoría y contacto
  { evento: "whatsapp_click", titulo: "Pedir asesoría por WhatsApp", etapa: "Asesoría y contacto", ruta: "/contacto", clave: true,
    queMide: "Clientas que piden ayuda personal (TALLA, ESTILO o LOOK) y desde dónde.",
    pruebalo: "Se activa cuando VELA entregue su número de WhatsApp (hoy está [Pendiente]).", parametros: "ubicacion, palabra" },
  { evento: "generate_lead", titulo: "Mensaje de contacto", etapa: "Asesoría y contacto", ruta: "/contacto", clave: true,
    queMide: "Clientas que escriben por el formulario: contactos para responder.",
    pruebalo: "En Contacto, envía el formulario (en el boceto no se guarda).", parametros: "formulario" },
  // Después de comprar
  { evento: "order_tracking", titulo: "Seguir un pedido", etapa: "Después de comprar", ruta: "/seguimiento",
    queMide: "Cuántas consultan su pedido: si son muchas, conviene avisar más por correo.",
    pruebalo: "En «Seguir mi pedido», busca con el código VEL- y tu correo.", parametros: "resultado" },
  { evento: "page_not_found", titulo: "Página no encontrada", etapa: "Después de comprar", ruta: "/no-existe",
    queMide: "Enlaces rotos (por ejemplo, de Instagram) que hay que corregir.",
    pruebalo: "Abre una dirección que no exista.", parametros: "page_path" },
  // Campañas
  { evento: "view_promotion", titulo: "Ver la promoción de temporada", etapa: "Campañas",
    queMide: "Alcance de la ventana de temporada («Vestidos para cada celebración»).",
    pruebalo: "Apagada en el boceto: se activa en negocio.json con fechas y oferta.", parametros: "promotion_id, promotion_name, creative_slot" },
  { evento: "select_promotion", titulo: "Clic en la promoción", etapa: "Campañas",
    queMide: "Si la promoción convence: clics sobre vistas.",
    pruebalo: "Igual que la anterior: requiere activar la temporada.", parametros: "promotion_id, promotion_name, creative_slot" },
];

const porNombre = new Map(GUIA_EVENTOS.map((g) => [g.evento as string, g]));
export const guiaDe = (nombre: string) => porNombre.get(nombre);
