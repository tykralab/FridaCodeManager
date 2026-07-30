/* ---------- WebAudio chiptune ---------- */
const AudioSys = {
  ctx: null,
  master: null,
  musicGain: null,
  sfxGain: null,
  musicTimer: null,
  musicId: null,
  step: 0,
  warmed: false,
};

function ensureAudio() {
  if (AudioSys.ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  AudioSys.ctx = new AC();
  AudioSys.master = AudioSys.ctx.createGain();
  AudioSys.master.gain.value = 0.35;
  AudioSys.master.connect(AudioSys.ctx.destination);
  AudioSys.musicGain = AudioSys.ctx.createGain();
  AudioSys.musicGain.gain.value = State.options.musicVol / 10;
  AudioSys.musicGain.connect(AudioSys.master);
  AudioSys.sfxGain = AudioSys.ctx.createGain();
  AudioSys.sfxGain.gain.value = State.options.sfxVol / 10;
  AudioSys.sfxGain.connect(AudioSys.master);
}

function resumeAudio() {
  ensureAudio();
  AudioSys.ctx?.resume?.();
}

const NOTES = { C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99 };

const TRACKS = {
  town: { bpm: 110, pattern: ['E4','G4','A4','G4','E4','D4','E4','—','C4','E4','G4','A4','G4','E4','D4','E4'] },
  route: { bpm: 128, pattern: ['C4','E4','G4','E4','F4','A4','G4','—','D4','F4','A4','F4','G4','B4','C5','—'] },
  indoor: { bpm: 90, pattern: ['A3','C4','E4','C4','A3','G3','A3','—'] },
  gym: { bpm: 132, pattern: ['E3','E3','G3','B3','E4','B3','G3','E3','F3','F3','A3','C4','F4','—','—','—'] },
  battle_wild: { bpm: 150, pattern: ['E4','—','E4','D4','E4','G4','—','F4','E4','—','B3','D4','E4','—','—','—'] },
  battle_trainer: { bpm: 160, pattern: ['A3','A3','C4','E4','A4','E4','C4','A3','G3','B3','D4','G4','—','F4','E4','—'] },
  cave: { bpm: 100, pattern: ['C3','—','E3','—','G3','—','E3','—','D3','—','F3','—','A3','—','F3','—'] },
};

AudioSys.playMusic = function (id) {
  if (AudioSys.musicId === id) return;
  AudioSys.musicId = id;
  if (AudioSys.musicTimer) { clearInterval(AudioSys.musicTimer); AudioSys.musicTimer = null; }
  const tr = TRACKS[id];
  if (!tr || !AudioSys.ctx) return;
  AudioSys.step = 0;
  const ms = (60 / tr.bpm) * 1000 / 2;
  AudioSys.musicTimer = setInterval(() => {
    if (!AudioSys.ctx || AudioSys.ctx.state !== 'running') return;
    const n = tr.pattern[AudioSys.step % tr.pattern.length];
    AudioSys.step++;
    if (n === '—' || !NOTES[n]) return;
    beep(NOTES[n], ms * 0.85 / 1000, 'square', 0.04, AudioSys.musicGain);
  }, ms);
};

function beep(freq, dur, type, vol, dest) {
  if (!AudioSys.ctx) return;
  const o = AudioSys.ctx.createOscillator();
  const g = AudioSys.ctx.createGain();
  o.type = type || 'square';
  o.frequency.value = freq;
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, AudioSys.ctx.currentTime + dur);
  o.connect(g);
  g.connect(dest || AudioSys.sfxGain);
  o.start();
  o.stop(AudioSys.ctx.currentTime + dur + 0.02);
}

function noiseBurst(dur, vol) {
  if (!AudioSys.ctx) return;
  const len = (AudioSys.ctx.sampleRate * dur) | 0;
  const buf = AudioSys.ctx.createBuffer(1, len, AudioSys.ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = AudioSys.ctx.createBufferSource();
  src.buffer = buf;
  const g = AudioSys.ctx.createGain();
  g.gain.value = vol;
  src.connect(g);
  g.connect(AudioSys.sfxGain);
  src.start();
}

AudioSys.sfx = function (id) {
  if (!AudioSys.ctx) return;
  const t = AudioSys.ctx.currentTime;
  switch (id) {
    case 'text': beep(660, 0.02, 'square', 0.02); break;
    case 'hit': noiseBurst(0.06, 0.12); beep(180, 0.08, 'square', 0.06); break;
    case 'win': beep(523, 0.1, 'square', 0.06); setTimeout(() => beep(659, 0.1, 'square', 0.06), 100); setTimeout(() => beep(784, 0.18, 'square', 0.07), 200); break;
    case 'ball': beep(400, 0.05, 'triangle', 0.05); setTimeout(() => beep(300, 0.08, 'triangle', 0.05), 80); break;
    case 'heal': beep(440, 0.08, 'sine', 0.05); setTimeout(() => beep(660, 0.12, 'sine', 0.05), 90); break;
    case 'get': beep(523, 0.08, 'square', 0.05); setTimeout(() => beep(784, 0.16, 'square', 0.06), 100); break;
    case 'evolve': beep(330, 0.2, 'sawtooth', 0.04); setTimeout(() => beep(440, 0.2, 'sawtooth', 0.04), 200); setTimeout(() => beep(660, 0.3, 'sawtooth', 0.05), 400); break;
    case 'step_grass': noiseBurst(0.03, 0.04); break;
    case 'step_path': beep(120, 0.03, 'triangle', 0.03); break;
    case 'step_tall': noiseBurst(0.04, 0.05); break;
    case 'step_sand': noiseBurst(0.05, 0.045); break;
    case 'step_water': beep(200, 0.04, 'sine', 0.03); break;
    case 'step_rock': beep(90, 0.04, 'square', 0.03); break;
    case 'step_wood': beep(150, 0.03, 'triangle', 0.03); break;
    case 'step_stone': beep(100, 0.03, 'square', 0.025); break;
    case 'step_carpet': beep(180, 0.02, 'sine', 0.02); break;
    case 'step_snow': noiseBurst(0.035, 0.035); break;
    default: beep(440, 0.04, 'square', 0.03);
  }
};

AudioSys.cry = function (id) {
  const c = SPECIES[id]?.cry;
  if (!c || !AudioSys.ctx) return;
  const o = AudioSys.ctx.createOscillator();
  const g = AudioSys.ctx.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(c.f, AudioSys.ctx.currentTime);
  o.frequency.linearRampToValueAtTime(c.f + c.sweep, AudioSys.ctx.currentTime + c.dur);
  g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.0001, AudioSys.ctx.currentTime + c.dur);
  o.connect(g);
  g.connect(AudioSys.sfxGain);
  o.start();
  o.stop(AudioSys.ctx.currentTime + c.dur + 0.02);
  if (c.noise > 0.1) noiseBurst(c.dur * 0.6, c.noise * 0.08);
};
