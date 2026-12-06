const tuning = [82.41, 110, 146.83, 196, 246.94, 329.63];
const samples = new Map<number, AudioBuffer>();
let audio: AudioContext | undefined;
let output: DynamicsCompressorNode | undefined;

function enableAudio(event: Event) {
  if (!event.isTrusted || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    output = audio.createDynamicsCompressor();
    output.connect(audio.destination);
  }
  if (audio.state === "suspended") void audio.resume().catch(() => {});
}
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
    data[i] = loop[head] * envelope * 0.38;
    loop[head] = 0.498 * (loop[head] + loop[next]);
    head = next;
  }
  return buffer;
}

export function pluckString(index: number) {
  if (audio?.state !== "running" || !output || document.hidden) return;
  const frequency = tuning[index % tuning.length];
  let sample = samples.get(frequency);
  if (!sample) {
    sample = stringSample(audio, frequency);
    samples.set(frequency, sample);
  }
  const note = audio.createBufferSource();
  note.buffer = sample;
  note.connect(output);
  note.onended = () => note.disconnect();
  note.start();
}
