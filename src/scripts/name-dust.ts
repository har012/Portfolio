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
  let originX = 0, originY = 0, glyphSize = 0, spread = 0;
  return {
    measure(meter: HTMLElement, origin: DOMRect) {
      const stageBox = stage.getBoundingClientRect();
      originX = origin.left - stageBox.left;
      originY = origin.top - stageBox.top;
      spread = Math.min(stageBox.width * 0.16, stageBox.height * 0.23);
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
      glyphSize = Math.min(13, Math.max(5, em * 0.047));
      const step = glyphSize * 0.63;
      mask.width = mask.height = Math.ceil(2 * em);
      stencil.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const pad = Math.ceil(em / 4);
      const range = document.createRange();
      let seed = 29;
      const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      groups = [];
      for (let i = 0; i < text.length; i++) {
        const char = text.data[i];
        if (char === " ") continue;
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const left = range.getBoundingClientRect().left - bounds.left;
        stencil.clearRect(0, 0, mask.width, mask.height);
        stencil.fillText(char, pad, em);
        const metrics = stencil.measureText(char);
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
              lag: random() * 0.12, symbol: Math.floor(random() * symbols.length),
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
        for (const grain of grains) {
          const t = Math.max(0, (travel - grain.lag) / (1 - grain.lag));
          const drift = smooth((t - 0.19) / 0.81);
          const scale = zoom + (endScale - zoom) * drift;
          const envelope = smooth(t / 0.24) * (1 - smooth((t - 0.42) / 0.58));
          const radius = spread * grain.radius * envelope;
          const angle = grain.phase + smooth((t - 0.14) / 0.86) * (5 + grain.radius * 3);
          const x = originX + dx * drift + grain.x * scale + radius * Math.cos(angle);
          const y = originY + dy * drift + grain.y * scale + radius * Math.sin(angle) * 0.72;
          const size = Math.max(2, glyphSize * scale);
          paint.drawImage(atlas, grain.symbol * tile, 0, tile, tile, x - size / 2, y - size / 2, size, size);
        }
      });
    },
    remove() { canvas.remove(); },
  };
}
