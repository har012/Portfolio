import { pluckString } from "./string-notes";

// Work in each contour's own coordinates so its drift and parallax stay intact.
export function magneticContours(field: HTMLElement, ripple: (x: number, y: number) => void) {
  const lines = Array.from(field.querySelectorAll<SVGUseElement>(".bank use"));
  const outlines = new Map<string, DOMPoint[]>();
  const caught = new Map<SVGUseElement, {
    path: SVGPathElement;
    points: DOMPoint[];
    anchor: DOMPoint;
    pullX: number;
    pullY: number;
    releasedAt?: number;
  }>();
  let cursorX = 0, cursorY = 0, needsCatch = false;
  let frame = 0, lastFrame = 0;

  function restore(line: SVGUseElement) {
    line.removeAttribute("visibility");
    caught.get(line)?.path.remove();
    caught.delete(line);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = lastFrame = 0;
    needsCatch = false;
    for (const line of caught.keys()) restore(line);
  }

  function catchLines() {
    const bounds = field.getBoundingClientRect();
    if (cursorY < bounds.top || cursorY > bounds.bottom) return;
    for (const line of lines) {
      if (caught.has(line)) continue;
      let anchor: DOMPoint | undefined;
      let best = 12 ** 2;
      const matrix = line.getScreenCTM();
      if (!matrix) continue;
      const id = line.href.baseVal;
      let points = outlines.get(id);
      if (!points) {
        const source = field.querySelector<SVGPathElement>(id)!;
        const length = source.getTotalLength();
        points = Array.from({ length: 240 }, (_, i) => source.getPointAtLength(i * length / 240));
        outlines.set(id, points);
      }
      for (const point of points) {
        const x = matrix.a * point.x + matrix.c * point.y + matrix.e - cursorX;
        const y = matrix.b * point.x + matrix.d * point.y + matrix.f - cursorY;
        const distance = x * x + y * y;
        if (distance < best) {
          best = distance;
          anchor = point;
        }
      }
      if (!anchor) continue;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("transform", line.getAttribute("transform")!);
      path.setAttribute("stroke-width", line.getAttribute("stroke-width")!);
      line.after(path);
      line.setAttribute("visibility", "hidden");
      caught.set(line, { path, points, anchor, pullX: 0, pullY: 0 });
    }
  }

  function release() {
    needsCatch = false;
    const now = performance.now();
    for (const [line, grip] of caught) {
      if (grip.releasedAt !== undefined) continue;
      grip.releasedAt = now;
      pluckString(lines.indexOf(line));
    }
  }

  function draw(now: number) {
    frame = 0;
    if (needsCatch) catchLines();
    needsCatch = false;
    const follow = 1 - Math.exp(-(lastFrame ? now - lastFrame : 16) / 38);
    for (const [line, grip] of caught) {
      const { path, points, anchor } = grip;
      const matrix = line.getScreenCTM();
      if (!matrix) { restore(line); continue; }
      const rest = anchor.matrixTransform(matrix);
      if (grip.releasedAt === undefined && Math.hypot(cursorX - rest.x, cursorY - rest.y) > 86) {
        const tip = new DOMPoint(anchor.x + grip.pullX, anchor.y + grip.pullY).matrixTransform(matrix);
        ripple(tip.x, tip.y);
        grip.releasedAt = now;
        pluckString(lines.indexOf(line));
      }

      let spring = 1;
      if (grip.releasedAt !== undefined) {
        const elapsed = Math.max(0, now - grip.releasedAt);
        if (elapsed >= 520) { restore(line); continue; }
        spring = Math.exp(-elapsed / 110) * Math.cos(elapsed / 46);
      } else {
        const target = new DOMPoint(cursorX, cursorY).matrixTransform(matrix.inverse());
        grip.pullX += (target.x - anchor.x - grip.pullX) * follow;
        grip.pullY += (target.y - anchor.y - grip.pullY) * follow;
      }
      // Taper the pull over 88 screen pixels on either side of the grabbed point.
      path.setAttribute("d", points.map((point, i) => {
        const x = point.x - anchor.x, y = point.y - anchor.y;
        const radius = Math.hypot(matrix.a * x + matrix.c * y, matrix.b * x + matrix.d * y);
        const weight = Math.max(0, 1 - radius / 88);
        const bend = weight * weight * (3 - 2 * weight) * spring;
        return (i ? "L" : "M") + (point.x + grip.pullX * bend).toFixed(2) + "," + (point.y + grip.pullY * bend).toFixed(2);
      }).join("") + "Z");
    }
    lastFrame = caught.size ? now : 0;
    if (caught.size) frame = requestAnimationFrame(draw);
  }

  return {
    move(x: number, y: number) {
      cursorX = x;
      cursorY = y;
      needsCatch = true;
      if (!frame) frame = requestAnimationFrame(draw);
    },
    release,
    clear,
  };
}
