// Hand-synthesised sound: soft pad chords, waves, footsteps and quest bells.
let ctx = null;
let master = null;
let muted = false;
let padTimer = 0;
let chordIndex = 0;
const CHORDS = [
  [261.6, 329.6, 392.0],
  [220.0, 261.6, 329.6],
  [174.6, 220.0, 261.6],
  [196.0, 246.9, 293.7],
];

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWaves();
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() {
  return muted;
}
function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(master);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}
function startWaves() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}
export function updatePad(dt) {
  if (!ctx || muted) return;
  padTimer -= dt;
  if (padTimer > 0) return;
  padTimer = 4.2;
  for (const freq of CHORDS[chordIndex % CHORDS.length]) tone(freq, 4.4, "sine", 0.028);
  chordIndex++;
}
export function footstep(onRoad) {
  tone(onRoad ? 120 : 92, 0.09, "triangle", 0.05, 60);
}
export function hoofbeat() {
  tone(160, 0.07, "square", 0.028, 90);
  setTimeout(() => tone(140, 0.07, "square", 0.024, 80), 90);
}
export function questBell() {
  tone(880, 0.7, "sine", 0.12);
  setTimeout(() => tone(1318, 0.9, "sine", 0.1), 140);
}
export function coinChime() {
  tone(1568, 0.35, "sine", 0.09);
  setTimeout(() => tone(2093, 0.45, "sine", 0.07), 80);
}
export function cartCreak() {
  tone(220, 0.35, "sawtooth", 0.03, 150);
}
export function finishFanfare() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.8, "triangle", 0.11), i * 170));
}
