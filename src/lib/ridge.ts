// Shared paper cut used by the opening ink line, the print and its lit relief.
export function ridgeHeight(t: number, layer: number) {
  return (
    95 +
    layer * 30 +
    42 * Math.sin(t * 5.6 + layer * 1.1) +
    19 * Math.cos(t * 13 + layer * 0.8) +
    9 * Math.sin(t * 24 + layer * 1.1)
  );
}
