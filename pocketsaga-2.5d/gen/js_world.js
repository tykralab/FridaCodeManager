/* ---------- Materials / Maps / World mesh / Sprites ---------- */
const Materials = {
  0: { id: 'grass', atlas: 'mat_grass', speed: 1, sfx: 'step_grass', wall: 'mat_wall' },
  1: { id: 'tall', atlas: 'mat_tall', speed: 1, sfx: 'step_tall', wall: 'mat_wall', encounter: true },
  2: { id: 'path', atlas: 'mat_path', speed: 1.05, sfx: 'step_path', wall: 'mat_wall' },
  3: { id: 'water', atlas: 'mat_water', speed: 0.7, sfx: 'step_water', wall: 'mat_wall', water: true },
  4: { id: 'sand', atlas: 'mat_sand', speed: 0.75, sfx: 'step_sand', wall: 'mat_wall', footprints: true },
  5: { id: 'rock', atlas: 'mat_rock', speed: 1, sfx: 'step_rock', wall: 'mat_wall' },
  6: { id: 'wood', atlas: 'mat_wood', speed: 1, sfx: 'step_wood', wall: 'mat_wood' },
  7: { id: 'stone', atlas: 'mat_stone', speed: 1, sfx: 'step_stone', wall: 'mat_stone' },
  8: { id: 'carpet', atlas: 'mat_carpet', speed: 1, sfx: 'step_carpet', wall: 'mat_wood' },
  9: { id: 'dirt', atlas: 'mat_dirt', speed: 1, sfx: 'step_path', wall: 'mat_wall' },
  10: { id: 'snow', atlas: 'mat_snow', speed: 0.85, sfx: 'step_snow', wall: 'mat_rock', footprints: true },
  11: { id: 'burnt', atlas: 'mat_burnt', speed: 1, sfx: 'step_path', wall: 'mat_wall' },
};

function makeGrid(w, h, fillMat = 0, fillH = 0) {
  return {
    w, h,
    mat: new Uint8Array(w * h).fill(fillMat),
    height: new Int8Array(w * h).fill(fillH),
    flags: new Uint8Array(w * h), // bit0 solid, bit1 warp, bit2 tall, bit3 jumpable ledge
  };
}

function setRect(g, x, y, w, h, mat, height) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const ix = x + i, iy = y + j;
    if (ix < 0 || iy < 0 || ix >= g.w || iy >= g.h) continue;
    const k = iy * g.w + ix;
    if (mat != null) g.mat[k] = mat;
    if (height != null) g.height[k] = height;
  }
}

function setSolid(g, x, y, w, h, solid = true) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const ix = x + i, iy = y + j;
    if (ix < 0 || iy < 0 || ix >= g.w || iy >= g.h) continue;
    const k = iy * g.w + ix;
    if (solid) g.flags[k] |= 1; else g.flags[k] &= ~1;
  }
}

function buildHomeTown() {
  const g = makeGrid(32, 28, 0, 0);
  // raised plaza
  setRect(g, 10, 8, 12, 10, 2, 2);
  // path ring
  setRect(g, 4, 4, 24, 2, 2, 0);
  setRect(g, 4, 22, 24, 2, 2, 0);
  setRect(g, 4, 4, 2, 20, 2, 0);
  setRect(g, 26, 4, 2, 20, 2, 0);
  // water pond
  setRect(g, 20, 16, 6, 4, 3, -1);
  setSolid(g, 20, 16, 6, 4, true);
  // sand shore
  setRect(g, 19, 15, 8, 1, 4, 0);
  setRect(g, 19, 20, 8, 1, 4, 0);
  // tall grass patch toward route
  setRect(g, 1, 10, 3, 8, 1, 0);
  // house footprint (solid)
  setRect(g, 6, 6, 5, 4, 6, 4);
  setSolid(g, 6, 6, 5, 4, true);
  // door opening
  setSolid(g, 8, 9, 1, 1, false);
  setRect(g, 8, 9, 1, 1, 6, 0);
  // lab
  setRect(g, 18, 5, 7, 5, 7, 4);
  setSolid(g, 18, 5, 7, 5, true);
  setSolid(g, 21, 9, 1, 1, false);
  setRect(g, 21, 9, 1, 1, 7, 0);
  // cliff ledge south of plaza (jumpable down)
  setRect(g, 10, 18, 12, 1, 5, 2);
  for (let x = 10; x < 22; x++) g.flags[18 * g.w + x] |= 8;
  // ramp west of plaza
  for (let i = 0; i < 3; i++) setRect(g, 9 - i, 10 + i, 1, 4, 2, 2 - i);
  // trees as solid
  const trees = [[3,3],[5,12],[12,3],[24,3],[28,12],[14,24],[22,24],[8,20]];
  for (const [tx, ty] of trees) setSolid(g, tx, ty, 1, 1, true);
  return {
    id: 'home_town',
    name: 'Borgo Aurora',
    angle: 0,
    music: 'town',
    grid: g,
    warps: [
      { x: 8, y: 9, to: 'home_int', tx: 4, ty: 7, kind: 'door' },
      { x: 21, y: 9, to: 'lab', tx: 5, ty: 8, kind: 'door' },
      { x: 0, y: 12, to: 'route1', tx: 30, ty: 12, kind: 'edge' },
      { x: 0, y: 13, to: 'route1', tx: 30, ty: 13, kind: 'edge' },
      { x: 0, y: 14, to: 'route1', tx: 30, ty: 14, kind: 'edge' },
    ],
    npcs: [
      { id: 'mom', x: 10, y: 12, dir: 0, sprite: 'npc', script: 'mom_talk' },
      { id: 'prof', x: 22, y: 11, dir: 1, sprite: 'npc', script: 'prof_town', cond: () => !flag('starter_chosen') },
      { id: 'kid', x: 14, y: 14, dir: 2, sprite: 'npc', script: 'kid_talk' },
    ],
    deco: trees.map(([x, y]) => ({ x, y, sprite: 'deco_tree', w: 2, h: 3 })),
    landmarks: [{ name: 'Torre Luce', x: 40, z: -30 }],
    encounters: null,
  };
}

function buildHomeInt() {
  const g = makeGrid(10, 10, 6, 0);
  setRect(g, 1, 1, 8, 8, 6, 0);
  setRect(g, 2, 2, 3, 3, 8, 0);
  setSolid(g, 0, 0, 10, 1, true);
  setSolid(g, 0, 9, 10, 1, true);
  setSolid(g, 0, 0, 1, 10, true);
  setSolid(g, 9, 0, 1, 10, true);
  // furniture
  setSolid(g, 2, 2, 2, 1, true);
  return {
    id: 'home_int', name: 'Casa', angle: 1, music: 'indoor', grid: g,
    warps: [{ x: 4, y: 9, to: 'home_town', tx: 8, ty: 10, kind: 'door' },
            { x: 5, y: 9, to: 'home_town', tx: 8, ty: 10, kind: 'door' }],
    npcs: [{ id: 'mom_home', x: 6, y: 4, dir: 1, sprite: 'npc', script: 'mom_home' }],
    deco: [], landmarks: [], encounters: null,
  };
}

function buildLab() {
  const g = makeGrid(12, 12, 7, 0);
  setSolid(g, 0, 0, 12, 1, true);
  setSolid(g, 0, 11, 12, 1, true);
  setSolid(g, 0, 0, 1, 12, true);
  setSolid(g, 11, 0, 1, 12, true);
  setRect(g, 3, 3, 6, 2, 7, 0);
  // starter pedestals
  setSolid(g, 3, 4, 1, 1, true);
  setSolid(g, 5, 4, 1, 1, true);
  setSolid(g, 7, 4, 1, 1, true);
  return {
    id: 'lab', name: 'Laboratorio', angle: 1, music: 'indoor', grid: g,
    warps: [{ x: 5, y: 11, to: 'home_town', tx: 21, ty: 10, kind: 'door' },
            { x: 6, y: 11, to: 'home_town', tx: 21, ty: 10, kind: 'door' }],
    npcs: [
      { id: 'prof_lab', x: 6, y: 6, dir: 0, sprite: 'npc', script: 'prof_lab' },
      { id: 'ball_fire', x: 3, y: 5, dir: 0, sprite: 'npc', script: 'choose_flamix', invisible: true },
      { id: 'ball_water', x: 5, y: 5, dir: 0, sprite: 'npc', script: 'choose_aquara', invisible: true },
      { id: 'ball_grass', x: 7, y: 5, dir: 0, sprite: 'npc', script: 'choose_verdant', invisible: true },
    ],
    deco: [], landmarks: [], encounters: null,
  };
}

function buildRoute1() {
  const g = makeGrid(32, 24, 0, 0);
  setRect(g, 0, 10, 32, 4, 2, 0);
  setRect(g, 4, 4, 10, 6, 1, 0);
  setRect(g, 18, 14, 10, 6, 1, 0);
  // cliff
  setRect(g, 8, 8, 16, 1, 5, 3);
  for (let x = 8; x < 24; x++) g.flags[8 * g.w + x] |= 8;
  setRect(g, 8, 5, 16, 3, 0, 3);
  // water
  setRect(g, 24, 2, 6, 6, 3, -1);
  setSolid(g, 24, 2, 6, 6, true);
  setRect(g, 23, 2, 1, 6, 4, 0);
  // gym road north
  setRect(g, 14, 0, 4, 6, 2, 0);
  return {
    id: 'route1', name: 'Percorso 1', angle: 0, music: 'route', grid: g,
    warps: [
      { x: 31, y: 11, to: 'home_town', tx: 1, ty: 12, kind: 'edge' },
      { x: 31, y: 12, to: 'home_town', tx: 1, ty: 13, kind: 'edge' },
      { x: 31, y: 13, to: 'home_town', tx: 1, ty: 14, kind: 'edge' },
      { x: 15, y: 0, to: 'stone_city', tx: 10, ty: 18, kind: 'edge' },
      { x: 16, y: 0, to: 'stone_city', tx: 11, ty: 18, kind: 'edge' },
    ],
    npcs: [
      { id: 'trainer1', x: 12, y: 12, dir: 3, sprite: 'npc', script: 'trainer_bug', sight: 4 },
      { id: 'sign1', x: 20, y: 11, dir: 0, sprite: 'npc', script: 'sign_route1', invisible: true },
    ],
    deco: [[2,2],[6,16],[20,4],[28,18]].map(([x,y])=>({x,y,sprite:'deco_tree',w:2,h:3})),
    landmarks: [{ name: 'Vulcano', x: -20, z: -50 }],
    encounters: { rate: 0.12, table: [
      { id: 'sproutle', min: 3, max: 5, w: 40 },
      { id: 'pebblin', min: 3, max: 4, w: 30 },
      { id: 'sparkit', min: 4, max: 5, w: 20 },
      { id: 'gustling', min: 3, max: 5, w: 10 },
    ]},
  };
}

function buildStoneCity() {
  const g = makeGrid(28, 24, 7, 0);
  setRect(g, 2, 2, 24, 20, 7, 0);
  setRect(g, 6, 6, 16, 10, 2, 2);
  setRect(g, 10, 0, 6, 8, 2, 0);
  // gym building
  setRect(g, 11, 4, 6, 5, 5, 5);
  setSolid(g, 11, 4, 6, 5, true);
  setSolid(g, 13, 8, 2, 1, false);
  setRect(g, 13, 8, 2, 1, 5, 0);
  // center
  setRect(g, 3, 14, 5, 4, 6, 3);
  setSolid(g, 3, 14, 5, 4, true);
  setSolid(g, 5, 17, 1, 1, false);
  return {
    id: 'stone_city', name: 'Città Pietra', angle: 0, music: 'town', grid: g,
    warps: [
      { x: 10, y: 23, to: 'route1', tx: 15, ty: 1, kind: 'edge' },
      { x: 11, y: 23, to: 'route1', tx: 16, ty: 1, kind: 'edge' },
      { x: 13, y: 8, to: 'gym1', tx: 5, ty: 10, kind: 'door' },
      { x: 14, y: 8, to: 'gym1', tx: 5, ty: 10, kind: 'door' },
      { x: 5, y: 17, to: 'center', tx: 4, ty: 7, kind: 'door' },
    ],
    npcs: [
      { id: 'guide', x: 12, y: 12, dir: 0, sprite: 'npc', script: 'city_guide' },
      { id: 'rival', x: 16, y: 10, dir: 1, sprite: 'npc', script: 'rival1', cond: () => flag('starter_chosen') && !flag('rival1_done') },
    ],
    deco: [], landmarks: [{ name: 'Faro', x: 60, z: 20 }],
    encounters: null,
  };
}

function buildGym1() {
  const g = makeGrid(12, 14, 5, 0);
  setSolid(g, 0, 0, 12, 1, true);
  setSolid(g, 0, 13, 12, 1, true);
  setSolid(g, 0, 0, 1, 14, true);
  setSolid(g, 11, 0, 1, 14, true);
  // elevated platforms + blocks puzzle
  setRect(g, 2, 2, 3, 3, 5, 2);
  setRect(g, 7, 2, 3, 3, 5, 2);
  setRect(g, 4, 6, 4, 2, 5, 1);
  setSolid(g, 3, 4, 1, 1, true); // block
  setSolid(g, 8, 4, 1, 1, true);
  return {
    id: 'gym1', name: 'Palestra Roccia', angle: 1, music: 'gym', grid: g,
    warps: [{ x: 5, y: 13, to: 'stone_city', tx: 13, ty: 9, kind: 'door' },
            { x: 6, y: 13, to: 'stone_city', tx: 14, ty: 9, kind: 'door' }],
    npcs: [
      { id: 'gym_grunt1', x: 3, y: 9, dir: 0, sprite: 'npc', script: 'gym_grunt1' },
      { id: 'gym_grunt2', x: 8, y: 8, dir: 0, sprite: 'npc', script: 'gym_grunt2' },
      { id: 'gym_grunt3', x: 5, y: 5, dir: 0, sprite: 'npc', script: 'gym_grunt3' },
      { id: 'leader', x: 5, y: 2, dir: 0, sprite: 'npc', script: 'gym_leader' },
    ],
    deco: [], landmarks: [], encounters: null,
  };
}

function buildCenter() {
  const g = makeGrid(10, 10, 7, 0);
  setSolid(g, 0, 0, 10, 1, true);
  setSolid(g, 0, 9, 10, 1, true);
  setSolid(g, 0, 0, 1, 10, true);
  setSolid(g, 9, 0, 1, 10, true);
  setRect(g, 3, 2, 4, 2, 8, 0);
  return {
    id: 'center', name: 'Centro Cure', angle: 1, music: 'indoor', grid: g,
    warps: [{ x: 4, y: 9, to: 'stone_city', tx: 5, ty: 18, kind: 'door' },
            { x: 5, y: 9, to: 'stone_city', tx: 5, ty: 18, kind: 'door' }],
    npcs: [{ id: 'nurse', x: 4, y: 3, dir: 0, sprite: 'npc', script: 'nurse' }],
    deco: [], landmarks: [], encounters: null,
  };
}

function buildCave() {
  const g = makeGrid(20, 16, 5, 0);
  setRect(g, 0, 0, 20, 16, 5, 0);
  setRect(g, 4, 4, 8, 6, 5, 2);
  setRect(g, 10, 8, 6, 1, 5, 2); // bridge
  // holes
  setRect(g, 6, 10, 2, 2, 5, -2);
  setSolid(g, 6, 10, 2, 2, true);
  return {
    id: 'cave', name: 'Grotta Muschio', angle: 2, music: 'cave', grid: g,
    warps: [{ x: 1, y: 8, to: 'route1', tx: 4, ty: 6, kind: 'cave' }],
    npcs: [], deco: [], landmarks: [],
    encounters: { rate: 0.15, table: [
      { id: 'pebblin', min: 5, max: 7, w: 50 },
      { id: 'shellix', min: 5, max: 6, w: 30 },
      { id: 'noctowl', min: 6, max: 7, w: 20 },
    ]},
  };
}

const Maps = {};
function initMaps() {
  for (const b of [buildHomeTown, buildHomeInt, buildLab, buildRoute1, buildStoneCity, buildGym1, buildCenter, buildCave]) {
    const m = b();
    Maps[m.id] = m;
  }
}

const World = {
  vao: null,
  count: 0,
  chunks: [],
};

function heightAt(map, x, z) {
  const g = map.grid;
  const ix = clamp(x | 0, 0, g.w - 1);
  const iz = clamp(z | 0, 0, g.h - 1);
  return g.height[iz * g.w + ix] * TILE_HEIGHT_STEP;
}

function solidAt(map, x, z) {
  const g = map.grid;
  if (x < 0 || z < 0 || x >= g.w || z >= g.h) return true;
  return (g.flags[(z | 0) * g.w + (x | 0)] & 1) !== 0;
}

function matAt(map, x, z) {
  const g = map.grid;
  if (x < 0 || z < 0 || x >= g.w || z >= g.h) return 0;
  return g.mat[(z | 0) * g.w + (x | 0)];
}

World.rebuildMesh = function (map) {
  const gl = GL.gl;
  const g = map.grid;
  const verts = [];
  const indices = [];
  let vi = 0;
  const pushV = (x, y, z, nx, ny, nz, u, v, mat) => {
    verts.push(x, y, z, nx, ny, nz, u, v, mat);
  };
  const quad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, matId, flipV) => {
    const rect = Atlas.rects[Materials[matId]?.atlas || 'mat_grass'] || Atlas.rects.mat_grass;
    const u0 = rect.u0, v0 = rect.v0, u1 = rect.u1, v1 = rect.v1;
    pushV(ax, ay, az, nx, ny, nz, u0, flipV ? v1 : v0, matId);
    pushV(bx, by, bz, nx, ny, nz, u1, flipV ? v1 : v0, matId);
    pushV(cx, cy, cz, nx, ny, nz, u1, flipV ? v0 : v1, matId);
    pushV(dx, dy, dz, nx, ny, nz, u0, flipV ? v0 : v1, matId);
    indices.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
    vi += 4;
  };
  for (let z = 0; z < g.h; z++) {
    for (let x = 0; x < g.w; x++) {
      const k = z * g.w + x;
      const mat = g.mat[k];
      const h = g.height[k] * TILE_HEIGHT_STEP;
      // top
      quad(x, h, z, x + 1, h, z, x + 1, h, z + 1, x, h, z + 1, 0, 1, 0, mat, false);
      // walls where neighbor lower
      const neighbors = [
        [x - 1, z, -1, 0, 0],
        [x + 1, z, 1, 0, 0],
        [x, z - 1, 0, 0, -1],
        [x, z + 1, 0, 0, 1],
      ];
      for (const [nx, nz, wx, wy, wz] of neighbors) {
        let nh = -4;
        if (nx >= 0 && nz >= 0 && nx < g.w && nz < g.h) nh = g.height[nz * g.w + nx] * TILE_HEIGHT_STEP;
        if (nh < h - 0.01) {
          const wallMat = 12; // wall atlas index via mat id mapping — use rock wall look
          // use mat 5 rock for walls visually via atlas mat_wall — encode as 5 with wall uvs
          const y0 = nh, y1 = h;
          if (wz === -1) quad(x, y0, z, x + 1, y0, z, x + 1, y1, z, x, y1, z, 0, 0, -1, 5, true);
          if (wz === 1) quad(x + 1, y0, z + 1, x, y0, z + 1, x, y1, z + 1, x + 1, y1, z + 1, 0, 0, 1, 5, true);
          if (wx === -1) quad(x, y0, z + 1, x, y0, z, x, y1, z, x, y1, z + 1, -1, 0, 0, 5, true);
          if (wx === 1) quad(x + 1, y0, z, x + 1, y0, z + 1, x + 1, y1, z + 1, x + 1, y1, z, 1, 0, 0, 5, true);
        }
      }
    }
  }
  const f32 = new Float32Array(verts);
  const u16 = new Uint16Array(indices);
  if (World.vao) gl.deleteVertexArray(World.vao);
  World.vao = gl.createVertexArray();
  gl.bindVertexArray(World.vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, f32, gl.STATIC_DRAW);
  const ebo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, u16, gl.STATIC_DRAW);
  const stride = 9 * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 24);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 32);
  gl.bindVertexArray(null);
  World.count = u16.length;
  World._vbo = vbo;
  World._ebo = ebo;
};

World.draw = function (gl, prog) {
  if (!World.vao) return;
  gl.bindVertexArray(World.vao);
  gl.drawElements(gl.TRIANGLES, World.count, gl.UNSIGNED_SHORT, 0);
  GL.drawCalls++;
  gl.bindVertexArray(null);
};

const Sprites = {
  vao: null,
  vbo: null,
  count: 0,
  data: new Float32Array(64 * 12), // max instances strip — we'll draw individually for simplicity
};

// Simple immediate sprite batch rebuilt each frame
Sprites.draw = function (gl, prog) {
  const list = [];
  const p = State.player;
  const map = Maps[State.mapId];
  const py = heightAt(map, p.x, p.z);
  p.y = py;
  list.push({
    x: p.x, y: py, z: p.z,
    rect: Atlas.rects[`player_${p.dir}_${p.frame}`] || Atlas.rects.player_0_0,
    w: 24 / TEXELS_PER_UNIT, h: 32 / TEXELS_PER_UNIT,
  });
  for (const n of map.npcs || []) {
    if (n.invisible) continue;
    if (n.cond && !n.cond()) continue;
    const ny = heightAt(map, n.x + 0.5, n.y + 0.5);
    list.push({
      x: n.x + 0.5, y: ny, z: n.y + 0.5,
      rect: Atlas.rects[`npc_${n.dir || 0}_0`] || Atlas.rects.npc_0_0,
      w: 24 / TEXELS_PER_UNIT, h: 32 / TEXELS_PER_UNIT,
    });
  }
  for (const d of map.deco || []) {
    const dy = heightAt(map, d.x + 0.5, d.y + 0.5);
    const r = Atlas.rects[d.sprite];
    if (!r) continue;
    list.push({
      x: d.x + 0.5, y: dy, z: d.y + 0.5,
      rect: r, w: r.w / TEXELS_PER_UNIT, h: r.h / TEXELS_PER_UNIT,
    });
  }
  // draw as individual quads with dynamic buffer
  if (!Sprites._corner) {
    Sprites._corner = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, Sprites._corner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 1,0, 0,1, 1,1]), gl.STATIC_DRAW);
  }
  if (!Sprites._inst) Sprites._inst = gl.createBuffer();
  // for each sprite — one draw with attrib divisors would be better; use simple loop with uniforms via buffer orphaning
  // Build instanced buffer: corner is static, instance attrs
  const inst = new Float32Array(list.length * 10);
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    const o = i * 10;
    inst[o] = s.x; inst[o+1] = s.y; inst[o+2] = s.z;
    inst[o+3] = s.w; inst[o+4] = s.h;
    inst[o+5] = s.rect.u0; inst[o+6] = s.rect.v0; inst[o+7] = s.rect.u1; inst[o+8] = s.rect.v1;
    inst[o+9] = 0;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, Sprites._corner);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, Sprites._inst);
  gl.bufferData(gl.ARRAY_BUFFER, inst, gl.DYNAMIC_DRAW);
  const stride = 40;
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 12);
  gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 20);
  gl.vertexAttribDivisor(3, 1);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 36);
  gl.vertexAttribDivisor(4, 1);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
  GL.drawCalls++;
  gl.vertexAttribDivisor(1, 0);
  gl.vertexAttribDivisor(2, 0);
  gl.vertexAttribDivisor(3, 0);
  gl.vertexAttribDivisor(4, 0);
};

function loadMap(id, tx, ty) {
  const map = Maps[id];
  if (!map) return;
  State.mapId = id;
  State.player.x = tx + 0.5;
  State.player.z = ty + 0.5;
  State.player.y = heightAt(map, State.player.x, State.player.z);
  State.camera.tx = State.player.x;
  State.camera.ty = State.player.y + 1;
  State.camera.tz = State.player.z;
  State.camera.angle = map.angle;
  World.rebuildMesh(map);
  AudioSys.playMusic(map.music);
  UI.dirty = true;
}

/* movement */
function tryMovePlayer(dx, dz) {
  const map = Maps[State.mapId];
  const p = State.player;
  const speed = (p.run ? 3.2 : 2.0) * (Materials[matAt(map, p.x, p.z)]?.speed || 1);
  const nx = p.x + dx * speed * FIXED_DT;
  const nz = p.z + dz * speed * FIXED_DT;
  const check = (x, z) => {
    if (solidAt(map, x, z)) return false;
    const h0 = heightAt(map, p.x, p.z);
    const h1 = heightAt(map, x, z);
    if (h1 - h0 > TILE_HEIGHT_STEP + 0.01) return false; // can't climb >1 step
    return true;
  };
  // separate axes
  if (dx && check(nx, p.z)) p.x = nx;
  if (dz && check(p.x, nz)) p.z = nz;
  p.y = heightAt(map, p.x, p.z);
  // ledge jump down
  const ix = p.x | 0, iz = p.z | 0;
  if (ix >= 0 && iz >= 0 && ix < map.grid.w && iz < map.grid.h) {
    if (map.grid.flags[iz * map.grid.w + ix] & 8) {
      // allow fall
    }
  }
  // warps
  for (const w of map.warps || []) {
    if ((p.x | 0) === w.x && (p.z | 0) === w.y) {
      fadeToMap(w.to, w.tx, w.ty);
      return;
    }
  }
  // encounters in tall grass
  if (map.encounters && matAt(map, p.x, p.z) === 1 && (dx || dz) && rand() < map.encounters.rate * FIXED_DT * 2) {
    startWildEncounter(map.encounters.table);
  }
  // trainer sight
  for (const n of map.npcs || []) {
    if (!n.sight || flag('beat_' + n.id)) continue;
    if (n.cond && !n.cond()) continue;
    const see = trainerSees(n, p);
    if (see) {
      runScript(n.script);
      break;
    }
  }
}

function trainerSees(n, p) {
  const range = n.sight || 0;
  const nx = n.x + 0.5, nz = n.y + 0.5;
  if (n.dir === 0 && Math.abs(p.x - nx) < 0.6 && p.z > nz && p.z - nz <= range) return true;
  if (n.dir === 2 && Math.abs(p.x - nx) < 0.6 && p.z < nz && nz - p.z <= range) return true;
  if (n.dir === 3 && Math.abs(p.z - nz) < 0.6 && p.x > nx && p.x - nx <= range) return true;
  if (n.dir === 1 && Math.abs(p.z - nz) < 0.6 && p.x < nx && nx - p.x <= range) return true;
  return false;
}

function interact() {
  const map = Maps[State.mapId];
  const p = State.player;
  const fx = p.x + [0, -1, 0, 1][p.dir];
  const fz = p.z + [1, 0, -1, 0][p.dir];
  for (const n of map.npcs || []) {
    if (n.cond && !n.cond()) continue;
    if (Math.abs(n.x + 0.5 - fx) < 0.8 && Math.abs(n.y + 0.5 - fz) < 0.8) {
      // face player
      n.dir = (p.dir + 2) % 4;
      runScript(n.script);
      return;
    }
  }
  // also tiles under feet for invisible interactibles
  for (const n of map.npcs || []) {
    if (!n.invisible) continue;
    if (Math.abs(n.x + 0.5 - p.x) < 0.7 && Math.abs(n.y + 0.5 - p.z) < 0.7) {
      runScript(n.script);
      return;
    }
  }
}

let fadeCb = null;
function fadeToMap(id, tx, ty) {
  State.mode = 'fade';
  State.fade = 0;
  State.fadeDir = 1;
  fadeCb = () => {
    loadMap(id, tx, ty);
    State.fadeDir = -1;
  };
}

const BattleArena = { vao: null, count: 0 };
const BattleSprites = {
  draw(gl, sp) {
    const b = State.battle;
    if (!b) return;
    const list = [];
    const foe = b.foe;
    const me = b.mine;
    const fr = ((State.time * 4) | 0) % 3;
    const br = ((State.time * 3) | 0) % 2;
    const foeR = Atlas.rects[`mon_${foe.id}_f_${fr}`] || Atlas.rects.mon_flamix_f_0;
    const meR = Atlas.rects[`mon_${me.id}_b_${br}`] || Atlas.rects.mon_flamix_b_0;
    list.push({ x: 3.5, y: 0.05, z: -1.2, rect: foeR, w: foeR.w / TEXELS_PER_UNIT, h: foeR.h / TEXELS_PER_UNIT });
    list.push({ x: -2.8, y: 0.05, z: 2.2, rect: meR, w: meR.w / TEXELS_PER_UNIT, h: meR.h / TEXELS_PER_UNIT });
    if (!Sprites._corner) return;
    const inst = new Float32Array(list.length * 10);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const o = i * 10;
      inst[o] = s.x; inst[o+1]=s.y; inst[o+2]=s.z;
      inst[o+3]=s.w; inst[o+4]=s.h;
      inst[o+5]=s.rect.u0; inst[o+6]=s.rect.v0; inst[o+7]=s.rect.u1; inst[o+8]=s.rect.v1;
      inst[o+9]=0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, Sprites._corner);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, Sprites._inst || (Sprites._inst = gl.createBuffer()));
    gl.bufferData(gl.ARRAY_BUFFER, inst, gl.DYNAMIC_DRAW);
    const stride = 40;
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,stride,0); gl.vertexAttribDivisor(1,1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,2,gl.FLOAT,false,stride,12); gl.vertexAttribDivisor(2,1);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3,4,gl.FLOAT,false,stride,20); gl.vertexAttribDivisor(3,1);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4,1,gl.FLOAT,false,stride,36); gl.vertexAttribDivisor(4,1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
    GL.drawCalls++;
    for (let i = 1; i <= 4; i++) gl.vertexAttribDivisor(i, 0);
  },
};

function buildBattleArena() {
  const gl = GL.gl;
  const verts = [];
  const idx = [];
  let vi = 0;
  const push = (x,y,z,nx,ny,nz,u,v,m) => verts.push(x,y,z,nx,ny,nz,u,v,m);
  const rect = Atlas.rects.mat_grass;
  // platform
  const R = 5;
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * TAU, a1 = ((i + 1) / 24) * TAU;
    push(0, 0, 0, 0, 1, 0, rect.u0, rect.v0, 0);
    push(Math.cos(a0)*R, 0, Math.sin(a0)*R, 0,1,0, rect.u1, rect.v0, 0);
    push(Math.cos(a1)*R, 0, Math.sin(a1)*R, 0,1,0, rect.u1, rect.v1, 0);
    idx.push(vi, vi+1, vi+2); vi += 3;
  }
  const f32 = new Float32Array(verts);
  const u16 = new Uint16Array(idx);
  BattleArena.vao = gl.createVertexArray();
  gl.bindVertexArray(BattleArena.vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, f32, gl.STATIC_DRAW);
  const ebo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, u16, gl.STATIC_DRAW);
  const stride = 36;
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,stride,12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,2,gl.FLOAT,false,stride,24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3,1,gl.FLOAT,false,stride,32);
  gl.bindVertexArray(null);
  BattleArena.count = u16.length;
}
