"""Prepara el Excel maestro de VELA a partir de la plantilla que entregó el equipo.

Uso (desde la raíz):  python3 scripts/preparar_excel_vela.py RUTA/Plantilla-catalogo-tienda_7.xlsx

Qué hace (decisiones del equipo, 11/12/2026):
- 5 categorías agrupadas (la plantilla traía 20, una por vestido).
- P01–P10: precios del Excel y del sitio en PDF. P11–P20: nombres y precios del catálogo en PDF
  (Perla, Zoe, Mía, Alma, Violeta, Lía, Camila, Aurora, Marisol, Lezly); textos reescritos según la foto.
- Los precios se publican tal como aparecen en el material de VELA: «¿incluye IVA?» = Sí (POR CONFIRMAR).
- Compra con carrito y pago en la web: se quitan las frases «compra por WhatsApp».
- Fotos: genéricas de los PDF (boceto). Derechos = No. Stock y peso quedan VACÍOS: no se inventan.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import openpyxl

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = Path(sys.argv[1])
DESTINO = RAIZ / "catalogo" / "Catalogo-tienda-completo.xlsx"

CATEGORIAS = [
    ("C01", "Casuales", "Vestidos casuales para resolver el día con estilo: camiseros, de mezclilla, de punto y oversize. "
     "Son prendas cómodas que acompañan una jornada completa, de la oficina al café de la tarde, y se combinan con tenis, "
     "botines o sandalias. En VELA buscamos que cada vestido combine comodidad, estilo y personalidad. Elige tu talla y color, "
     "agrégalo al carrito y recíbelo en cualquier ciudad del Ecuador."),
    ("C02", "Frescos y fluidos", "Vestidos de telas ligeras y caída fluida: lino natural, rayón y algodón con niveles y frunces. "
     "Son ideales para los días de sol en la Sierra y la Costa, para escapadas al campo y para quienes prefieren siluetas "
     "que no aprietan. Combínalos con sandalias de cuero, alpargatas o botas bajas y accesorios dorados. "
     "Elige tu talla y color y compra en línea con envío a todo el Ecuador."),
    ("C03", "Románticos", "Vestidos con estampados florales, lunares, lazos y volantes para quienes disfrutan de un estilo "
     "femenino y delicado. Funcionan para paseos, almuerzos especiales y reuniones con amigas, y cambian de carácter con "
     "un accesorio: sandalias planas de día y tacón bajo para la tarde. Elige tu talla y color, agrégalo al carrito "
     "y te lo enviamos a cualquier ciudad del Ecuador."),
    ("C04", "Elegantes", "Vestidos de líneas limpias y telas con brillo suave para cenas, eventos y salidas especiales: "
     "satén, cortes al cuerpo, escotes asimétricos y mangas abullonadas. Son piezas que elevan cualquier ocasión sin perder "
     "comodidad. Combínalas con tacones, aros dorados y un bolso pequeño. Elige tu talla y color y compra en línea con "
     "envío a todo el Ecuador."),
    ("C05", "Conjuntos y enterizos", "Conjuntos de dos piezas y enterizos para cuando quieres la presencia de un vestido con "
     "la comodidad de un pantalón. Tienen cintura alta con cinturón y pierna ancha que estiliza la figura. Funcionan para "
     "la oficina, una reunión o una cena con solo cambiar los zapatos. Elige tu talla, agrégalo al carrito y recíbelo en "
     "cualquier ciudad del Ecuador."),
]

CAT_DE = {"P01": "Casuales", "P03": "Casuales", "P05": "Casuales", "P07": "Casuales",
          "P04": "Frescos y fluidos", "P06": "Frescos y fluidos", "P10": "Frescos y fluidos", "P15": "Frescos y fluidos",
          "P02": "Románticos", "P09": "Románticos", "P12": "Románticos", "P13": "Románticos", "P18": "Románticos",
          "P08": "Elegantes", "P11": "Elegantes", "P14": "Elegantes", "P16": "Elegantes", "P19": "Elegantes",
          "P17": "Conjuntos y enterizos", "P20": "Conjuntos y enterizos"}

DESTACADOS = {"P04", "P02", "P11", "P14", "P18", "P09", "P19", "P06"}

# P11–P20: nombre, precio (catálogo PDF), color visible en la foto (código SKU), desc. corta, desc. larga,
# especificaciones (solo lo que se ve en la foto), etiquetas, título SEO, descripción SEO y texto alternativo.
NUEVOS = {
    "P11": ("Vestido Perla", 32.99, ("Azul marino", "AZM"),
            "Vestido Perla azul marino de escote cuadrado, mangas abullonadas y falda con vuelo. Un clásico femenino para salidas, almuerzos y reuniones.",
            "El vestido Perla es de esos que se eligen sin pensarlo dos veces. Su escote cuadrado enmarca el rostro, las mangas "
            "abullonadas le dan un aire romántico y la falda con vuelo acompaña cada paso con movimiento. El azul marino lo vuelve "
            "fácil de combinar y elegante a cualquier hora. De día queda bien con sandalias planas y un bolso de mano claro; para la "
            "tarde, con tacón bajo y aros dorados. Es una pieza pensada para salidas, almuerzos especiales y reuniones informales, "
            "con la comodidad de un vestido corto que no necesita mucho más para verse completo.",
            "Escote cuadrado; mangas cortas abullonadas; cintura marcada; falda corta con vuelo. (Tela y medidas por confirmar.)",
            "vestido azul marino, vestido con vuelo, escote cuadrado, mangas abullonadas, vestido para mujer",
            "Vestido Perla azul marino con mangas abullonadas | VELA",
            "Vestido Perla azul marino con escote cuadrado, mangas abullonadas y falda con vuelo. Tallas S a XL. Envíos a todo Ecuador.",
            "Mujer con vestido corto azul marino de escote cuadrado, mangas abullonadas y falda con vuelo, de frente"),
    "P12": ("Vestido Zoe", 29.99, ("Verde oliva", "VOL"),
            "Vestido Zoe verde oliva de corte cruzado, lazo en la cintura y mangas abullonadas. Fresco y juvenil, con una abertura que da movimiento.",
            "Zoe es el vestido cruzado de la colección: un escote en V que estiliza, un lazo lateral que marca la cintura y mangas "
            "abullonadas con puño elástico que le dan un aire juvenil. La falda corta tiene una abertura delantera que acompaña el "
            "paso con naturalidad. El verde oliva es un tono suave que combina con blanco, crema, camel y dorado. Úsalo con "
            "sandalias de tiras y un bolso pequeño para el fin de semana, o con botines y una chaqueta corta en los días frescos de "
            "la Sierra. Un vestido para salidas casuales que se siente cómodo todo el día.",
            "Corte cruzado tipo wrap; escote en V; lazo en la cintura; mangas abullonadas con puño; falda corta con abertura. (Tela y medidas por confirmar.)",
            "vestido cruzado, vestido wrap, vestido verde oliva, mangas abullonadas, vestido juvenil",
            "Vestido Zoe cruzado verde oliva con lazo | VELA",
            "Vestido Zoe cruzado en verde oliva, con lazo en la cintura y mangas abullonadas. Tallas S a XL. Compra en línea en VELA, Ecuador.",
            "Mujer con vestido cruzado verde oliva, lazo en la cintura y mangas abullonadas, con bolso blanco"),
    "P13": ("Vestido Mía", 34.99, ("Floral rosa", "FRO"),
            "Vestido Mía con estampado floral rosa sobre fondo crema, escote corazón, mangas abullonadas y falda con vuelo. Romántico y alegre.",
            "Mía es el vestido más romántico de VELA. Su estampado de flores rosadas sobre fondo crema, el escote corazón y las "
            "mangas abullonadas crean una silueta delicada que se completa con una falda amplia con vuelo. Es perfecto para paseos, "
            "almuerzos en familia, cumpleaños y encuentros con amigas. Combínalo con sandalias nude y un bolso de mimbre para el día, "
            "o con tacón bajo y aretes pequeños para la tarde. Si quieres un look más relajado, agrégale una chaqueta de mezclilla "
            "y tenis blancos. Un vestido que transmite alegría sin perder elegancia.",
            "Estampado floral; escote corazón; mangas cortas abullonadas; cintura marcada; falda corta con vuelo. (Tela y medidas por confirmar.)",
            "vestido floral, vestido romántico, escote corazón, vestido con vuelo, vestido para mujer",
            "Vestido Mía floral con escote corazón | VELA",
            "Vestido Mía con estampado floral rosa, escote corazón y mangas abullonadas. Tallas S a XL. Compra en línea en VELA, Ecuador.",
            "Mujer con vestido corto de flores rosadas sobre fondo crema, escote corazón y mangas abullonadas"),
    "P14": ("Vestido Alma", 24.99, ("Vino", "VIN"),
            "Vestido Alma color vino de un solo hombro, corte al cuerpo y abertura lateral. Elegante y moderno para cenas, eventos y salidas especiales.",
            "Alma es el vestido de las noches especiales. Su escote asimétrico de un solo hombro, el corte al cuerpo con frunce "
            "lateral y la abertura en la falda crean una silueta elegante y moderna. El color vino es uno de los tonos insignia de "
            "VELA: profundo, cálido y favorecedor en todos los tonos de piel. Combínalo con sandalias de tacón, un clutch dorado y "
            "aros discretos para una cena o un evento; con botines negros y una chaqueta de cuero logras un look más urbano. Es una "
            "pieza que se lleva con seguridad y que no necesita mucho para destacar.",
            "Escote asimétrico de un solo hombro; corte al cuerpo; frunce lateral en la cintura; falda midi con abertura. (Tela y medidas por confirmar.)",
            "vestido vino, vestido un hombro, vestido elegante, vestido de noche, vestido para mujer",
            "Vestido Alma vino de un solo hombro | VELA",
            "Vestido Alma color vino de un solo hombro, corte al cuerpo y abertura lateral. Tallas S a XL. Envíos a todo el Ecuador.",
            "Mujer con vestido color vino de un solo hombro, ajustado y con abertura lateral, con bolso claro"),
    "P15": ("Vestido Violeta", 24.99, ("Lila", "LIL"),
            "Vestido Violeta lila de tirantes, cuerpo entallado y falda larga de niveles. Fresco y ligero para días de sol, paseos y reuniones.",
            "Violeta es puro movimiento. Su cuerpo entallado con tirantes finos y escote suave da paso a una falda larga de varios "
            "niveles que se mueve con cada paso. El color lila aporta frescura y luz, ideal para los días de sol, los paseos y las "
            "reuniones al aire libre. Úsalo con sandalias planas y un sombrero de ala ancha para un plan de campo, o con sandalias "
            "de tacón bajo y accesorios dorados para un evento de día. En la tarde fresca, un cárdigan crema completa el look. Un "
            "vestido que se siente ligero y se ve especial.",
            "Tirantes finos; cuerpo entallado; falda larga de niveles con vuelo. (Tela y medidas por confirmar.)",
            "vestido lila, vestido largo, falda de niveles, vestido de tirantes, vestido fresco",
            "Vestido Violeta lila largo de niveles | VELA",
            "Vestido Violeta lila de tirantes con falda larga de niveles, fresco y ligero. Tallas S a XL. Compra en línea en VELA, Ecuador.",
            "Mujer con vestido largo lila de tirantes y falda de varios niveles, de frente"),
    "P16": ("Vestido Lía", 27.99, ("Negro", "NEG"),
            "Vestido Lía negro de escote cuadrado, mangas abullonadas y botones al frente. Entallado y corto: el básico elegante que combina con todo.",
            "Lía es el vestido negro que toda mujer necesita. Su escote cuadrado y sus mangas abullonadas le dan un toque romántico, "
            "mientras que la línea de botones al frente y el corte entallado lo mantienen limpio y moderno. Es corto, cómodo y "
            "funciona igual en la oficina que en una cena. Combínalo con mocasines y un blazer crema para el trabajo, con tacones y "
            "un bolso estructurado para la noche, o con tenis blancos para un plan de fin de semana. Un básico elegante que se "
            "adapta a tu día y que vas a usar una y otra vez.",
            "Escote cuadrado; mangas cortas abullonadas; botones al frente; corte entallado; largo corto. (Tela y medidas por confirmar.)",
            "vestido negro, escote cuadrado, mangas abullonadas, vestido entallado, vestido básico",
            "Vestido Lía negro de escote cuadrado | VELA",
            "Vestido Lía negro de escote cuadrado, mangas abullonadas y botones al frente. Tallas S a XL. Compra en línea en VELA, Ecuador.",
            "Mujer con vestido corto negro de escote cuadrado, mangas abullonadas y botones, con bolso negro"),
    "P17": ("Conjunto Camila", 33.99, ("Crema", "CRE"),
            "Conjunto Camila crema: top corto de manga larga con abertura en el escote y pantalón ancho de tiro alto con cinturón. Moderno y versátil.",
            "Camila es el conjunto de dos piezas de VELA. El top corto de manga larga tiene un cuello alto con abertura en el escote "
            "que le da un detalle moderno, y el pantalón de tiro alto y pierna ancha, con cinturón de hebilla, estiliza la figura. "
            "El color crema transmite calma y elegancia, y combina con dorado, camel y negro. Úsalo completo con sandalias de tacón "
            "y un bolso de mimbre para un almuerzo, o separa las piezas: el pantalón con una blusa negra para la oficina y el top "
            "con jeans para el fin de semana. Dos prendas que multiplican tus opciones.",
            "Dos piezas: top corto de manga larga con abertura en el escote y pantalón ancho de tiro alto con cinturón. (Tela y medidas por confirmar.)",
            "conjunto crema, conjunto de dos piezas, pantalón ancho, top corto, conjunto para mujer",
            "Conjunto Camila crema: top y pantalón ancho | VELA",
            "Conjunto Camila crema de top corto y pantalón ancho de tiro alto con cinturón. Tallas S a XL. Compra en línea en VELA, Ecuador.",
            "Mujer con conjunto crema de top corto de manga larga y pantalón ancho con cinturón, con bolso de mimbre"),
    "P18": ("Vestido Aurora", 28.99, ("Verde oliva", "VOL"),
            "Vestido Aurora verde oliva de hombros descubiertos con volante, lazo en la cintura y falda de volantes en niveles. Femenino y fresco.",
            "Aurora tiene todo lo que hace especial a un vestido romántico: un escote de hombros descubiertos con volante, un lazo "
            "que marca la cintura y una falda corta con volantes en niveles que se mueve con gracia. El verde oliva le da un aire "
            "natural y fresco, perfecto para paseos, cumpleaños y reuniones de día. Combínalo con sandalias planas y un bolso "
            "blanco, o con alpargatas y un sombrero para un plan al aire libre. En las tardes frescas, una chaqueta corta de "
            "mezclilla completa el look. Un vestido femenino que se siente tan bien como se ve.",
            "Escote de hombros descubiertos con volante; lazo en la cintura; falda corta con volantes en niveles. (Tela y medidas por confirmar.)",
            "vestido hombros descubiertos, vestido de volantes, vestido verde oliva, vestido romántico, vestido corto",
            "Vestido Aurora de hombros descubiertos y volantes | VELA",
            "Vestido Aurora verde oliva de hombros descubiertos, lazo y falda de volantes. Tallas S a XL. Compra en línea en VELA, Ecuador.",
            "Mujer con vestido verde oliva de hombros descubiertos, lazo en la cintura y falda de volantes"),
    "P19": ("Vestido Marisol", 31.99, ("Rosa palo", "RPA"),
            "Vestido Marisol rosa palo de acabado satinado, escote drapeado y abertura lateral. Largo midi y caída fluida para cenas y eventos.",
            "Marisol tiene el brillo suave del satén y una caída que se desliza sobre el cuerpo. Su escote drapeado, los tirantes "
            "anchos y el corte al cuerpo crean una silueta elegante, y la abertura lateral en la falda midi le da movimiento. El "
            "rosa palo es delicado y luminoso, ideal para cenas, bodas de día, graduaciones y celebraciones. Combínalo con sandalias "
            "de tacón fino y un clutch dorado, o con un blazer crema y mocasines para una reunión de tarde. Un vestido que "
            "transmite feminidad y seguridad en cada paso.",
            "Acabado satinado; escote drapeado; tirantes anchos; corte al cuerpo; largo midi con abertura lateral. (Tela y medidas por confirmar.)",
            "vestido satinado, vestido rosa palo, escote drapeado, vestido midi, vestido de fiesta",
            "Vestido Marisol satinado rosa palo | VELA",
            "Vestido Marisol rosa palo satinado con escote drapeado y abertura lateral. Tallas S a XL. Compra en línea en VELA, Ecuador.",
            "Mujer con vestido midi satinado rosa palo de escote drapeado y abertura lateral, con bolso dorado"),
    "P20": ("Enterizo Lezly", 34.99, ("Negro", "NEG"),
            "Enterizo Lezly negro de escote cuadrado, mangas cortas y cinturón con hebilla. Pierna ancha y tiro alto: elegante y cómodo todo el día.",
            "Lezly es el enterizo que resuelve el día en una sola prenda. Su escote cuadrado y sus mangas cortas le dan un aire "
            "clásico, el cinturón con hebilla marca la cintura y la pierna ancha alarga la figura. El negro lo vuelve elegante y muy "
            "fácil de combinar. Úsalo con tacones y aros dorados para una cena, con mocasines y un blazer para la oficina, o con "
            "sandalias planas y un bolso de mano para el fin de semana. Tiene la presencia de un vestido con la comodidad de un "
            "pantalón, ideal para quienes buscan verse bien sin complicarse.",
            "Escote cuadrado; mangas cortas; cinturón con hebilla; tiro alto; pierna ancha. (Tela y medidas por confirmar.)",
            "enterizo negro, jumpsuit, pierna ancha, enterizo elegante, enterizo para mujer",
            "Enterizo Lezly negro de pierna ancha | VELA",
            "Enterizo Lezly negro de escote cuadrado, cinturón y pierna ancha. Tallas S a XL. Compra en línea en VELA, Riobamba, Ecuador.",
            "Mujer con enterizo negro de escote cuadrado, mangas cortas, cinturón y pierna ancha, con bolso negro"),
}

# Slug esperado de cada producto (P01–P10 se mantienen) para nombrar los archivos de foto.
TALLAS = ["S", "M", "L", "XL"]
AUTOR = "Foto genérica de referencia tomada del material del boceto (no es foto propia)"


def slug(t: str) -> str:
    import unicodedata
    t = unicodedata.normalize("NFKD", t.lower().strip()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def seo_sin_whatsapp(texto: str | None) -> str | None:
    if not texto:
        return texto
    for alt in ("Compra en línea con envío a todo Ecuador.", "Envíos a todo Ecuador.", "Compra en línea."):
        t = re.sub(r"(Elige talla y color y )?[Cc]ompra por WhatsApp\.|Pídelo por WhatsApp\.", alt, texto)
        t = t.replace(". Elige talla y color y " + alt.lower(), ". " + alt)
        if len(t) <= 155:
            return t
    return t[:155]


def main() -> None:
    wb = openpyxl.load_workbook(ORIGEN)
    wb["Configuracion"]["B2"] = "VELA"

    # --- Categorías ---
    ws = wb["Categorias"]
    for r in range(3, ws.max_row + 1):
        for c in (1, 2, 4, 5):
            ws.cell(r, c).value = None
    for i, (cid, nombre, desc) in enumerate(CATEGORIAS):
        r = 3 + i
        ws.cell(r, 1).value, ws.cell(r, 2).value, ws.cell(r, 4).value, ws.cell(r, 5).value = cid, nombre, desc, i + 1
        n = len(desc.split())
        assert 40 <= n <= 120, (nombre, n)

    # --- Productos ---
    ws = wb["Productos"]
    cab = {c.value: c.column for c in ws[1]}
    C = lambda prefijo: next(v for k, v in cab.items() if k and k.startswith(prefijo))
    fila_de = {}
    for r in range(3, ws.max_row + 1):
        pid = ws.cell(r, 1).value
        if pid in CAT_DE:
            fila_de[pid] = r
    for pid, r in fila_de.items():
        ws.cell(r, C("Categoría")).value = CAT_DE[pid]
        ws.cell(r, C("¿El precio incluye IVA")).value = "Sí"
        ws.cell(r, C("¿Destacado")).value = "Sí" if pid in DESTACADOS else "No"
        ws.cell(r, C("Estado")).value = "activo"
        if pid in NUEVOS:
            nombre, precio, _color, corta, larga, spec, etq, st, sd, _alt = NUEVOS[pid]
            assert 120 <= len(corta) <= 160, (pid, len(corta))
            assert 80 <= len(larga.split()) <= 200, (pid, len(larga.split()))
            assert len(st) <= 60 and len(sd) <= 155, (pid, len(st), len(sd))
            ws.cell(r, C("Nombre")).value = nombre
            ws.cell(r, C("Descripción corta")).value = corta
            ws.cell(r, C("Descripción larga")).value = larga
            ws.cell(r, C("Precio USD")).value = precio
            ws.cell(r, C("Especificaciones")).value = spec
            ws.cell(r, C("Etiquetas")).value = etq
            ws.cell(r, C("Título SEO")).value = st
            ws.cell(r, C("Descripción SEO")).value = sd
        else:
            c = C("Descripción SEO")
            ws.cell(r, c).value = seo_sin_whatsapp(ws.cell(r, c).value)
            c = C("Especificaciones")
            ws.cell(r, c).value = (ws.cell(r, c).value or "").replace(" Disponibilidad: bajo pedido.", "")

    # --- Variantes: se rehacen P11–P20 con S–XL y el color de la foto (stock vacío) ---
    ws = wb["Variantes"]
    filas = []
    for r in range(3, ws.max_row + 1):
        pid = ws.cell(r, 2).value
        if pid and pid not in NUEVOS:
            filas.append([ws.cell(r, c).value for c in (1, 2, 4, 5, 6, 7, 8, 9, 10)])
    for pid in sorted(NUEVOS):
        color, cod = NUEVOS[pid][2]
        for t in TALLAS:
            filas.append([f"{pid}-{t}-{cod}", pid, "Talla", t, "Color", color, None, None, None])
    for r in range(3, ws.max_row + 1):
        for c in (1, 2, 4, 5, 6, 7, 8, 9, 10):
            ws.cell(r, c).value = None
    for i, f in enumerate(filas):
        for c, v in zip((1, 2, 4, 5, 6, 7, 8, 9, 10), f):
            ws.cell(3 + i, c).value = v
    assert 3 + len(filas) <= 202

    # --- Imágenes: una foto principal por producto ---
    ws = wb["Imagenes"]
    nombres = {}
    for pid, r in fila_de.items():
        nombres[pid] = NUEVOS[pid][0] if pid in NUEVOS else wb["Productos"].cell(r, 2).value
    alts = {}
    for r in range(3, ws.max_row + 1):
        pid = ws.cell(r, 1).value
        if pid in CAT_DE and pid not in NUEVOS:
            alts[pid] = ws.cell(r, 7).value
    for r in range(3, ws.max_row + 1):
        for c in (1, 2, 3, 4, 5, 7, 9, 10, 11):
            ws.cell(r, c).value = None
    for i, pid in enumerate(sorted(CAT_DE)):
        r = 3 + i
        ws.cell(r, 1).value = pid
        ws.cell(r, 3).value = 1
        ws.cell(r, 4).value = "principal"
        ws.cell(r, 5).value = f"{pid.lower()}-{slug(nombres[pid])}-01.jpg"
        ws.cell(r, 7).value = NUEVOS[pid][9] if pid in NUEVOS else alts[pid]
        ws.cell(r, 9).value = AUTOR
        ws.cell(r, 10).value = "No"
        ws.cell(r, 11).value = "lista"

    # --- Preguntas: la compra ahora es con carrito y pago en la web ---
    ws = wb["Preguntas"]
    for r in range(3, ws.max_row + 1):
        if ws.cell(r, 3).value == "¿Cómo compro este vestido?":
            ws.cell(r, 4).value = ("Elige tu talla y color, agrégalo al carrito y completa tu pedido en el checkout con tarjeta "
                                   "o transferencia bancaria. Si tienes dudas de talla, escríbenos por WhatsApp.")
        if ws.cell(r, 3).value == "¿Este vestido está disponible de inmediato?":
            for c in (1, 3, 4):
                ws.cell(r, c).value = None

    DESTINO.parent.mkdir(exist_ok=True)
    wb.save(DESTINO)
    print("Excel listo:", DESTINO)


if __name__ == "__main__":
    main()
