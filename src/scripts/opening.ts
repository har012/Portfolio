import { ridgeHeight } from "../lib/ridge";
import { createNameDust } from "./name-dust";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
let active = false;
export function startOpening() {
  if (active) return;
  active = true;
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const stage = document.querySelector<HTMLElement>(".stage")!,
      section = document.getElementById("portrait")!;
    const name = document.getElementById("name")!,
      home = name.parentElement!,
      dest = document.getElementById("destination")!;
    const letters = Array.from(name.querySelectorAll<HTMLElement>("[data-glyph]"));
    const dust = createNameDust(stage, letters);
    name.classList.toggle("has-name-dust", !!dust);
    const notes = stage.querySelector<HTMLElement>(".hero-notes")!;
    const replay = stage.querySelector<HTMLElement>(".replay-portrait")!;
    const root = document.documentElement;
    root.classList.add("motion-name");
    const state = { scale: 1, travel: 0, paper: 0, curve: 0 };
    const rim = stage.querySelector<SVGElement>(".rim")!,
      ink = document.getElementById("ink-rim")!,
      cuts = document.getElementById("paper-cuts")!;
    const curve = Array.from({ length: 61 }, (_, i) => [
      (i / 60) * 1000,
      570 + ridgeHeight(i / 60, 2) * 0.7,
    ]);
    let dockLeft = 0,
      dockTop = 0,
      dx = 0,
      dy = 0,
      endScale = 1,
      docked = false;
    function measure() {
      const sample = getComputedStyle(home);
      const meter = document.createElement("span");
      meter.textContent = name.textContent;
      meter.style.cssText =
        "position:absolute;visibility:hidden;white-space:nowrap;font:" +
        sample.font +
        ";letter-spacing:" +
        sample.letterSpacing;
      home.append(meter);
      const box = meter.getBoundingClientRect();
      home.style.width = box.width + "px";
      home.style.height = box.height + "px";
      const origin = home.getBoundingClientRect(),
        target = dest.getBoundingClientRect(),
        stageTop = stage.getBoundingClientRect().top;
      dockLeft = target.left;
      dockTop = target.top;
      dx = target.left - origin.left;
      dy = target.top - (origin.top - stageTop);
      endScale = target.width / box.width;
      dust?.measure(meter, origin);
      meter.remove();
    }
    function draw() {
      const settled = state.travel >= 0.9999;
      if (settled !== docked) {
        docked = settled;
        (docked ? document.body : home).append(name);
        name.classList.toggle("detached-name", docked);
      }
      root.classList.toggle("reading", settled);
      root.classList.toggle("name-docked", docked);
      if (docked) {
        name.style.cssText =
          "position:fixed;left:" +
          dockLeft +
          "px;top:" +
          dockTop +
          "px;font:var(--dock-size,30px)/1 var(--serif);letter-spacing:normal;color:var(--docked-ink,var(--carbon));z-index:15;pointer-events:none;margin:0";
      } else {
        name.style.cssText =
          "position:relative;transform-origin:top left;transform:translate(" +
          dx * state.travel +
          "px," +
          dy * state.travel +
          "px) scale(" +
          (state.scale * (1 - state.travel) + endScale * state.travel) +
          ")";
      }
      dust?.draw(state.scale, state.travel, dx, dy, endScale);
      notes.style.opacity = String(1 - Math.min(1, state.travel * 2));
      replay.style.opacity = notes.style.opacity;
      replay.inert = state.travel > 0.5;
      stage.style.setProperty("--paper-mix", state.paper * 100 + "%");
      cuts.setAttribute("opacity", String(state.paper));
      ink.setAttribute(
        "d",
        "M" +
          curve.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join("L"),
      );
      rim.style.opacity = String(state.curve * 0.9);
      rim.style.color = state.paper > 0.5 ? "var(--graphite)" : "var(--rose)";
    }
    measure();
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: draw,
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => "+=" + (section.offsetHeight - stage.offsetHeight),
        scrub: 0.45,
        invalidateOnRefresh: true,
        onRefresh: () => {
          measure();
          draw();
        },
      },
    });
    tl.addLabel("name", 0)
      .to(state, { scale: 1.045, duration: 0.55 }, 0)
      .fromTo(letters, { "--ascii": "0%" }, { "--ascii": "100%", duration: 0.09, stagger: 0.036, ease: "sine.inOut" }, 0.015)
      .to(state, { curve: 1, duration: 0.35 }, 0.43)
      .addLabel("dock", 0.52)
      .to(state, { travel: 1, duration: 0.33 }, 0.52)
      .fromTo(".chapter-marker", { "--chapter-shift": "0px" }, { "--chapter-shift": "165px", duration: 0.33, ease: "sine.inOut" }, "dock")
      .to(letters, { "--ascii": "0%", duration: 0.04, stagger: 0.012, ease: "sine.inOut" }, 0.85)
      .addLabel("paper", 0.85)
      .to(state, { paper: 1, duration: 0.15 }, 0.85);
    const layout = () => ScrollTrigger.refresh();
    window.addEventListener("portfolio:layout", layout);
    ScrollTrigger.refresh();
    draw();
    return () => {
      window.removeEventListener("portfolio:layout", layout);
      tl.scrollTrigger?.kill();
      tl.kill();

      home.append(name);
      dust?.remove();
      name.classList.remove("has-name-dust");
      name.classList.remove("detached-name");
      name.removeAttribute("style");
      home.removeAttribute("style");
      replay.removeAttribute("style");
      replay.inert = false;
      notes.removeAttribute("style");
      stage.removeAttribute("style");
      stage.querySelector(".rim")?.removeAttribute("style");
      root.classList.remove("motion-name", "name-docked");
      window.dispatchEvent(new Event("resize"));
    };
  });
  window.addEventListener(
    "pagehide",
    (event) => {
      if (!event.persisted) {
        mm.revert();
        active = false;
      }
    },
    { once: true },
  );
}
declare global {
  interface Navigator {
    connection?: { saveData?: boolean };
  }
}
