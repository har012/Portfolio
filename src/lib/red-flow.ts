// Two broad currents fold through each other; the centre stays quiet for text.
export function redFlowAt(x: number, y: number, t: number) {
  const bend = Math.sin(y * 3.4 + x * 2.1 + t) + .47 * Math.sin(x * 4.5 - y * 2 - t * .7);
  const current = y * 3.7 + x * 1.8 + 2.2 * Math.sin(x * 3.2 - y * 1.3 + bend + t * .6);
  const fold = .5 + .5 * Math.cos(current + .28 * Math.sin(3 * bend - t));
  const filament = .5 + .5 * Math.cos(current * 3 + bend);
  const edge = Math.min(1, x * x * 1.65 + y * y * .45);
  return (2 + fold * fold * (15 + filament * filament * 6)) * (.09 + edge * .91);
}
