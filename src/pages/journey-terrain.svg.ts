import { terrainPaths } from "../lib/wire-terrain";

export function GET() {
  const mesh = terrainPaths();
  const paths = mesh.map((d, i) =>
    `<path d="${d}" opacity="${.8 + .2 * i / (mesh.length - 1)}" vector-effect="non-scaling-stroke"/>`
  ).join("");
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 180" preserveAspectRatio="none" fill="none" stroke="#9e060b" stroke-width="1.5">${paths}</svg>`,
    { headers: { "Content-Type": "image/svg+xml" } },
  );
}
