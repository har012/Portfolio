// Far rows are narrower and closer together in the projected ground plane.
const rows = 15, columns = 52;
const grid = Array.from({ length: rows }, (_, row) => {
  const depth = row / (rows - 1);
  return Array.from({ length: columns + 1 }, (_, column) => {
    const u = column / columns;
    const x = 600 + (u - .5) * (1320 + 720 * depth);
    const ridge = .52 * Math.sin(u * 13 + depth * 3)
      + .32 * Math.cos(u * 22 - depth * 4) + .16 * Math.sin(u * 36 + depth * 6);
    const y = 59 + 169 * depth ** 1.55 - ridge * (35 + 19 * Math.sin(depth * Math.PI));
    return { x, y, depth };
  });
});

export function terrainPaths(pointerX = 600, pointerY = 100, strength = 0) {
  const points = grid.map(row => row.map(({ x, y, depth }) => {
    const distance = ((x - pointerX) / 165) ** 2 + ((y - pointerY) / 110) ** 2;
    const lift = strength * Math.exp(-distance);
    return (x + (pointerX - 600) * depth * strength * .028).toFixed(1)
      + "," + (y - lift * 29).toFixed(1);
  }));
  return points.map((row, i) => "M" + row.join("L") + (i === 0 ? "" :
    row.map((point, j) => "M" + points[i - 1][j] + "L" + point).join("")));
}
