export function chapterWalker(rail: HTMLElement, motion: MediaQueryList) {
  const actor = rail.querySelector<HTMLImageElement>("#walker")!;
  const frames: string[] = JSON.parse(actor.dataset.frames!);
  const idle = actor.getAttribute("src")!;
  let width = 1,
    stride = 30,
    target = 0,
    position = 0,
    phase = 0;
  let lastTick = 0,
    raf = 0;
  let cache: HTMLImageElement[] | undefined;

  function preload() {
    if (!cache && !motion.matches)
      cache = frames.map((src) => {
        const img = new Image();
        img.src = src;
        return img;
      });
  }
  function draw(src: string) {
    actor.style.left = position.toFixed(2) + "px";
    if (actor.getAttribute("src") !== src) actor.src = src;
  }
  function tick(now: number) {
    raf = 0;
    const dt = Math.min(40, now - lastTick);
    lastTick = now;
    const gap = target - position;
    if (Math.abs(gap) < 0.12) {
      position = target;
      draw(idle);
      return;
    }
    const distance = gap * (1 - Math.exp(-dt / 48));
    position += distance;
    phase = (phase + Math.abs(distance) / stride) % 1;
    actor.dataset.facing = distance < 0 ? "left" : "right";
    draw(frames[Math.floor(phase * frames.length)]);
    raf = requestAnimationFrame(tick);
  }
  function onEntry() {
    if (!document.querySelector("#portrait-intro[open]")) preload();
  }
  window.addEventListener("portfolio:intro", onEntry);
  onEntry();
  return {
    measure() {
      width = rail.clientWidth;
      // The planted ankle moves 8.4 source cells across half a stride.
      stride = (actor.getBoundingClientRect().height * 168) / 306 || 30;
    },
    move(progress: number, snap = false) {
      target = progress * width;
      if (
        snap ||
        motion.matches ||
        Math.abs(target - position) > width * 0.33
      ) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (target !== position)
          actor.dataset.facing = target < position ? "left" : "right";
        position = target;
        draw(idle);
      } else if (!raf && target !== position) {
        preload();
        lastTick = performance.now();
        raf = requestAnimationFrame(tick);
      }
    },
  };
}
