/* ---------- WebGL2 renderer ---------- */
const GL = {
  gl: null,
  canvas: null,
  progs: Object.create(null),
  fbo: null,
  fboTex: null,
  fboDepth: null,
  uiFbo: null,
  uiTex: null,
  quad: null,
  scale: 1,
  dpr: 1,
  drawCalls: 0,
  stateChanges: 0,
  lost: false,
};

function glCompile(type, src) {
  const gl = GL.gl;
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log);
  }
  return s;
}
function glProgram(vs, fs) {
  const gl = GL.gl;
  const p = gl.createProgram();
  gl.attachShader(p, glCompile(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, glCompile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = Object.create(null);
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    u[info.name] = gl.getUniformLocation(p, info.name);
  }
  const a = Object.create(null);
  const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
  for (let i = 0; i < na; i++) {
    const info = gl.getActiveAttrib(p, i);
    a[info.name] = gl.getAttribLocation(p, info.name);
  }
  return { p, u, a };
}

const SH_WORLD_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec2 aUV;
layout(location=3) in float aMat;
uniform mat4 uMVP;
uniform mat4 uModel;
out vec3 vNrm; out vec2 vUV; out float vMat; out vec3 vWPos;
void main(){
  vec4 wp = uModel * vec4(aPos,1.0);
  vWPos = wp.xyz; vNrm = mat3(uModel)*aNrm; vUV=aUV; vMat=aMat;
  gl_Position = uMVP * vec4(aPos,1.0);
}`;

const SH_WORLD_FS = `#version 300 es
precision highp float;
in vec3 vNrm; in vec2 vUV; in float vMat; in vec3 vWPos;
uniform sampler2D uAtlas;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmb;
uniform float uBands; uniform float uTime; uniform float uPhase;
uniform vec3 uFogCol; uniform float uFogStart; uniform float uFogEnd;
uniform vec2 uCamXZ;
out vec4 outC;
float bayer4(vec2 p){
  vec2 m = mod(floor(p), 4.0);
  float idx = m.x + m.y*4.0;
  float t = 0.0;
  if(idx<1.5)t=0.0/16.0; else if(idx<2.5)t=8.0/16.0; else if(idx<3.5)t=2.0/16.0; else if(idx<4.5)t=10.0/16.0;
  else if(idx<5.5)t=12.0/16.0; else if(idx<6.5)t=4.0/16.0; else if(idx<7.5)t=14.0/16.0; else if(idx<8.5)t=6.0/16.0;
  else if(idx<9.5)t=3.0/16.0; else if(idx<10.5)t=11.0/16.0; else if(idx<11.5)t=1.0/16.0; else if(idx<12.5)t=9.0/16.0;
  else if(idx<13.5)t=15.0/16.0; else if(idx<14.5)t=7.0/16.0; else if(idx<15.5)t=13.0/16.0; else t=5.0/16.0;
  return t;
}
vec3 rampShade(vec3 base, float lit){
  // quantize then tint toward warm/cool
  float q = floor(lit * uBands + 0.5) / uBands;
  vec3 shadow = mix(base, vec3(0.12,0.14,0.28), 0.55);
  vec3 deep = mix(shadow, vec3(0.05,0.06,0.14), 0.5);
  vec3 light = mix(base, vec3(1.0,0.95,0.82), 0.28);
  vec3 hot = mix(light, vec3(1.0,0.98,0.9), 0.35);
  if(q < 0.2) return deep;
  if(q < 0.45) return shadow;
  if(q < 0.7) return base;
  if(q < 0.9) return light;
  return hot;
}
void main(){
  vec2 uv = vUV;
  // subtle water scroll by material id ~3
  if(vMat > 2.5 && vMat < 3.5){ uv.x += sin(uTime*1.2 + vWPos.z)*0.01; uv.y += uTime*0.03; }
  vec4 tex = texture(uAtlas, uv);
  if(tex.a < 0.5) discard;
  vec3 N = normalize(vNrm);
  float ndl = max(dot(N, normalize(uSunDir)), 0.0);
  float dither = bayer4(gl_FragCoord.xy);
  float lit = ndl;
  lit = floor(lit * uBands + dither*0.15 + 0.5) / uBands;
  vec3 col = rampShade(tex.rgb, lit);
  col = col * uSunCol + uAmb * tex.rgb;
  float dist = length(vWPos.xz - uCamXZ);
  float fogT = clamp((dist - uFogStart)/(uFogEnd-uFogStart),0.0,1.0);
  fogT = floor(fogT*4.0+0.5)/4.0;
  col = mix(col, uFogCol, fogT);
  // night desat via phase
  if(uPhase > 3.5){ col = mix(col, vec3(dot(col,vec3(0.2,0.25,0.45))), 0.35); }
  outC = vec4(col, 1.0);
}`;

const SH_SPRITE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner; // 0..1
layout(location=1) in vec3 aBase;
layout(location=2) in vec2 aSize;
layout(location=3) in vec4 aUVRect; // u0,v0,u1,v1
layout(location=4) in float aFrame;
uniform mat4 uViewProj;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec2 uInternal;
out vec2 vUV;
void main(){
  vec3 pos = aBase
    + uCamRight * ((aCorner.x - 0.5) * aSize.x)
    + uCamUp * (aCorner.y * aSize.y);
  vec4 clip = uViewProj * vec4(pos,1.0);
  // snap by anchor: compute snap from base projected, apply same offset
  vec4 anchorClip = uViewProj * vec4(aBase,1.0);
  vec2 aNdc = anchorClip.xy / anchorClip.w;
  vec2 aPx = (aNdc * 0.5 + 0.5) * uInternal;
  vec2 aSnap = floor(aPx + 0.5);
  vec2 off = (aSnap - aPx) / uInternal * 2.0;
  clip.xy += off * clip.w;
  gl_Position = clip;
  vUV = mix(aUVRect.xy, aUVRect.zw, aCorner);
}`;

const SH_SPRITE_FS = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uAtlas;
uniform float uLit; // quantized light band for sprites
out vec4 outC;
void main(){
  vec4 c = texture(uAtlas, vUV);
  if(c.a < 0.5) discard;
  vec3 shadow = mix(c.rgb, vec3(0.1,0.12,0.22), 0.5);
  vec3 light = mix(c.rgb, vec3(1.0,0.96,0.85), 0.22);
  vec3 col = uLit < 0.34 ? shadow : (uLit > 0.66 ? light : c.rgb);
  outC = vec4(col,1.0);
}`;

const SH_QUAD_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main(){ vUV = aPos*0.5+0.5; gl_Position=vec4(aPos,0.0,1.0); }`;

const SH_UPSCALE_FS = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uTex; uniform float uBloom;
out vec4 outC;
void main(){
  vec4 c = texture(uTex, vUV);
  // soft vignette at output stage
  vec2 d = vUV - 0.5; float v = smoothstep(0.85,0.35,dot(d,d)*2.2);
  c.rgb *= mix(0.92,1.0,v);
  // tiny bloom proxy: brighten already-bright pixels slightly
  float lum = dot(c.rgb, vec3(0.3,0.59,0.11));
  c.rgb += max(lum-0.75,0.0)*uBloom;
  outC = c;
}`;

const SH_UI_FS = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uTex; out vec4 outC;
void main(){
  vec4 c = texture(uTex, vec2(vUV.x, 1.0-vUV.y));
  if(c.a < 0.05) discard;
  outC = c;
}`;

function initGL() {
  const canvas = document.getElementById('game');
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: true,
      stencil: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
      preserveDrawingBuffer: false,
    });
  } catch (e) {
    console.error('getContext webgl2', e);
    return false;
  }
  if (!gl) return false;
  GL.gl = gl;
  GL.canvas = canvas;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    GL.lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    GL.lost = false;
    rebuildGLResources();
  });
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  try {
    GL.progs.world = glProgram(SH_WORLD_VS, SH_WORLD_FS);
    GL.progs.sprite = glProgram(SH_SPRITE_VS, SH_SPRITE_FS);
    GL.progs.upscale = glProgram(SH_QUAD_VS, SH_UPSCALE_FS);
    GL.progs.ui = glProgram(SH_QUAD_VS, SH_UI_FS);
  } catch (e) {
    console.error('shader compile', e);
    throw e;
  }
  const q = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, q);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  GL.quad = q;
  createInternalTargets();
  resizeCanvas();
  return true;
}

function createInternalTargets() {
  const gl = GL.gl;
  if (GL.fbo) {
    gl.deleteFramebuffer(GL.fbo);
    gl.deleteTexture(GL.fboTex);
    gl.deleteRenderbuffer(GL.fboDepth);
  }
  GL.fbo = gl.createFramebuffer();
  GL.fboTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, GL.fboTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, INTERNAL_W, INTERNAL_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  GL.fboDepth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, GL.fboDepth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, INTERNAL_W, INTERNAL_H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, GL.fboTex, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, GL.fboDepth);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // UI offscreen canvas texture
  UI.canvas = document.createElement('canvas');
  UI.canvas.width = INTERNAL_W;
  UI.canvas.height = INTERNAL_H;
  UI.ctx = UI.canvas.getContext('2d', { alpha: true, willReadFrequently: false });
  UI.ctx.imageSmoothingEnabled = false;
  GL.uiTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, GL.uiTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, UI.canvas);
}

function rebuildGLResources() {
  initGL();
  Atlas.upload();
  World.rebuildMesh(Maps[State.mapId]);
}

function resizeCanvas() {
  const canvas = GL.canvas;
  if (!canvas) return;
  const shell = document.getElementById('shell');

  // 1) unità scocca dal viewport (controlli)
  const vw = window.visualViewport?.width || window.innerWidth || 390;
  const vh = window.visualViewport?.height || window.innerHeight || 700;
  const landscape = vw > vh && vh < 520;
  const u = Math.max(7, Math.min(vw / (landscape ? 48 : 20), vh / (landscape ? 28 : 42)));
  document.documentElement.style.setProperty('--u', u.toFixed(2) + 'px');
  const ctrl = State.options.ctrlScale || 1;
  document.documentElement.style.setProperty('--ctrl', String(ctrl));

  // 2) area disponibile per lo schermo (metà superiore)
  const top = shell?.querySelector?.('.shell-top');
  const pad = 12;
  const shellW = shell && !shell.hidden ? shell.clientWidth : vw;
  const shellH = shell && !shell.hidden ? shell.clientHeight : vh;
  let availW = Math.max(120, (top && top.clientWidth ? top.clientWidth : shellW) - pad);
  let availH = Math.max(100, (top && top.clientHeight > 40 ? top.clientHeight : shellH * 0.44) - pad - 28);

  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  GL.dpr = dpr;
  const dispW = Math.floor(availW * dpr);
  const dispH = Math.floor(availH * dpr);

  // Su mobile preferisci riempire: scala intera spreca troppo
  const isMobile = matchMedia('(pointer: coarse)').matches || vw < 700 || 'ontouchstart' in window;
  if (isMobile && State.options.scaleMode !== 'integer') {
    State.options.scaleMode = 'fill';
  }

  let scale;
  if (State.options.scaleMode === 'fill') {
    scale = Math.max(1, Math.min(dispW / INTERNAL_W, dispH / INTERNAL_H));
  } else {
    scale = Math.max(1, Math.floor(Math.min(dispW / INTERNAL_W, dispH / INTERNAL_H)));
    const used = (INTERNAL_W * scale) * (INTERNAL_H * scale);
    const box = dispW * dispH;
    if (box > 0 && used / box < 0.78) {
      State.options.scaleMode = 'fill';
      scale = Math.max(1, Math.min(dispW / INTERNAL_W, dispH / INTERNAL_H));
    }
  }

  const cssW = (INTERNAL_W * scale) / dpr;
  const cssH = (INTERNAL_H * scale) / dpr;
  if (State.options.scaleMode === 'fill') {
    const bs = Math.max(1, Math.round(scale));
    canvas.width = INTERNAL_W * bs;
    canvas.height = INTERNAL_H * bs;
    GL.scale = bs;
  } else {
    canvas.width = INTERNAL_W * Math.max(1, Math.floor(scale));
    canvas.height = INTERNAL_H * Math.max(1, Math.floor(scale));
    GL.scale = Math.floor(scale);
  }
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  document.documentElement.style.setProperty('--screen-w', cssW + 'px');
  document.documentElement.style.setProperty('--screen-h', cssH + 'px');

  State.assertions = State.assertions.filter((a) => a.id !== 'A1');
  State.assertions.push({
    id: 'A1',
    name: 'assertIntegerScale',
    ok: canvas.width % INTERNAL_W === 0 && canvas.height % INTERNAL_H === 0,
    detail: `${canvas.width}x${canvas.height} css=${cssW.toFixed(1)}x${cssH.toFixed(1)} mode=${State.options.scaleMode}`,
  });
}

window.addEventListener('resize', () => resizeCanvas());
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 160));
window.visualViewport?.addEventListener('resize', () => resizeCanvas());
window.visualViewport?.addEventListener('scroll', () => {
  // blocca lo scroll del visual viewport (barra URL iOS)
  try { window.scrollTo(0, 0); } catch {}
});


const projM = mat4.create();
const viewM = mat4.create();
const vpM = mat4.create();
const modelM = mat4.create();

function computeCamera() {
  const ang = CAMERA_ANGLES[State.camera.angle] || CAMERA_ANGLES[0];
  const elev = (ang.elev * Math.PI) / 180;
  const az = ((ang.az + (State.camera.az || 0)) * Math.PI) / 180;
  let tx = State.camera.tx,
    ty = State.camera.ty,
    tz = State.camera.tz;
  if (State.camera.shake > 0) {
    const a = State.camera.shakeAmp;
    // integer texel shake
    tx += ((Math.sin(State.time * 40) * a) | 0) / TEXELS_PER_UNIT;
    tz += ((Math.cos(State.time * 37) * a) | 0) / TEXELS_PER_UNIT;
  }
  const dist = ang.dist;
  const ex = tx + Math.sin(az) * Math.cos(elev) * dist;
  const ey = ty + Math.sin(elev) * dist;
  const ez = tz + Math.cos(az) * Math.cos(elev) * dist;
  mat4.perspective(projM, ang.fovY, INTERNAL_W / INTERNAL_H, 0.5, 120);
  mat4.lookAt(viewM, ex, ey, ez, tx, ty, tz, 0, 1, 0);
  // projective snap: offset proj [8],[9] so target lands on integer pixel
  const clipX = viewM[0] * tx + viewM[4] * ty + viewM[8] * tz + viewM[12];
  const clipY = viewM[1] * tx + viewM[5] * ty + viewM[9] * tz + viewM[13];
  const clipW = viewM[3] * tx + viewM[7] * ty + viewM[11] * tz + viewM[15];
  const ndcX = clipX / clipW;
  const ndcY = clipY / clipW;
  let px = (ndcX * 0.5 + 0.5) * INTERNAL_W;
  let py = (ndcY * 0.5 + 0.5) * INTERNAL_H;
  const sx = Math.floor(px + 0.5) - px;
  const sy = Math.floor(py + 0.5) - py;
  projM[8] += (sx / INTERNAL_W) * 2;
  projM[9] += (sy / INTERNAL_H) * 2;
  mat4.multiply(vpM, projM, viewM);
  // camera basis for sprites
  const forwardX = tx - ex,
    forwardY = ty - ey,
    forwardZ = tz - ez;
  const fl = Math.hypot(forwardX, forwardY, forwardZ) || 1;
  const fx = forwardX / fl,
    fy = forwardY / fl,
    fz = forwardZ / fl;
  // right = cross(worldUp, -forward) wait: right = normalize(cross(worldUp, camForward)) where forward is from cam to target = -lookdir
  // look dir from eye to target
  let rx = 0 * fz - 1 * fy; // cross(up, forward)? 
  // camRight = normalize(cross(worldUp, camToEyeDir)) with eyeDir = normalize(eye-target)= -look
  // Standard: right = normalize(cross(forward, up))? Let's use cross(worldUp, lookDir from target? )
  // look = normalize(target-eye) = (fx,fy,fz)
  // right = normalize(cross(look, worldUp))? No — right = normalize(cross(worldUp, -look)) = normalize(cross(look, worldUp))? 
  // cross(worldUp=(0,1,0), look) = (look.z, 0, -look.x) — that's left-handed depending.
  // OpenGL lookAt: right is row0. Extract from view matrix.
  const camRight = { x: viewM[0], y: viewM[4], z: viewM[8] };
  const camUp = { x: viewM[1], y: viewM[5], z: viewM[9] };
  // cylindrical: flatten right to XZ
  const rl = Math.hypot(camRight.x, camRight.z) || 1;
  const cr = { x: camRight.x / rl, y: 0, z: camRight.z / rl };
  // tilted up perpendicular to camera ray
  const up = {
    x: fy * cr.z - fz * cr.y,
    y: fz * cr.x - fx * cr.z,
    z: fx * cr.y - fy * cr.x,
  };
  // actually up = normalize(cross(camForward_from_cam, right)) where camForward is look direction
  const up2x = fy * cr.z - fz * 0;
  const up2y = fz * cr.x - fx * cr.z;
  const up2z = fx * 0 - fy * cr.x;
  const ul = Math.hypot(up2x, up2y, up2z) || 1;
  return {
    ex, ey, ez, tx, ty, tz,
    right: cr,
    up: { x: up2x / ul, y: up2y / ul, z: up2z / ul },
    lit: phaseLit(),
  };
}

function phaseLit() {
  switch (State.phase) {
    case 'alba':
      return 0.55;
    case 'giorno':
      return 0.85;
    case 'tramonto':
      return 0.6;
    case 'sera':
      return 0.35;
    case 'notte':
      return 0.25;
    default:
      return 0.8;
  }
}

function phaseSun() {
  const p = State.phase;
  if (p === 'notte') return { dir: [0.2, 0.85, 0.15], col: [0.35, 0.4, 0.7], amb: [0.08, 0.1, 0.18], fog: [0.08, 0.1, 0.16] };
  if (p === 'sera') return { dir: [0.4, 0.7, 0.2], col: [0.55, 0.45, 0.7], amb: [0.12, 0.12, 0.2], fog: [0.12, 0.12, 0.2] };
  if (p === 'tramonto') return { dir: [0.85, 0.35, 0.2], col: [1.0, 0.55, 0.3], amb: [0.25, 0.15, 0.12], fog: [0.45, 0.28, 0.22] };
  if (p === 'alba') return { dir: [0.7, 0.4, 0.3], col: [1.0, 0.7, 0.5], amb: [0.22, 0.18, 0.2], fog: [0.55, 0.45, 0.5] };
  return { dir: [0.45, 0.85, 0.25], col: [1.0, 0.98, 0.92], amb: [0.22, 0.25, 0.32], fog: [0.55, 0.7, 0.85] };
}

const UI = { canvas: null, ctx: null, dirty: true };

function renderFrame() {
  if (GL.lost || !GL.gl) return;
  const gl = GL.gl;
  GL.drawCalls = 0;
  const cam = computeCamera();
  const sun = phaseSun();

  // P1 world into FBO
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.fbo);
  gl.viewport(0, 0, INTERNAL_W, INTERNAL_H);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.BLEND);
  gl.clearColor(sun.fog[0], sun.fog[1], sun.fog[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (State.mode === 'battle' && State.battle) {
    renderBattleWorld(gl, cam, sun);
  } else {
    renderOverworld(gl, cam, sun);
  }

  // upload UI
  if (UI.dirty) {
    drawUI();
    gl.bindTexture(gl.TEXTURE_2D, GL.uiTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, UI.canvas);
    UI.dirty = false;
  }

  // upscale to canvas
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, GL.canvas.width, GL.canvas.height);
  gl.disable(gl.DEPTH_TEST);
  const up = GL.progs.upscale;
  gl.useProgram(up.p);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, GL.fboTex);
  gl.uniform1i(up.u.uTex, 0);
  gl.uniform1f(up.u.uBloom, 0.18);
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  GL.drawCalls++;

  // UI overlay
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const ui = GL.progs.ui;
  gl.useProgram(ui.p);
  gl.bindTexture(gl.TEXTURE_2D, GL.uiTex);
  gl.uniform1i(ui.u.uTex, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  GL.drawCalls++;
  gl.disable(gl.BLEND);
}

function renderOverworld(gl, cam, sun) {
  const prog = GL.progs.world;
  gl.useProgram(prog.p);
  mat4.identity(modelM);
  gl.uniformMatrix4fv(prog.u.uMVP, false, vpM);
  gl.uniformMatrix4fv(prog.u.uModel, false, modelM);
  gl.uniform3fv(prog.u.uSunDir, sun.dir);
  gl.uniform3fv(prog.u.uSunCol, sun.col);
  gl.uniform3fv(prog.u.uAmb, sun.amb);
  gl.uniform1f(prog.u.uBands, 3);
  gl.uniform1f(prog.u.uTime, State.time);
  gl.uniform1f(prog.u.uPhase, ['alba', 'giorno', 'tramonto', 'sera', 'notte'].indexOf(State.phase));
  gl.uniform3fv(prog.u.uFogCol, sun.fog);
  gl.uniform1f(prog.u.uFogStart, 28);
  gl.uniform1f(prog.u.uFogEnd, 58);
  gl.uniform2f(prog.u.uCamXZ, cam.tx, cam.tz);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, Atlas.tex);
  gl.uniform1i(prog.u.uAtlas, 0);
  World.draw(gl, prog);
  // sprites
  const sp = GL.progs.sprite;
  gl.useProgram(sp.p);
  gl.uniformMatrix4fv(sp.u.uViewProj, false, vpM);
  gl.uniform3f(sp.u.uCamRight, cam.right.x, cam.right.y, cam.right.z);
  gl.uniform3f(sp.u.uCamUp, cam.up.x, cam.up.y, cam.up.z);
  gl.uniform2f(sp.u.uInternal, INTERNAL_W, INTERNAL_H);
  gl.uniform1f(sp.u.uLit, cam.lit);
  gl.bindTexture(gl.TEXTURE_2D, Atlas.tex);
  gl.uniform1i(sp.u.uAtlas, 0);
  Sprites.draw(gl, sp);
}

function renderBattleWorld(gl, cam, sun) {
  // simple arena: ground disc + two creature sprites
  const prog = GL.progs.world;
  gl.useProgram(prog.p);
  mat4.identity(modelM);
  gl.uniformMatrix4fv(prog.u.uMVP, false, vpM);
  gl.uniformMatrix4fv(prog.u.uModel, false, modelM);
  gl.uniform3fv(prog.u.uSunDir, sun.dir);
  gl.uniform3fv(prog.u.uSunCol, sun.col);
  gl.uniform3fv(prog.u.uAmb, sun.amb);
  gl.uniform1f(prog.u.uBands, 3);
  gl.uniform1f(prog.u.uTime, State.time);
  gl.uniform1f(prog.u.uPhase, 1);
  gl.uniform3fv(prog.u.uFogCol, sun.fog);
  gl.uniform1f(prog.u.uFogStart, 40);
  gl.uniform1f(prog.u.uFogEnd, 70);
  gl.uniform2f(prog.u.uCamXZ, cam.tx, cam.tz);
  gl.bindTexture(gl.TEXTURE_2D, Atlas.tex);
  gl.uniform1i(prog.u.uAtlas, 0);
  if (BattleArena.vao) {
    gl.bindVertexArray(BattleArena.vao);
    gl.drawElements(gl.TRIANGLES, BattleArena.count, gl.UNSIGNED_SHORT, 0);
    GL.drawCalls++;
    gl.bindVertexArray(null);
  }
  const sp = GL.progs.sprite;
  gl.useProgram(sp.p);
  gl.uniformMatrix4fv(sp.u.uViewProj, false, vpM);
  gl.uniform3f(sp.u.uCamRight, cam.right.x, cam.right.y, cam.right.z);
  gl.uniform3f(sp.u.uCamUp, cam.up.x, cam.up.y, cam.up.z);
  gl.uniform2f(sp.u.uInternal, INTERNAL_W, INTERNAL_H);
  gl.uniform1f(sp.u.uLit, 0.85);
  gl.bindTexture(gl.TEXTURE_2D, Atlas.tex);
  BattleSprites.draw(gl, sp);
}
