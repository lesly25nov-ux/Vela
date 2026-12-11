"""Recorta a la modelo y la coloca en un lienzo cuadrado 2000x2000 con fondo neutro.
Uso: python fondo_neutro.py MODELO SALIDA_DIR foto1.jpg [foto2.jpg ...]"""
import sys, os
from PIL import Image, ImageFilter
from rembg import remove, new_session

MODEL, OUT = sys.argv[1], sys.argv[2]
FILES = sys.argv[3:]
SIZE = 2000
BG = (242, 238, 232)          # marfil cálido neutro
FILL = 0.86                    # alto de la figura respecto al lienzo
os.makedirs(OUT, exist_ok=True)
session = new_session(MODEL)

for f in FILES:
    im = Image.open(f).convert("RGB")
    cut = remove(im, session=session, post_process_mask=False)   # RGBA
    a = cut.getchannel("A").point(lambda v: 255 if v > 128 else 0)  # para el recorte de la caja
    bbox = a.getbbox()
    fig = cut.crop(bbox)
    scale = min(SIZE * FILL / fig.height, SIZE * 0.92 / fig.width)
    fig = fig.resize((round(fig.width * scale), round(fig.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGB", (SIZE, SIZE), BG)
    x = (SIZE - fig.width) // 2
    cortada = bbox[3] >= im.height - 3                   # la foto original corta los pies
    y = SIZE - fig.height if cortada else SIZE - fig.height - round(SIZE * 0.06)
    # sombra de contacto suave bajo los pies
    sh = Image.new("L", (SIZE, SIZE), 0)
    from PIL import ImageDraw
    d = ImageDraw.Draw(sh)
    cx, cy, w = SIZE // 2, y + fig.height, fig.width * 0.55
    d.ellipse([cx - w / 2, cy - 18, cx + w / 2, cy + 18], fill=70)
    sh = sh.filter(ImageFilter.GaussianBlur(28))
    if not cortada:
        canvas.paste(Image.new("RGB", (SIZE, SIZE), (200, 192, 182)), (0, 0), sh)
    canvas.paste(fig, (x, y), fig)
    name = os.path.splitext(os.path.basename(f))[0] + ".jpg"
    canvas.save(os.path.join(OUT, name), quality=90, optimize=True, progressive=True)
    print("ok", name, flush=True)
