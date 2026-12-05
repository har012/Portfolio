"""Print a robed traveler from ASCII type. All visible marks are font glyphs."""
from io import BytesIO
from math import cos, sin, pi
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
target = root / "src/assets/walker"
target.mkdir(exist_ok=True)
face = TTFont(root / "node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2")
face.flavor = None
buffer = BytesIO()
face.save(buffer)
buffer.seek(0)
font = ImageFont.truetype(buffer, 17)
cell, line = 10, 14
width, height = 230, 306

# Heel strike, recoil, passing and high point, followed by the other foot.
# Each ankle path shares a baseline during stance and lifts on the return.
feet = [(4.2,0), (2.1,0), (0,0), (-2.1,0), (-4.2,-.25),
        (-3.5,-1.2), (-.5,-1.65), (2.7,-.9)]

def print_pose(index=None):
    image = Image.new("RGBA", (width,height))
    pen = ImageDraw.Draw(image)
    phase = 0 if index is None else index * pi/4
    bob = 0 if index is None else .23*cos(2*phase-.7)
    sway = 0 if index is None else sin(phase)*.18

    def text(col, row, letters, shade=240):
        # Whitespace stays transparent when one pose layer crosses another.
        for i, glyph in enumerate(letters):
            if glyph != " ":
                pen.text((round((col+i)*cell),round(row*line)), glyph,
                         font=font, anchor="lt", fill=(255,255,255,shade),
                         stroke_width=0)

    for far in (True,False):
        if index is None:
            dx,lift = (-1.4,0) if far else (1,0)
        else:
            dx,lift = feet[(index + (4 if far else 0)) % 8]
        hip = 9.8 if far else 11.3
        toe = hip + dx
        knee = hip + dx*.48 + max(0,-lift)*1.2
        shade = 140 if far else 248
        text(knee, 15.2+bob, "%#", shade)
        for j in range(1,4):
            t = j/3
            axis = knee+(toe-knee)*t
            glyphs = "/:" if toe < knee-.6 else ("\\|" if toe>knee+.6 else "||")
            text(axis, 15.2+bob+(3.75+lift-bob)*t, glyphs, shade)
        text(toe-.2,19.45+lift,"L==",shade)

    cloak = [
        (9,6.35, r"/#@%\>"),
        (7.6,7.3, r"/%&@#\\"),
        (7.3,8.25, r"/%#@&&\;"),
        (7,9.22, r"/%&#%@|:"),
        (6.8,10.2, r"/@%#&%||;"),
        (6.5,11.17, r"/#%&@#||:"),
        (6.5,12.1, r"/%%@&#|!:"),
        (6.35,13.1, r"/%#%&$||:"),
        (6.05,14.1, r"/##&&%#|!;"),
        (5.85,15.06, r"/%#&@@%#||;"),
        (5.7,16.0, r"'vVvvVVvV;'"),
    ]
    for col,row,letters in cloak:
        text(col+sway+(row-8)*.045*sin(phase),row+bob,letters,202)
    text(8.05+sway,10.65+bob,"-====*",255)
    text(12.8+sway,11.5+bob,"|",255)
    text(12.55+sway,12.4+bob,"!",255)

    # Swing the near sleeve opposite the near foot, with a bent elbow.
    reach = -.9 if index is None else -cos(phase)*3
    for j, letters in enumerate(("@%", "#/", "%/", "v;", "o")):
        t = j/4
        text(8.6+sway+reach*t-1.15*sin(pi*t),7.2+bob+j*.86,letters,251)
    # A tilted woven hat, shadowed profile, then the bright braided rim.
    text(10.2+sway,4.65+bob,"#&&@>",185)
    text(10.9+sway,5.45+bob,"%#/'",195)
    for col,row,letters,shade in [
        (10.8,.40,".:.",227), (9.15,1.05,".;#%x:",226),
        (7.55,1.82,".:x%&#%x;.",240), (6,2.62,".:x#&@&#%x+:",235),
        (4.8,3.48,"(_=+xx#%xx+=_)",255), (5.55,4.21,"'--======--'",255),
    ]:
        text(col+sway,row+bob,letters,shade)
    name = "idle" if index is None else f"step-{index}"
    image.save(target/f"{name}.png",optimize=True)

print_pose()
for frame in range(8):
    print_pose(frame)
