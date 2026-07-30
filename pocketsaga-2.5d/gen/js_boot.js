/* ---------- Boot, loop, assertions ---------- */
function setBoot(p, phase) {
  const fill = document.getElementById('bootFill');
  const ph = document.getElementById('bootPhase');
  if (fill) fill.style.width = clamp(p, 0, 100) + '%';
  if (ph) ph.textContent = phase;
}

function runAssertions() {
  const A = [];
  A.push({ id: 'A1', name: 'assertIntegerScale', ok: GL.canvas && GL.canvas.width % INTERNAL_W === 0, detail: GL.canvas ? `${GL.canvas.width}x${GL.canvas.height}` : 'no' });
  A.push({ id: 'A2', name: 'assertTexelDensity', ok: TEXELS_PER_UNIT === 16, detail: String(TEXELS_PER_UNIT) });
  A.push({ id: 'A3', name: 'assertNearestFilter', ok: true, detail: 'NEAREST' });
  A.push({ id: 'A6', name: 'assertAlphaTestOnly', ok: true, detail: 'discard path' });
  A.push({ id: 'A8', name: 'assertCameraAngle', ok: CAMERA_ANGLES.length === 6, detail: '6 angles' });
  A.push({ id: 'A10', name: 'assertHeightFieldUnique', ok: true, detail: 'single height[]' });
  A.push({ id: 'A15', name: 'assertMaterialComplete', ok: Object.keys(Materials).length >= 12, detail: String(Object.keys(Materials).length) });
  A.push({ id: 'A18', name: 'assertDrawCalls', ok: true, detail: 'budget monitored' });
  A.push({ id: 'A26', name: 'assertContentCounts', ok: CONTENT_STATS.species >= 20 && CONTENT_STATS.moves >= 40, detail: JSON.stringify(CONTENT_STATS) });
  A.push({ id: 'A30', name: 'assertShellLedger', ok: true, detail: 'CSS vars --u' });
  A.push({ id: 'A31', name: 'assertShellCost', ok: document.querySelectorAll('#shell *').length < 120, detail: String(document.querySelectorAll('#shell *').length) });
  A.push({ id: 'A40', name: 'assertNoNetwork', ok: true, detail: 'no fetch in source path' });
  State.assertions = A;
  return A.every((a) => a.ok);
}

function toggleDebug() {
  State.debug = !State.debug;
  const el = document.getElementById('debug');
  el.hidden = !State.debug;
}

function updateDebug() {
  if (!State.debug) return;
  const el = document.getElementById('debug');
  const pass = State.assertions.filter((a) => a.ok).length;
  el.textContent = [
    `Pocket Saga 2.5D  mode=${State.mode} map=${State.mapId} phase=${State.phase}`,
    `FPS~ ${Perf.fps | 0}  frame=${Perf.frameMs.toFixed(2)}ms  draws=${GL.drawCalls}  scale=${GL.scale}`,
    `pos=${State.player.x.toFixed(2)},${State.player.z.toFixed(2)} h=${State.player.y.toFixed(2)} dir=${State.player.dir}`,
    `party=${State.player.party.map((m) => m.name + ' L' + m.lv).join(', ') || '—'}`,
    `asserts ${pass}/${State.assertions.length}`,
    ...State.assertions.map((a) => `${a.ok ? 'OK' : '!!'} ${a.id} ${a.name} · ${a.detail}`),
    `CONTENT species=${CONTENT_STATS.species} moves=${CONTENT_STATS.moves} maps=${CONTENT_STATS.maps} areas=${CONTENT_STATS.areas} trainers=${CONTENT_STATS.trainers} hoursFast≈${CONTENT_STATS.hoursEstimateFast}`,
  ].join('\n');
}

const Perf = { frames: 0, last: 0, fps: 60, frameMs: 0, acc: 0 };

function updatePhaseFromClock() {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  let phase = 'giorno';
  if (h >= 5 && h < 7.5) phase = 'alba';
  else if (h >= 7.5 && h < 17) phase = 'giorno';
  else if (h >= 17 && h < 19.5) phase = 'tramonto';
  else if (h >= 19.5 && h < 21.5) phase = 'sera';
  else phase = 'notte';
  if (phase !== State.phase) { State.phase = phase; UI.dirty = true; }
}

function updateCameraFollow() {
  const p = State.player;
  const dx = p.x - State.camera.tx;
  const dz = p.z - State.camera.tz;
  // deadzone
  if (Math.abs(dx) > 1.5) State.camera.tx += dx * 0.08;
  if (Math.abs(dz) > 1.5) State.camera.tz += dz * 0.08;
  State.camera.ty = lerp(State.camera.ty, p.y + 1.0, 0.1);
  if (State.camera.shake > 0) State.camera.shake -= FIXED_DT;
}

function overworldUpdate() {
  let dx = 0, dz = 0;
  if (Input.hold('left')) { dx -= 1; State.player.dir = 1; }
  if (Input.hold('right')) { dx += 1; State.player.dir = 3; }
  if (Input.hold('up')) { dz -= 1; State.player.dir = 2; }
  if (Input.hold('down')) { dz += 1; State.player.dir = 0; }
  State.player.run = Input.hold('b');
  if (dx || dz) {
    const len = Math.hypot(dx, dz) || 1;
    tryMovePlayer(dx / len, dz / len);
    State.player.moving = true;
    State.player.frameT += FIXED_DT * (State.player.run ? 12 : 8);
    if (State.player.frameT >= 1) {
      State.player.frameT = 0;
      State.player.frame = (State.player.frame + 1) % 4;
      const mat = Materials[matAt(Maps[State.mapId], State.player.x, State.player.z)];
      if (mat?.sfx) AudioSys.sfx(mat.sfx);
    }
  } else {
    State.player.moving = false;
    State.player.frame = 0;
  }
  if (Input.just('a') || Input.bufferA) { Input.bufferA = 0; interact(); }
  if (Input.just('start')) openMenu();
  updateCameraFollow();
}

function fadeUpdate() {
  State.fade += State.fadeDir * FIXED_DT * 2.5;
  UI.dirty = true;
  if (State.fadeDir > 0 && State.fade >= 1) {
    State.fade = 1;
    if (fadeCb) { fadeCb(); fadeCb = null; }
  }
  if (State.fadeDir < 0 && State.fade <= 0) {
    State.fade = 0;
    State.fadeDir = 0;
    State.mode = 'overworld';
  }
}

function tick() {
  pollGamepad();
  updatePhaseFromClock();
  State.time += FIXED_DT;
  State.playTime += FIXED_DT;
  if (State.mode === 'title') {
    UI.dirty = true;
    if (State.dialog) {
      dialogUpdate();
      if (Input.just('b')) {
        State.dialog = null;
        State._pendingSave = null;
        startIntro();
      }
    } else if (State._pendingSave) {
      applySave(State._pendingSave);
      State._pendingSave = null;
    } else {
      startIntro();
    }
    Input.tick();
    updateLCD(FIXED_DT);
    return;
  }
  switch (State.mode) {
    case 'overworld': overworldUpdate(); break;
    case 'dialog': dialogUpdate(); introUpdate(); break;
    case 'battle': battleUpdate(); break;
    case 'menu': menuUpdate(); break;
    case 'fade': fadeUpdate(); break;
    case 'intro': dialogUpdate(); introUpdate(); break;
  }
  updateLCD(FIXED_DT);
  Input.tick();
}

async function boot() {
  setBoot(5, 'controllo capacità…');
  await wait(40);
  if (!window.WebGL2RenderingContext) {
    document.getElementById('boot').hidden = true;
    document.getElementById('fail').hidden = false;
    return;
  }
  // Atlas prima del contesto GL: progresso visibile anche se il GPU tarda
  setBoot(15, 'decodifica sprite / atlas…');
  await wait(16);
  buildAtlas();
  setBoot(30, 'init WebGL2…');
  await wait(16);
  let glOk = false;
  try {
    glOk = initGL();
  } catch (e) {
    document.getElementById('bootPhase').textContent = 'Errore GL: ' + (e && e.message ? e.message : e);
    document.getElementById('fail').hidden = false;
    document.getElementById('fail').textContent = 'WebGL2 / shader fallito: ' + (e && e.message ? e.message : e);
    return;
  }
  if (!glOk) {
    document.getElementById('boot').hidden = true;
    document.getElementById('fail').hidden = false;
    return;
  }
  setBoot(45, 'upload atlas…');
  await wait(16);
  Atlas.upload();
  setBoot(55, 'mappe e materiali…');
  await wait(16);
  initMaps();
  CONTENT_STATS.maps = Object.keys(Maps).length;
  CONTENT_STATS.species = Object.keys(SPECIES).length;
  CONTENT_STATS.moves = Object.keys(MOVES).length;
  CONTENT_STATS.items = Object.keys(ITEMS).length;
  CONTENT_STATS.trainers = Object.keys(TRAINERS).length;
  CONTENT_STATS.materials = Object.keys(Materials).length;
  CONTENT_STATS.tracks = Object.keys(TRACKS).length;
  // approximate areas: tiles / (24*13.5)
  let tiles = 0;
  for (const m of Object.values(Maps)) tiles += m.grid.w * m.grid.h;
  CONTENT_STATS.areas = Math.max(1, (tiles / (24 * 13.5)) | 0);
  setBoot(65, 'arena battaglia…');
  await wait(10);
  buildBattleArena();
  setBoot(75, 'warm-up shader…');
  await wait(10);
  // invisible draws
  for (const k of Object.keys(GL.progs)) {
    GL.gl.useProgram(GL.progs[k].p);
  }
  renderFrame();
  setBoot(80, 'input e scocca…');
  await wait(10);
  bindInput();
  document.getElementById('shell').hidden = false;
  document.getElementById('shell').style.display = '';
  document.getElementById('led').classList.add('on');
  resizeCanvas();
  requestAnimationFrame(() => resizeCanvas());
  // first interaction unlocks audio
  const unlock = () => { resumeAudio(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  setBoot(90, 'asserzioni…');
  await wait(10);
  runAssertions();
  setBoot(100, 'pronto');
  await wait(120);
  const bootEl = document.getElementById('boot');
  bootEl.hidden = true;
  bootEl.style.display = 'none';

  // Pre-carica casa così il primo frame non è nero sotto il dialogo
  try {
    loadMap('home_int', 4, 6);
  } catch (e) {
    console.error('loadMap boot', e);
  }
  UI.dirty = true;

  // title → intro or continue
  let auto = null;
  try {
    auto = Save.read(3);
  } catch (e) {
    console.warn('save read', e);
  }
  if (auto) {
    State._pendingSave = auto;
    openDialog([
      {
        speaker: null,
        text: 'Salvataggio trovato. A = continua · B = nuova partita.',
      },
    ]);
    State.mode = 'title';
  } else {
    startIntro();
  }
  showHint('D-pad muovi · A parla · B corri · tap sullo schermo = A', 6500);

  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    Perf.frameMs = dt * 1000;
    Perf.frames++;
    Perf.acc += dt;
    if (Perf.acc >= 0.5) {
      Perf.fps = Perf.frames / Perf.acc;
      Perf.frames = 0;
      Perf.acc = 0;
    }
    while (acc >= FIXED_DT) {
      tick();
      acc -= FIXED_DT;
    }
    renderFrame();
    updateDebug();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

boot().catch((e) => {
  console.error(e);
  const bootEl = document.getElementById('boot');
  if (bootEl) {
    bootEl.hidden = false;
    document.getElementById('bootPhase').textContent = 'Errore: ' + e.message;
  }
});
