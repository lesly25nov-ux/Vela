/** Mini blogs de VELA. Textos transcritos tal cual del sitio en PDF que entregó el equipo (04/12/2026).
 *  Las fotos son genéricas de referencia (boceto). Para agregar un artículo, copia un bloque y cambia el slug. */
export interface Articulo {
  slug: string;
  titulo: string;
  resumen: string;
  fecha: string;          // AAAA-MM-DD
  minutos: number;
  foto: string;           // base en /img/sitio, sin extensión
  alt: string;
  parrafos: string[];
  enlace: { ruta: string; texto: string };
}

export const articulos: Articulo[] = [
  {
    slug: "como-combinar-vestidos-casuales-oficina-fin-de-semana",
    titulo: "Cómo combinar vestidos casuales para la oficina y el fin de semana",
    resumen: "Un mismo vestido, dos personalidades: la clave está en los accesorios y las capas correctas.",
    fecha: "2026-01-10", minutos: 4, foto: "blog-oficina",
    alt: "Mujer con falda clara caminando por una plaza de la ciudad",
    parrafos: [
      "El verdadero lujo de un buen vestido casual es su versatilidad: con los accesorios adecuados puede pasar de una reunión a un paseo de domingo sin intervención alguna. El secreto está en tres factores: el calzado, las capas y la joyería.",
      "Para la oficina, la fórmula es la estructura. Un vestido camisero con mocasines y un blazer en tono beige transmite orden y confianza. Si el vestido es ajustado de punto rib, un saco largo en color crema alarga la silueta y eleva cualquier look ejecutivo.",
      "Para el fin de semana, la fórmula se relaja. Cambia los mocasines por tenis blancos o sandalias planas, anuda una chaqueta de mezclilla en la cintura y deja que los estampados florales o los niveles bohemios protagonicen.",
      "Nuestra recomendación VELA: empieza por el vestido midi de lino, la pieza más versátil de la colección. Con zapatillas y un tote bag es paseo; con sandalias de cuero y aros dorados es brunch; con blazer es oficina. Un vestido, tres vidas.",
    ],
    enlace: { ruta: "/producto/vestido-midi-de-lino", texto: "Ver el vestido midi de lino" },
  },
  {
    slug: "tendencias-tonos-nude-y-vino",
    titulo: "Tendencias: tonos nude y vino para esta temporada",
    resumen: "La paleta VELA nace de tonos que favorecen a todas las pieles: del beige cálido al vino profundo.",
    fecha: "2026-01-05", minutos: 3, foto: "blog-nude-vino",
    alt: "Mujer con vestido ajustado color vino apoyada en una baranda de madera",
    parrafos: [
      "Esta temporada la paleta cálido-neutra domina: beige, crema y nude se convierten en lienzo perfecto, mientras el vino y el rosa palo aparecen como acentos que aportan profundidad y carácter.",
      "El nude no es un solo color: es una familia. Beige arena, crema de seda y café con leche conviven en armarios inteligentes porque combinan entre sí sin esfuerzo. Un vestido en estos tonos funciona como una base neutra que multiplica tus opciones de accesorios.",
      "El vino, por su parte, es el neutro de la personalidad. Un vestido ajustado de punto rib en vino o un slip dress de satén en ese tono se convierte en protagonista absoluto con el más mínimo accesorio dorado.",
      "Nuestra sugerencia: si eres de tonos suaves, un smock rosa palo con accesorios dorados; si prefieres impacto, el midi de lunares en negro con labios vino. La elegancia no grita: susurra en la paleta correcta.",
    ],
    enlace: { ruta: "/categoria/elegantes", texto: "Ver vestidos elegantes" },
  },
  {
    slug: "la-elegancia-del-lino-en-el-clima-de-ecuador",
    titulo: "La elegancia del lino en el clima de Ecuador",
    resumen: "Transpirable, atemporal y con carácter propio: por qué el lino es la tela ideal para vestirse bien a cualquier altura.",
    fecha: "2025-12-28", minutos: 4, foto: "blog-lino",
    alt: "Mujer con vestido verde limón de lino en un campo de girasoles",
    parrafos: [
      "Vestirse elegante cuando el sol aprieta es todo un arte, y el lino es su materia prima. Esta fibra natural transpira, refracta la luz y se seca rápido: funciona igual en las tardes cálidas de la Costa que en las mañanas frescas de Riobamba.",
      "A diferencia de otras telas, el lino mejora con el tiempo. Se suaviza con cada lavada y esas ligeras arrugas que aparecen no son un defecto: son su firma de autenticidad, un aire relajado que solo tienen las telas naturales.",
      "Para el clima ecuatoriano recomendamos siluetas midi con corte holgado, como nuestro vestido midi de lino: la circulación de aire hace la diferencia y el largo midi protege del sol sin recalentar.",
      "El cuidado es simple: lavado suave en agua fría, secado a la sombra y planchado con la prenda ligeramente húmeda. Así tu vestido de lino te acompañará por temporadas, volviéndose más tuyo con cada uso.",
    ],
    enlace: { ruta: "/categoria/frescos-y-fluidos", texto: "Ver vestidos frescos y fluidos" },
  },
  {
    slug: "guia-de-tallas-y-siluetas",
    titulo: "Guía de tallas y siluetas: encuentra tu vestido ideal",
    resumen: "Conocer tu silueta es la mitad del camino. Te contamos qué estilo de VELA te va a querer bien de primera.",
    fecha: "2025-12-20", minutos: 5, foto: "blog-tallas",
    alt: "Mujer con vestido estampado de flores pequeñas junto a un sofá color terracota",
    parrafos: [
      "Elegir bien no es cuestión de tendencias sino de silueta y comodidad. Cada cuerpo tiene su lógica, y la colección VELA pensó en todas: holgadas, estructuradas, vaporosas y ajustadas conviven en el mismo catálogo.",
      "Si buscas marcar cintura, los cortes cruzados y los camiseros con cinturón son tus aliados: definen la zona media y estilizan la figura de forma natural.",
      "Si prefieres comodidad total, el oversize tipo playera y el smock caen bien en todas las siluetas: su holgura no marca y el largo sobre la rodilla alarga visualmente las piernas.",
      "¿Entre dos tallas? Nuestra regla VELA: en tejidos elásticos como el punto rib quédate con tu talla habitual; en telas fluidas como el lino o el rayón bohemio, si te gusta más relajado sube una talla. Y siempre puedes escribirnos por WhatsApp: te asesoramos personalmente para que tu vestido te quiera bien de primera.",
    ],
    enlace: { ruta: "/guia-de-tallas", texto: "Ver la guía de tallas" },
  },
];

export const articuloPorSlug = (slug: string) => articulos.find((a) => a.slug === slug);

export function fechaLarga(iso: string): string {
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
}
