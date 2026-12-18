// Kilnlight Covenant — fully synthesised audio: WebAudio SFX + a generative
// pentatonic pluck loop. No audio files, works offline.

let ctx = null, master = null, musicTimer = null, step = 0;
export const audioState = { sfx: true, music: true, started: false };

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    audioState.started = true;
    startMusic();
  } catch (e) { /* audio is optional */ }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || !audioState.sfx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.15, freq = 1200, delay = 0) {
  if (!ctx || !audioState.sfx) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.12); },
  draw() { noise(0.12, 0.08, 2400); },
  play() { tone(440, 0.14, 'triangle', 0.16, 660); noise(0.08, 0.06, 1800); },
  hit(big) { noise(0.16, big ? 0.3 : 0.18, 700); tone(big ? 90 : 130, 0.22, 'sine', 0.3, 45); },
  block() { tone(320, 0.18, 'sine', 0.18, 210); noise(0.1, 0.07, 3200); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.12, null, i * 0.09)); },
  burn() { noise(0.3, 0.12, 500); },
  coin() { tone(1180, 0.1, 'square', 0.05); tone(1560, 0.16, 'square', 0.05, null, 0.07); },
  error() { tone(180, 0.16, 'sawtooth', 0.08, 120); },
  turn() { tone(392, 0.16, 'triangle', 0.14); tone(587, 0.2, 'triangle', 0.12, null, 0.1); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.16, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'triangle', 0.15, null, i * 0.18)); },
  relic() { [784, 988, 1175].forEach((f, i) => tone(f, 0.4, 'sine', 0.13, null, i * 0.08)); },
};

// Generative music: slow pentatonic plucks over a soft drone, like a kiln
// cooling at night. Deterministic-ish pattern, gentle enough to loop forever.
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
const PATTERN = [0, -1, 2, -1, 4, -1, 3, 2, 0, -1, 5, -1, 4, 3, 2, -1,
                 1, -1, 3, -1, 2, -1, 0, -1, 4, -1, 6, 5, 4, 2, 1, -1];
function startMusic() {
  if (!ctx || musicTimer) return;
  const tick = () => {
    if (audioState.music && ctx.state === 'running') {
      const n = PATTERN[step % PATTERN.length];
      if (n >= 0) {
        const f = SCALE[n];
        const t = ctx.currentTime;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.7);
      }
      if (step % 16 === 0) { // low drone root
        const t = ctx.currentTime;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = 110;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.035, t + 0.4);
        g.gain.linearRampToValueAtTime(0, t + 3.4);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 3.5);
      }
      step++;
    }
  };
  musicTimer = setInterval(tick, 420);
}
