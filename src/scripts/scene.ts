import * as THREE from "three";
import { loadPortraitField } from "./portrait-field";

export function mountArtwork(
  pendingPointer: () => { x: number; y: number } | null,
) {
  const dialog = document.querySelector<HTMLDialogElement>("#portrait-intro")!;
  const frame = document.getElementById("portrait-frame")!;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false });
  if (!gl) return;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
  });
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 2;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  let field: Awaited<ReturnType<typeof loadPortraitField>> | undefined;
  let loading = false,
    lost = false;
  let raf = 0,
    width = 0,
    height = 0;
  let phase = "",
    exitTime = 0;

  function schedule() {
    if (
      !raf &&
      !lost &&
      !document.hidden &&
      !reduce.matches &&
      dialog.open
    )
      raf = requestAnimationFrame(render);
  }
  function disturb(x: number, y: number) {
    if (!dialog.open || phase === "exit" || !field) return;
    const rect = frame.getBoundingClientRect();
    field.disturb(
      (x - rect.left) / rect.width,
      (y - rect.top) / rect.height,
      performance.now() / 1000,
    );
    schedule();
  }
  async function prepare() {
    if (loading || field) return;
    loading = true;
    try {
      const poster = frame.querySelector<HTMLImageElement>("#poster");
      if (!poster) return;
      const grid = await loadPortraitField(poster);
      if (events.signal.aborted) {
        grid.dispose();
        return;
      }
      field = grid;
      const pointer = pendingPointer();
      if (pointer) disturb(pointer.x, pointer.y);
      schedule();
    } catch {
      // The HTML dot print stays visible if the grid cannot load.
    } finally {
      loading = false;
    }
  }
  function sync() {
    const next = dialog.open ? dialog.dataset.phase || "hold" : "";
    if (next && !phase) {
      field?.reset();
      void prepare();
    }
    if (next === "exit" && phase !== next) exitTime = performance.now();
    phase = next;
    if (!next || reduce.matches) {
      delete frame.dataset.live;
      if (canvas.parentElement === frame || reduce.matches) canvas.remove();
    }
    schedule();
  }
  function render(now: number) {
    raf = 0;
    if (lost || document.hidden || reduce.matches) return;
    if (!dialog.open || !field) return;
    const w = frame.clientWidth,
      h = frame.clientHeight;
    if (!w || !h) return;
    if (canvas.parentElement !== frame || w !== width || h !== height) {
      frame.append(canvas);
      width = w;
      height = h;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
    }
    const release =
      phase === "exit" ? Math.min(1, (now - exitTime) / 650) : 0;
    const moving = field.update(now / 1000, canvas.width, canvas.height, release);
    renderer.setClearColor(0x000000, 0);
    renderer.render(field.scene, camera);
    frame.dataset.live = "true";
    if (moving || (phase === "exit" && release < 1)) schedule();
  }
  function onPointer(e: PointerEvent) {
    if (!field) void prepare();
    disturb(e.clientX, e.clientY);
  }
  frame.addEventListener("pointermove", onPointer, options);
  frame.addEventListener("pointerdown", onPointer, options);
  window.addEventListener("portfolio:intro", sync, options);
  reduce.addEventListener("change", sync, options);
  document.addEventListener("visibilitychange", sync, options);
  window.addEventListener("portfolio:layout", schedule, options);
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      lost = true;
      delete frame.dataset.live;
      canvas.style.visibility = "hidden";
    },
    options,
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      lost = false;
      canvas.style.visibility = "";
      sync();
    },
    options,
  );
  const resize = new ResizeObserver(schedule);
  resize.observe(frame);
  sync();
  return () => {
    events.abort();
    resize.disconnect();
    cancelAnimationFrame(raf);
    field?.dispose();
    renderer.dispose();
    canvas.remove();
    delete frame.dataset.live;
  };
}
