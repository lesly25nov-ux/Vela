export interface Imagen {
  archivo: string;
  orden: number;
  alt: string;
  base: string;
  anchos: number[];
  ancho: number;
  alto: number;
}

export interface Variante {
  sku: string;
  talla: string | null;
  color: string | null;
  precio: number | null;
  stock: number | null;
}

export interface Producto {
  id: string;
  nombre: string;
  slug: string;
  categoria: string;
  categoria_nombre: string;
  descripcion_corta: string;
  descripcion_larga: string;
  precio: number;
  precio_anterior: number | null;
  moneda: string;
  especificaciones: string[];
  peso_kg: number | null;
  cuidados: string | null;
  etiquetas: string[];
  seo_titulo: string | null;
  seo_descripcion: string | null;
  destacado: boolean;
  estado: string;
  variantes: Variante[];
  imagenes: Imagen[];
  preguntas: { pregunta: string; respuesta: string }[];
}

export interface Categoria {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string;
  orden: number;
}

export interface Zona {
  id: "retiro" | "riobamba" | "nacional";
  nombre: string;
  costo: number | null;
  provincias: string[];
  tiempo: string | null;
}

export interface Negocio {
  nombre: string;
  marca_legal: string;
  razon_social: string | null;
  ruc: string | null;
  eslogan: string;
  subtitulo: string;
  propuesta_valor: string;
  url_sitio: string;
  ciudad: string;
  provincia: string;
  direccion: string | null;
  telefono_whatsapp: string | null;
  correo: string | null;
  redes: { instagram: string | null; tiktok: string | null; facebook: string | null };
  horario: { dias: string | null; apertura: string | null; cierre: string | null; schema: string | null };
  palabras_whatsapp: { palabra: string; para: string }[];
  iva: { tasa: number; precios_incluyen_iva: boolean };
  pagos: { metodos: string[]; pasarela: string | null; pasarela_contratada: boolean };
  envios: {
    courier: string | null;
    tarifas_provisionales: boolean;
    zonas: Zona[];
    envio_gratis_desde: number | null;
  };
  devoluciones: { politica: string; plazo_dias: number | null };
  provincias_ecuador: string[];
  guia_tallas: { unidad: string; tallas: string[]; medidas: Record<string, { busto: number; cintura: number; cadera: number; largo: number }> | null };
  /** Prototipo de presentación: fotos genéricas, stock de demostración y pago simulado. */
  boceto?: boolean;
  temporada: {
    activa: boolean; id: string; titulo: string; texto: string;
    desde: string | null; hasta: string | null; oferta: string | null; enlace: string; boton: string;
  };
  pendientes: string[];
}
