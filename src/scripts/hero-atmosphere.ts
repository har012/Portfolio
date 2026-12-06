const introduction = document.getElementById("portrait")!;
const stage = introduction.querySelector<HTMLElement>(".stage")!;
const field = stage.querySelector<HTMLElement>(".field")!;
const trail = stage.querySelector<HTMLElement>(".pointer-trail")!;
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const symbols = "#+/*:=~%@!?";
let visible = false, frame = 0, offsetX = 0, offsetY = 0;
let lastX = Infinity, lastY = Infinity, lastTime = 0, nextSymbol = 0;

function updateParallax() {
  frame = 0;
  const distance = Math.max(1, introduction.offsetHeight - stage.offsetHeight);
  const progress = Math.max(0, Math.min(1, -introduction.getBoundingClientRect().top / distance));
  field.style.setProperty("--parallax-x", offsetX + "px");
  field.style.setProperty("--parallax-y", (offsetY - progress * 24) + "px");
}
function schedule() {
  if (!frame && visible && motion.matches) frame = requestAnimationFrame(updateParallax);
}
function resetPointer() {
  offsetX = offsetY = 0;
  lastX = lastY = Infinity;
  schedule();
}

stage.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || !motion.matches || !visible) return;
  const rect = stage.getBoundingClientRect();
  const x = event.clientX - rect.left, y = event.clientY - rect.top;
  offsetX = (0.5 - x / rect.width) * 26;
  offsetY = (0.5 - y / rect.height) * 16;
  schedule();

  if (event.timeStamp - lastTime < 14 || Math.hypot(x - lastX, y - lastY) < 5) return;
  lastX = x;
  lastY = y;
  lastTime = event.timeStamp;
  const glyph = document.createElement("span");
  glyph.textContent = symbols[nextSymbol++ % symbols.length];
  glyph.style.left = x + "px";
  glyph.style.top = y + "px";
  trail.append(glyph);
  glyph.animate([
    { opacity: 0.85, transform: "translate(-50%, -50%)" },
    { opacity: 0, transform: "translate(-50%, -145%) scale(.7)" },
  ], { duration: 760, easing: "ease-out", fill: "forwards" }).onfinish = () => glyph.remove();
});
stage.addEventListener("pointerleave", resetPointer);
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", schedule);
motion.addEventListener("change", () => {
  trail.replaceChildren();
  resetPointer();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  field.toggleAttribute("data-visible", visible);
  resetPointer();
}).observe(stage);
