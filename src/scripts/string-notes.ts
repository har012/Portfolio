const tuning = [82.41, 110, 146.83, 196, 246.94, 329.63];
function prepareAudio() {
  if (!window.AudioContext) return;
  try {
    const audio = new AudioContext({ latencyHint: "interactive" });
    const output = audio.createDynamicsCompressor();
    output.connect(audio.destination);
    const samples = tuning.map(frequency => stringSample(audio, frequency));
    return { audio, output, samples };
  } catch {
    return;
  }
}
let strings: ReturnType<typeof prepareAudio>;

function enableAudio(event: Event) {
  if (!event.isTrusted) return;
  strings ??= prepareAudio();
  if (strings && strings.audio.state !== "running")
    void strings.audio.resume().catch(() => {});
}
window.addEventListener("pointerdown", enableAudio, { capture: true, passive: true });
window.addEventListener("touchend", enableAudio, { capture: true, passive: true });
window.addEventListener("click", enableAudio, { capture: true });
window.addEventListener("keydown", enableAudio, { capture: true });

// A short noise burst recirculates in a damped delay line, like a picked string.
function stringSample(context: AudioContext, frequency: number) {
  const rate = context.sampleRate;
  const loop = new Float32Array(Math.round(rate / frequency + 0.5));
  for (let i = 0; i < loop.length; i++) loop[i] = Math.random() * 2 - 1;
  const mean = loop.reduce((sum, value) => sum + value, 0) / loop.length;
  for (let i = 0; i < loop.length; i++) loop[i] -= mean;
  const buffer = context.createBuffer(1, Math.ceil(rate * 1.45), rate);
  const data = buffer.getChannelData(0);
  let head = 0;
  for (let i = 0; i < data.length; i++) {
    const next = (head + 1) % loop.length;
    const envelope = Math.min(1, i / (rate * 0.003)) * (1 - i / data.length) ** 2;
    data[i] = loop[head] * envelope * 0.32;
    loop[head] = 0.498 * (loop[head] + loop[next]);
    head = next;
  }
  return buffer;
}

export function pluckString(index: number) {
  if (document.hidden) return;
  strings ??= prepareAudio();
  if (!strings) return;
  const { audio, samples, output } = strings;
  function play() {
    const note = audio.createBufferSource();
    note.buffer = samples[index % samples.length];
    note.connect(output);
    note.onended = () => note.disconnect();
    note.start();
  }
  if (audio.state === "running") {
    play();
  } else if (navigator.userActivation?.hasBeenActive) {
    // Allow a release during device startup, but never replay an old strum.
    const released = performance.now();
    void audio.resume().then(() => {
      if (!document.hidden && performance.now() - released < 150) play();
    }).catch(() => {});
  }
}
