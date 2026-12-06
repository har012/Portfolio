// Work in each contour's own coordinates so its drift and parallax stay intact.
export function magneticContours(field: HTMLElement, ripple: (x: number, y: number) => void) {
  const lines = field.querySelectorAll<SVGUseElement>(".bank use");
  const outlines = new Map<string, DOMPoint[]>();
  let caught: {
    line: SVGUseElement;
    path: SVGPathElement;
    points: DOMPoint[];
    anchor: DOMPoint;
  } | undefined;
  let cursorX = 0, cursorY = 0, pullX = 0, pullY = 0;
  let frame = 0, lastFrame = 0, releasedAt: number | undefined;

  function clear() {
    cancelAnimationFrame(frame);
    frame = lastFrame = pullX = pullY = 0;
    releasedAt = undefined;
    caught?.line.removeAttribute("visibility");
    caught?.path.remove();
    caught = undefined;
  }

  function catchLine() {
    const bounds = field.getBoundingClientRect();
    if (cursorY < bounds.top || cursorY > bounds.bottom) return;
    let nearest: { line: SVGUseElement; points: DOMPoint[]; anchor: DOMPoint } | undefined;
    let best = 12 ** 2;
    for (const line of lines) {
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
          nearest = { line, points, anchor: point };
        }
      }
    }
    if (!nearest) return;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("transform", nearest.line.getAttribute("transform")!);
    path.setAttribute("stroke-width", nearest.line.getAttribute("stroke-width")!);
    nearest.line.after(path);
    nearest.line.setAttribute("visibility", "hidden");
    caught = { ...nearest, path };
  }

  function release() {
    if (caught && releasedAt === undefined) releasedAt = performance.now();
    else if (!caught) clear();
  }

  function draw(now: number) {
    frame = 0;
    if (!caught) catchLine();
    if (!caught) return;
    const { line, path, points, anchor } = caught;
    const matrix = line.getScreenCTM();
    if (!matrix) return clear();
    const rest = anchor.matrixTransform(matrix);
    if (releasedAt === undefined && Math.hypot(cursorX - rest.x, cursorY - rest.y) > 86) {
      const tip = new DOMPoint(anchor.x + pullX, anchor.y + pullY).matrixTransform(matrix);
      ripple(tip.x, tip.y);
      release();
    }

    let spring = 1;
    if (releasedAt !== undefined) {
      const elapsed = Math.max(0, now - releasedAt);
      if (elapsed >= 520) return clear();
      spring = Math.exp(-elapsed / 110) * Math.cos(elapsed / 46);
    } else {
      const target = new DOMPoint(cursorX, cursorY).matrixTransform(matrix.inverse());
      const follow = 1 - Math.exp(-(lastFrame ? now - lastFrame : 16) / 38);
      pullX += (target.x - anchor.x - pullX) * follow;
      pullY += (target.y - anchor.y - pullY) * follow;
    }
    lastFrame = now;
    // Taper the pull over 88 screen pixels on either side of the grabbed point.
    path.setAttribute("d", points.map((point, i) => {
      const x = point.x - anchor.x, y = point.y - anchor.y;
      const radius = Math.hypot(matrix.a * x + matrix.c * y, matrix.b * x + matrix.d * y);
      const weight = Math.max(0, 1 - radius / 88);
      const bend = weight * weight * (3 - 2 * weight) * spring;
      return (i ? "L" : "M") + (point.x + pullX * bend).toFixed(2) + "," + (point.y + pullY * bend).toFixed(2);
    }).join("") + "Z");
    frame = requestAnimationFrame(draw);
  }

  return {
    move(x: number, y: number) {
      cursorX = x;
      cursorY = y;
      if (!frame) frame = requestAnimationFrame(draw);
    },
    release,
    clear,
  };
}
