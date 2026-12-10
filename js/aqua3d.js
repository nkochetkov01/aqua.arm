/* AQUA.ARM — 3D aquariums and turtle terrarium (Three.js r128).
   If WebGL or Three.js is missing, the 2D pictures from script.js stay on screen. */
(() => {
'use strict';
const T = window.THREE;
if (!T) return;
try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }

const LITE = !!window.AQUA_LITE;
const DPR = Math.min(window.devicePixelRatio || 1, LITE ? 1.35 : 1.75);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PI = Math.PI, TAU = PI * 2;
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const col = h => new T.Color(h);
const std = (o) => new T.MeshStandardMaterial(o);


/* r128 has no color management: convert sRGB colors to linear once per material, geometry and instance set */
const s2l = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
function linearize(root) {
  root.traverse(m => {
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const x of mats) { if (x.userData.lin) continue; x.userData.lin = 1; if (x.color) x.color.convertSRGBToLinear(); if (x.emissive) x.emissive.convertSRGBToLinear(); }
    const ca = m.geometry && m.geometry.attributes && m.geometry.attributes.color;
    if (ca && !m.geometry.userData.lin) { m.geometry.userData.lin = 1; for (let i = 0; i < ca.array.length; i++) ca.array[i] = s2l(ca.array[i]); ca.needsUpdate = true; }
    if (m.instanceColor && !m.userData.lin) { m.userData.lin = 1; const a = m.instanceColor.array; for (let i = 0; i < a.length; i++) a[i] = s2l(a[i]); m.instanceColor.needsUpdate = true; }
    if (m.isLight && !m.userData.lin) { m.userData.lin = 1; m.color.convertSRGBToLinear(); if (m.groundColor) m.groundColor.convertSRGBToLinear(); }
  });
  return root;
}

/* ---------- shared textures ---------- */
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (srgb) t.encoding = T.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
const caustic = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const r = rng(11); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const a = .06 + r() * .16, lw = 1.5 + r() * 3.5;
    const pts = []; let x = r() * w, y = r() * h; pts.push([x, y]);
    for (let k = 0; k < 4; k++) { x += (r() - .5) * 140; y += (r() - .5) * 140; pts.push([x, y]); }
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0][0] + ox, pts[0][1] + oy);
      for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0] + ox, pts[k][1] + oy);
      g.stroke();
    }
  }
}, false);
caustic.wrapS = caustic.wrapT = T.RepeatWrapping; caustic.repeat.set(2.2, 2.2);
const sand = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 5200; i++) { const v = 190 + r() * 65 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
});
sand.wrapS = sand.wrapT = T.RepeatWrapping; sand.repeat.set(3, 3);
const glow = canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});
const ray = canvasTex(64, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const sx = g.createLinearGradient(0, 0, w, 0); sx.addColorStop(0, 'rgba(0,0,0,1)'); sx.addColorStop(.5, 'rgba(0,0,0,0)'); sx.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = sx; g.fillRect(0, 0, w, h);
});
const BACKS = {
  blue: canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d78c9'); gr.addColorStop(1, '#0b3f86');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.04 + r() * .08})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 10, 0, TAU); g.fill(); }
  }),
  plants: canvasTex(1024, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5fb9d6'); gr.addColorStop(1, '#1c5f6e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(21);
    for (let layer = 0; layer < 3; layer++) {
      const shade = ['#2f7f6b', '#2a6f4f', '#1f5a3c'][layer];
      for (let i = 0; i < 26; i++) {
        const x = r() * w, hh = h * (.35 + r() * .55 - layer * .08), bw = 6 + r() * 8;
        g.strokeStyle = shade; g.lineWidth = bw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, h);
        g.bezierCurveTo(x + (r() - .5) * 60, h - hh * .4, x + (r() - .5) * 80, h - hh * .7, x + (r() - .5) * 50, h - hh); g.stroke();
      }
    }
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(70,80,90,${.5 + r() * .3})`; g.beginPath(); g.ellipse(r() * w, h, 40 + r() * 70, 20 + r() * 40, 0, PI, TAU); g.fill(); }
  }),
  rock: canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b9a07c'); gr.addColorStop(1, '#7c6448');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(33);
    for (let i = 0; i < 70; i++) { const v = 120 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v - 14},${v - 34},.5)`; g.beginPath(); g.ellipse(r() * w, r() * h, 18 + r() * 50, 10 + r() * 30, r() * PI, 0, TAU); g.fill(); }
    for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(80,60,40,.25)'; g.lineWidth = 2; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 40); g.stroke(); }
  })
};

/* ---------- soft studio environment for glass and water reflections ---------- */
function makeEnv(renderer) {
  const s = new T.Scene();
  const geo = new T.SphereGeometry(10, 32, 16);
  const cs = []; const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; const c = col(0xeaf6ff).lerp(col(0x8fb4cc), Math.max(0, -y)); cs.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
  s.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const box = (x, y, z, w, h, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(0, 8, 0, 8, 4, 3); box(-7, 3, 5, 3, 5, 2); box(7, 2, 4, 2, 6, 1.6);
  const pm = new T.PMREMGenerator(renderer); const env = pm.fromScene(s, .02).texture; pm.dispose();
  return env;
}

/* ---------- stage: renderer, camera, drag, visibility ---------- */
function stage(host, opt = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  r.shadowMap.enabled = !!opt.shadows && !LITE; r.shadowMap.type = T.PCFSoftShadowMap;
  r.physicallyCorrectLights = false;
  const scene = new T.Scene(); scene.environment = makeEnv(r);
  const cam = new T.PerspectiveCamera(opt.fov || 30, 1, .05, 60);
  const S = { r, scene, cam, host, canvas, t: 0, upd: [], yaw: 0, pitch: 0, ty: 0, tp: 0, dist: 4, target: new T.Vector3(0, .4, 0), elev: .16, fitW: 2, fitH: 1, fitD: 1, dragging: false, idle: 0, pr: DPR, acc: 0, n: 0 };
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false);
    if (S.ref) {
      /* fixed reference frame cropped like CSS object-fit:cover, so the 3D matches the still picture exactly */
      const [RW, RH] = S.ref(), k = Math.max(w / RW, h / RH), fw = RW * k, fh = RH * k;
      cam.aspect = RW / RH; cam.setViewOffset(fw, fh, (fw - w) / 2, (fh - h) / 2, w, h);
    } else cam.aspect = w / h;
    cam.updateProjectionMatrix(); fit(); if (S.drawn) draw(); kick();
  };
  function fit() {
    const vf = cam.fov * PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
    S.dist = (S.cover ? Math.min : Math.max)((S.fitW / 2) / Math.tan(hf / 2), (S.fitH / 2) / Math.tan(vf / 2)) + S.fitD / 2;
  }
  S.resize = size;
  S.fit = (w, h, d, ty) => { S.fitW = w; S.fitH = h; S.fitD = d; S.target.y = ty; fit(); kick(); };
  new ResizeObserver(size).observe(host);
  let vis = false, raf = 0, last = 0;
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) kick(); }, { rootMargin: '80px' }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  S.kick = kick;
  function frame(now) {
    raf = 0; if (!vis || document.hidden) return;
    const raw = last ? (now - last) / 1000 : .016; const dt = Math.min(.05, raw); last = now;
    /* adaptive quality: if the phone can't keep up, lower the resolution a step (never below 1x) */
    if (raw < .2) { S.acc += raw; S.n++; if (S.acc > 1.5) { const avg = S.acc / S.n; S.acc = 0; S.n = 0; if (avg > .022 && S.pr > 1) { S.pr = Math.max(1, S.pr - .2); r.setPixelRatio(S.pr); const w = host.clientWidth, h = host.clientHeight; if (w && h) r.setSize(w, h, false); } } }
    S.t += REDUCED ? 0 : dt;
    if (!S.dragging) { S.idle += dt; if (opt.sway && S.idle > 1.5) S.ty += (Math.sin(S.t * .18) * opt.sway - S.ty) * .02; }
    S.yaw += (S.ty - S.yaw) * .08; S.pitch += (S.tp - S.pitch) * .08;
    for (const u of S.upd) u(dt, S.t);
    draw();
    if (!REDUCED || S.dragging) raf = requestAnimationFrame(frame);
  }
  function draw() {
    const e = S.elev + S.pitch, d = S.dist;
    cam.position.set(S.target.x + Math.sin(S.yaw) * Math.cos(e) * d, S.target.y + Math.sin(e) * d, S.target.z + Math.cos(S.yaw) * Math.cos(e) * d);
    cam.lookAt(S.target);
    r.render(scene, cam); S.drawn = true;
    if (S.onReady) { const f = S.onReady; S.onReady = null; requestAnimationFrame(() => requestAnimationFrame(f)); }
  }
  if (opt.drag) {
    canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
    let sx = 0, sy = 0, by = 0, bp = 0, id = null;
    canvas.addEventListener('pointerdown', e => { id = e.pointerId; sx = e.clientX; sy = e.clientY; by = S.ty; bp = S.tp; S.dragging = true; canvas.style.cursor = 'grabbing'; canvas.setPointerCapture(id); kick(); });
    canvas.addEventListener('pointermove', e => { if (e.pointerId !== id) return; S.ty = Math.max(-opt.drag, Math.min(opt.drag, by - (e.clientX - sx) / 260)); S.tp = Math.max(-.12, Math.min(.35, bp + (e.clientY - sy) / 600)); });
    const end = () => { id = null; S.dragging = false; S.idle = 0; canvas.style.cursor = 'grab'; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }
  if (opt.parallax) {
    opt.parallax.addEventListener('pointermove', e => { const b = host.getBoundingClientRect(); S.ty = ((e.clientX - b.left) / b.width - .5) * opt.parallax_k; S.tp = ((e.clientY - b.top) / b.height - .5) * .08; S.idle = -3; });
  }
  size();
  return S;
}
function disposeTree(o) {
  o.traverse(m => {
    if (m.geometry) m.geometry.dispose();
    if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x.dispose());
  });
}
const shadowy = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

/* ---------- tank ---------- */
function tank(W, H, D, o = {}) {
  const g = new T.Group(); const wH = o.water != null ? o.water : H * .92; const upd = [];
  const frameMat = std({ color: 0x1b2942, roughness: .32, metalness: .45 });
  const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const base = add(new T.BoxGeometry(W + .07, .055, D + .07), frameMat, 0, -.028, 0); base.receiveShadow = true; base.castShadow = true;
  const t = .03, rimY = H + .012;
  [[0, D / 2, W + .07, t], [0, -D / 2, W + .07, t], [W / 2, 0, t, D], [-W / 2, 0, t, D]].forEach(([x, z, a, c]) => add(new T.BoxGeometry(a, .03, c), frameMat, x, rimY, z));
  const sil = std({ color: 0x23324c, roughness: .3, transparent: true, opacity: .8 });
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => add(new T.BoxGeometry(.012, H, .012), sil, sx * W / 2, H / 2, sz * D / 2));
  const glassMat = new T.MeshPhysicalMaterial({ color: 0xdff3ff, roughness: .02, metalness: 0, transparent: true, opacity: .07, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide });
  const glass = add(new T.BoxGeometry(W, H, D), glassMat, 0, H / 2, 0); glass.renderOrder = 5;
  let waterMat = null;
  if (wH > 0) {
    waterMat = new T.MeshPhysicalMaterial({ color: 0x6cc6ec, roughness: .12, transparent: true, opacity: .14, depthWrite: false, envMapIntensity: .6 });
    const water = add(new T.BoxGeometry(W - .012, wH, D - .012), waterMat, 0, wH / 2, 0); water.renderOrder = 3;
    const sg = new T.PlaneGeometry(W - .014, D - .014, 24, 10); sg.rotateX(-PI / 2);
    const sm = new T.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: .04, metalness: .1, transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.2 });
    const surf = add(sg, sm, 0, wH, 0); surf.renderOrder = 4;
    const b0 = sg.attributes.position.array.slice(); let n = 0;
    upd.push((dt, tt) => {
      if ((n++ % 3)) return;
      const p = sg.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = b0[i * 3], z = b0[i * 3 + 2]; p.array[i * 3 + 1] = Math.sin(x * 9 + tt * 1.6) * .006 + Math.cos(z * 11 - tt * 1.25) * .005; }
      p.needsUpdate = true; sg.computeVertexNormals();
    });
  }
  return { g, W, H, D, wH, upd, frameMat, waterMat, glassMat };
}

/* ground with caustics */
const GROUNDS = { white: [0xf3ead6, null], color: [0xf1f4f8, 'color'], nat: [0xc9b392, 'gravel'], black: [0x34383f, 'black'] };
function ground(tk, type, seed) {
  const { W, D } = tk; const r = rng(seed); const g = new T.Group();
  const geo = new T.PlaneGeometry(W - .016, D - .016, 48, 20); geo.rotateX(-PI / 2);
  const hgt = (x, z) => .045 + (-z / D) * .05 + Math.sin(x * 7 + 1) * .008 + Math.cos(z * 9 + x * 3) * .006;
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hgt(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const [c, extra] = GROUNDS[type] || GROUNDS.white;
  const mat = std({ color: c, map: sand, roughness: .95, emissive: 0xffffff, emissiveMap: caustic, emissiveIntensity: .32 });
  const m = new T.Mesh(geo, mat); m.receiveShadow = true; g.add(m);
  // front side of the sand layer, seen through glass
  const side = new T.Mesh(new T.PlaneGeometry(W - .016, .06), std({ color: col(c).multiplyScalar(.85), map: sand, roughness: 1 }));
  side.position.set(0, .03, D / 2 - .009); g.add(side);
  if (extra) {
    const n = Math.min(900, Math.round(W * D * 1100));
    const pg = extra === 'gravel' || extra === 'black' ? new T.IcosahedronGeometry(1, 0) : new T.SphereGeometry(1, 10, 8);
    const pm = std({ roughness: extra === 'color' ? .25 : .85, metalness: 0, flatShading: extra !== 'color' });
    const im = new T.InstancedMesh(pg, pm, n); const d = new T.Object3D(); const cc = new T.Color();
    const pal = extra === 'color' ? [0xff6a9e, 0xffd23f, 0x36b6e8, 0x7be07b, 0xffffff, 0xb48cff] : extra === 'black' ? [0x1d2026, 0x2a2e36, 0x3b4049] : [0x9d8466, 0xb8a080, 0x7d6a55, 0xc9b392, 0x8c7a66];
    for (let i = 0; i < n; i++) {
      const x = (r() - .5) * (W - .05), z = (r() - .5) * (D - .05), s = .009 + r() * .012;
      d.position.set(x, hgt(x, z) + s * .3, z); d.rotation.set(r() * PI, r() * PI, r() * PI); d.scale.set(s, s * .65, s * (.8 + r() * .4)); d.updateMatrix();
      im.setMatrixAt(i, d.matrix); im.setColorAt(i, cc.set(pal[i % pal.length]).multiplyScalar(.85 + r() * .3));
    }
    im.receiveShadow = true; g.add(im);
  }
  return { g, hgt, mat };
}

/* ---------- fish ---------- */
const FISH = {
  gold: { a: 0xff7a1a, b: 0xffd7a0, tail: 0xff9a3c, L: .17, fat: .27 },
  yellow: { a: 0xffbf1f, b: 0xfff1b0, tail: 0xffd23f, L: .13, fat: .25 },
  red: { a: 0xf2402a, b: 0xffb59a, tail: 0xff6a3c, L: .12, fat: .24 },
  guppy: { a: 0x8fa9bd, b: 0xe8f0f5, tail: 0xff5f9e, L: .085, fat: .22, bigtail: 1 },
  neon: { L: .07, fat: .16, school: 1 },
  tern: { a: 0xc9ced3, b: 0xeef1f3, tail: 0x26292e, L: .085, fat: .42, school: 1, pat: 'tern' },
  glo_pink: { a: 0xff3d8b, b: 0xffb3d1, tail: 0xff6fa8, L: .085, fat: .42, school: 1 },
  glo_green: { a: 0x4be03a, b: 0xc8ff9e, tail: 0x7af05d, L: .085, fat: .42, school: 1 },
  glo_blue: { a: 0x2f7cff, b: 0xa9ccff, tail: 0x5b9bff, L: .085, fat: .42, school: 1 },
  anc: { a: 0x5a4632, b: 0x8a7458, tail: 0x4a3a2a, L: .11, fat: .2, bottom: 1, pat: 'spots' },
  malawi_y: { a: 0xffd21a, b: 0xfff0a0, tail: 0xffc400, L: .15, fat: .3, pat: 'edge' },
  malawi_b: { a: 0x2c6fe0, b: 0x9cc4ff, tail: 0x1d4fb0, L: .15, fat: .3, pat: 'bars' },
  severum: { a: 0xd9862e, b: 0xf3d08a, tail: 0xc9701f, L: .2, fat: .55, pat: 'bars' },
  tilapia: { a: 0x7d8a92, b: 0xd5dde2, tail: 0x6a7780, L: .22, fat: .34, pat: 'bars' },
  barb: { a: 0xe8b444, b: 0xfff0c8, tail: 0xe0452a, L: .09, fat: .4, school: 1, pat: 'bars' },
  sword: { a: 0xff6a1a, b: 0xffc89a, tail: 0xff7a2a, L: .12, fat: .26 },
  lemon: { a: 0xffd000, b: 0xfff08a, tail: 0xffc000, L: .12, fat: .27 },
  julido: { a: 0xf1e6c8, b: 0xfffaf0, tail: 0xd8c9a4, L: .13, fat: .22, pat: 'stripes' },
  frontosa: { a: 0xf2f4f7, b: 0xffffff, tail: 0x6f9fe0, L: .24, fat: .42, pat: 'frontosa' }
};
const fishGeoCache = {};
function fishGeo(kind) {
  if (fishGeoCache[kind]) return fishGeoCache[kind];
  const s = FISH[kind], L = s.L, hy = L * s.fat, hz = L * s.fat * .55;
  const geo = new T.SphereGeometry(1, 26, 16); geo.rotateZ(PI / 2); geo.scale(L * .5, hy, s.bottom ? hz * 2.2 : hz);
  const p = geo.attributes.position, cs = []; const a = col(s.a || 0), b = col(s.b || 0), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (L * .5); let y = p.getY(i), z = p.getZ(i);
    const k = u < 0 ? 1 + u * .6 : 1 - Math.pow(u, 6) * .2; y *= k; z *= k; p.setY(i, y + (u > .3 ? -(u - .3) * hy * .25 : 0)); p.setZ(i, z);
    const yn = y / hy;
    if (kind === 'neon') {
      if (yn > .02 && yn < .5 && u > -.75) c.setRGB(.15, .8, 1);
      else if (yn <= .02 && yn > -.75 && u < .25) c.setRGB(1, .18, .25);
      else c.setRGB(.82, .88, .94).multiplyScalar(yn > .5 ? .7 : 1);
    } else {
      c.copy(a).lerp(b, Math.max(0, Math.min(1, (.35 - yn) * .9)));
      if (kind === 'gold' && Math.sin(u * 14) > .85) c.lerp(b, .3);
      if (s.pat === 'tern' && u < .05) c.setRGB(.09, .1, .11).lerp(a, Math.max(0, (u + .1) * 4));
      if (s.pat === 'tern' && Math.abs(u - .25) < .05) c.setRGB(.12, .13, .14);
      if (s.pat === 'bars' && Math.sin(u * 15 + 1) > .55 && yn > -.6) c.multiplyScalar(.45);
      if (s.pat === 'frontosa' && Math.sin(u * 17 + .6) > .25 && u < .55) c.setRGB(.06, .07, .09);
      if (s.pat === 'stripes' && Math.abs(Math.sin(yn * 7.5)) > .82 && u < .6) c.setRGB(.13, .11, .09);
      if (s.pat === 'edge' && yn > .72) c.setRGB(.08, .08, .08);
      if (s.pat === 'spots' && Math.sin(u * 40) * Math.sin(yn * 25) > .6) c.setRGB(.9, .82, .6);
    }
    cs.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); geo.computeVertexNormals();
  const tl = L * (s.bigtail ? .7 : .42), th = L * (s.bigtail ? .38 : .26);
  const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-tl * .5, th * .9, -tl, th); sh.quadraticCurveTo(-tl * .75, 0, -tl, -th); sh.quadraticCurveTo(-tl * .5, -th * .9, 0, 0);
  const tg = new T.ShapeGeometry(sh, 8);
  const df = new T.Shape(); df.moveTo(L * .15, 0); df.quadraticCurveTo(0, L * .16, -L * .14, L * .1); df.lineTo(-L * .18, 0); df.lineTo(L * .15, 0);
  const dg = new T.ShapeGeometry(df, 6);
  return (fishGeoCache[kind] = { body: geo, tail: tg, dorsal: dg });
}
const eyeGeo = new T.SphereGeometry(1, 10, 8), eyeMat = std({ color: 0x0b1420, roughness: .15, metalness: .3 });
function fish(kind) {
  const s = FISH[kind], L = s.L, G = fishGeo(kind), g = new T.Group(); g.rotation.order = 'YZX';
  const body = new T.Mesh(G.body, std({ vertexColors: true, roughness: .3, metalness: .12 }));
  body.castShadow = true; g.add(body);
  const finMat = new T.MeshStandardMaterial({ color: kind === 'neon' ? 0xdfe8ee : s.pat === 'tern' ? 0x1b1d20 : s.tail, transparent: true, opacity: kind === 'neon' ? .5 : .82, side: T.DoubleSide, roughness: .45, depthWrite: false });
  const tp = new T.Group(); tp.position.x = -L * .46; g.add(tp);
  const tail = new T.Mesh(G.tail, finMat); tp.add(tail);
  const dor = new T.Mesh(G.dorsal, finMat); dor.position.y = L * s.fat * .85; g.add(dor);
  for (const sz of [1, -1]) {
    const e = new T.Mesh(eyeGeo, eyeMat); e.scale.setScalar(L * .05); e.position.set(L * .32, L * s.fat * .25, sz * L * s.fat * .42); g.add(e);
  }
  g.userData = { tail: tp, L };
  return g;
}
function school(tk, kinds, seed, floor = .1) {
  /* free swimming: every fish wanders to its own targets across the whole tank, neons follow a leader as a school */
  const r = rng(seed), list = [], g = new T.Group();
  const B = { x0: -tk.W / 2 + .1, x1: tk.W / 2 - .1, y0: floor + .07, y1: tk.wH - .07, z0: -tk.D / 2 + .08, z1: tk.D / 2 - .08 };
  const rand = v => v.set(B.x0 + r() * (B.x1 - B.x0), B.y0 + r() * (B.y1 - B.y0), B.z0 + r() * (B.z1 - B.z0));
  const leaders = {};
  kinds.forEach((k, i) => {
    const f = fish(k); g.add(f);
    const F = { f, k, pos: rand(new T.Vector3()), vel: new T.Vector3((r() - .5), 0, (r() - .5)).normalize().multiplyScalar(.05), tgt: rand(new T.Vector3()),
      base: FISH[k].school ? .16 : k === 'guppy' ? .13 : FISH[k].bottom ? .05 : .1 + r() * .04, sp: 0, burst: 0, tmr: 2 + r() * 5, yaw: 0, roll: 0, ph: r() * TAU,
      off: new T.Vector3((r() - .5) * .18, (r() - .5) * .08, (r() - .5) * .14) };
    F.sp = F.base; F.yaw = Math.atan2(-F.vel.z, F.vel.x);
    if (FISH[k].school) { if (!leaders[k]) leaders[k] = F; else F.lead = leaders[k]; }
    if (FISH[k].bottom) F.bottom = 1;
    f.position.copy(F.pos); list.push(F);
  });
  const des = new T.Vector3(), tmp = new T.Vector3();
  const upd = (dt) => {
    if (!dt) return;
    for (const F of list) {
      F.tmr -= dt;
      if (F.lead) des.copy(F.lead.pos).add(F.off);
      else { if (F.tmr < 0 || F.pos.distanceTo(F.tgt) < .08) { rand(F.tgt); F.tmr = 3 + r() * 6; if (r() < .35) F.burst = 1; } des.copy(F.tgt); }
      des.sub(F.pos); const dist = des.length();
      const want = F.base * (1 + F.burst * 1.2) * (F.lead ? Math.min(1.6, .6 + dist * 4) : 1);
      F.burst = Math.max(0, F.burst - dt * .7);
      des.normalize().multiplyScalar(want);
      /* keep away from glass, floor and surface */
      const m = .09;
      if (F.pos.x < B.x0 + m) des.x += (B.x0 + m - F.pos.x) * 3; if (F.pos.x > B.x1 - m) des.x -= (F.pos.x - B.x1 + m) * 3;
      if (F.pos.y < B.y0 + m) des.y += (B.y0 + m - F.pos.y) * 3; if (F.pos.y > B.y1 - m) des.y -= (F.pos.y - B.y1 + m) * 3;
      if (F.pos.z < B.z0 + m) des.z += (B.z0 + m - F.pos.z) * 3; if (F.pos.z > B.z1 - m) des.z -= (F.pos.z - B.z1 + m) * 3;
      /* personal space */
      for (const O of list) { if (O === F) continue; tmp.subVectors(F.pos, O.pos); const d2 = tmp.lengthSq(); if (d2 < .0036 && d2 > 1e-6) des.addScaledVector(tmp, .02 / d2 * .01); }
      des.y *= .55;
      F.vel.lerp(des, 1 - Math.exp(-dt * 1.6));
      F.pos.addScaledVector(F.vel, dt);
      F.pos.set(Math.max(B.x0, Math.min(B.x1, F.pos.x)), Math.max(B.y0, Math.min(F.bottom ? B.y0 + .03 : B.y1, F.pos.y)), Math.max(B.z0, Math.min(B.z1, F.pos.z)));
      const sp = F.vel.length();
      if (sp > .004) {
        const ty = Math.atan2(-F.vel.z, F.vel.x); let dy = ty - F.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        const turn = dy * Math.min(1, dt * 5); F.yaw += turn;
        F.roll += ((-turn / Math.max(dt, .001)) * .12 - F.roll) * Math.min(1, dt * 4);
      }
      F.ph += dt * (6 + sp * 70);
      const f = F.f; f.position.copy(F.pos);
      f.rotation.y = F.yaw + Math.sin(F.ph * .5) * .07;
      f.rotation.z = Math.max(-.45, Math.min(.45, Math.atan2(F.vel.y, Math.hypot(F.vel.x, F.vel.z)) * .8));
      f.rotation.x = Math.max(-.5, Math.min(.5, F.roll));
      f.userData.tail.rotation.y = Math.sin(F.ph) * (.35 + Math.min(.35, sp * 2));
    }
  };
  return { g, upd };
}
function bubbles(x, z, top, n = 18, seed = 3) {
  const r = rng(seed);
  const im = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: .55, clearcoat: 1, depthWrite: false, envMapIntensity: 2 }), n);
  const st = Array.from({ length: n }, () => ({ y: r() * top, s: .004 + r() * .008, v: .12 + r() * .14, ph: r() * TAU }));
  const d = new T.Object3D(); im.renderOrder = 6;
  const upd = (dt, t) => {
    st.forEach((b, i) => {
      b.y += b.v * dt; if (b.y > top) b.y = .05;
      d.position.set(x + Math.sin(t * 3 + b.ph) * .01, b.y, z + Math.cos(t * 2.4 + b.ph) * .008); d.scale.setScalar(b.s * (1 + b.y * .4)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return { g: im, upd };
}

/* ---------- plants and decor ---------- */
function blade(h, w, bend, c1, c2, r) {
  const seg = 12, pos = [], cols = [], idx = [], ca = col(c1), cb = col(c2), c = new T.Color();
  const tw = (r() - .5) * 1.2;
  for (let i = 0; i <= seg; i++) {
    const v = i / seg, y = v * h, x = Math.sin(v * 1.7) * bend * v, z = Math.sin(v * 3 + tw) * .015;
    const ww = w * (1 - v * .8) * (v < .06 ? .5 + v * 8 : 1);
    const ox = Math.cos(tw) * ww / 2, oz = Math.sin(tw) * ww / 2;
    pos.push(x - ox, y, z - oz, x + ox, y, z + oz);
    c.copy(ca).lerp(cb, v); cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new T.Mesh(geo, std({ vertexColors: true, side: T.DoubleSide, roughness: .6 }));
  m.castShadow = true; return m;
}
function plant(h, n, seed, hue = 0) {
  const r = rng(seed), g = new T.Group(), sway = [];
  const pals = [[0x1f6b3a, 0x5fcf6a], [0x245f2e, 0x8fdc5a], [0x1d5e48, 0x47c49a]];
  const [c1, c2] = pals[hue % 3];
  for (let i = 0; i < n; i++) {
    const b = blade(h * (.55 + r() * .5), .018 + r() * .016, (r() - .5) * .16, c1, c2, r);
    const p = new T.Group(); p.position.set((r() - .5) * .07, 0, (r() - .5) * .06); p.rotation.y = r() * TAU; p.add(b); g.add(p);
    sway.push([p, r() * TAU, .5 + r() * .5]);
  }
  g.userData.upd = (dt, t) => { for (const [p, ph, k] of sway) { p.rotation.z = Math.sin(t * 1.1 + ph) * .07 * k; p.rotation.x = Math.cos(t * .8 + ph) * .05 * k; } };
  return g;
}
function rock(s, seed, c = 0x8d99a3) {
  const r = rng(seed), geo = new T.DodecahedronGeometry(1, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = .82 + r() * .3; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, std({ color: col(c).multiplyScalar(.9 + r() * .2), roughness: .85, flatShading: true }));
  m.scale.set(s * (1 + r() * .4), s * (.55 + r() * .3), s * (.8 + r() * .4)); m.rotation.y = r() * TAU; m.position.y = s * .25;
  return shadowy(m);
}
function stones(seed) { const g = new T.Group(), r = rng(seed); [[.075, 0, 0], [.05, .1, .04], [.04, -.08, .05], [.03, .05, -.07]].forEach(([s, x, z], i) => { const k = rock(s, seed + i * 7, [0x8d99a3, 0xa7b2ba, 0x7f8c96][i % 3]); k.position.x = x; k.position.z = z; g.add(k); }); return g; }
function pineapple() {
  const g = new T.Group();
  const geo = new T.SphereGeometry(.14, 36, 26); geo.scale(1, 1.3, 1);
  const p = geo.attributes.position, cs = [], a = col(0xf6b43c), b = col(0xb8650c), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(z, x);
    const v = Math.sin(an * 9 + y * 38) * Math.sin(an * 9 - y * 38);
    c.copy(a).lerp(b, v > .55 ? .75 : (y / .18 + 1) * .08); cs.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
  const body = new T.Mesh(geo, std({ vertexColors: true, roughness: .6 })); body.position.y = .17; g.add(body);
  const lm = std({ color: 0x2f9a5c, roughness: .5, flatShading: true });
  for (let i = 0; i < 10; i++) { const l = new T.Mesh(new T.ConeGeometry(.022, .17 - (i % 3) * .03, 5), lm); const an = i / 10 * TAU; l.position.set(Math.cos(an) * .03, .4, Math.sin(an) * .03); l.rotation.set(Math.sin(an) * .55, 0, -Math.cos(an) * .55); g.add(l); }
  const door = new T.Mesh(new T.CylinderGeometry(.05, .05, .03, 28), std({ color: 0x5a3a1a, roughness: .8 })); door.rotation.x = PI / 2; door.scale.set(1, 1, 1.35); door.position.set(0, .07, .125); g.add(door);
  const win = new T.Mesh(new T.TorusGeometry(.032, .011, 10, 28), std({ color: 0x2f7fd0, roughness: .4, metalness: .3 })); win.position.set(.045, .25, .12); win.rotation.y = .35; g.add(win);
  const wg = new T.Mesh(new T.CircleGeometry(.03, 24), std({ color: 0x0f3150, roughness: .2 })); wg.position.set(.044, .25, .118); wg.rotation.y = .35; g.add(wg);
  return shadowy(g);
}
function panda() {
  const g = new T.Group(), wm = std({ color: 0xf7f5ef, roughness: .55 }), bm = std({ color: 0x1b1b1e, roughness: .5 });
  const S = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(new T.SphereGeometry(r, 24, 18), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const log = new T.Mesh(new T.CylinderGeometry(.04, .04, .34, 20), std({ color: 0x86c96f, roughness: .6 })); log.rotation.z = PI / 2; log.position.y = .04; g.add(log);
  for (const x of [-.1, .02, .13]) { const ring = new T.Mesh(new T.TorusGeometry(.041, .006, 8, 24), std({ color: 0x5ea24a, roughness: .6 })); ring.rotation.y = PI / 2; ring.position.set(x, .04, 0); g.add(ring); }
  S(.085, wm, 0, .14, 0, 1.25, .85, 1); S(.072, wm, .11, .21, 0);
  S(.024, bm, .1, .28, .05); S(.024, bm, .1, .28, -.05);
  S(.02, bm, .17, .225, .03, .7, 1.3, 1); S(.02, bm, .17, .225, -.03, .7, 1.3, 1);
  S(.012, bm, .182, .2, 0);
  S(.036, bm, .05, .1, .075, 1.5, .8, .9); S(.036, bm, .05, .1, -.075, 1.5, .8, .9);
  S(.034, bm, -.08, .09, .065, 1.3, .8, .9); S(.034, bm, -.08, .09, -.065, 1.3, .8, .9);
  g.rotation.y = -PI / 3;
  return shadowy(g);
}
function coral(color, seed, s = 1) {
  const r = rng(seed), g = new T.Group(), mat = std({ color, roughness: .55 });
  const br = (len, rad, depth, parent) => {
    const geo = new T.CylinderGeometry(rad * .72, rad, len, 8); geo.translate(0, len / 2, 0);
    const m = new T.Mesh(geo, mat); m.castShadow = true; parent.add(m);
    if (!depth) { const tip = new T.Mesh(new T.SphereGeometry(rad * .8, 8, 6), mat); tip.position.y = len; m.add(tip); return; }
    const n = 2 + (r() > .45 ? 1 : 0);
    for (let i = 0; i < n; i++) { const c = new T.Group(); c.position.y = len * (.65 + r() * .3); c.rotation.z = (r() - .5) * 1.4; c.rotation.x = (r() - .5) * 1.1; m.add(c); br(len * (.62 + r() * .2), rad * .72, depth - 1, c); }
  };
  br(.12 * s, .02 * s, 3, g); return g;
}
function corals() { const g = new T.Group(); g.add(coral(0xff5fa2, 4, 1.05)); const o = coral(0xff9a3c, 9, .75); o.position.set(.1, 0, .05); g.add(o); const w = coral(0xf3efe6, 15, .6); w.position.set(-.08, 0, .06); g.add(w); return g; }
function bonsai() {
  const g = new T.Group();
  const base = rock(.1, 41, 0x7f8c96); base.scale.y *= .55; g.add(base);
  const curve = new T.CatmullRomCurve3([new T.Vector3(0, .03, 0), new T.Vector3(.03, .12, .01), new T.Vector3(-.03, .22, 0), new T.Vector3(.02, .3, -.01), new T.Vector3(.08, .34, 0)]);
  g.add(new T.Mesh(new T.TubeGeometry(curve, 30, .018, 8), std({ color: 0x6b4a2a, roughness: .9 })));
  const arm = new T.CatmullRomCurve3([new T.Vector3(-.03, .22, 0), new T.Vector3(-.1, .26, .02), new T.Vector3(-.14, .25, .03)]);
  g.add(new T.Mesh(new T.TubeGeometry(arm, 16, .01, 6), std({ color: 0x6b4a2a, roughness: .9 })));
  const r = rng(77), lm = [std({ color: 0x3c9a4a, roughness: .7, flatShading: true }), std({ color: 0x55b35e, roughness: .7, flatShading: true })];
  [[.08, .36, 0], [-.14, .27, .03], [.0, .33, -.02]].forEach(([x, y, z]) => { for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.IcosahedronGeometry(.035 + r() * .02, 1), lm[i % 2]); b.position.set(x + (r() - .5) * .09, y + (r() - .3) * .04, z + (r() - .5) * .07); b.scale.y = .65; g.add(b); } });
  return shadowy(g);
}
function ship() {
  const g = new T.Group();
  const sh = new T.Shape(); sh.moveTo(-.2, .09); sh.lineTo(.2, .09); sh.quadraticCurveTo(.25, .09, .27, .14); sh.lineTo(.22, .02); sh.quadraticCurveTo(.15, -.02, -.15, -.01); sh.quadraticCurveTo(-.21, 0, -.22, .12); sh.lineTo(-.2, .09);
  const hull = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 10 }), std({ color: 0x7a5530, roughness: .85 }));
  hull.position.z = -.05; g.add(hull);
  const wood = std({ color: 0x4e331a, roughness: .9 });
  [[0, .32], [.12, .22]].forEach(([x, h]) => { const m = new T.Mesh(new T.CylinderGeometry(.006, .008, h, 8), wood); m.position.set(x, .09 + h / 2, 0); g.add(m); });
  const sail = (w, h, x, y) => { const geo = new T.PlaneGeometry(w, h, 6, 4); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) / w * PI) * .018 + (Math.sin(i * 7) > .9 ? -.006 : 0)); geo.computeVertexNormals(); const m = new T.Mesh(geo, std({ color: 0xe8dcc0, roughness: .9, side: T.DoubleSide })); m.position.set(x, y, .01); m.rotation.y = PI / 2 - .3; g.add(m); };
  sail(.13, .12, .005, .27); sail(.09, .08, .125, .21);
  for (let i = 0; i < 4; i++) { const h = new T.Mesh(new T.CircleGeometry(.009, 12), std({ color: 0x1c140c })); h.position.set(-.12 + i * .08, .05, .063); g.add(h); }
  g.rotation.set(-.08, -.4, .2); g.position.y = -.02;
  return shadowy(g);
}
function grot() {
  const g = new T.Group(), r = rng(55);
  const geo = new T.SphereGeometry(.17, 30, 16, 0, TAU, 0, PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = .88 + r() * .2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const dome = new T.Mesh(geo, std({ color: 0x9c8f80, roughness: .95, flatShading: true })); dome.scale.set(1.35, 1, .9); g.add(dome);
  const hole = new T.Mesh(new T.CircleGeometry(.07, 28), std({ color: 0x1e1a17, roughness: 1 })); hole.scale.y = 1.1; hole.position.set(.02, .06, .142); hole.rotation.x = -.25; g.add(hole);
  const k = rock(.05, 61, 0xa9a090); k.position.set(.22, 0, .05); g.add(k);
  return shadowy(g);
}
function driftwood() {
  const g = new T.Group(), m = std({ color: 0x6e4f33, roughness: .9 });
  const c1 = new T.CatmullRomCurve3([new T.Vector3(-.4, .02, 0), new T.Vector3(-.1, .08, .02), new T.Vector3(.15, .18, -.03), new T.Vector3(.35, .34, 0)]);
  g.add(new T.Mesh(new T.TubeGeometry(c1, 40, .028, 8), m));
  const c2 = new T.CatmullRomCurve3([new T.Vector3(.05, .12, 0), new T.Vector3(.0, .3, .03), new T.Vector3(-.06, .45, 0)]);
  g.add(new T.Mesh(new T.TubeGeometry(c2, 24, .016, 6), m));
  return shadowy(g);
}
function filterBox(tk, x, z, h) { const g = new T.Group(); const m = new T.Mesh(new T.BoxGeometry(.06, h, .05), std({ color: 0x1f2a3a, roughness: .4 })); m.position.y = h / 2 + .05; g.add(m); const grill = new T.Mesh(new T.BoxGeometry(.062, h * .5, .052), std({ color: 0x324257, roughness: .5, wireframe: false })); grill.position.y = .05 + h * .3; g.add(grill); g.position.set(x, 0, z); return shadowy(g); }
function lampLid(tk, on) {
  const g = new T.Group(), { W, D, H } = tk;
  const lid = new T.Mesh(new T.BoxGeometry(W + .05, .03, D * .55), std({ color: 0x172238, roughness: .35, metalness: .4 })); lid.position.set(0, H + .045, -D * .1); g.add(lid);
  const strip = new T.Mesh(new T.BoxGeometry(W * .9, .006, D * .3), std({ color: 0xffffff, emissive: 0xfff2d2, emissiveIntensity: on ? 2.4 : 0, roughness: .3 })); strip.position.set(0, H + .028, -D * .1); g.add(strip);
  return g;
}
function back(tk, kind) {
  const { W, H, D } = tk;
  const m = new T.Mesh(new T.PlaneGeometry(W - .01, H - .01), new T.MeshStandardMaterial({ map: BACKS[kind], roughness: 1, emissive: 0xffffff, emissiveMap: BACKS[kind], emissiveIntensity: .25 }));
  m.position.set(0, H / 2, -D / 2 + .004); return m;
}
function rays(tk) {
  const g = new T.Group(), r = rng(8), list = [];
  for (let i = 0; i < 5; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(.18 + r() * .16, tk.wH), new T.MeshBasicMaterial({ map: ray, transparent: true, opacity: .1 + r() * .08, blending: T.AdditiveBlending, depthWrite: false, color: 0xe8f9ff }));
    m.position.set((r() - .5) * tk.W * .85, tk.wH / 2, (r() - .5) * tk.D * .5); m.rotation.z = -.22; m.renderOrder = 7; g.add(m); list.push([m, r() * TAU]);
  }
  return { g, upd: (dt, t) => { for (const [m, ph] of list) m.material.opacity = .08 + (Math.sin(t * .6 + ph) * .5 + .5) * .1; } };
}
function lights(scene, tk, on) {
  const g = new T.Group();
  const hemi = new T.HemisphereLight(0xe8f6ff, 0x8a7458, on ? .75 : .38); g.add(hemi);
  const spot = new T.SpotLight(0xfff4e0, on ? 1.5 : .12, 0, .85, .85, 1);
  spot.position.set(tk.W * .1, tk.H + 1.4, .3); spot.target.position.set(0, 0, 0); g.add(spot, spot.target);
  spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -.0015; spot.shadow.radius = 4;
  const fill = new T.DirectionalLight(0xcfeaff, on ? .35 : .15); fill.position.set(-2, 1.2, 3); g.add(fill);
  return g;
}

/* ---------- aquarium builders ---------- */
const DIMS = { 12: [1.0, .6, .5], 19: [1.2, .68, .55], 36: [1.6, .82, .66], big: [2.25, 1.0, .8] };
const FISH_SET = {
  12: ['gold', 'red', 'yellow', 'neon', 'neon'],
  19: ['gold', 'red', 'yellow', 'guppy', 'neon', 'neon', 'neon', 'neon'],
  36: ['gold', 'gold', 'red', 'yellow', 'guppy', 'guppy', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'red', 'yellow'],
  big: ['gold', 'gold', 'gold', 'red', 'red', 'yellow', 'yellow', 'guppy', 'guppy', 'guppy', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon']
};
const SLOT = { pine: [-.27, -.12], panda: [.14, .22], coral: [.34, -.05], bonsai: [-.02, -.22], ship: [.05, -.15], stones: [.26, .2], plants: [-.42, -.2], grot: [-.33, .15] };
const DECOR = { pine: pineapple, panda, coral: corals, bonsai, ship, stones: () => stones(3), grot, plants: null };

function aquarium(S, st, hero) {
  const [W, H, D] = hero ? [3.3, 1.1, 1.0] : DIMS[st.vol] || DIMS[36];
  const k = hero ? 1.25 : H / .82;
  const root = new T.Group(); const upd = [];
  const tk = tank(W, H, D); root.add(tk.g); upd.push(...tk.upd);
  const on = st.lt !== 'off';
  const gr = ground(tk, st.gr, 7); root.add(gr.g);
  gr.mat.emissiveIntensity = on ? .3 : 0;
  upd.push((dt, t) => { caustic.offset.set(t * .015, t * .011); });
  if (st.bg !== 'none') root.add(back(tk, st.bg));
  const place = (o, fx, fz, s = 1) => { const x = fx * W, z = fz * D; o.position.set(x, gr.hgt(x, z) - .01, z); o.scale.multiplyScalar(s * k); root.add(o); return o; };
  const addPlant = (fx, fz, h, n, seed, hue) => { const p = place(plant(h, n, seed, hue), fx, fz); upd.push(p.userData.upd); };
  const decs = st.dec || [];
  decs.forEach(d => {
    if (d === 'plants') { addPlant(-.42, -.25, H * .7 / k, 9, 11, 0); addPlant(.42, -.22, H * .6 / k, 8, 12, 1); addPlant(-.15, -.3, H * .45 / k, 6, 13, 2); addPlant(.2, -.32, H * .5 / k, 6, 14, 0); return; }
    const f = DECOR[d]; if (!f) return; const [fx, fz] = SLOT[d]; place(f(), fx, fz, hero ? 1 : 1);
  });
  if (hero) { place(driftwood(), .02, -.05, 1); addPlant(-.47, .05, .55, 7, 21, 1); addPlant(.47, .1, .5, 7, 22, 2); }
  const fx = filterBox(tk, W / 2 - .07, -D / 2 + .06, tk.wH * .55); root.add(fx);
  const bb = bubbles(W / 2 - .07, -D / 2 + .1, tk.wH - .01, 16, 5); root.add(bb.g); upd.push(bb.upd);
  root.add(lampLid(tk, on));
  if (on) { const rr = rays(tk); root.add(rr.g); upd.push(rr.upd); }
  const kinds = hero ? FISH_SET.big.concat(['neon', 'neon', 'gold']) : (st.kinds && st.kinds.length ? st.kinds.filter(x => FISH[x]) : FISH_SET[st.vol] || FISH_SET[36]);
  const sc = school(tk, kinds, 3 + kinds.length, .12); root.add(sc.g); upd.push(sc.upd);
  if (tk.waterMat) { tk.waterMat.color.set(on ? 0x6cc6ec : 0x2f6a8e).convertSRGBToLinear(); tk.waterMat.userData.lin = 1; }
  root.add(lights(S.scene, tk, on));
  linearize(root);
  return { root, upd, W, H, D, fishG: sc.g };
}

/* ---------- hero ---------- */
const lazy = (el, fn) => { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '300px' }); io.observe(el); };
const heroHost = document.getElementById('heroStage');
if (heroHost) {
  try {
    const S = stage(heroHost, { fov: 28, sway: .05, drag: 0, shadows: true });
    S.elev = .04; S.cover = true;
    const mq = matchMedia('(max-width: 900px)');
    S.ref = () => mq.matches ? [975, 1938] : [1920, 1009];
    mq.addEventListener && mq.addEventListener('change', S.resize); S.resize();
    const A = aquarium(S, { gr: 'white', bg: 'plants', dec: ['plants', 'stones', 'grot', 'coral', 'bonsai', 'pine'], lt: 'on' }, true);
    S.scene.add(A.root); S.upd.push(...A.upd);
    if (/[?&]still\b/.test(location.search)) A.fishG.visible = false; /* only used to render the loading picture */
    S.fit(A.W * .86, A.H * .78, A.D * .2, A.H * .5);
    S.onReady = () => heroHost.classList.add('is3d'); S.kick();
    heroHost.querySelectorAll('.bub').forEach(b => b.remove());
  } catch (e) { console.warn('3D hero off', e); }
}

/* ---------- studio aquarium ---------- */
const bHost = document.getElementById('aqStage');
if (bHost) lazy(bHost, () => {
  try {
    const S = stage(bHost, { fov: 30, drag: .9, sway: .25 }); S.elev = .2;
    let cur = null;
    const build = st => {
      if (cur) { S.scene.remove(cur.root); disposeTree(cur.root); S.upd.length = 0; }
      cur = aquarium(S, st, false); S.scene.add(cur.root); S.upd.push(...cur.upd);
      const big = DIMS.big;
      S.fit(Math.max(cur.W * 1.15, big[0] * .78), Math.max(cur.H * 1.4, big[1] * 1.0), cur.D, cur.H * .48);
      S.kick();
    };
    build((window.AQUA && window.AQUA.BS) || { vol: '36', gr: 'white', bg: 'plants', dec: ['pine', 'coral', 'plants'], lt: 'on' });
    let tm = 0; window.addEventListener('aqua:b', e => { clearTimeout(tm); tm = setTimeout(() => build(e.detail), 60); });
    S.onReady = () => { bHost.classList.remove('loading'); bHost.classList.add('is3d'); }; S.kick();
  } catch (e) { console.warn('3D studio off', e); }
});

/* ---------- turtle terrarium ---------- */
function turtle() {
  const g = new T.Group(); g.rotation.order = 'YZX';
  const sg = new T.SphereGeometry(.11, 40, 18, 0, TAU, 0, PI / 2); sg.scale(1.25, .62, 1);
  const p = sg.attributes.position, cs = [], a = col(0x4f7d38), b = col(0x2c4a1f), e = col(0xc2ae52), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = (Math.atan2(z, x) / TAU + 1) % 1, el = y / (.11 * .62);
    const line = Math.abs((an * 10) % 1 - .5) > .46 && el > .3 || Math.abs(el - .45) < .035 || Math.abs(el - .8) < .03;
    c.copy(a).lerp(col(0x6b9a49), Math.sin(an * 60) * .15 + .15);
    if (el < .14) c.copy(e); else if (line) c.copy(b);
    cs.push(c.r, c.g, c.b);
  }
  sg.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
  const shell = new T.Mesh(sg, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .35, clearcoat: .7, clearcoatRoughness: .25 })); shell.position.y = .03; g.add(shell);
  const pl = new T.Mesh(new T.CylinderGeometry(.115, .11, .03, 32), std({ color: 0xd6c56a, roughness: .6 })); pl.scale.set(1.2, 1, .94); pl.position.y = .018; g.add(pl);
  const skin = std({ color: 0x6f9b4a, roughness: .55 });
  const head = new T.Group(); head.position.set(.15, .045, 0); g.add(head);
  const hm = new T.Mesh(new T.SphereGeometry(.038, 24, 18), skin); hm.scale.set(1.3, .95, 1); head.add(hm);
  const neck = new T.Mesh(new T.CylinderGeometry(.026, .03, .06, 12), skin); neck.rotation.z = PI / 2; neck.position.x = -.035; head.add(neck);
  for (const s of [1, -1]) {
    const ey = new T.Mesh(new T.SphereGeometry(.008, 12, 10), eyeMat); ey.position.set(.03, .015, s * .026); head.add(ey);
    const red = new T.Mesh(new T.SphereGeometry(.014, 12, 10), std({ color: 0xd9472b, roughness: .5 })); red.scale.set(1.6, .7, .4); red.position.set(-.006, .008, s * .035); head.add(red);
  }
  const legs = [];
  [[.08, 1], [.08, -1], [-.08, 1], [-.08, -1]].forEach(([x, s], i) => {
    const pv = new T.Group(); pv.position.set(x, .015, s * .095); g.add(pv);
    const l = new T.Mesh(new T.SphereGeometry(.03, 16, 12), skin); l.scale.set(1.7, .55, 1); l.position.set(x > 0 ? .02 : -.015, 0, s * .02); pv.add(l);
    legs.push([pv, i * 1.7, s]);
  });
  const tail = new T.Mesh(new T.ConeGeometry(.014, .05, 10), skin); tail.rotation.z = PI / 2; tail.position.set(-.15, .02, 0); g.add(tail);
  g.userData = { head, legs };
  return shadowy(g);
}
const tHost = document.getElementById('trStage');
if (tHost) lazy(tHost, () => {
  try {
    const S = stage(tHost, { fov: 30, drag: .9, sway: .2 }); S.elev = .2;
    const W = 1.8, H = .85, D = .8, wH = .3;
    const tk = tank(W, H, D, { water: wH }); S.scene.add(tk.g); S.upd.push(...tk.upd);
    tk.waterMat.color.set(0x3fa9d8); tk.waterMat.opacity = .3;
    S.scene.add(back(tk, 'rock'));
    const hemi = new T.HemisphereLight(0xf2f8ff, 0x8a7458, .62); S.scene.add(hemi);
    const key = new T.DirectionalLight(0xffffff, .55); key.position.set(-1.2, 2.2, 1.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1, bottom: -1 }); key.shadow.bias = -.002; S.scene.add(key);
    const bottom = new T.Mesh(new T.BoxGeometry(W - .012, .01, D - .012), std({ color: 0xcfd9e0, roughness: .3, metalness: .1 })); bottom.position.y = .005; bottom.receiveShadow = true; S.scene.add(bottom);
    // island: stacked flat rocks with a ramp
    const IX = .5, IZ = -.02;
    const island = new T.Group();
    { const geo = new T.SphereGeometry(1, 40, 16, 0, TAU, 0, PI / 2), p = geo.attributes.position, r = rng(70);
      for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 5 + p.getZ(i) * 3) * .06 + (r() - .5) * .03; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
      geo.computeVertexNormals();
      const mound = new T.Mesh(geo, std({ color: 0x8a735c, roughness: .92 })); mound.scale.set(.3, .36, .28); island.add(mound);
      const k2 = rock(.09, 74, 0x7d6650); k2.position.set(.2, .02, .14); island.add(k2); }
    const top = new T.Mesh(new T.CylinderGeometry(.21, .23, .04, 24), std({ color: 0x8c7358, roughness: .9, flatShading: true })); top.position.y = .345; island.add(top);
    const ramp = new T.Mesh(new T.BoxGeometry(.36, .02, .14), std({ color: 0x8a6a4a, roughness: .95 })); ramp.position.set(-.27, .2, .05); ramp.rotation.z = .5; island.add(ramp);
    island.position.set(IX, 0, IZ); S.scene.add(shadowy(island));
    const ISL_TOP = .37;
    // switchable parts
    const parts = {};
    const lampHeat = new T.Group();
    { const pole = new T.Mesh(new T.CylinderGeometry(.008, .008, .2, 8), std({ color: 0x1b2942, metalness: .6, roughness: .3 })); pole.position.set(IX, H + .12, IZ); lampHeat.add(pole);
      const dome = new T.Mesh(new T.CylinderGeometry(.025, .12, .1, 28, 1, true), std({ color: 0x1b2942, metalness: .6, roughness: .3, side: T.DoubleSide })); dome.position.set(IX, H + .02, IZ); lampHeat.add(dome);
      const bulb = new T.Mesh(new T.SphereGeometry(.04, 20, 16), std({ color: 0xfff1c8, emissive: 0xffb54d, emissiveIntensity: 2.6 })); bulb.position.set(IX, H - .02, IZ); lampHeat.add(bulb);
      const gl = new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0xffb04a, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })); gl.scale.set(.3, .3, 1); gl.position.copy(bulb.position); lampHeat.add(gl);
      const pt = new T.PointLight(0xffa64d, 1.8, 1.4, 1.6); pt.position.set(IX, H - .06, IZ); lampHeat.add(pt);
      const warm = new T.Mesh(new T.CircleGeometry(.24, 32), new T.MeshBasicMaterial({ map: glow, color: 0xffa64d, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false })); warm.rotation.x = -PI / 2; warm.position.set(IX, ISL_TOP + .003, IZ); lampHeat.add(warm); }
    parts.heat = lampHeat;
    const uv = new T.Group();
    { const hs = new T.Mesh(new T.BoxGeometry(W * .55, .03, .06), std({ color: 0x1b2942, metalness: .5, roughness: .35 })); hs.position.set(-.15, H + .045, -D * .22); uv.add(hs);
      const tube = new T.Mesh(new T.CylinderGeometry(.012, .012, W * .5, 16), std({ color: 0xf2e8ff, emissive: 0xb88cff, emissiveIntensity: 2.4 })); tube.rotation.z = PI / 2; tube.position.set(-.15, H + .02, -D * .22); uv.add(tube);
      const pl2 = new T.PointLight(0xb48cff, .7, 1.6, 2); pl2.position.set(-.15, H - .05, -D * .2); uv.add(pl2); }
    parts.uv = uv;
    const fl = filterBox(tk, -W / 2 + .08, -D / 2 + .07, wH * .55); const fb = bubbles(-W / 2 + .08, -D / 2 + .11, wH - .01, 12, 9);
    const fg = new T.Group(); fg.add(fl, fb.g); parts.filter = fg;
    const gp = new T.Group();
    { const r = rng(19), n = 420, im = new T.InstancedMesh(new T.DodecahedronGeometry(1, 1), std({ roughness: .7 }), n), d = new T.Object3D(), c = new T.Color();
      for (let i = 0; i < n; i++) { const x = (r() - .5) * (W - .05), z = (r() - .5) * (D - .05); if (Math.hypot((x - IX) / .3, (z - IZ) / .3) < 1) { i--; continue; } const s = .014 + r() * .014; d.position.set(x, .012 + s * .25, z); d.rotation.set(r() * 3, r() * 3, r() * 3); d.scale.set(s, s * .55, s * .85); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set([0xb7bfc6, 0x8d99a3, 0xd6d0c4, 0x9c8f80][i % 4]).multiplyScalar(.9 + r() * .2)); }
      im.receiveShadow = true; gp.add(im); }
    parts.ground = gp;
    const hide = new T.Group();
    { const geo = new T.CylinderGeometry(.09, .09, .26, 24, 1, true, 0, PI); geo.rotateX(PI / 2); geo.rotateY(PI / 2);
      const p = geo.attributes.position, cs = [], c = new T.Color(), r = rng(4);
      for (let i = 0; i < p.count; i++) { c.set(0x6b4a2a).lerp(col(0x9a7348), r() * .5); cs.push(c.r, c.g, c.b); }
      geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
      const log = new T.Mesh(geo, std({ vertexColors: true, roughness: .95, side: T.DoubleSide })); log.position.set(-.45, .012, -.2); log.rotation.y = .3; hide.add(shadowy(log)); }
    parts.hide = hide;
    const th = new T.Group();
    { const tube = new T.Mesh(new T.CylinderGeometry(.009, .009, .17, 12), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: .05, clearcoat: 1 })); tube.position.set(-.62, .17, D / 2 - .02); th.add(tube);
      const red = new T.Mesh(new T.CylinderGeometry(.004, .004, .11, 8), std({ color: 0xff3b2f, emissive: 0x801010 })); red.position.set(-.62, .14, D / 2 - .02); th.add(red);
      const bl = new T.Mesh(new T.SphereGeometry(.013, 12, 10), std({ color: 0xff3b2f })); bl.position.set(-.62, .08, D / 2 - .02); th.add(bl); }
    parts.temp = th;
    Object.values(parts).forEach(p => { p.visible = false; S.scene.add(p); });
    S.upd.push((dt, t) => { if (parts.filter.visible) fb.upd(dt, t); });
    const tu = turtle(); tu.scale.setScalar(1.4); S.scene.add(tu);
    const TS = { heat: 1, uv: 0, island: 1, filter: 0, ground: 1, hide: 0, temp: 0 };
    const apply = st => { Object.assign(TS, st); for (const k in parts) parts[k].visible = !!TS[k]; island.visible = !!TS.island; hemi.intensity = .55 + (TS.uv ? .08 : 0); S.kick(); };
    apply((window.AQUA && window.AQUA.TS) || {});
    window.addEventListener('aqua:t', e => apply(e.detail));
    /* turtle: swims around the water, now and then climbs onto the island to bask under the heat lamp */
    const cur = new T.Vector3(-.2, .14, .05), vel = new T.Vector3(.05, 0, 0), tgt = new T.Vector3(), des = new T.Vector3();
    const tr = rng(31); let yaw = 0, roll = 0, ph = 0, mode = 'swim', tmr = 6, lift = 0;
    const WB = () => ({ x0: -W / 2 + .2, x1: (TS.island ? IX - .36 : W / 2 - .2), y0: .07, y1: wH - .05, z0: -D / 2 + .17, z1: D / 2 - .17 });
    const pick = () => { const b = WB(); tgt.set(b.x0 + tr() * (b.x1 - b.x0), b.y0 + tr() * (b.y1 - b.y0), b.z0 + tr() * (b.z1 - b.z0)); };
    pick();
    S.upd.push((dt, t) => {
      if (!dt) return;
      const canBask = TS.heat && TS.island;
      tmr -= dt;
      if (mode === 'swim' && canBask && tmr < 0) { mode = 'bask'; tmr = 9 + tr() * 6; }
      else if (mode === 'bask' && (!canBask || tmr < 0)) { mode = 'swim'; tmr = 8 + tr() * 8; pick(); }
      let resting = false;
      if (mode === 'bask') {
        const top = new T.Vector3(IX + .02, ISL_TOP + .005, IZ);
        des.subVectors(top, cur); const d = des.length();
        if (d < .02) { resting = true; vel.multiplyScalar(.8); cur.lerp(top, Math.min(1, dt * 2)); }
        else { des.normalize().multiplyScalar(.12); vel.lerp(des, 1 - Math.exp(-dt * 2)); cur.addScaledVector(vel, dt); }
      } else {
        if (cur.distanceTo(tgt) < .08) pick();
        des.subVectors(tgt, cur).normalize().multiplyScalar(.1); des.y *= .6;
        vel.lerp(des, 1 - Math.exp(-dt * 1.1)); cur.addScaledVector(vel, dt);
        const b = WB(); if (cur.y > ISL_TOP - .01 || cur.x > b.x1 + .02) { cur.x = Math.min(cur.x, b.x1 + .02); if (cur.y > b.y1) cur.y -= dt * .15; }
      }
      const sp = Math.hypot(vel.x, vel.z);
      if (!resting && sp > .003) { const ty = Math.atan2(-vel.z, vel.x); let d = ty - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const turn = d * Math.min(1, dt * 2.5); yaw += turn; roll += ((-turn / dt) * .25 - roll) * Math.min(1, dt * 3); }
      else { roll *= .9; if (resting) { let d = (-PI / 2 + .9) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 1.2); } }
      ph += dt * (resting ? 1 : 4 + sp * 30);
      lift += ((resting ? 0 : Math.sin(ph * .5) * .006) - lift) * Math.min(1, dt * 3);
      tu.position.set(cur.x, cur.y + lift, cur.z); tu.rotation.y = yaw;
      tu.rotation.x = Math.max(-.35, Math.min(.35, roll));
      tu.rotation.z = resting ? 0 : Math.max(-.3, Math.min(.3, Math.atan2(vel.y, sp + .001) * .6));
      const { head, legs } = tu.userData;
      head.rotation.z = resting ? .35 + Math.sin(t * .8) * .04 : Math.sin(ph * .5) * .06;
      head.rotation.y = resting ? Math.sin(t * .4) * .25 : 0;
      for (const [pv, p0, s] of legs) pv.rotation.y = resting ? s * .35 : Math.sin(ph + p0) * .7;
    });
    linearize(S.scene);
    S.fit(W * 1.12, H * 1.5, D, H * .45);
    S.onReady = () => { tHost.classList.remove('loading'); tHost.classList.add('is3d'); }; S.kick();
  } catch (e) { console.warn('3D terrarium off', e); }
});
})();
