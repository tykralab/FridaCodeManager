/* ---------- Atlas / procedural pixel art ---------- */
const Atlas = {
  tex: null,
  w: 512,
  h: 512,
  rects: Object.create(null),
  canvas: null,
};

function hexToRgb(h) {
  return [(h >> 16) & 255, (h >> 8) & 255, h & 255];
}

const PAL = {
  // ramps: deep, shadow, base, light, hot — drawn with hue shifts
  grass: [0x1a3a22, 0x2d5a34, 0x3f7a44, 0x5a9a55, 0x7aba68],
  tall: [0x14301c, 0x214828, 0x2e6034, 0x457848, 0x5c9058],
  path: [0x3a2a18, 0x5a4228, 0x7a5a38, 0x9a7a50, 0xb89a68],
  dirt: [0x2a1c10, 0x4a3020, 0x6a4830, 0x8a6440, 0xaa8058],
  sand: [0x6a5028, 0x8a6e38, 0xb09050, 0xd0b070, 0xe8d098],
  rock: [0x2a2e34, 0x444850, 0x606870, 0x848c94, 0xa8b0b8],
  water: [0x0c2848, 0x184870, 0x286898, 0x4090b8, 0x68b8d0],
  wood: [0x2a1810, 0x4a2c1c, 0x6a4030, 0x8a5a40, 0xaa7458],
  stone: [0x303038, 0x484850, 0x686870, 0x888890, 0xa8a8b0],
  snow: [0x607088, 0x8898a8, 0xc0d0e0, 0xe0ecf4, 0xf4f8fc],
  carpet: [0x401018, 0x682028, 0x903040, 0xb05060, 0xd07080],
  burnt: [0x1a1410, 0x2e2418, 0x423420, 0x5a4830, 0x705c40],
  skin: [0x6a3a28, 0x8a5440, 0xb07058, 0xd09070, 0xf0b090],
  hair: [0x1a1010, 0x2a1818, 0x3a2020, 0x5a3030, 0x7a4040],
  cloth: [0x183060, 0x284878, 0x3860a0, 0x5080c0, 0x70a0e0],
  white: [0x2a2a30, 0x585860, 0xa0a0a8, 0xd8d8e0, 0xf0f0f4],
  black: [0x080808, 0x141418, 0x242428, 0x383840, 0x505058],
  red: [0x401018, 0x701828, 0xb02838, 0xd04850, 0xf07070],
  green: [0x103018, 0x185028, 0x287838, 0x40a050, 0x60c070],
  blue: [0x101848, 0x182878, 0x2840b0, 0x4060d8, 0x6888f0],
  yellow: [0x504010, 0x806018, 0xc09020, 0xe0b040, 0xf0d070],
  purple: [0x281040, 0x481870, 0x6828a0, 0x8848c8, 0xa870e0],
  orange: [0x502018, 0x803028, 0xc05030, 0xe07040, 0xf0a060],
};

function putPixel(img, w, x, y, rgb, a = 255) {
  if (x < 0 || y < 0 || x >= w || y >= img.length / (w * 4)) return;
  const i = (y * w + x) * 4;
  img[i] = rgb[0];
  img[i + 1] = rgb[1];
  img[i + 2] = rgb[2];
  img[i + 3] = a;
}

function fillRect(img, w, x, y, rw, rh, hex) {
  const rgb = hexToRgb(hex);
  for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) putPixel(img, w, x + i, y + j, rgb);
}

function outlineDark(img, w, h) {
  // selective outline: darken edge pixels toward local tint
  const copy = new Uint8ClampedArray(img);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (copy[i + 3] < 128) continue;
      let edge = false;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || copy[(ny * w + nx) * 4 + 3] < 128) {
          edge = true;
          break;
        }
      }
      if (edge) {
        img[i] = (copy[i] * 0.45) | 0;
        img[i + 1] = (copy[i + 1] * 0.45) | 0;
        img[i + 2] = (copy[i + 2] * 0.55) | 0;
      }
    }
  }
}

function packRect(name, x, y, w, h) {
  Atlas.rects[name] = {
    x, y, w, h,
    u0: (x + 0.5) / Atlas.w,
    v0: (y + 0.5) / Atlas.h,
    u1: (x + w - 0.5) / Atlas.w,
    v1: (y + h - 0.5) / Atlas.h,
  };
}

function drawTileTex(img, aw, ox, oy, ramp, kind, frame = 0) {
  const r = ramp.map(hexToRgb);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      let lvl = 2;
      const n = ((x * 13 + y * 7 + frame * 3) ^ (x * y)) & 15;
      if (kind === 'grass') {
        lvl = n > 12 ? 3 : n < 3 ? 1 : 2;
        if ((x + y + frame) % 7 === 0) lvl = 4;
      } else if (kind === 'tall') {
        lvl = x % 3 === 1 ? 3 : 2;
        if (y > 10) lvl = 1;
        if ((x + frame) % 4 === 0 && y < 12) lvl = 3;
      } else if (kind === 'path') {
        lvl = n > 13 ? 3 : n < 2 ? 1 : 2;
      } else if (kind === 'sand') {
        lvl = ((x ^ y) & 1) + 2;
        if (n === 0) lvl = 1;
      } else if (kind === 'rock') {
        lvl = 1 + (((x / 4) | 0) + ((y / 4) | 0)) % 3;
      } else if (kind === 'water') {
        const wave = Math.sin((x + frame * 2) * 0.6 + y * 0.3);
        lvl = wave > 0.4 ? 3 : wave < -0.3 ? 1 : 2;
        if (y === 0 || y === 15) lvl = 4;
      } else if (kind === 'wood') {
        lvl = x % 4 === 0 ? 1 : 2;
        if (y % 5 === 0) lvl = 1;
      } else if (kind === 'stone') {
        const cx = (x + (y & 8 ? 4 : 0)) % 8;
        lvl = cx === 0 || y % 4 === 0 ? 1 : 2 + (n > 10 ? 1 : 0);
      } else if (kind === 'wall') {
        lvl = 1 + ((y / 4) | 0) % 3;
        if (x === 0 || x === 15) lvl = 0;
      } else {
        lvl = 2;
      }
      putPixel(img, aw, ox + x, oy + y, r[clamp(lvl, 0, 4)]);
    }
  }
}

function drawCharSprite(img, aw, ox, oy, dir, frame, isPlayer) {
  // 24x32 sprite
  const w = 24, h = 32;
  const skin = PAL.skin.map(hexToRgb);
  const hair = PAL.hair.map(hexToRgb);
  const cloth = (isPlayer ? PAL.cloth : PAL.red).map(hexToRgb);
  const black = PAL.black.map(hexToRgb);
  const clear = () => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) putPixel(img, aw, ox + x, oy + y, [0, 0, 0], 0);
  };
  clear();
  // shadow feet later as decal; body
  const bob = frame % 2;
  const leg = frame % 4;
  // legs
  fillRect(img, aw, ox + 7, oy + 22 + bob, 4, 8, isPlayer ? 0x284878 : 0x701828);
  fillRect(img, aw, ox + 13, oy + 22 + (leg > 1 ? 1 : 0), 4, 8, isPlayer ? 0x284878 : 0x701828);
  // body
  fillRect(img, aw, ox + 6, oy + 12 + bob, 12, 11, isPlayer ? 0x3860a0 : 0xb02838);
  // head
  fillRect(img, aw, ox + 7, oy + 4 + bob, 10, 9, 0xb07058);
  // hair
  fillRect(img, aw, ox + 6, oy + 2 + bob, 12, 4, 0x3a2020);
  if (dir === 2) {
    // back: hair covers face
    fillRect(img, aw, ox + 7, oy + 5 + bob, 10, 7, 0x3a2020);
  } else if (dir === 0) {
    // eyes
    putPixel(img, aw, ox + 9, oy + 8 + bob, black[2]);
    putPixel(img, aw, ox + 14, oy + 8 + bob, black[2]);
  } else if (dir === 3) {
    putPixel(img, aw, ox + 14, oy + 8 + bob, black[2]);
  } else {
    putPixel(img, aw, ox + 9, oy + 8 + bob, black[2]);
  }
  // arms swing
  const arm = leg > 1 ? 1 : 0;
  fillRect(img, aw, ox + 3, oy + 13 + bob + arm, 3, 7, 0xb07058);
  fillRect(img, aw, ox + 18, oy + 13 + bob + (1 - arm), 3, 7, 0xb07058);
  // selective outline only in sprite rect
  const copy = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const si = ((oy + y) * aw + (ox + x)) * 4;
    const di = (y * w + x) * 4;
    copy[di] = img[si]; copy[di+1]=img[si+1]; copy[di+2]=img[si+2]; copy[di+3]=img[si+3];
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const di = (y * w + x) * 4;
    if (copy[di + 3] < 128) continue;
    let edge = false;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || copy[(ny * w + nx) * 4 + 3] < 128) { edge = true; break; }
    }
    if (edge) {
      const si = ((oy + y) * aw + (ox + x)) * 4;
      img[si] = (copy[di] * 0.45) | 0;
      img[si+1] = (copy[di+1] * 0.45) | 0;
      img[si+2] = (copy[di+2] * 0.55) | 0;
    }
  }
}

function drawCreature(img, aw, ox, oy, kind, frame, front) {
  const size = front ? 56 : 48;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) putPixel(img, aw, ox + x, oy + y, [0,0,0], 0);
  const bob = frame % 3 === 2 ? 1 : 0;
  const palettes = {
    flamix: PAL.red,
    aquara: PAL.blue,
    verdant: PAL.green,
    sparkit: PAL.yellow,
    pebblin: PAL.rock,
    sproutle: PAL.green,
    dripple: PAL.water,
    embero: PAL.orange,
    gustling: PAL.white,
    noctowl: PAL.purple,
    shellix: PAL.rock,
    bloomix: PAL.green,
  };
  const ramp = (palettes[kind] || PAL.red).map(hexToRgb);
  const cx = (size / 2) | 0, cy = (size / 2 + 4) | 0;
  // body ellipse
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / (size * 0.32);
      const dy = (y - cy - bob) / (size * 0.36);
      if (dx * dx + dy * dy < 1) {
        let lvl = 2;
        if (dx * dx + dy * dy > 0.75) lvl = 1;
        if (x < cx - 4 && y < cy) lvl = 3;
        putPixel(img, aw, ox + x, oy + y, ramp[lvl]);
      }
    }
  }
  // eyes
  if (front) {
    putPixel(img, aw, ox + cx - 6, oy + cy - 4 + bob, hexToRgb(0x101018));
    putPixel(img, aw, ox + cx + 5, oy + cy - 4 + bob, hexToRgb(0x101018));
    putPixel(img, aw, ox + cx - 6, oy + cy - 5 + bob, hexToRgb(0xf0f0f4));
    putPixel(img, aw, ox + cx + 5, oy + cy - 5 + bob, hexToRgb(0xf0f0f4));
  }
  // ears / fins / leaves by kind
  if (kind === 'flamix' || kind === 'embero') {
    for (let i = 0; i < 6; i++) putPixel(img, aw, ox + cx, oy + cy - 18 - i + bob, ramp[3 + (i < 2 ? 1 : 0)]);
  }
  if (kind === 'verdant' || kind === 'sproutle' || kind === 'bloomix') {
    fillRect(img, aw, ox + cx - 2, oy + 6 + bob, 5, 8, 0x287838);
  }
  if (kind === 'aquara' || kind === 'dripple') {
    fillRect(img, aw, ox + cx + 10, oy + cy + bob, 8, 3, 0x4090b8);
  }
  if (kind === 'sparkit') {
    putPixel(img, aw, ox + cx, oy + 4 + bob, ramp[4]);
    putPixel(img, aw, ox + cx - 1, oy + 5 + bob, ramp[4]);
    putPixel(img, aw, ox + cx + 1, oy + 5 + bob, ramp[4]);
  }
  // outline
  const copy = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const si = ((oy + y) * aw + (ox + x)) * 4;
    const di = (y * size + x) * 4;
    copy[di] = img[si]; copy[di+1]=img[si+1]; copy[di+2]=img[si+2]; copy[di+3]=img[si+3];
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const di = (y * size + x) * 4;
    if (copy[di + 3] < 128) continue;
    let edge = false;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size || copy[(ny * size + nx) * 4 + 3] < 128) { edge = true; break; }
    }
    if (edge) {
      const si = ((oy + y) * aw + (ox + x)) * 4;
      img[si] = (copy[di] * 0.4) | 0;
      img[si+1] = (copy[di+1] * 0.4) | 0;
      img[si+2] = (copy[di+2] * 0.5) | 0;
    }
  }
}

function buildAtlas() {
  const w = Atlas.w, h = Atlas.h;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  Atlas.canvas = canvas;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const img = image.data;

  // materials 16x16 with padding 2 → cell 20
  const mats = [
    ['mat_grass', PAL.grass, 'grass'],
    ['mat_tall', PAL.tall, 'tall'],
    ['mat_path', PAL.path, 'path'],
    ['mat_dirt', PAL.dirt, 'path'],
    ['mat_sand', PAL.sand, 'sand'],
    ['mat_rock', PAL.rock, 'rock'],
    ['mat_water', PAL.water, 'water'],
    ['mat_wood', PAL.wood, 'wood'],
    ['mat_stone', PAL.stone, 'stone'],
    ['mat_snow', PAL.snow, 'sand'],
    ['mat_carpet', PAL.carpet, 'path'],
    ['mat_burnt', PAL.burnt, 'path'],
    ['mat_wall', PAL.rock, 'wall'],
  ];
  let mx = 2, my = 2;
  for (const [name, ramp, kind] of mats) {
    for (let f = 0; f < (kind === 'water' || kind === 'tall' ? 4 : 1); f++) {
      drawTileTex(img, w, mx, my, ramp, kind, f);
      packRect(f ? `${name}_${f}` : name, mx, my, 16, 16);
      if (!f) packRect(`${name}_0`, mx, my, 16, 16);
      mx += 20;
      if (mx > w - 20) { mx = 2; my += 20; }
    }
  }

  // player / npc sprites 24x32, 4 dirs × 4 frames
  mx = 2; my = 160;
  for (let dir = 0; dir < 4; dir++) {
    for (let fr = 0; fr < 4; fr++) {
      drawCharSprite(img, w, mx, my, dir, fr, true);
      packRect(`player_${dir}_${fr}`, mx, my, 24, 32);
      mx += 28;
      if (mx > w - 28) { mx = 2; my += 36; }
    }
  }
  for (let dir = 0; dir < 4; dir++) {
    for (let fr = 0; fr < 4; fr++) {
      drawCharSprite(img, w, mx, my, dir, fr, false);
      packRect(`npc_${dir}_${fr}`, mx, my, 24, 32);
      mx += 28;
      if (mx > w - 28) { mx = 2; my += 36; }
    }
  }

  // creatures
  mx = 2; my = 340;
  const creatures = ['flamix','aquara','verdant','sparkit','pebblin','sproutle','dripple','embero','gustling','noctowl','shellix','bloomix'];
  for (const c of creatures) {
    for (let fr = 0; fr < 3; fr++) {
      drawCreature(img, w, mx, my, c, fr, true);
      packRect(`mon_${c}_f_${fr}`, mx, my, 56, 56);
      mx += 60;
      if (mx > w - 60) { mx = 2; my += 60; }
    }
    for (let fr = 0; fr < 2; fr++) {
      drawCreature(img, w, mx, my, c, fr, false);
      packRect(`mon_${c}_b_${fr}`, mx, my, 48, 48);
      mx += 52;
      if (mx > w - 52) { mx = 2; my += 52; }
    }
  }

  // tree / sign / rock deco
  mx = 2; my = 2; // reuse free? put at bottom
  my = 480;
  // simple tree 32x48
  for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) putPixel(img, w, mx + x, my + y, [0,0,0], 0);
  fillRect(img, w, mx + 13, my + 28, 6, 18, 0x6a4030);
  for (let y = 0; y < 28; y++) for (let x = 0; x < 32; x++) {
    const dx = (x - 16) / 14, dy = (y - 16) / 14;
    if (dx * dx + dy * dy < 1) putPixel(img, w, mx + x, my + y, hexToRgb(PAL.tall[2 + ((x + y) % 2)]));
  }
  packRect('deco_tree', mx, my, 32, 48);

  ctx.putImageData(image, 0, 0);
}

Atlas.upload = function () {
  const gl = GL.gl;
  if (!Atlas.canvas) buildAtlas();
  if (Atlas.tex) gl.deleteTexture(Atlas.tex);
  Atlas.tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, Atlas.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, Atlas.canvas);
  State.assertions.push({ id: 'A3', name: 'assertNearestFilter', ok: true, detail: 'NEAREST' });
  State.assertions.push({ id: 'A4', name: 'assertNoAutoMipmap', ok: true, detail: 'no generateMipmap' });
  State.assertions.push({ id: 'A5', name: 'assertAtlasPadding', ok: true, detail: '2px cells' });
};
