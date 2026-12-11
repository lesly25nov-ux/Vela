# fondo_neutro.py: fotos con fondo neutro uniforme

Recorta a la persona o el producto con IA (rembg, modelo `birefnet-portrait`) y lo coloca en un lienzo cuadrado de
2000 × 2000 px con fondo marfil `#F2EEE8` y una sombra suave bajo los pies.

```
python3 -m venv venv && venv/bin/pip install "rembg[cpu]" pillow
venv/bin/python fondo_neutro.py birefnet-portrait salida/ fotos/*.jpg
```

- Para otra marca, cambia `BG = (242, 238, 232)` por el color de fondo de la nueva identidad.
- `FILL = 0.86` es la altura de la figura respecto al lienzo.
- Para productos sin persona, usa el modelo `isnet-general-use`.
- Revisa cada foto: en bordes finos (pelo, encaje) la IA puede fallar.
