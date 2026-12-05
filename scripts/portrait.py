"""Print the constructed portrait as a regular lattice of white dots."""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from portrait_relief import draw_portrait

assets = Path(__file__).resolve().parents[1] / "src/assets"
light = draw_portrait()
height, width = light.shape

# One luminance value per lattice cell. The shader and poster use the same
# centers, brightness and radii, so switching renderers keeps the face still.
cols, rows = 164, 205
values = np.rint(cv2.resize(np.clip(light, 0, 1), (cols, rows),
                            interpolation=cv2.INTER_AREA)*255).astype(np.uint8)
values[values < 4] = 0
(assets / "portrait-grid.bin").write_bytes(
    np.array([cols, rows], dtype="<u2").tobytes() + values.tobytes())

# Integrate a circular ink spot over each pixel of the static first frame.
scale = 3
yp, xp = np.mgrid[:height*scale, :width*scale].astype(np.float32)
gx = (xp+.5)*cols/(width*scale)
gy = (yp+.5)*rows/(height*scale)
lum = values[gy.astype(int), gx.astype(int)] / 255
radius = .21 + .275*np.sqrt(lum)
spot = (gx%1-.5)**2 + (gy%1-.5)**2 < radius**2
print_image = np.where(spot, 255*lum**.64, 0).astype(np.uint8)
Image.fromarray(print_image).resize((width,height), Image.Resampling.LANCZOS).save(
    assets/"portrait.png", optimize=True)
