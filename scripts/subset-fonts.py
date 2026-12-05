"""Create the portfolio's Latin webfont subsets from its pinned Fontsource packages."""
from pathlib import Path
from shutil import copyfile
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
target = root / "src/assets/fonts"
licenses = root / "public/licenses"
target.mkdir(parents=True, exist_ok=True)
licenses.mkdir(parents=True, exist_ok=True)
alphabet = "".join(chr(i) for i in range(32, 127)) + "·’‘“”–—é↗↘↓←→×⅙⅓½⅔⅚"
faces = [
    ("instrument-sans", 400, "normal", alphabet),
    ("instrument-sans", 600, "normal", alphabet),
    ("instrument-serif", 400, "normal", alphabet),
    ("instrument-serif", 400, "italic", "Three Ways of Seeing"),
    ("ibm-plex-mono", 400, "normal", alphabet),
]
for family, weight, style, text in faces:
    package = root / "node_modules/@fontsource" / family
    face = f"{family}-latin-{weight}-{style}"
    font = TTFont(package / "files" / (face + ".woff2"))
    options = subset.Options()
    options.layout_features = ["kern", "liga", "mark", "mkmk"]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    font.save(target / (face + ".woff2"))
    copyfile(package / "LICENSE", licenses / (family + ".txt"))

