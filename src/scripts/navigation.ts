import { chapterWalker } from "./walk";
import { chapters, chapterLabels } from "../data/chapters";

const root = document.documentElement;
const stops = [...document.querySelectorAll<HTMLAnchorElement>(".rail a")];
const sections = chapters.map(([id]) => document.getElementById(id)!);
const rail = document.querySelector<HTMLElement>(".rail")!;
const number = document.querySelector("#chapter-number")!,
  title = document.querySelector("#chapter-name")!;
const remaining = document.querySelector("#remaining")!;
const menu = document.querySelector<HTMLDetailsElement>("#chapters-menu")!;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const walker = chapterWalker(rail, motion);
let positions: number[] = [],
  maxScroll = 1,
  frame = 0,
  measureFrame = 0,
  current = -1;
function update(snapWalker = false) {
  frame = 0;
  const y = Math.max(0, scrollY);
  let index = 0;
  for (let i = 1; i < positions.length; i++)
    if (y >= positions[i] - 2) index = i;
  const progress = motion.matches
    ? positions[index] / maxScroll
    : Math.min(y / maxScroll, 1);
  rail.style.setProperty("--progress", progress * 100 + "%");
  walker.move(progress, snapWalker);
  if (index !== current) {
    current = index;
    root.classList.toggle("at-end", index === 5);
    number.textContent = "0" + (index + 1);
    document.getElementById("mast-chapter-number")!.textContent = number.textContent;
    document.getElementById("mast-chapter-label")!.textContent = chapterLabels[index];
    title.textContent = chapters[index][1];
    remaining.textContent =
      index === 0
        ? "Scroll to explore"
        : index === 5
          ? "End of the walk"
          : 5 - index + " chapters ahead";
    stops.forEach((a, i) =>
      i === index
        ? a.setAttribute("aria-current", "step")
        : a.removeAttribute("aria-current"),
    );
  }
  if (!root.classList.contains("motion-name"))
    root.classList.toggle("reading", y >= sections[0].offsetHeight - 76);
}
function measure() {
  measureFrame = 0;
  maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  positions = sections.map((s, i) =>
    i === 0
      ? 0
      : Math.min(
          maxScroll,
          Math.max(
            0,
            Math.round(
              s.getBoundingClientRect().top +
                scrollY -
                parseFloat(getComputedStyle(s).scrollMarginTop || "0"),
            ),
          ),
        ),
  );
  stops.forEach((a, i) =>
    a.style.setProperty("--stop", (positions[i] / maxScroll) * 100 + "%"),
  );
  walker.measure();
  update(true);
  window.dispatchEvent(new Event("portfolio:layout"));
}
function schedule() {
  if (!measureFrame) measureFrame = requestAnimationFrame(measure);
}
const sizeObserver = new ResizeObserver(schedule);
sections.forEach((s) => sizeObserver.observe(s));
window.addEventListener(
  "scroll",
  () => {
    if (!frame) frame = requestAnimationFrame(() => update());
  },
  { passive: true },
);
window.addEventListener("resize", schedule);
window.addEventListener("pageshow", schedule);
document.fonts.ready.then(schedule);
motion.addEventListener("change", schedule);
document.addEventListener("click", (event) => {
  const el = event.target as Element;
  if (!menu.contains(el) || el.closest("a")) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }
});
document.addEventListener(
  "toggle",
  (event) => {
    if (event.target instanceof HTMLDetailsElement && event.target !== menu)
      schedule();
  },
  true,
);
measure();
let loading: Promise<void> | undefined;
function enhance() {
  if (motion.matches || document.querySelector("dialog[open]")) return;
  loading ??= import("./opening")
    .then((m) => m.startOpening())
    .catch(() => {
      root.classList.remove("motion-name");
      schedule();
    });
}
for (const event of [
  "pointermove",
  "pointerdown",
  "wheel",
  "keydown",
  "scroll",
])
  window.addEventListener(event, enhance, { passive: true });
motion.addEventListener("change", () => {
  if (!motion.matches) enhance();
});

const intro = document.querySelector<HTMLDialogElement>("#portrait-intro")!;
let pointer: { x: number; y: number } | null = null;
let artwork: Promise<void> | undefined;
let disposeArtwork: (() => void) | undefined;
function loadArtwork() {
  if (motion.matches || navigator.connection?.saveData) return;
  artwork ??= import("./scene")
    .then((module) => {
      disposeArtwork = module.mountArtwork(() => pointer);
    })
    .catch(() => {
      /* The portrait print and paper relief are always available. */
    });
}
const print = document.getElementById("portrait-frame")!;
function interactWithPrint(event: PointerEvent) {
  if (!intro.open) return;
  pointer = { x: event.clientX, y: event.clientY };
  loadArtwork();
}
print.addEventListener("pointermove", interactWithPrint, { passive: true });
print.addEventListener("pointerdown", interactWithPrint, { passive: true });
print.addEventListener("pointerleave", () => {
  pointer = null;
});
window.addEventListener("portfolio:intro", () => {
  if (!intro.open) pointer = null;
});
const terrainWatch = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) loadArtwork();
});
terrainWatch.observe(document.getElementById("relief")!);
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    terrainWatch.disconnect();
    disposeArtwork?.();
  }
});
