"""Redibuja el logo de VELA en SVG a partir de la portada del sitio en PDF: una vela (línea recta + curva) en dorado
y la palabra VELA en Cormorant Garamond convertida a trazos (no depende de fuentes instaladas).
Uso: python scripts/generar_logo.py RUTA/cormorant-garamond-latin-500-normal.woff2
Necesita: pip install fonttools brotli"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

SALIDA = Path(__file__).resolve().parent.parent / "frontend" / "public" / "img" / "marca"
ORO, NOCHE, CREMA = "#C5A059", "#161414", "#F9F8F4"
font = TTFont(sys.argv[1])
gs, cmap = font.getGlyphSet(), font.getBestCmap()
UPM = font["head"].unitsPerEm

def palabra(texto, alto_cap, espaciado, x0=0, y_base=0):
    """Devuelve (path_d, ancho) de un texto en mayúsculas con tracking."""
    esc = alto_cap / 630  # altura de mayúscula aprox. 630/1000 en Cormorant
    esc *= 1000 / UPM
    pen = SVGPathPen(gs); x = x0; ds = []
    for ch in texto:
        g = cmap[ord(ch)]
        p = SVGPathPen(gs)
        gs[g].draw(TransformPen(p, (esc, 0, 0, -esc, x, y_base)))
        ds.append(p.getCommands())
        x += gs[g].width * esc + espaciado
    return " ".join(ds), x - espaciado - x0

# Vela: recta diagonal y curva que se unen abajo (proporciones de la portada del PDF)
def vela(x, y, alto, trazo):
    k = alto / 838
    P = lambda a, b: f"{x + a * k:.1f},{y + b * k:.1f}"
    recta = f"M{P(0, 0)} L{P(496, 838)}"
    curva = f"M{P(198, 140)} C{P(204, 430)} {P(300, 525)} {P(392, 640)} C{P(470, 740)} {P(496, 790)} {P(496, 838)}"
    return (f'<path d="{recta}" fill="none" stroke="{ORO}" stroke-width="{trazo}" stroke-linecap="round"/>'
            f'<path d="{curva}" fill="none" stroke="{ORO}" stroke-width="{trazo}" stroke-linecap="round"/>'), 496 * k

def horizontal(color_texto, nombre):
    marca, w = vela(2, 4, 52, 2.6)
    d, ancho = palabra("VELA", 34, 15, x0=w + 22, y_base=46)
    W = w + 22 + ancho + 4
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 60" width="{W:.0f}" height="60" role="img" aria-label="VELA">'
           f'{marca}<path d="{d}" fill="{color_texto}"/></svg>')
    (SALIDA / nombre).write_text(svg, encoding="utf-8")
    return W

def apilado(fondo, color_texto, nombre, lema=True):
    W, H = 600, 600
    d, ancho = palabra("VELA", 120, 22, y_base=0)
    x0 = (W - ancho) / 2
    d, _ = palabra("VELA", 120, 22, x0=x0, y_base=330)
    marca, _w = vela(x0 - 30, 150, 400, 6)
    extra = ""
    if lema:
        dl, al = palabra("TU ESTILO, TU ESENCIA", 17, 9, y_base=0)
        dl, _ = palabra("TU ESTILO, TU ESENCIA", 17, 9, x0=(W - al) / 2, y_base=420)
        extra = f'<path d="{dl}" fill="{ORO}"/>'
    rect = f'<rect width="{W}" height="{H}" fill="{fondo}"/>' if fondo else ""
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="VELA, tu estilo, tu esencia">'
           f'{rect}{marca}<path d="{d}" fill="{color_texto}"/>{extra}</svg>')
    (SALIDA / nombre).write_text(svg, encoding="utf-8")

def icono():
    marca, _ = vela(140, 76, 360, 24)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
           f'<rect width="512" height="512" rx="96" fill="{NOCHE}"/>{marca}</svg>')
    (SALIDA / "icono.svg").write_text(svg, encoding="utf-8")

SALIDA.mkdir(parents=True, exist_ok=True)
print("ancho horizontal:", round(horizontal(NOCHE, "logo-vela.svg")))
horizontal(CREMA, "logo-vela-claro.svg")
apilado(NOCHE, CREMA, "logo-vela-portada.svg")
icono()
print("listo:", sorted(p.name for p in SALIDA.iterdir()))
