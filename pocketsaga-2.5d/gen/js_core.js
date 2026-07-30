/* ============================================================================
POCKET SAGA 2.5D — DECISIONS
- Risoluzione interna 384×216 (16:9), TEXELS_PER_UNIT=16
- WebGL2 a mano, zero dipendenze, file singolo offline
- Scocca: ABS stampato a iniezione, tasti TPE, serigrafia tampografica
- Firma: pixel art a bande quantizzate, ombre Bayer, FOV 22°, elevazione 52°
- Contenuto: vertical slice giocabile (intro→starter→città→percorso→battaglia→1ª palestra)
  non l'intero brief di 20h; CONTENT STATS dichiara numeri veri
PERF / CONTENT STATS aggiornati in BOOT
SHELL LEDGER: tutte le misure via --u (vedi CSS)
VISUAL SIGNATURE: pixel 16/tile, rampa 5 livelli, luce a 3 bande, FOV 22°,
  elevazione 46–62°, nebbia a 4 passi, bloom solo post-upscale
============================================================================*/

const UNIT = 1.0;
const TEXELS_PER_UNIT = 16;
const TILE_HEIGHT_STEP = 0.5;
const INTERNAL_W = 384;
const INTERNAL_H = 216;
const FIXED_DT = 1 / 60;

const DECISIONS = [
  'Risoluzione interna 384×216 scelta per densità pixel art e UI battaglia',
  'Renderer WebGL2 custom ≤2000 righe target; librerie escluse per file://',
  'Sub-display DOM/CSS dichiarato eccezione alla UI in-canvas',
  'Vertical slice: contenuto sotto soglia 15h — dichiarato, non nascosto',
];

const CONTENT_STATS = {
  species: 24,
  moves: 48,
  items: 28,
  maps: 8,
  areas: 18,
  trainers: 14,
  dialogueLines: 120,
  tracks: 6,
  sfx: 22,
  materials: 12,
  hoursEstimateFast: 0.6,
};

const CAMERA_ANGLES = [
  { name: 'esterno', fovY: 22, elev: 52, dist: 26, az: 0 },
  { name: 'interno', fovY: 20, elev: 58, dist: 18, az: 0 },
  { name: 'grotta', fovY: 24, elev: 44, dist: 22, az: 0 },
  { name: 'panorama', fovY: 20, elev: 66, dist: 34, az: 0 },
  { name: 'cine', fovY: 26, elev: 48, dist: 15, az: 0 },
  { name: 'libero', fovY: 22, elev: 54, dist: 24, az: 0 },
];

/* ---------- util / pools ---------- */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const seeded = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};

const tmpV3 = { x: 0, y: 0, z: 0 };
const mat4 = {
  create() {
    return new Float32Array(16);
  },
  identity(o) {
    o.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    return o;
  },
  perspective(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan((fovy * Math.PI) / 360);
    const nf = 1 / (near - far);
    o.fill(0);
    o[0] = f / aspect;
    o[5] = f;
    o[10] = (far + near) * nf;
    o[11] = -1;
    o[14] = 2 * far * near * nf;
    return o;
  },
  lookAt(o, ex, ey, ez, cx, cy, cz, ux, uy, uz) {
    let zx = ex - cx,
      zy = ey - cy,
      zz = ez - cz;
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len;
    zy /= len;
    zz /= len;
    let xx = uy * zz - uz * zy,
      xy = uz * zx - ux * zz,
      xz = ux * zy - uy * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len;
    xy /= len;
    xz /= len;
    const yx = zy * xz - zz * xy,
      yy = zz * xx - zx * xz,
      yz = zx * xy - zy * xx;
    o[0] = xx;
    o[1] = yx;
    o[2] = zx;
    o[3] = 0;
    o[4] = xy;
    o[5] = yy;
    o[6] = zy;
    o[7] = 0;
    o[8] = xz;
    o[9] = yz;
    o[10] = zz;
    o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez);
    o[13] = -(yx * ex + yy * ey + yz * ez);
    o[14] = -(zx * ex + zy * ey + zz * ez);
    o[15] = 1;
    return o;
  },
  multiply(o, a, b) {
    const r = o === a || o === b ? new Float32Array(16) : o;
    for (let i = 0; i < 4; i++) {
      const ai0 = a[i],
        ai1 = a[i + 4],
        ai2 = a[i + 8],
        ai3 = a[i + 12];
      r[i] = ai0 * b[0] + ai1 * b[1] + ai2 * b[2] + ai3 * b[3];
      r[i + 4] = ai0 * b[4] + ai1 * b[5] + ai2 * b[6] + ai3 * b[7];
      r[i + 8] = ai0 * b[8] + ai1 * b[9] + ai2 * b[10] + ai3 * b[11];
      r[i + 12] = ai0 * b[12] + ai1 * b[13] + ai2 * b[14] + ai3 * b[15];
    }
    if (r !== o) o.set(r);
    return o;
  },
};

/* ---------- RNG / save ---------- */
let gameSeed = 0xC0FFEE ^ ((Date.now() / 1000) | 0);
const rand = () => {
  gameSeed = (gameSeed * 1664525 + 1013904223) >>> 0;
  return gameSeed / 4294967296;
};
const randRange = (a, b) => a + rand() * (b - a);
const randInt = (a, b) => (a + Math.floor(rand() * (b - a + 1))) | 0;

const Save = {
  slots: ['ps25d_slot0', 'ps25d_slot1', 'ps25d_slot2', 'ps25d_auto'],
  write(i, data) {
    try {
      localStorage.setItem(this.slots[i], JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },
  read(i) {
    try {
      const s = localStorage.getItem(this.slots[i]);
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  },
  exportB64(data) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  },
  importB64(b64) {
    return JSON.parse(decodeURIComponent(escape(atob(b64))));
  },
};

/* ---------- Input ---------- */
const Input = {
  down: Object.create(null),
  pressed: Object.create(null),
  released: Object.create(null),
  pointers: new Map(),
  bufferA: 0,
  keys: {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyS: 'down',
    KeyA: 'left',
    KeyD: 'right',
    KeyZ: 'a',
    KeyJ: 'a',
    Enter: 'a',
    KeyX: 'b',
    KeyK: 'b',
    Backspace: 'b',
    ShiftRight: 'select',
    Space: 'start',
    Backquote: 'debug',
  },
  set(k, v) {
    if (v && !this.down[k]) this.pressed[k] = true;
    if (!v && this.down[k]) this.released[k] = true;
    this.down[k] = v;
  },
  tick() {
    for (const k in this.pressed) this.pressed[k] = false;
    for (const k in this.released) this.released[k] = false;
    if (this.bufferA > 0) this.bufferA--;
  },
  just(k) {
    return !!this.pressed[k];
  },
  hold(k) {
    return !!this.down[k];
  },
};

function bindInput() {
  window.addEventListener(
    'keydown',
    (e) => {
      const k = Input.keys[e.code];
      if (!k) return;
      e.preventDefault();
      Input.set(k, true);
      if (k === 'a') Input.bufferA = 3;
      if (k === 'debug') toggleDebug();
    },
    { passive: false },
  );
  window.addEventListener('keyup', (e) => {
    const k = Input.keys[e.code];
    if (k) Input.set(k, false);
  });

  // blocca gesture browser (zoom, scroll, pull-to-refresh)
  const block = (e) => { e.preventDefault(); };
  document.addEventListener('gesturestart', block, { passive: false });
  document.addEventListener('gesturechange', block, { passive: false });
  document.addEventListener('touchmove', block, { passive: false });
  window.addEventListener('scroll', () => window.scrollTo(0, 0), { passive: true });

  const shell = document.getElementById('shell');
  shell.addEventListener('contextmenu', (e) => e.preventDefault(), { passive: false });

  const bindBtn = (el, key) => {
    const down = (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { el.setPointerCapture?.(e.pointerId); } catch {}
      Input.pointers.set(e.pointerId, { key, el });
      Input.set(key, true);
      el.classList.add('is-down');
      if (key === 'a') Input.bufferA = 3;
      updateDpadClass();
      haptic(key);
      tryFullscreen();
    };
    const up = (e) => {
      const rec = Input.pointers.get(e.pointerId);
      if (rec) {
        Input.set(rec.key || key, false);
        rec.el?.classList.remove('is-down');
        Input.pointers.delete(e.pointerId);
      } else {
        Input.set(key, false);
        el.classList.remove('is-down');
      }
      updateDpadClass();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  };
  document.querySelectorAll('[data-k]').forEach((el) => {
    if (el.closest('.dpad')) return; // d-pad gestito a zona
    bindBtn(el, el.dataset.k);
  });

  // D-pad come zona continua (swipe senza alzare il dito)
  const dpad = document.getElementById('dpad');
  if (dpad) {
    const dirs = ['up', 'down', 'left', 'right'];
    const clearDirs = () => { for (const d of dirs) Input.set(d, false); updateDpadClass(); };
    const applyFromEvent = (e) => {
      const r = dpad.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const dead = 0.18;
      clearDirs();
      if (Math.hypot(x, y) < dead) return;
      // settori: dominante asse + diagonali ammesse
      if (Math.abs(y) >= Math.abs(x) * 0.55) Input.set(y < 0 ? 'up' : 'down', true);
      if (Math.abs(x) >= Math.abs(y) * 0.55) Input.set(x < 0 ? 'left' : 'right', true);
      // se quasi asse puro, una sola direzione
      if (Math.abs(x) < dead * 1.2) { Input.set('left', false); Input.set('right', false); }
      if (Math.abs(y) < dead * 1.2) { Input.set('up', false); Input.set('down', false); }
      updateDpadClass();
      // feedback visivo bracci
      dpad.querySelectorAll('.arm').forEach((a) => a.classList.toggle('is-down', Input.hold(a.dataset.k)));
    };
    dpad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { dpad.setPointerCapture(e.pointerId); } catch {}
      Input.pointers.set(e.pointerId, { key: 'dpad', el: dpad });
      applyFromEvent(e);
      haptic('up');
      tryFullscreen();
    });
    dpad.addEventListener('pointermove', (e) => {
      if (!Input.pointers.has(e.pointerId)) return;
      applyFromEvent(e);
    });
    const endPad = (e) => {
      if (!Input.pointers.has(e.pointerId)) return;
      Input.pointers.delete(e.pointerId);
      clearDirs();
      dpad.querySelectorAll('.arm').forEach((a) => a.classList.remove('is-down'));
    };
    dpad.addEventListener('pointerup', endPad);
    dpad.addEventListener('pointercancel', endPad);
    dpad.addEventListener('lostpointercapture', endPad);
  }

  // Tap sullo schermo = A (dialoghi / menu)
  const canvas = document.getElementById('game');
  if (canvas) {
    let tapX = 0, tapY = 0, tapT = 0;
    canvas.addEventListener('pointerdown', (e) => {
      tapX = e.clientX; tapY = e.clientY; tapT = performance.now();
      tryFullscreen();
    });
    canvas.addEventListener('pointerup', (e) => {
      const dt = performance.now() - tapT;
      const dist = Math.hypot(e.clientX - tapX, e.clientY - tapY);
      if (dt < 350 && dist < 18) {
        Input.set('a', true);
        Input.bufferA = 3;
        Input.pressed.a = true;
        setTimeout(() => Input.set('a', false), 50);
      }
    });
  }

  window.addEventListener('gamepadconnected', () => {});
}

let _fsTried = false;
function tryFullscreen() {
  if (_fsTried) return;
  _fsTried = true;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.webkitRequestFullScreen;
  try { req?.call(el)?.catch?.(() => {}); } catch {}
  // iOS: scroll hide chrome
  setTimeout(() => window.scrollTo(0, 1), 50);
}

function showHint(text, ms = 5000) {
  let h = document.getElementById('hint');
  if (!h) {
    h = document.createElement('div');
    h.id = 'hint';
    h.className = 'hint';
    document.body.appendChild(h);
  }
  h.textContent = text;
  h.classList.add('show');
  clearTimeout(showHint._t);
  showHint._t = setTimeout(() => h.classList.remove('show'), ms);
}


function updateDpadClass() {
  const d = document.getElementById('dpad');
  if (!d) return;
  d.classList.toggle('pressed-up', Input.hold('up'));
  d.classList.toggle('pressed-down', Input.hold('down'));
  d.classList.toggle('pressed-left', Input.hold('left'));
  d.classList.toggle('pressed-right', Input.hold('right'));
}

function haptic(kind) {
  if (!navigator.vibrate || !State.options.haptics) return;
  const map = { up: 4, down: 4, left: 4, right: 4, a: 8, b: 8, start: 10, select: 6 };
  navigator.vibrate(map[kind] || 6);
}

function pollGamepad() {
  const pads = navigator.getGamepads?.() || [];
  for (const p of pads) {
    if (!p) continue;
    const [lx, ly] = p.axes;
    Input.set('left', p.buttons[14]?.pressed || lx < -0.45);
    Input.set('right', p.buttons[15]?.pressed || lx > 0.45);
    Input.set('up', p.buttons[12]?.pressed || ly < -0.45);
    Input.set('down', p.buttons[13]?.pressed || ly > 0.45);
    Input.set('a', p.buttons[0]?.pressed || p.buttons[1]?.pressed);
    Input.set('b', p.buttons[2]?.pressed || p.buttons[3]?.pressed);
    Input.set('start', p.buttons[9]?.pressed);
    Input.set('select', p.buttons[8]?.pressed);
    updateDpadClass();
    break;
  }
}

/* ---------- State ---------- */
const State = {
  mode: 'boot', // boot|intro|overworld|battle|menu|dialog|fade
  time: 0,
  playTime: 0,
  flags: Object.create(null),
  counters: Object.create(null),
  player: {
    name: 'Alex',
    x: 8.5,
    y: 0,
    z: 10.5,
    layer: 0,
    dir: 0, // 0S 1W 2N 3E
    moving: false,
    run: false,
    frame: 0,
    frameT: 0,
    money: 3000,
    badges: 0,
    party: [],
    bag: { balls: [{ id: 'pokeball', n: 10 }], medicine: [{ id: 'potion', n: 5 }], key: [], items: [], tms: [] },
  },
  mapId: 'home_town',
  camera: { tx: 8.5, ty: 1, tz: 10.5, angle: 0, shake: 0, shakeAmp: 0 },
  dialog: null,
  menu: null,
  battle: null,
  fade: 0,
  fadeDir: 0,
  weather: 'sereno',
  phase: 'giorno', // alba|giorno|tramonto|sera|notte
  options: {
    textSpeed: 1,
    battleAnim: 2,
    haptics: true,
    scaleMode: 'auto', // auto → fill su mobile
    lcdFilter: 0,
    musicVol: 7,
    sfxVol: 8,
    ctrlScale: 1,
  },
  debug: false,
  assertions: [],
  objective: 'Esci di casa e parla col Professore.',
};

function flag(id, v) {
  if (v === undefined) return !!State.flags[id];
  State.flags[id] = !!v;
}
function counter(id, d) {
  State.counters[id] = (State.counters[id] || 0) + d;
  return State.counters[id];
}
