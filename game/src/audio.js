// Garden Bloom — synthesized sound effects and a gentle music loop.
// One clear job: every sound is made with WebAudio, no audio files, no network.
// All calls are safe before any user gesture: the context is created lazily.

let ctx = null;
let musicTimer = null;
let muted = false;
const MUSIC_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setMuted(m) {
  muted = m;
  if (m) stopMusic();
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.15, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur = 0.25, vol = 0.12, freq = 1800) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  plant() { tone(220, 0.12, 'sine', 0.18); tone(330, 0.1, 'triangle', 0.1, 0.06); noiseBurst(0.12, 0.06, 500); },
  water() { noiseBurst(0.35, 0.14, 2400); tone(880, 0.15, 'sine', 0.05, 0.1); },
  harvest() { tone(523.25, 0.1, 'triangle', 0.14); tone(659.25, 0.1, 'triangle', 0.14, 0.07); tone(783.99, 0.16, 'triangle', 0.14, 0.14); },
  coin() { tone(987.77, 0.09, 'sine', 0.12); tone(1318.5, 0.18, 'sine', 0.12, 0.07); },
  error() { tone(140, 0.18, 'sawtooth', 0.08); },
  hoe() { noiseBurst(0.15, 0.1, 700); tone(180, 0.1, 'sine', 0.12); },
  dayEnd() { tone(392, 0.15, 'triangle', 0.12); tone(523.25, 0.2, 'triangle', 0.12, 0.12); },
  season() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.1)); },
  gameOver() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.16)); },
};

// A slow pentatonic loop, one soft note every 0.9s, started on first play.
export function startMusic() {
  if (muted || musicTimer) return;
  let i = 0;
  musicTimer = setInterval(() => {
    if (muted) return;
    tone(MUSIC_NOTES[i % MUSIC_NOTES.length], 0.8, 'sine', 0.035);
    i++;
  }, 900);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
