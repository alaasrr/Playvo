import { BLOB, GROUND, PAINT, SOLID } from "./shaders";

/**
 * The living Playvo scene, in one small WebGL canvas with no 3D library, so it opens at once on phones.
 * The intro and the homepage hero are the SAME scene: when the intro ends the logo simply glides to its place.
 */
export type Options = {
  /** true = whole business card with letters and balloons; false = only the dripping paint. */
  scene: boolean;
  color: string;
  /** Element the 3D logo should cover once the intro is over. */
  slot?: HTMLElement | null;
  /** Height of the menu bar that covers the top of the canvas. */
  bar?: number;
  intro?: boolean;
  onWords?: () => void;
  onIntroEnd?: () => void;
  onLetters?: () => void;
  /** The phone took the graphics memory back (it does this to background tabs): the page should start the scene again. */
  onLost?: () => void;
};
export type Stage = { skip: () => void; destroy: () => void };

type V4 = [number, number, number, number];
type Column = { x: number; base: number; r: number; len: number; vel: number; wait: number; swell: number; lean: number; pull: number | null; seed: number };
type Drop = { x: number; y: number; vx: number; vy: number; r: number; color: number[]; bit: boolean; life: number };
type Puddle = { x: number; y: number; r: number; t: number };
type MeshInfo = { color: string; eye: boolean; at: [number, number]; v: number; count: number; i: number; n: number };
type PartInfo = { part: string; home: [number, number]; size: [number, number]; meshes: MeshInfo[] };
type Part = PartInfo & { hop: number; spin: boolean };
type Balloon = { color: number[]; lane: number; size: number; speed: number; at: number; pop: number; seed: number };

const CELL = 0.235, EYE = 15, VIEW = 2 * EYE * Math.tan((17.5 * Math.PI) / 180), WORDS = 2.7, END = 4.7;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (x: number) => x * x * (3 - 2 * x);
const backOut = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const PARTY = ["#4AAEE0", "#FFC906", "#F58220", "#7DC41B"].map(rgb);

/** When each part enters the intro (seconds), from where (x, y, z), and how it turns (x, y, z). */
const FROM: Record<string, [number, V3, V3]> = {
  P: [0.3, [-9, 3, 4], [1.2, -3.4, -0.8]], l: [0.5, [2, 9, -4], [-2.6, 1, 1.4]], a: [0.7, [-3, -8, 5], [2.4, 2.2, 0.6]], y: [0.9, [4, 8, 3], [-1.8, -2.6, -1.2]],
  v: [1.1, [6, -8, -3], [2, 3, 0.9]], o: [1.3, [10, 0, 0], [0, 0, -7.4]], star: [1.95, [3, 7, 2], [0, 5, 3]], arcs: [2.3, [0, 0, 0], [0, 0, 0]],
};
type V3 = [number, number, number];

// ---- tiny matrix helpers (column-major, like WebGL)
type M4 = Float32Array;
const mul = (a: M4, b: M4): M4 => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const trs = (x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy = sx, sz = sx): M4 => {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return new Float32Array([c * e * sx, (a * f + b * e * d) * sx, (b * f - a * e * d) * sx, 0, -c * f * sy, (a * e - b * f * d) * sy, (b * e + a * f * d) * sy, 0, d * sz, -b * c * sz, a * c * sz, 0, x, y, z, 1]);
};

function ball() {
  const p: number[] = [], n: number[] = [], ix: number[] = [], W = 26, H = 18;
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const a = (y / H) * Math.PI, b = (x / W) * Math.PI * 2, s = Math.sin(a), v = [s * Math.cos(b), Math.cos(a), s * Math.sin(b)];
    const pinch = v[1] < 0 ? 1 - 0.14 * v[1] * v[1] : 1; // a little narrower towards the knot
    p.push(v[0] * pinch, v[1] * 1.2, v[2] * pinch); n.push(...v);
    if (y < H && x < W) { const i = y * (W + 1) + x; ix.push(i, i + 1, i + W + 1, i + 1, i + W + 2, i + W + 1); }
  }
  return { p, n, ix };
}

export function createStage(canvas: HTMLCanvasElement, opt: Options): Stage | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: opt.scene, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const quick = gl.getExtension("KHR_parallel_shader_compile");
  const touch = matchMedia("(pointer: coarse)").matches, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const paint = rgb(opt.color), off = new AbortController(), listen = { signal: off.signal, passive: true } as const;

  // ---- programs: compiled in the background, so the page never freezes waiting for them
  type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null>; ok: boolean };
  const start = ([vs, fs]: string[]): Prog => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, "a"); gl.bindAttribLocation(p, 1, "n"); gl.linkProgram(p);
    return { p, u: {}, ok: false };
  };
  const ready = (g: Prog) => {
    if (g.ok) return true;
    if (quick && !gl.getProgramParameter(g.p, quick.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g.p) ?? "shader");
    for (let i = gl.getProgramParameter(g.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(g.p, i)!.name; g.u[n.replace("[0]", "")] = gl.getUniformLocation(g.p, n); }
    return (g.ok = true);
  };
  const pPaint = start(PAINT), pBlob = start(BLOB), pGround = opt.scene ? start(GROUND) : null, pSolid = opt.scene ? start(SOLID) : null;

  const buffer = (data: BufferSource, kind: number = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
  const quad = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));

  // ---- size
  let W = 1, H = 1, unit = 1, cssUnit = 1, quality = 1, w = 1, h = 1, hillAt = 9, slot = { y: 0.35, w: 0.8, h: 0.3 };
  const cols: Column[] = [], drops: Drop[] = [], puddles: Puddle[] = [];
  const size = () => {
    w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return;
    const phone = w < 640, dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt((phone ? 1.3e6 : 2.2e6) / (w * h))) * quality;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    cssUnit = phone ? 440 : opt.scene ? clamp(h, 640, 900) : 760; unit = cssUnit * dpr; W = w / cssUnit; H = h / cssUnit;
    hillAt = opt.scene ? H - (phone ? 92 : 128) / cssUnit : 99;
    const want = Math.ceil(W / CELL) + 3;
    while (cols.length < want) {
      const i = cols.length, seed = Math.abs(Math.sin(i * 91.7 + 4.1) * 4375.5) % 1, s2 = Math.abs(Math.sin(i * 37.3 + 1.7) * 2917.3) % 1;
      cols.push({ x: (i - 0.5 + (seed - 0.5) * 0.36) * CELL, base: 0.05 + 0.17 * s2, r: 0.034 + 0.034 * (1 - s2 * 0.6), len: 0, vel: 0, wait: rand(0.2, touch ? 2 : 3.5), swell: 0, lean: 0, pull: null, seed });
    }
    cols.length = want;
    if (opt.slot) { const a = opt.slot.getBoundingClientRect(), b = canvas.getBoundingClientRect(); slot = { y: (a.top - b.top + a.height / 2) / h, w: a.width / w, h: a.height / h }; }
  };
  const lengthOf = (c: Column) => c.base * (opt.scene ? 0.42 + 0.58 * clamp(Math.abs((c.x / W) * 2 - 1)) ** 2 : 0.85);
  const hill = (x: number) => hillAt + 0.13 * Math.abs((x / W) * 2 - 1) ** 2.6;

  // ---- letters and balloons
  let parts: Part[] = [], solids: { v: WebGLBuffer; i: WebGLBuffer; n: number }[][] = [], sphere: { p: WebGLBuffer; n: WebGLBuffer; i: WebGLBuffer; c: number } | null = null, lettersAt = -1;
  const balloons: Balloon[] = [];
  const loader = new AbortController();
  if (opt.scene) {
    const b = ball(); sphere = { p: buffer(new Float32Array(b.p)), n: buffer(new Float32Array(b.n)), i: buffer(new Uint16Array(b.ix), gl.ELEMENT_ARRAY_BUFFER), c: b.ix.length };
    ([[-0.43, 0.62, 0.55], [0.44, 0.58, 0.7], [-0.34, 0.42, 0.12], [0.37, 0.44, 0.28], [0.47, 0.38, 0.02], [-0.47, 0.4, 0.9], [0.31, 0.34, 0.86], [-0.4, 0.34, 0.34]] as const)
      .forEach(([lane, s, at], i) => balloons.push({ color: PARTY[i % 4], lane, size: s, at: opt.intro ? -0.02 - at * 0.45 : at, speed: (0.12 - s * 0.075) * (touch ? 1.4 : 1), pop: -1, seed: i * 7.3 }));
    fetch("/brand/letters.bin", { signal: loader.signal }).then((r) => { if (!r.ok) throw new Error("letters"); return r.arrayBuffer(); }).then((buf) => {
      const n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as PartInfo[], at = 4 + n;
      solids = info.map((p) => p.meshes.map((m) => ({ v: buffer(new Uint8Array(buf, at + m.v, m.count * 12)), i: buffer(new Uint8Array(buf, at + m.i, m.n * 2), gl.ELEMENT_ARRAY_BUFFER), n: m.n })));
      parts = info.map((p) => ({ ...p, hop: 1, spin: false }));
    }).catch(() => { if (!off.signal.aborted) endIntro(); });
  }

  // ---- time
  let now = 0, last = 0, raf = 0, on = true, began = -1, intro = Boolean(opt.intro) && !still, words = false, home = intro ? 0 : 1, sway = 0, swayV = 0, tiltX = 0, tiltY = 0, aimX = 0, aimY = 0, wave = 4, slow = 0, seen = 0;
  const endIntro = () => { if (!intro) return; intro = false; opt.onIntroEnd?.(); };

  const spill = (x: number, y: number, count: number, color: number[] | null, power = 0.5) => {
    for (let i = 0; i < count && drops.length < 60; i++) { const a = -Math.PI * rand(0.12, 0.88), v = power * rand(0.5, 1.1); drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(0.006, 0.013), color: color ?? PARTY[i % 4], bit: true, life: 1.5 }); }
  };
  const step = (dt: number) => {
    swayV += (-sway * 60 - swayV * 5) * dt; sway = clamp(sway + swayV * dt, -0.12, 0.12);
    tiltX += (aimX - tiltX) * Math.min(1, 4 * dt); tiltY += (aimY - tiltY) * Math.min(1, 4 * dt);
    const top = barNow();
    for (const c of cols) {
      let goal = lengthOf(c) + 0.012 * Math.sin(now * 0.9 + c.seed * 20) + 0.05 * c.swell;
      if (c.pull !== null) goal = c.pull;
      c.vel += ((goal - c.len) * (c.pull !== null ? 260 : 70) - c.vel * (c.pull !== null ? 26 : 6)) * dt; c.len = Math.max(0.005, c.len + c.vel * dt);
      if (c.pull === null) c.lean += ((tiltX * 0.35 + sway) * c.len - c.lean) * Math.min(1, 7 * dt);
      if (c.pull !== null) continue;
      if ((c.wait -= dt) < 0) c.swell += dt / 0.85;
      if (c.swell >= 1) {
        drops.push({ x: c.x + c.lean, y: top + c.len + c.r * 0.8, vx: c.lean * 0.4, vy: 0.08, r: c.r * 0.52, color: paint, bit: false, life: 9 });
        c.swell = 0; c.vel -= 0.5; c.wait = touch ? rand(0.5, 2.6) : rand(1.2, 4.5);
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.vy += (d.bit ? 1.5 : 1.15) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      const g = opt.scene ? hill(d.x) : H * 0.94;
      if (d.y > g || d.life < 0) { if (!d.bit && opt.scene && d.y > g) { puddles.push({ x: d.x, y: g, r: d.r, t: 0 }); spill(d.x, g - 0.01, touch ? 5 : 3, d.color, 0.42); } drops.splice(i, 1); }
      else if (!opt.scene) d.r *= 1 - 0.9 * dt * smooth(H * 0.5, H * 0.9, d.y);
    }
    for (let i = puddles.length - 1; i >= 0; i--) if ((puddles[i].t += dt) > 1.6) puddles.splice(i, 1);
    if (home > 0.4 || !opt.intro) for (const b of balloons) { if (b.pop >= 0) { if ((b.pop += dt) > 0.5) { b.pop = -1; b.at = -0.1; } } else if ((b.at += b.speed * dt) > 1) b.at = 0; }
    if (!intro && parts.length) {
      if ((wave -= dt) < 0) { wave = 8; parts.forEach((p, i) => setTimeout(() => { if (p.hop >= 1) { p.hop = 0; p.spin = false; } }, i * 110)); }
      for (const p of parts) if (p.hop < 1) p.hop = Math.min(1, p.hop + dt / 0.75);
    }
  };
  const smooth = (a: number, b: number, x: number) => ease(clamp((x - a) / (b - a)));
  const barNow = () => ((opt.bar ?? 0) / cssUnit) * ease(home);

  // ---- where things are on screen (used for drawing and for finger taps)
  const logo = () => {
    const vw = (VIEW * w) / h, k = ease(home), phone = w < 640;
    const from = { y: phone ? 0.42 : 0.4, s: Math.min((vw * (phone ? 0.86 : 0.74)) / 10, (VIEW * 0.4) / 4.1) }, to = { y: slot.y, s: Math.min((vw * slot.w) / 10, (VIEW * slot.h) / 4.1) };
    return { y: (0.5 - (from.y + (to.y - from.y) * k)) * VIEW, s: from.s + (to.s - from.s) * k };
  };
  const balloonAt = (b: Balloon) => {
    const vw = (VIEW * w) / h, phone = w < 640, k = b.size * clamp(vw / 11, phone ? 0.78 : 0.62, 1), t = now + b.seed;
    const lane = phone ? Math.sign(b.lane) * Math.max(0.43, Math.abs(b.lane)) : b.lane, z = -1.4, far = (EYE - z) / EYE;
    return { x: (lane * vw + Math.sin(t * 0.7) * (phone ? 0.1 : 0.22)) * far + tiltX * 0.5, y: ((b.at - 0.5) * (VIEW + k * 8) - k) * far, z, k, r: Math.sin(t * 0.9) * 0.13 - tiltX * 0.3 };
  };
  const toPx = (x: number, y: number, z: number) => { const f = ((h / VIEW) * EYE) / (EYE - z); return [w / 2 + x * f, h / 2 - y * f, f]; };

  // ---- drawing
  const use = (g: Prog) => { gl.useProgram(g.p); return g.u; };
  const flat = (u: Prog["u"]) => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(u.uSize, W, H); gl.uniform1f(u.uPx, 1.2 / unit); };
  const rect = (u: Prog["u"], a: number, b: number, c: number, d: number) => { gl.uniform4f(u.uBox, a, b, c, d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const blob = (u: Prog["u"], x: number, y: number, rx: number, ry: number, c: number[], shade: number) => { gl.uniform4f(u.uBlob, x, y, rx, ry); gl.uniform3fv(u.uColor, c); gl.uniform1f(u.uShade, shade); rect(u, x - rx - 0.01, y - ry - 0.01, x + rx + 0.03, y + ry + 0.045); };

  const drawSolids = () => {
    if (!pSolid || !sphere) return;
    const u = use(pSolid), f = 1 / Math.tan((17.5 * Math.PI) / 180), n = 1, r = 60;
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enableVertexAttribArray(1);
    gl.uniformMatrix4fv(u.uVP, false, mul(new Float32Array([(f * h) / w, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]), trs(0, 0, -EYE, 0, 0, 0, 1)));
    gl.uniform1f(u.uK, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, sphere.p); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, sphere.n); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sphere.i);
    const piece = (m: M4, c: number[]) => { gl.uniformMatrix4fv(u.uM, false, m); gl.uniform3fv(u.uColor, c); gl.drawElements(gl.TRIANGLES, sphere!.c, gl.UNSIGNED_SHORT, 0); };
    for (const b of balloons) {
      if (b.pop >= 0 || b.at < 0) continue;
      const a = balloonAt(b), m = trs(a.x, a.y, a.z, 0, 0, a.r, a.k);
      piece(m, b.color); piece(mul(m, trs(0, -1.24, 0, 0, 0, 0, 0.13, 0.09, 0.13)), b.color.map((v) => v * 0.85)); piece(mul(m, trs(0, -2.25, 0, 0, 0, 0, 0.014, 0.85, 0.014)), [0.28, 0.38, 0.54]);
    }
    if (!parts.length) return;
    const L = logo(), t = now - lettersAt, all = trs(0, L.y, 0, -tiltY * 0.3 + 0.05, tiltX * 0.55 - 0.12 + (touch ? Math.sin(now * 0.7) * 0.12 : 0), 0, L.s);
    gl.uniform1f(u.uK, 1 / 6000);
    parts.forEach((p, i) => {
      let x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1;
      const [at, from, turn] = FROM[p.part];
      if (opt.intro && !still && t < 4) {
        if (t < at) return;
        const q = clamp((t - at) / 0.9), k = 1 - backOut(q), s = p.part === "arcs" ? Math.max(0.001, backOut(q)) : 0.4 + 0.6 * clamp(q * 1.6), hop = clamp((t - 2.65 - i * 0.05) / 0.45);
        x = from[0] * k; y = from[1] * k; z = from[2] * k; rx = turn[0] * k; ry = turn[1] * k; rz = turn[2] * k; sx = sy = s;
        if (hop > 0 && hop < 1) { y += Math.sin(hop * Math.PI) * 0.45; sy *= 1 + Math.sin(hop * Math.PI * 2) * 0.08; }
      }
      y += Math.sin(now * 1.3 + i * 0.7) * 0.07; rz += Math.sin(now * 0.9 + i) * 0.025;
      if (p.hop < 1) { const q = Math.sin(p.hop * Math.PI * 3) * 0.12 * (1 - p.hop); y += Math.sin(p.hop * Math.PI) * (p.spin ? 1.2 : 0.45); if (p.spin) ry += ease(p.hop) * Math.PI * 2; sx *= 1 - q; sy *= 1 + q; }
      const m = mul(all, trs(p.home[0] + x, p.home[1] + y, z, rx, ry, rz, sx, sy, sx)), blink = Math.abs((now % 3.7) - 3.4) < 0.07 ? 0.12 : 1;
      p.meshes.forEach((s, j) => {
        const g = solids[i][j];
        gl.bindBuffer(gl.ARRAY_BUFFER, g.v); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i);
        gl.uniformMatrix4fv(u.uM, false, s.eye ? mul(m, trs(s.at[0], s.at[1], 0, 0, 0, 0, 1, blink, 1)) : m); gl.uniform3fv(u.uColor, rgb(s.color)); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
      });
    });
  };

  const draw = () => {
    const pour = intro || home < 1 ? 1 - (1 - clamp((now - began) / 0.9)) ** 3 : 1, up = (1 - pour) * 0.5, top = barNow() - up;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawSolids();
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (pGround) { const u = use(pGround); flat(u); gl.uniform1f(u.uTime, now); gl.uniform1f(u.uHill, hillAt); gl.uniform1f(u.uSink, (1 - pour) * 0.4); rect(u, 0, Math.min(hillAt - 0.02, H - 0.42), W, H); }
    let u = use(pBlob); flat(u);
    for (const q of puddles) { const m = 1 - smooth(0.45, 1.6, q.t), s = 1 + 1.7 * smooth(0, 0.25, q.t); if (m > 0.02) blob(u, q.x, q.y + q.r * 0.25, q.r * s * m, q.r * 0.42 * m, paint, 0); }
    u = use(pPaint); flat(u); gl.uniform1f(u.uTime, now); gl.uniform1f(u.uTop, top); gl.uniform3fv(u.uColor, paint);
    for (let i = 0; i + 1 < cols.length; i++) {
      const c = new Float32Array(16), d = new Float32Array(20); let deep = 0.06, nd = 0;
      for (let k = 0; k < 4; k++) {
        const o = cols[clamp(i - 1 + k, 0, cols.length - 1)], thin = o.pull !== null || o.len > 0.35 ? clamp(1.12 - (o.len - 0.2) * 0.9, 0.5, 1) : 1;
        c.set([o.x, o.len, o.r * thin * (1 - 0.12 * clamp(o.swell)), o.lean], k * 4); deep = Math.max(deep, o.len + o.r);
        if (o.swell > 0 && nd < 5) { const s = ease(clamp(o.swell)); d.set([o.x + o.lean, top + o.len + o.r * 0.8 * s, o.r * 0.52 * s, 0.05], nd++ * 4); deep = Math.max(deep, o.len + o.r * 1.7); }
      }
      for (const q of drops) if (!q.bit && nd < 5 && q.vy < 0.3 && Math.abs(q.x - (cols[i].x + cols[i + 1].x) / 2) < CELL * 1.1) { d.set([q.x, q.y, q.r, 0.05 * (1 - q.vy / 0.3)], nd++ * 4); deep = Math.max(deep, q.y - top + q.r); }
      gl.uniform4fv(u.uCol, c); gl.uniform4fv(u.uDrop, d); rect(u, i ? cols[i].x : -0.1, 0, cols[i + 1].x, top + deep + 0.06);
    }
    u = use(pBlob); flat(u);
    for (const q of drops) if (q.bit) blob(u, q.x, q.y, q.r * clamp(q.life * 3), q.r * clamp(q.life * 3), q.color, 0); else if (q.vy >= 0.3) { const s = 1 + Math.min((q.vy - 0.3) * 0.4, 0.35); blob(u, q.x, q.y, q.r / Math.sqrt(s), q.r * s, q.color, 1); }
  };

  const frame = (ms: number) => {
    raf = 0; if (!on) return;
    try { if (![pPaint, pBlob, pGround, pSolid].every((g) => !g || ready(g))) { raf = requestAnimationFrame(frame); return; } }
    catch (e) { console.error("Playvo scene:", e); endIntro(); return; }
    const gap = last ? ms - last : 16, dt = clamp(gap / 1000, 0, 0.04); last = ms; now += dt;
    if (began < 0) { began = now; canvas.style.opacity = "1"; }
    if (lettersAt < 0 && parts.length) { lettersAt = now; opt.onLetters?.(); }
    if (intro && lettersAt >= 0) { const t = now - lettersAt; if (t > WORDS && !words) { words = true; opt.onWords?.(); } if (t > END) endIntro(); }
    if (!intro && home < 1) home = Math.min(1, home + dt / 0.9);
    // Slower phones get slightly fewer pixels, so movement stays smooth.
    if (gap < 200) { slow += gap; if (++seen === 40) { if (slow / seen > 21 && quality > 0.5) { quality *= 0.8; size(); } slow = seen = 0; } }
    step(dt); draw();
    raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && !still) { last = 0; slow = seen = 0; raf = requestAnimationFrame(frame); } };
  /** One finished picture for visitors who asked their device for less motion. */
  const picture = () => { if (off.signal.aborted) return; if (![pPaint, pBlob, pGround, pSolid].every((g) => !g || ready(g))) { setTimeout(picture, 60); return; } cols.forEach((c) => (c.len = lengthOf(c))); home = 1; began = -9; canvas.style.opacity = "1"; draw(); };

  // ---- fingers and mouse: pull the paint, pop balloons, bounce letters, splash anywhere else
  const area = canvas.parentElement!, held = { col: null as Column | null, id: -1 };
  const spot = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const buzz = (n: number) => { try { navigator.vibrate?.(n); } catch { /* not supported */ } };
  if (!still) {
    area.addEventListener("pointerdown", (e) => {
      if ((e.target as Element).closest("a,button") || intro) return;
      const [px, py] = spot(e), x = px / cssUnit, y = py / cssUnit, top = barNow();
      const near = cols.reduce((a, c) => (Math.abs(c.x + c.lean - x) < Math.abs(a.x + a.lean - x) ? c : a));
      if (y < top + near.len + near.r + 0.07) { held.col = near; held.id = e.pointerId; near.pull = Math.max(near.len, y - top); near.swell = 0; buzz(8); return; }
      for (const b of balloons) {
        if (b.pop >= 0) continue; const a = balloonAt(b), [bx, by, f] = toPx(a.x, a.y, a.z);
        if (Math.hypot(px - bx, py - by) < a.k * f * 1.2 + (touch ? 14 : 2)) { b.pop = 0; spill(bx / cssUnit, by / cssUnit, 12, null, 0.8); spill(bx / cssUnit, by / cssUnit, 5, b.color, 0.5); buzz(18); return; }
      }
      const L = logo(); let hit: Part | null = null, best = 1;
      for (const p of parts) { const [lx, ly, f] = toPx(p.home[0] * L.s, L.y + p.home[1] * L.s, 0), d = Math.hypot((px - lx) / (p.size[0] * L.s * f * 0.62), (py - ly) / (p.size[1] * L.s * f * 0.62)); if (d < best) { best = d; hit = p; } }
      if (hit) { hit.hop = 0; hit.spin = true; spill(x, y, 6, null, 0.5); buzz(10); return; }
      if (e.pointerType === "mouse" || !opt.scene) spill(x, y, 7, null, 0.5);
    }, listen);
    window.addEventListener("pointermove", (e) => {
      const [px, py] = spot(e as PointerEvent);
      if (e.pointerType === "mouse") { aimX = clamp((px / w) * 2 - 1, -1, 1) * 0.5; aimY = clamp((py / h) * -2 + 1, -1, 1) * 0.5; }
      if (held.col && e.pointerId === held.id) { held.col.pull = clamp(py / cssUnit - barNow() - held.col.r * 0.5, 0.03, Math.max(0.3, H * 0.62)); held.col.lean = clamp(px / cssUnit - held.col.x, -CELL * 0.6, CELL * 0.6); }
    }, listen);
    const drop = (e: PointerEvent) => {
      const c = held.col; if (!c || e.pointerId !== held.id) return;
      const far = c.len > lengthOf(c) + 0.06; held.col = null; c.pull = null; c.wait = rand(1, 2.5);
      if (far) { const y = barNow() + c.len; drops.push({ x: c.x + c.lean, y, vx: c.lean * 0.5, vy: 0.31, r: c.r * 0.7, color: paint, bit: false, life: 9 }); spill(c.x + c.lean, y, 5, paint, 0.35); c.vel = -2.2; buzz(12); }
    };
    window.addEventListener("pointerup", drop, listen); window.addEventListener("pointercancel", drop, listen);
    let y0 = scrollY; window.addEventListener("scroll", () => { swayV += clamp((scrollY - y0) * 0.012, -0.5, 0.5); y0 = scrollY; }, listen);
    // Tilting an Android phone makes the paint and balloons lean. iPhones would need a permission pop-up, so there the scene sways by itself.
    if (touch) window.addEventListener("deviceorientation", (e) => { if (e.gamma !== null && e.beta !== null) { aimX = clamp(e.gamma / 35, -1, 1) * 0.6; aimY = clamp((45 - e.beta) / 45, -1, 1) * 0.4; } }, listen);
  }
  canvas.addEventListener("webglcontextlost", () => { on = false; if (!off.signal.aborted) opt.onLost?.(); }, listen);
  const ro = new ResizeObserver(() => { size(); if (still) picture(); });
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) wake(); });
  ro.observe(canvas); if (opt.slot) ro.observe(opt.slot); io.observe(canvas); size();
  if (opt.intro) cols.forEach((c) => { c.len = lengthOf(c) * 0.5; }); else cols.forEach((c) => { c.len = lengthOf(c); });
  if (still) picture(); else wake();
  return { skip: endIntro, destroy: () => { on = false; off.abort(); loader.abort(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); setTimeout(() => { if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext(); }, 0); } };
}
