/* ---------- Bitmap font + UI canvas ---------- */
const Font = {
  // 8x8 minimal glyphs as bit rows (hex)
  glyphs: Object.create(null),
};

(function buildFont() {
  // very compact 5x7-ish in 8x8 cells via string art
  const chars = {
    ' ': [0,0,0,0,0,0,0,0],
    A: [0x18,0x24,0x42,0x7e,0x42,0x42,0x42,0],
    B: [0x7c,0x42,0x42,0x7c,0x42,0x42,0x7c,0],
    C: [0x3c,0x42,0x40,0x40,0x40,0x42,0x3c,0],
    D: [0x78,0x44,0x42,0x42,0x42,0x44,0x78,0],
    E: [0x7e,0x40,0x40,0x7c,0x40,0x40,0x7e,0],
    F: [0x7e,0x40,0x40,0x7c,0x40,0x40,0x40,0],
    G: [0x3c,0x42,0x40,0x4e,0x42,0x42,0x3c,0],
    H: [0x42,0x42,0x42,0x7e,0x42,0x42,0x42,0],
    I: [0x3c,0x18,0x18,0x18,0x18,0x18,0x3c,0],
    J: [0x1e,0x08,0x08,0x08,0x08,0x48,0x30,0],
    K: [0x42,0x44,0x48,0x70,0x48,0x44,0x42,0],
    L: [0x40,0x40,0x40,0x40,0x40,0x40,0x7e,0],
    M: [0x42,0x66,0x5a,0x42,0x42,0x42,0x42,0],
    N: [0x42,0x62,0x52,0x4a,0x46,0x42,0x42,0],
    O: [0x3c,0x42,0x42,0x42,0x42,0x42,0x3c,0],
    P: [0x7c,0x42,0x42,0x7c,0x40,0x40,0x40,0],
    Q: [0x3c,0x42,0x42,0x42,0x4a,0x44,0x3a,0],
    R: [0x7c,0x42,0x42,0x7c,0x48,0x44,0x42,0],
    S: [0x3c,0x42,0x40,0x3c,0x02,0x42,0x3c,0],
    T: [0x7e,0x18,0x18,0x18,0x18,0x18,0x18,0],
    U: [0x42,0x42,0x42,0x42,0x42,0x42,0x3c,0],
    V: [0x42,0x42,0x42,0x42,0x24,0x24,0x18,0],
    W: [0x42,0x42,0x42,0x42,0x5a,0x66,0x42,0],
    X: [0x42,0x24,0x18,0x18,0x18,0x24,0x42,0],
    Y: [0x42,0x42,0x24,0x18,0x18,0x18,0x18,0],
    Z: [0x7e,0x02,0x04,0x18,0x20,0x40,0x7e,0],
    a: [0,0,0x3c,0x02,0x3e,0x42,0x3e,0],
    b: [0x40,0x40,0x5c,0x62,0x42,0x62,0x5c,0],
    c: [0,0,0x3c,0x42,0x40,0x42,0x3c,0],
    d: [0x02,0x02,0x3a,0x46,0x42,0x46,0x3a,0],
    e: [0,0,0x3c,0x42,0x7e,0x40,0x3c,0],
    f: [0x1c,0x20,0x20,0x7c,0x20,0x20,0x20,0],
    g: [0,0,0x3a,0x46,0x46,0x3a,0x02,0x3c],
    h: [0x40,0x40,0x5c,0x62,0x42,0x42,0x42,0],
    i: [0x10,0,0x30,0x10,0x10,0x10,0x38,0],
    j: [0x08,0,0x18,0x08,0x08,0x08,0x48,0x30],
    k: [0x40,0x40,0x44,0x48,0x70,0x48,0x44,0],
    l: [0x30,0x10,0x10,0x10,0x10,0x10,0x38,0],
    m: [0,0,0x74,0x5a,0x5a,0x5a,0x5a,0],
    n: [0,0,0x5c,0x62,0x42,0x42,0x42,0],
    o: [0,0,0x3c,0x42,0x42,0x42,0x3c,0],
    p: [0,0,0x5c,0x62,0x62,0x5c,0x40,0x40],
    q: [0,0,0x3a,0x46,0x46,0x3a,0x02,0x02],
    r: [0,0,0x5c,0x62,0x40,0x40,0x40,0],
    s: [0,0,0x3e,0x40,0x3c,0x02,0x7c,0],
    t: [0x20,0x20,0x7c,0x20,0x20,0x20,0x1c,0],
    u: [0,0,0x42,0x42,0x42,0x46,0x3a,0],
    v: [0,0,0x42,0x42,0x42,0x24,0x18,0],
    w: [0,0,0x42,0x42,0x5a,0x5a,0x24,0],
    x: [0,0,0x42,0x24,0x18,0x24,0x42,0],
    y: [0,0,0x42,0x42,0x46,0x3a,0x02,0x3c],
    z: [0,0,0x7e,0x04,0x18,0x20,0x7e,0],
    '0': [0x3c,0x46,0x4a,0x52,0x62,0x42,0x3c,0],
    '1': [0x10,0x30,0x10,0x10,0x10,0x10,0x38,0],
    '2': [0x3c,0x42,0x02,0x0c,0x30,0x40,0x7e,0],
    '3': [0x3c,0x42,0x02,0x1c,0x02,0x42,0x3c,0],
    '4': [0x08,0x18,0x28,0x48,0x7e,0x08,0x08,0],
    '5': [0x7e,0x40,0x7c,0x02,0x02,0x42,0x3c,0],
    '6': [0x1c,0x20,0x40,0x7c,0x42,0x42,0x3c,0],
    '7': [0x7e,0x02,0x04,0x08,0x10,0x10,0x10,0],
    '8': [0x3c,0x42,0x42,0x3c,0x42,0x42,0x3c,0],
    '9': [0x3c,0x42,0x42,0x3e,0x02,0x04,0x38,0],
    '.': [0,0,0,0,0,0x18,0x18,0],
    ',': [0,0,0,0,0,0x18,0x10,0x20],
    '!': [0x18,0x18,0x18,0x18,0x18,0,0x18,0],
    '?': [0x3c,0x42,0x02,0x0c,0x10,0,0x10,0],
    "'": [0x18,0x18,0x10,0,0,0,0,0],
    '-': [0,0,0,0x7e,0,0,0,0],
    ':': [0,0x18,0x18,0,0x18,0x18,0,0],
    '/': [0x02,0x04,0x08,0x10,0x20,0x40,0,0],
    '…': [0,0,0,0,0,0x54,0x54,0],
    'à': [0x08,0x10,0x3c,0x02,0x3e,0x42,0x3e,0],
    'è': [0x08,0x10,0x3c,0x42,0x7e,0x40,0x3c,0],
    'é': [0x08,0x04,0x3c,0x42,0x7e,0x40,0x3c,0],
    'ì': [0x08,0x10,0,0x30,0x10,0x10,0x38,0],
    'ò': [0x08,0x10,0x3c,0x42,0x42,0x42,0x3c,0],
    'ù': [0x08,0x10,0x42,0x42,0x42,0x46,0x3a,0],
    'È': [0x08,0x10,0x7e,0x40,0x7c,0x40,0x7e,0],
  };
  for (const [k, rows] of Object.entries(chars)) Font.glyphs[k] = rows;
})();

function drawText(ctx, text, x, y, color = '#f2f2e8', shadow = true) {
  let cx = x | 0, cy = y | 0;
  for (const ch of text) {
    if (ch === '\n') { cy += 10; cx = x | 0; continue; }
    const g = Font.glyphs[ch] || Font.glyphs[ch.toUpperCase?.()] || Font.glyphs['?'];
    if (!g) { cx += 6; continue; }
    for (let row = 0; row < 8; row++) {
      const bits = g[row];
      for (let col = 0; col < 8; col++) {
        if (bits & (0x80 >> col)) {
          if (shadow) {
            ctx.fillStyle = '#1a1820';
            ctx.fillRect(cx + col + 1, cy + row + 1, 1, 1);
          }
          ctx.fillStyle = color;
          ctx.fillRect(cx + col, cy + row, 1, 1);
        }
      }
    }
    cx += 6;
  }
  return cx;
}

function drawFrame(ctx, x, y, w, h) {
  ctx.fillStyle = '#f0ece0';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#2a2830';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#e8e0c8';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#3a3848';
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
}

function drawUI() {
  const ctx = UI.ctx;
  if (!ctx) return;
  ctx.clearRect(0, 0, INTERNAL_W, INTERNAL_H);

  // fade
  if (State.mode === 'fade' || State.fade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${clamp(State.fade, 0, 1)})`;
    ctx.fillRect(0, 0, INTERNAL_W, INTERNAL_H);
  }

  if (State.mode === 'dialog' && State.dialog) {
    drawFrame(ctx, 8, 150, 368, 58);
    const d = State.dialog;
    if (d.speaker) drawText(ctx, d.speaker, 16, 156, '#e8c45a');
    const shown = (d._full || '').slice(0, d.char);
    wrapDraw(ctx, shown, 16, d.speaker ? 168 : 160, 56);
    if (d.ready) drawText(ctx, 'v', 360, 190, '#e8c45a');
  }

  if (State.mode === 'battle' && State.battle) {
    const b = State.battle;
    // foe HUD
    drawFrame(ctx, 8, 8, 160, 40);
    drawText(ctx, b.foe.name, 14, 14, '#f2f2e8');
    drawText(ctx, `Lv${b.foe.lv}`, 120, 14, '#c8c0a8');
    drawHpBar(ctx, 14, 28, 140, b.foe.hp, b.foe.maxHp);
    // mine HUD
    drawFrame(ctx, 216, 100, 160, 44);
    drawText(ctx, b.mine.name, 222, 106, '#f2f2e8');
    drawText(ctx, `Lv${b.mine.lv}`, 328, 106, '#c8c0a8');
    drawHpBar(ctx, 222, 120, 140, b.mine.hp, b.mine.maxHp);
    drawText(ctx, `${b.mine.hp}/${b.mine.maxHp}`, 222, 130, '#a8a090');

    drawFrame(ctx, 8, 150, 368, 58);
    if (b.phase === 'menu') {
      wrapDraw(ctx, b.msg, 16, 156, 28);
      const labels = ['LOTTA', 'SQUADRA', 'ZAINO', 'FUGA'];
      for (let i = 0; i < 4; i++) {
        const col = i % 2, row = (i / 2) | 0;
        const x = 220 + col * 70, y = 156 + row * 16;
        drawText(ctx, (b.menu === i ? '>' : ' ') + labels[i], x, y, b.menu === i ? '#e8c45a' : '#f2f2e8');
      }
    } else if (b.phase === 'fight') {
      for (let i = 0; i < b.mine.moves.length; i++) {
        const mv = MOVES[b.mine.moves[i].id];
        drawText(ctx, (b.moveSel === i ? '>' : ' ') + mv.name, 16, 156 + i * 12, b.moveSel === i ? '#e8c45a' : '#f2f2e8');
        drawText(ctx, mv.type.slice(0, 4), 140, 156 + i * 12, '#a8c0e0');
        drawText(ctx, `${b.mine.moves[i].pp}/${b.mine.moves[i].maxPp}`, 200, 156 + i * 12, '#a8a090');
      }
    } else {
      wrapDraw(ctx, b.msg, 16, 160, 50);
    }
  }

  if (State.mode === 'menu') drawPauseMenu(ctx);
}

function wrapDraw(ctx, text, x, y, maxChars) {
  const words = text.split(' ');
  let line = '', ly = y;
  for (const w of words) {
    if ((line + w).length > maxChars) {
      drawText(ctx, line.trim(), x, ly);
      ly += 10;
      line = w + ' ';
    } else line += w + ' ';
  }
  if (line) drawText(ctx, line.trim(), x, ly);
}

function drawHpBar(ctx, x, y, w, hp, max) {
  ctx.fillStyle = '#1a1820';
  ctx.fillRect(x, y, w, 6);
  const r = max ? clamp(hp / max, 0, 1) : 0;
  ctx.fillStyle = r > 0.5 ? '#48c040' : r > 0.2 ? '#e0c020' : '#e04040';
  ctx.fillRect(x + 1, y + 1, ((w - 2) * r) | 0, 4);
}

function drawPauseMenu(ctx) {
  drawFrame(ctx, 240, 8, 136, 140);
  const items = ['Pokédex', 'Squadra', 'Zaino', 'Salva', 'Opzioni', 'Chiudi'];
  for (let i = 0; i < items.length; i++) {
    drawText(ctx, (State.menu.i === i ? '>' : ' ') + items[i], 250, 18 + i * 18, State.menu.i === i ? '#e8c45a' : '#f2f2e8');
  }
  if (State.menu.page === 'party') {
    drawFrame(ctx, 8, 8, 220, 200);
    State.player.party.forEach((m, i) => {
      drawText(ctx, `${m.name}  Lv${m.lv}`, 16, 16 + i * 28);
      drawHpBar(ctx, 16, 28 + i * 28, 120, m.hp, m.maxHp);
    });
    if (!State.player.party.length) drawText(ctx, 'Nessuna creatura.', 16, 16);
  }
  if (State.menu.page === 'bag') {
    drawFrame(ctx, 8, 8, 220, 200);
    let y = 16;
    for (const pocket of Object.values(State.player.bag)) {
      for (const it of pocket) {
        if (it.n <= 0) continue;
        drawText(ctx, `${ITEMS[it.id]?.name || it.id} x${it.n}`, 16, y);
        y += 12;
      }
    }
  }
}

function openMenu() {
  State.mode = 'menu';
  State.menu = { i: 0, page: null };
  UI.dirty = true;
}

function menuUpdate() {
  const m = State.menu;
  if (!m) return;
  UI.dirty = true;
  if (m.page) {
    if (Input.just('b') || Input.just('a')) { m.page = null; }
    return;
  }
  if (Input.just('up')) m.i = (m.i + 5) % 6;
  if (Input.just('down')) m.i = (m.i + 1) % 6;
  if (Input.just('b') || Input.just('start')) { State.mode = 'overworld'; State.menu = null; return; }
  if (Input.just('a')) {
    if (m.i === 0) openDialog([{ speaker: null, text: `Dex: ${Object.keys(SPECIES).filter((id) => flag('caught_' + id) || State.player.party.some((p) => p.id === id)).length}/${Object.keys(SPECIES).length} specie note.` }]);
    if (m.i === 1) m.page = 'party';
    if (m.i === 2) m.page = 'bag';
    if (m.i === 3) {
      const ok = Save.write(3, serializeSave());
      document.getElementById('led')?.classList.add('blink');
      setTimeout(() => document.getElementById('led')?.classList.remove('blink'), 800);
      openDialog([{ speaker: null, text: ok ? 'Partita salvata (autoslot).' : 'Salvataggio non disponibile: usa export Base64 nelle Opzioni.' }]);
      State.mode = 'dialog';
    }
    if (m.i === 4) {
      openDialog([{ speaker: null, text: `Opzioni rapide: aptica ${State.options.haptics ? 'ON' : 'OFF'} (toggle B). Velocità testo ${State.options.textSpeed}.` }]);
      State.options.haptics = !State.options.haptics;
    }
    if (m.i === 5) { State.mode = 'overworld'; State.menu = null; }
  }
}

function serializeSave() {
  return {
    v: 1,
    player: State.player,
    flags: State.flags,
    counters: State.counters,
    mapId: State.mapId,
    playTime: State.playTime,
    objective: State.objective,
    options: State.options,
  };
}

function applySave(data) {
  Object.assign(State.player, data.player);
  State.flags = data.flags || {};
  State.counters = data.counters || {};
  State.playTime = data.playTime || 0;
  State.objective = data.objective || State.objective;
  State.options = Object.assign(State.options, data.options || {});
  loadMap(data.mapId || 'home_town', (State.player.x | 0), (State.player.z | 0));
  State.mode = 'overworld';
}

/* ---------- LCD subdisplay ---------- */
let lcdPage = 0;
let lcdAcc = 0;
function updateLCD(dt) {
  lcdAcc += dt;
  if (lcdAcc < 0.25) return;
  lcdAcc = 0;
  const l1 = document.getElementById('lcd1');
  const l2 = document.getElementById('lcd2');
  const l3 = document.getElementById('lcd3');
  if (!l1) return;
  if (Input.just('select')) lcdPage = (lcdPage + 1) % 3;
  const map = Maps[State.mapId];
  if (lcdPage === 0) {
    l1.textContent = (map?.name || '???').toUpperCase();
    l2.textContent = `POS ${State.player.x | 0},${State.player.z | 0}`;
    l3.textContent = `H${heightAt(map || Maps.home_town, State.player.x, State.player.z).toFixed(1)} ${State.phase}`;
  } else if (lcdPage === 1) {
    const p = State.player.party;
    l1.textContent = p[0] ? `${p[0].name} L${p[0].lv} ${p[0].hp}/${p[0].maxHp}` : 'SQUADRA VUOTA';
    l2.textContent = p[1] ? `${p[1].name} L${p[1].lv}` : '—';
    l3.textContent = p[2] ? `${p[2].name} L${p[2].lv}` : `€${State.player.money}`;
  } else {
    l1.textContent = 'OBIETTIVO';
    l2.textContent = State.objective.slice(0, 22);
    l3.textContent = `MEDAGLIE ${State.player.badges}  T${(State.playTime / 60) | 0}m`;
  }
}
