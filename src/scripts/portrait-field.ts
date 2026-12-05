import * as THREE from "three";

// Each wake starts at the pointer and decays to exactly zero after 1.65 s.
// The variations affect flight only. The original positions never change.
const wakeCount = 8;
export async function loadPortraitField(poster: HTMLImageElement) {
  await poster.decode();
  const pixels = new Image();
  pixels.src = poster.currentSrc;
  await pixels.decode();
  const texture = new THREE.Texture(pixels);
  texture.flipY = false;
  texture.needsUpdate = true;
  const cols = 160;
  const rows = Math.round(cols * pixels.naturalHeight / pixels.naturalWidth);

  const wakes = Array.from(
    { length: wakeCount },
    () => new THREE.Vector4(0, 0, -10, 0),
  );
  const headings = wakes.map(() => new THREE.Vector2());
  const uniforms = {
    wakes: { value: wakes },
    headings: { value: headings },
    clock: { value: 0 },
    print: { value: texture },
    viewport: { value: new THREE.Vector2() },
    grid: { value: new THREE.Vector2(cols, rows) },
    aspect: { value: rows / cols },
    release: { value: 0 },
  };
  // A point carries the small patch of the print around its home coordinate.
  const homes = new Float32Array(cols * rows * 3);
  for (let i = 0; i < cols * rows; i++) {
    homes[i*3] = (i % cols + .5) / cols;
    homes[i*3+1] = (Math.floor(i / cols) + .5) / rows;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(homes, 3));
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    blending: THREE.AdditiveBlending,
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      uniform vec4 wakes[${wakeCount}];
      uniform vec2 headings[${wakeCount}];
      uniform float clock, aspect, release;
      uniform vec2 grid, viewport;
      flat out ivec2 cell;
      flat out vec2 displacement;
      void main() {
        vec2 home = position.xy;
        cell = ivec2(floor(home * grid));
        vec2 p = home * vec2(1., aspect);
        float hash = fract(sin(dot(home, vec2(157.13, 61.73))) * 43758.5453);
        float angle = hash * 6.28318;
        vec2 flutter = vec2(cos(angle), sin(angle));
        vec2 travel = vec2(0.);
        for(int i=0; i<${wakeCount}; ++i) {
          vec4 wake = wakes[i];
          float age = clock - wake.z;
          if(age < 0. || age >= 1.65) continue;
          vec2 delta = p - wake.xy;
          float reach = 1. - smoothstep(0., .158, length(delta));
          vec2 outward = normalize(delta + .002 * flutter);
          float impulse = (1. - exp(-age * 16.)) * exp(-2.6 * age) * (1.-smoothstep(1.1,1.65,age));
          float mobility = .19 + 1.32 * hash;
          vec2 flight = mobility * (outward * .12 + headings[i] * .087 + flutter * .068);
          flight.y -= (.02 + .045 * hash) * mobility;
          travel += flight * reach * impulse * wake.w;
        }
        // Saturate overlapping wakes so a fast drag still leaves a local trail.
        travel /= 1. + length(travel) * 2.8;
        travel += release * release * (p - vec2(.5,.58) + flutter * .19);
        displacement = travel / vec2(1., aspect);
        vec2 screen = home + displacement;
        gl_PointSize = ceil(max(viewport.x/grid.x, viewport.y/grid.y)) + 2.;
        gl_Position = vec4(screen * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D print;
      uniform vec2 grid, viewport;
      flat in ivec2 cell;
      flat in vec2 displacement;
      out vec4 color;
      void main() {
        vec2 screen = gl_FragCoord.xy / viewport;
        vec2 printUV = vec2(screen.x, 1.-screen.y) - displacement;
        // All stationary neighbors use the same calculation at a shared pixel.
        // Exactly one draws it, even if its center falls on a cell boundary.
        if (any(notEqual(ivec2(floor(printUV * grid)), cell))) discard;
        color = vec4(textureGrad(print, printUV,
          vec2(1./viewport.x, 0.), vec2(0., -1./viewport.y)).rgb, 1.);
      }`,
  });
  const scene = new THREE.Scene();
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  let slot = 0,
    lastWake = -10;
  return {
    scene,
    reset() {
      wakes.forEach((wake) => {
        wake.z = -10;
      });
      lastWake = -10;
    },
    disturb(x: number, y: number, now: number) {
      const previous = wakes[(slot + wakeCount - 1) % wakeCount];
      if (now - lastWake < 0.035) return;
      const strength = now - lastWake > 0.16 ? 1.8 : 0.85;
      if (
        now - lastWake < 0.11 &&
        Math.hypot(x - previous.x, (y * rows) / cols - previous.y) < 0.012
      )
        return;
      const heading = headings[slot];
      heading.set(x - previous.x, (y * rows) / cols - previous.y);
      if (now - lastWake > 0.22) heading.set(0, 0);
      else
        heading.multiplyScalar(
          Math.min(18, 1 / Math.max(0.001, heading.length())),
        );
      wakes[slot].set(x, (y * rows) / cols, now, strength);
      slot = (slot + 1) % wakeCount;
      lastWake = now;
    },
    update(now: number, width: number, height: number, release: number) {
      uniforms.viewport.value.set(width, height);
      uniforms.clock.value = now;
      uniforms.release.value = release;
      return now < lastWake + 1.7;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
