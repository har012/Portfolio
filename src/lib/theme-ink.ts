import { contours } from "d3-contour";
import sharp from "sharp";
import simplify from "simplify-js";

// Trace the existing ink mask at build time. Only the outline reaches the browser.
const size = 256;
const alpha = await sharp("src/assets/theme-ink.png")
  .resize(size, size).extractChannel("alpha").raw().toBuffer();
const islands = contours().size([size, size]).contour(Array.from(alpha), 128).coordinates;
const [edge] = islands.reduce((largest, island) =>
  island[0].length > largest[0].length ? island : largest
);
export const inkOutline = simplify(edge.map(([x, y]) => ({ x, y })), 0.65, true)
  .slice(0, -1)
  .map(({ x, y }) => [Math.round(x - size / 2), Math.round(y - size / 2)]);
export const inkRadius = size / 2;
