import * as THREE from "three";
import { ridgeHeight } from "../lib/ridge";
import { loadPortraitField } from "./portrait-field";

export function mountArtwork(
  pendingPointer: () => { x: number; y: number } | null,
) {
  const dialog = document.querySelector<HTMLDialogElement>("#portrait-intro")!;
  const frame = document.getElementById("portrait-frame")!;
  const relief = document.getElementById("relief")!;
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
  const terrain = new THREE.Scene(),
    ridges: THREE.Mesh[] = [];
  for (let layer = 0; layer < 3; layer++) {
    const points: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const h = ridgeHeight(t, layer);
      points.push(
        t * 2.08 - 1.04,
        1 - (h / 265) * 2,
        layer * 0.03,
        t * 2.08 - 1.04,
        -1.1,
        layer * 0.03 + 0.02,
      );
      if (i) {
        const a = i * 2;
        indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({
      color: [0xdadbd2, 0xc6c9bc, 0xacb3a2][layer],
      side: THREE.DoubleSide,
    });
    const ridge = new THREE.Mesh(g, m);
    ridges.push(ridge);
    terrain.add(ridge);
  }
  terrain.add(new THREE.AmbientLight(0xffffff, 2.1));
  const light = new THREE.DirectionalLight(0xfff6e3, 1.25);
  light.position.set(-3, 2, 4);
  terrain.add(light);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  let field: Awaited<ReturnType<typeof loadPortraitField>> | undefined;
  let loading = false,
    terrainVisible = false,
    lost = false;
  let raf = 0,
    terrainTop = 0,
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
      (dialog.open || terrainVisible)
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
    const face = dialog.open;
    if (face ? !field : !terrainVisible) return;
    const host = face ? frame : relief;
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (canvas.parentElement !== host || w !== width || h !== height) {
      host.append(canvas);
      width = w;
      height = h;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
    }
    if (face && field) {
      const release =
        phase === "exit" ? Math.min(1, (now - exitTime) / 650) : 0;
      const moving = field.update(now / 1000, canvas.width, canvas.height, release);
      renderer.setClearColor(0x000000, 1);
      renderer.render(field.scene, camera);
      frame.dataset.live = "true";
      if (moving || (phase === "exit" && release < 1)) schedule();
    } else {
      renderer.setClearColor(0x000000, 0);
      const offset = (terrainTop - scrollY) / innerHeight - 0.5;
      ridges.forEach((ridge, i) => {
        ridge.position.x = Math.max(-1, Math.min(1, offset)) * (i + 1) * 0.011;
      });
      renderer.render(terrain, camera);
    }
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
  function layout() {
    terrainTop = relief.getBoundingClientRect().top + scrollY;
    schedule();
  }
  window.addEventListener("portfolio:layout", layout, options);
  window.addEventListener(
    "scroll",
    () => {
      if (terrainVisible && !dialog.open) schedule();
    },
    { ...options, passive: true },
  );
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
  const watch = new IntersectionObserver(([entry]) => {
    terrainVisible = entry.isIntersecting;
    schedule();
  });
  watch.observe(relief);
  const resize = new ResizeObserver(layout);
  resize.observe(relief);
  resize.observe(frame);
  sync();
  return () => {
    events.abort();
    watch.disconnect();
    resize.disconnect();
    cancelAnimationFrame(raf);
    field?.dispose();
    ridges.forEach((ridge) => {
      ridge.geometry.dispose();
      (ridge.material as THREE.Material).dispose();
    });
    renderer.dispose();
    canvas.remove();
    delete frame.dataset.live;
  };
}
