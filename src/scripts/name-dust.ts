interface Grain {
  x: number;
  y: number;
  phase: number;
  radius: number;
  lag: number;
  symbol: number;
}

function smooth(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

// Sample the five drawn streams at equal distances, from the hero toward the header.
const streams = [
  "M407 279 C365 279 330 243 305 224 S266 169 277 126 C284 107 251 82 229 85 S181 103 153 91 S117 63 129 46",
  "M532 299 C527 280 495 273 500 219 S532 116 491 100 S445 93 396 102 S340 113 284 137 S234 151 218 117 S237 79 179 49",
  "M813 301 C802 253 782 183 736 164 S650 150 620 153 C558 170 522 222 472 208 C452 199 443 141 401 142 S312 163 246 158 S175 148 157 119 S120 96 115 82 S121 55 129 46",
  "M1142 319 C1148 277 1115 216 1063 197 S958 171 919 170 C852 165 792 241 733 240 S654 231 638 195 S617 168 561 155 C473 131 449 136 394 167 S301 199 261 183 S240 139 211 107 C197 86 159 106 124 91 S92 83 77 40",
  "M1542 268 C1485 234 1412 207 1333 202 S1211 192 1141 217 S1048 249 976 246 S862 235 831 220 C785 191 752 183 700 170 S603 162 550 176 S446 200 394 192 C341 174 312 123 277 122 S228 122 195 124 S152 101 126 95 S72 101 77 47",
].map(d => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const length = path.getTotalLength();
  const start = path.getPointAtLength(0), end = path.getPointAtLength(length);
  const points = Array.from({ length: 97 }, (_, i) => {
    const p = path.getPointAtLength(length * i / 96);
    return { x: (p.x - end.x) / (start.x - end.x), y: (p.y - end.y) / (start.y - end.y) };
  });
  return { origin: (start.x - 362) / 1260, points };
});

export function createNameDust(stage: HTMLElement, letters: HTMLElement[]) {
  const canvas = document.createElement("canvas");
  const paint = canvas.getContext("2d");
  const mask = document.createElement("canvas");
  const stencil = mask.getContext("2d", { willReadFrequently: true });
  const atlas = document.createElement("canvas");
  const symbols = "#+/=*:";
  const tile = 32;
  atlas.width = tile * symbols.length;
  atlas.height = tile;
  const ink = atlas.getContext("2d");
  if (!paint || !stencil || !ink) return;

  ink.font = "bold 29px monospace";
  ink.textAlign = "center";
  ink.fillStyle = "#ed424b";
  [...symbols].forEach((symbol, i) => ink.fillText(symbol, (i + 0.5) * tile, 25));
  canvas.className = "name-dust";
  canvas.setAttribute("aria-hidden", "true");
  stage.append(canvas);

  let groups: Grain[][] = [];
  let originX = 0, originY = 0, glyphSize = 0, spread = 0, wordWidth = 0, capTop = 0;
  let routes: typeof streams = [];
  return {
    measure(meter: HTMLElement, origin: DOMRect) {
      const stageBox = stage.getBoundingClientRect();
      originX = origin.left - stageBox.left;
      originY = origin.top - stageBox.top;
      spread = Math.min(stageBox.width * 0.015, stageBox.height * 0.022);
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.ceil(stageBox.width * ratio);
      canvas.height = Math.ceil(stageBox.height * ratio);
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Use the heading's actual baseline and kerning when sampling its silhouette.
      const text = meter.firstChild as Text;
      const guide = document.createElement("span");
      guide.style.display = "inline-block";
      meter.append(guide);
      const bounds = meter.getBoundingClientRect();
      const baseline = guide.getBoundingClientRect().top - bounds.top;
      const style = getComputedStyle(meter);
      const em = parseFloat(style.fontSize);
      wordWidth = bounds.width;
      capTop = baseline - em * 0.72;
      glyphSize = Math.min(13, Math.max(5, em * 0.047));
      const step = glyphSize * 0.63;
      mask.width = mask.height = Math.ceil(2 * em);
      stencil.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const pad = Math.ceil(em / 4);
      const range = document.createRange();
      let seed = 29;
      const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      groups = [];
      routes = [];
      for (let i = 0; i < text.length; i++) {
        const char = text.data[i];
        if (char === " ") continue;
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const left = range.getBoundingClientRect().left - bounds.left;
        stencil.clearRect(0, 0, mask.width, mask.height);
        stencil.fillText(char, pad, em);
        const metrics = stencil.measureText(char);
        const center = (left + metrics.width / 2) / wordWidth;
        routes.push(streams.reduce((nearest, route) =>
          Math.abs(route.origin - center) < Math.abs(nearest.origin - center) ? route : nearest
        ));
        const width = Math.ceil(pad + metrics.actualBoundingBoxRight + 1);
        const height = Math.ceil(em + metrics.actualBoundingBoxDescent + 1);
        const pixels = stencil.getImageData(0, 0, width, height).data;
        const grains: Grain[] = [];
        for (let y = step / 2; y < height; y += glyphSize * 0.92) {
          for (let x = step / 2; x < width; x += step) {
            if (pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] < 72) continue;
            grains.push({
              x: left + x - pad, y: baseline + y - em,
              phase: random() * 2 * Math.PI, radius: 0.2 + random() * 0.8,
              lag: random() * 0.38, symbol: Math.floor(random() * symbols.length),
            });
          }
        }
        groups.push(grains);
      }
    },
    draw(zoom: number, travel: number, dx: number, dy: number, endScale: number) {
      const opacity = letters.map(letter => (parseFloat(letter.style.getPropertyValue("--ascii")) || 0) / 100);
      if (!opacity.some(value => value > 0)) {
        canvas.hidden = true;
        return;
      }
      canvas.hidden = false;
      paint.clearRect(0, 0, canvas.width, canvas.height);
      groups.forEach((grains, i) => {
        if (!opacity[i]) return;
        paint.globalAlpha = opacity[i];
        const route = routes[i];
        const sourceX = wordWidth * route.origin;
        for (const grain of grains) {
          const t = Math.max(0, (travel - grain.lag) / (1 - grain.lag));
          const drift = smooth((t - 0.19) / 0.81);
          const scale = zoom + (endScale - zoom) * drift;
          const envelope = smooth(t / 0.24) * (1 - smooth((t - 0.42) / 0.58));
          const radius = spread * grain.radius * envelope;
          const angle = grain.phase + smooth((t - 0.14) / 0.86) * (5 + grain.radius * 3);
          const sample = smooth(t) * (route.points.length - 1);
          const index = Math.min(Math.floor(sample), route.points.length - 2);
          const a = route.points[index], b = route.points[index + 1];
          const u = sample - index;
          const pathX = a.x + (b.x - a.x) * u, pathY = a.y + (b.y - a.y) * u;
          const release = 1 - smooth(t / 0.34);
          const endX = dx + grain.x * endScale, endY = dy + grain.y * endScale;
          const x = originX + endX + (sourceX * zoom - endX) * pathX +
            (grain.x - sourceX) * zoom * release + radius * Math.cos(angle);
          const y = originY + endY + (capTop * zoom - endY) * pathY +
            (grain.y - capTop) * zoom * release + radius * Math.sin(angle) * 0.72;
          const size = Math.max(2, glyphSize * scale);
          paint.drawImage(atlas, grain.symbol * tile, 0, tile, tile, x - size / 2, y - size / 2, size, size);
        }
      });
    },
    remove() { canvas.remove(); },
  };
}
