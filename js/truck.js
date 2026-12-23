import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS, VEHICLES, slotKeys } from './rules.js';

const H = Math.PI / 2;
const tmpC = new THREE.Color();

// ทำเรขาคณิตให้มีสีในตัว แล้วรวมเป็นชิ้นเดียว ลดภาระการ์ดจอ
export function G(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  tmpC.set(hex);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export const merge = list => mergeGeometries(list);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 16, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
export const sph = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
export function extrude(points, depth) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

export const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
const coneMats = COLORS.map(c => new THREE.MeshStandardMaterial({ vertexColors: true, color: c, emissive: c, emissiveIntensity: 0.15, roughness: 0.5, side: THREE.DoubleSide }));
const glowMats = COLORS.map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
const beamMats = COLORS.map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
const ballMat = new THREE.MeshStandardMaterial({ color: '#dfe6ff', metalness: 0.9, roughness: 0.2, flatShading: true, emissive: '#6677aa', emissiveIntensity: 0.4 });

// วัสดุชุดเดียวกันสำหรับของที่วาดซ้ำทีละหลายชิ้น ใช้สีร่วมกับชุดหลัก
const share = m => { const c = m.clone(); c.color = m.color; return c; };
export const solidInst = share(solidMat);
const glowInst = glowMats.map(share);

const eq = Object.assign(document.createElement('canvas'), { width: 96, height: 80 });
const eqTex = new THREE.CanvasTexture(eq);
eqTex.colorSpace = THREE.SRGBColorSpace;
const screenMat = new THREE.MeshBasicMaterial({ map: eqTex, toneMapped: false });

// ---------- อุปกรณ์แต่ละชิ้น: หันหน้าไปทาง +Z ----------
const BLACK = '#14161c', GREY = '#4a4f5e', SILVER = '#c9ced9';
const cabinet = () => G(box(1, 0.86, 0.31), BLACK, 0, 0, 0.155);
const rim = (r, x = 0, y = 0) => G(new THREE.TorusGeometry(r, r * 0.09, 6, 22), SILVER, x, y, 0.4);
const cone = (r, x = 0, y = 0) => [
  G(cyl(r * 0.96, r * 0.28, 0.11, 22, true), '#ffffff', x, y, 0.36, H),
  G(sph(r * 0.32, 10).scale(1, 1, 0.6), '#22252e', x, y, 0.35),
];
const quad = (r, xs, ys) => {
  const pts = xs.flatMap(x => ys.map(y => [x, y]));
  return { solid: [cabinet(), ...pts.map(p => rim(r, ...p))], cone: pts.flatMap(p => cone(r, ...p)) };
};
const DEFS = {
  spk10: () => quad(0.18, [-0.24, 0.24], [-0.2, 0.2]),
  spk12: () => quad(0.235, [-0.25, 0.25], [0]),
  spk15: () => quad(0.36, [0], [0]),
  sub18: () => ({
    solid: [cabinet(), rim(0.38), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => G(cyl(0.05, 0.05, 0.1, 8), SILVER, a * 0.43, b * 0.36, 0.33, H))],
    cone: cone(0.38), glow: [G(new THREE.TorusGeometry(0.42, 0.028, 6, 26), '#fff', 0, 0, 0.36)],
  }),
  horn: () => ({
    solid: [G(box(1, 0.86, 0.12), GREY, 0, 0, 0.06)],
    cone: [-0.21, 0.21].flatMap(y => [
      G(new THREE.CylinderGeometry(0.4, 0.1, 0.32, 4, 1, true).rotateY(Math.PI / 4).scale(1.5, 1, 0.62), '#fff', 0, y, 0.27, H),
      G(sph(0.06, 8), '#22252e', 0, y, 0.14)]),
  }),
  line: () => ({
    solid: [-0.33, -0.11, 0.11, 0.33].flatMap(y => [G(box(0.96, 0.19, 0.34), BLACK, 0, y, 0.17), G(box(0.3, 0.13, 0.03), SILVER, 0, y, 0.35)]),
    cone: [-0.33, -0.11, 0.11, 0.33].flatMap(y => [-0.32, 0.32].map(x => G(cyl(0.085, 0.03, 0.05, 12), '#fff', x, y, 0.36, H))),
  }),
  ledbar: () => ({ solid: [G(box(1, 0.8, 0.06), BLACK, 0, 0, 0.03)], glow: [-0.3, -0.1, 0.1, 0.3].map(y => G(box(0.92, 0.07, 0.06), '#fff', 0, y, 0.09)) }),
  par: () => {
    const p = [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]];
    return { solid: p.map(([x, y]) => G(cyl(0.19, 0.14, 0.3, 14), GREY, x, y, 0.15, H)), glow: p.map(([x, y]) => G(cyl(0.16, 0.16, 0.03, 14), '#fff', x, y, 0.31, H)) };
  },
  beam: () => ({ solid: [G(box(0.5, 0.16, 0.4), BLACK, 0, -0.34, 0.2), G(box(0.07, 0.4, 0.12), GREY, -0.24, -0.1, 0.25), G(box(0.07, 0.4, 0.12), GREY, 0.24, -0.1, 0.25)] }),
  ball: () => ({ solid: [G(cyl(0.03, 0.03, 0.2, 6), SILVER, 0, 0.36, 0.35)] }),
  screen: () => ({ solid: [G(box(1.02, 0.88, 0.14), BLACK, 0, 0, 0.07)] }),
  flower: () => ({
    solid: [G(new THREE.TorusGeometry(0.28, 0.05, 6, 18), '#2f9e44', 0, 0, 0.1),
      ...Array.from({ length: 9 }, (_, i) => G(sph(0.1, 8), ['#ffd43b', '#ffffff', '#ff8787'][i % 3], Math.cos(i / 9 * 6.283) * 0.28, Math.sin(i / 9 * 6.283) * 0.28, 0.16))],
  }),
  flags: () => ({
    solid: [G(box(1, 0.03, 0.03), '#ffffff', 0, 0.36, 0.1), ...[0, 1, 2, 3].map(i => G(cyl(0.13, 0.001, 0.5, 3).scale(1, 1, 0.2), ['#ff2e63', '#ffd400', '#3ddc5b', '#2979ff'][i], -0.37 + i * 0.247, 0.1, 0.12))],
  }),
  bear: () => ({ solid: [] }),
  goldsub: () => ({
    solid: [G(box(1, 0.86, 0.31), '#c98a00', 0, 0, 0.155), G(new THREE.TorusGeometry(0.38, 0.05, 6, 24), '#ffd84a', 0, 0, 0.4), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => G(sph(0.06, 8), '#ffe680', a * 0.43, b * 0.36, 0.33))],
    cone: cone(0.38), glow: [G(new THREE.TorusGeometry(0.44, 0.03, 6, 26), '#fff', 0, 0, 0.36)],
  }),
  naga: () => ({
    solid: [...Array.from({ length: 9 }, (_, i) => G(sph(0.17 - i * 0.006, 10), i % 2 ? '#1fa05a' : '#ffcf33', Math.sin(i * 0.8) * 0.24, -0.4 + i * 0.09, 0.2)),
      G(sph(0.2, 12).scale(1, 0.8, 1.3), '#ffcf33', 0, 0.42, 0.34), G(cyl(0.001, 0.09, 0.42, 6), '#ff2e63', 0, 0.68, 0.24, -0.3), G(box(0.18, 0.05, 0.22), '#d6336c', 0, 0.33, 0.56), G(sph(0.045, 6), '#111', -0.1, 0.48, 0.52), G(sph(0.045, 6), '#111', 0.1, 0.48, 0.52)],
    glow: [G(new THREE.TorusGeometry(0.46, 0.025, 6, 26), '#fff', 0, 0, 0.08)],
  }),
  crown: () => ({
    solid: [G(cyl(0.42, 0.36, 0.26, 16, true), '#ffcf33', 0, -0.2, 0.42), ...Array.from({ length: 8 }, (_, i) => G(cyl(0.001, 0.1, 0.42, 6), '#ffcf33', Math.cos(i * 0.785) * 0.4, 0.12, 0.42 + Math.sin(i * 0.785) * 0.4)),
      ...Array.from({ length: 8 }, (_, i) => G(sph(0.06, 8), ['#ff2e63', '#2979ff', '#3ddc5b', '#ffffff'][i % 4], Math.cos(i * 0.785) * 0.41, 0.36, 0.42 + Math.sin(i * 0.785) * 0.41))],
    glow: [G(new THREE.TorusGeometry(0.41, 0.035, 6, 24), '#fff', 0, -0.32, 0.42, H)],
  }),
  rocket: () => ({
    solid: [G(box(1, 0.86, 0.12), '#2b3050', 0, 0, 0.06), ...[-0.25, 0.25].flatMap(x => [G(cyl(0.15, 0.15, 0.5, 14), '#eef1f7', x, 0.02, 0.28), G(cyl(0.001, 0.15, 0.24, 14), '#ff2e63', x, 0.39, 0.28), G(box(0.42, 0.14, 0.04), '#ff8a00', x, -0.2, 0.28)])],
    cone: [-0.25, 0.25].flatMap(x => cone(0.13, x, 0.02)), glow: [-0.25, 0.25].map(x => G(cyl(0.13, 0.03, 0.2, 12), '#fff', x, -0.33, 0.28)),
  }),
  // ชุดแต่ง: กรอบรอบช่อง
  sk_gold: () => ({ solid: [...[-1, 1].flatMap(s => [G(box(1.06, 0.07, 0.12), '#ffcf33', 0, s * 0.42, 0.4), G(box(0.07, 0.9, 0.12), '#ffcf33', s * 0.5, 0, 0.4)]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => G(sph(0.08, 8), '#fff0a8', a * 0.49, b * 0.41, 0.44))] }),
  sk_neon: () => ({ glow: [-1, 1].flatMap(s => [G(box(1.02, 0.06, 0.06), '#fff', 0, s * 0.41, 0.42), G(box(0.06, 0.86, 0.06), '#fff', s * 0.49, 0, 0.42), G(box(0.7, 0.03, 0.05), '#fff', 0, s * 0.35, 0.42)]) }),
  sk_fire: () => ({ solid: Array.from({ length: 9 }, (_, i) => G(cyl(0.001, 0.09, 0.2 + (i % 3) * 0.08, 5), ['#ff2e00', '#ff8a00', '#ffd400'][i % 3], -0.46 + i * 0.115, -0.34, 0.45)).concat([-1, 1].flatMap(s => [0, 1, 2].map(i => G(cyl(0.001, 0.07, 0.26, 5), ['#ff8a00', '#ff2e00', '#ffd400'][i], s * 0.47, -0.05 + i * 0.2, 0.43)))) }),
  sk_star: () => ({ solid: [[-0.46, 0.38], [0.46, 0.38], [-0.46, -0.38], [0.46, -0.38], [0, 0.42], [0, -0.42]].map(([x, y], i) => {
    const p = Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 + H, r = k % 2 ? 0.055 : 0.13; return [Math.cos(a) * r, Math.sin(a) * r]; });
    return G(extrude(p, 0.05), ['#ffd400', '#ffffff'][i % 2], x, y, 0.44);
  }) }),
  sk_flower: () => ({ solid: Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.283; return G(sph(0.075, 7), ['#ffffff', '#ffd43b', '#ff66c4'][i % 3], Math.cos(a) * 0.48, Math.sin(a) * 0.41, 0.42); }) }),
};
const bearGeo = () => merge([
  G(sph(0.22), '#b5793f', 0, -0.2, 0.22), G(sph(0.18), '#c98b4d', 0, 0.12, 0.22), G(sph(0.07, 8), '#b5793f', -0.13, 0.27, 0.22), G(sph(0.07, 8), '#b5793f', 0.13, 0.27, 0.22),
  G(sph(0.07, 8), '#f1d3a8', 0, 0.08, 0.38), G(sph(0.025, 6), '#111', -0.06, 0.16, 0.39), G(sph(0.025, 6), '#111', 0.06, 0.16, 0.39), G(sph(0.03, 6), '#111', 0, 0.1, 0.45),
  G(cyl(0.06, 0.06, 0.32, 8), '#b5793f', -0.27, 0, 0.22, 0, 0, 0.7), G(cyl(0.06, 0.06, 0.32, 8), '#b5793f', 0.27, 0, 0.22, 0, 0, -0.7),
]);
const cache = {};
function part(id) {
  if (cache[id]) return cache[id];
  const d = DEFS[id](), o = {};
  for (const k of ['solid', 'cone', 'glow']) if (d[k]?.length) o[k] = merge(d[k]);
  if (id === 'bear') o.bear = bearGeo();
  if (id === 'ball') o.ball = new THREE.IcosahedronGeometry(0.27, 2);
  if (id === 'screen') o.screen = new THREE.PlaneGeometry(0.94, 0.8);
  if (id === 'beam') {
    o.head = merge([G(cyl(0.16, 0.13, 0.34, 14), BLACK, 0, 0.05, 0)]);
    o.lens = merge([G(cyl(0.14, 0.14, 0.02, 14), '#fff', 0, 0.23, 0)]);
    o.ray = cyl(0.7, 0.12, 7, 16, true).translate(0, 3.75, 0);
  }
  return (cache[id] = o);
}

// ชิ้นนิ่งรวมเป็นชุดวาดทีเดียว (put) เหลือเฉพาะชิ้นที่ขยับเป็นอิสระ รถใหญ่จึงไม่กินแรงเครื่อง
function makePart(id, color, anim, seed, put, skin) {
  const p = part(id), g = new THREE.Group();
  if (p.solid) put(p.solid, solidInst, id + 's', 0);
  if (p.cone) put(p.cone, coneMats[color], id + 'c' + color, id === 'sub18' || id === 'goldsub' ? 0.45 : 0.25);
  if (p.glow) put(p.glow, glowInst[color], id + 'g' + color, 0);
  if (skin) { const q = part(skin); if (q.solid) put(q.solid, solidInst, skin, 0); if (q.glow) put(q.glow, glowInst[color], skin + color, 0); }
  if (p.bear) { const m = new THREE.Mesh(p.bear, solidMat); g.add(m); anim.bears.push(m); }
  if (p.ball) { const m = new THREE.Mesh(p.ball, ballMat); m.position.set(0, 0, 0.35); g.add(m); anim.balls.push(m); }
  if (p.screen) { const m = new THREE.Mesh(p.screen, screenMat); m.position.z = 0.145; g.add(m); }
  if (p.head) {
    const h = new THREE.Group(); h.position.set(0, -0.05, 0.25);
    h.add(new THREE.Mesh(p.head, solidMat), new THREE.Mesh(p.lens, glowMats[color]), new THREE.Mesh(p.ray, beamMats[color]));
    g.add(h); anim.heads.push([h, seed]);
  }
  return g;
}

// ---------- ลายข้างรถ / ป้ายชื่อ ----------
function canvasTex(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function patternTex(b) {
  const [body, trim, neon] = [COLORS[b.body], COLORS[b.trim], COLORS[b.neon]];
  return canvasTex(1024, 384, (x, w, h) => {
    x.fillStyle = body; x.fillRect(0, 0, w, h);
    const poly = (pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.fill(); };
    if (b.pat === 'bolt') for (let i = -1; i < 4; i++) {
      const o = i * 290;
      poly([[o + 60, h], [o + 210, 150], [o + 130, 160], [o + 280, 0], [o + 350, 0], [o + 240, 110], [o + 320, 100], [o + 150, h]], trim);
      poly([[o + 170, h], [o + 330, 110], [o + 350, 110], [o + 195, h]], neon);
    } else if (b.pat === 'wave') [trim, neon, trim].forEach((c, k) => {
      x.strokeStyle = c; x.lineWidth = 46 - k * 12; x.beginPath();
      for (let i = 0; i <= w; i += 8) x.lineTo(i, h * (0.3 + k * 0.24) + Math.sin(i / 90 + k) * 45);
      x.stroke();
    });
    else if (b.pat === 'fire') [[trim, 300], [neon, 180]].forEach(([c, hh], k) => {
      x.fillStyle = c; x.beginPath(); x.moveTo(0, h);
      for (let i = 0; i < 12; i++) { const a = i * 86 + k * 30; x.quadraticCurveTo(a + 10, h - hh * 0.4, a + 60, h - hh * (0.7 + 0.3 * ((i * 7) % 3) / 2)); x.quadraticCurveTo(a + 50, h - hh * 0.3, a + 86, h - 30); }
      x.lineTo(w, h); x.fill();
    });
    else if (b.pat === 'star') for (let i = 0; i < 26; i++) {
      const cx = (i * 197) % w, cy = (i * 131) % h, r = 18 + (i * 13) % 34, p = [];
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - H, q = k % 2 ? r * 0.42 : r; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
      poly(p, i % 2 ? trim : neon);
    } else if (b.pat === 'thai') for (let r = 0; r < 4; r++) for (let i = -1; i < 12; i++) {
      const cx = i * 96 + (r % 2) * 48 + 24, cy = r * 110 + 27, d = (s, c) => poly([[cx, cy - s * 1.25], [cx + s * 0.35, cy - s * 0.35], [cx + s, cy], [cx + s * 0.35, cy + s * 0.35], [cx, cy + s * 1.25], [cx - s * 0.35, cy + s * 0.35], [cx - s, cy], [cx - s * 0.35, cy - s * 0.35]], c);
      d(50, trim); d(30, body); d(16, neon);
    }
  });
}
const signTex = b => canvasTex(1024, 224, (x, w, h) => {
  x.fillStyle = '#0d0f18'; x.fillRect(0, 0, w, h);
  x.strokeStyle = COLORS[b.neon]; x.lineWidth = 16; x.strokeRect(10, 10, w - 20, h - 20);
  let s = 130; const f = () => (x.font = `700 ${s}px Mitr, "Leelawadee UI", sans-serif`);
  f(); while (x.measureText(b.sign).width > w - 90 && s > 40) { s -= 6; f(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = COLORS[b.trim === 9 ? 0 : b.trim]; x.strokeText(b.sign, w / 2, h / 2 + 6);
  x.fillStyle = b.trim === 8 ? '#1c1f2b' : '#fff'; x.fillText(b.sign, w / 2, h / 2 + 6);
});

export function nameTag(text) {
  const t = canvasTex(512, 96, (x, w, h) => {
    x.font = '600 50px Mitr, "Leelawadee UI", sans-serif'; const tw = Math.min(w - 10, x.measureText(text).width + 50);
    x.fillStyle = 'rgba(12,14,28,.8)'; x.beginPath(); x.roundRect((w - tw) / 2, 8, tw, 80, 40); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 52, w - 40);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  s.scale.set(5, 0.94, 1);
  return s;
}

// ---------- ตำแหน่งช่องติดอุปกรณ์ ----------
function slotPoses(v, key) {
  const d = VEHICLES[v], [c, r] = key.slice(1).split('_').map(Number);
  const z = d.L / 2 - (c + 0.5) * d.L / d.cols, y = d.deck + (r + 0.5) * d.H / d.rows, x = d.W / 2 - 0.3;
  if (key[0] === 's') return [[x, y, z, H], [-x, y, z, -H]];
  if (key[0] === 'b') return [[d.W / 2 - (c + 0.5) * d.W / d.rear, y, -d.L / 2, Math.PI]];
  const top = d.deck + d.H + 0.55;
  return [[0.05, top, z, H], [-0.05, top, z, -H]];
}

const slotGeo = box(0.98, 0.84, 0.4).translate(0, 0, 0.22);
const slotMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false });
const hotMat = new THREE.MeshBasicMaterial({ color: '#ffe600', transparent: true, opacity: 0.5, depthWrite: false });
const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const wheelCache = {};
const wheelGeo = r => (wheelCache[r] ??= merge([
  G(cyl(r, r, 0.3, 20), '#17181d', 0, 0, 0, 0, 0, H), G(cyl(r * 0.6, r * 0.6, 0.32, 14), SILVER, 0, 0, 0, 0, 0, H),
  G(box(0.34, r * 1.05, r * 0.16), GREY), G(box(0.34, r * 0.16, r * 1.05), GREY),
]));

export class Truck {
  constructor(build) { this.group = new THREE.Group(); this.wheelTurn = 0; this.setBuild(build); }

  setBuild(b) {
    this.clear();
    this.build = b;
    const d = this.def = VEHICLES[b.v], g = this.inner = new THREE.Group();
    this.anim = { cones: [], heads: [], bears: [], balls: [] };
    this.wheels = []; this.slots = [];
    const body = COLORS[b.body], trim = COLORS[b.trim], S = [], N = [];
    const front = d.L / 2, top = d.deck + d.H, w = d.W, iw = w - 0.6;
    const add = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.userData.own = true; g.add(m); return m; };

    // โครงรถและคาน
    S.push(G(box(w, 0.22, d.L + 0.1), '#22252f', 0, d.deck - 0.11, 0), G(box(w + 0.1, 0.12, d.L + 0.2), trim, 0, top + 0.06, 0));
    for (let i = 0; i <= d.cols; i++) for (const s of [-1, 1]) S.push(G(box(0.07, d.H, 0.07), trim, s * (w / 2 - 0.04), d.deck + d.H / 2, front - i * d.L / d.cols));
    for (const s of [-1, 1]) {
      N.push(G(box(0.06, 0.07, d.L), '#fff', s * (w / 2 + 0.03), d.deck - 0.05, 0), G(box(0.06, 0.07, d.L), '#fff', s * (w / 2 + 0.06), top + 0.06, 0));
      N.push(G(box(0.07, d.H, 0.07), '#fff', s * (w / 2 + 0.02), d.deck + d.H / 2, -front - 0.03), G(box(0.07, d.H, 0.07), '#fff', s * (w / 2 + 0.02), d.deck + d.H / 2, front + 0.03));
    }

    // หัวรถ
    const cz = front + d.cab / 2, wh = b.v === 'tuk' ? 0.36 : b.v === 'pickup' ? 0.42 : 0.55;
    const wheel = (x, z, r = wh) => { const m = new THREE.Mesh(wheelGeo(r), solidMat); m.position.set(x, r, z); m.castShadow = true; g.add(m); this.wheels.push([m, r]); };
    if (b.v === 'tuk') {
      S.push(G(box(0.2, 0.14, 2.0), '#22252f', 0, 0.55, front + 0.7), G(box(0.36, 0.34, 0.9), body, 0, 0.72, front + 0.8), G(box(0.34, 0.14, 0.7), '#1c1f2b', 0, 0.96, front + 0.6),
        G(cyl(0.05, 0.05, 0.95, 8), SILVER, 0, 0.75, front + 1.52, -0.35), G(box(0.42, 0.5, 0.1), body, 0, 0.9, front + 1.35, -0.3), G(cyl(0.035, 0.035, 0.85, 8), GREY, 0, 1.22, front + 1.32, 0, 0, H),
        G(box(0.42, 0.55, 0.28), trim, 0, 1.3, front + 0.62), G(sph(0.2), '#e0a878', 0, 1.76, front + 0.64), G(sph(0.22).scale(1, 0.7, 1), '#ff2e63', 0, 1.86, front + 0.62),
        ...[-1, 1].flatMap(s => [G(cyl(0.05, 0.05, 0.62, 8), '#e0a878', s * 0.3, 1.33, front + 0.95, 1.25), G(cyl(0.08, 0.07, 0.55, 8), '#2b3a67', s * 0.22, 0.8, front + 0.85, 0.5)]));
      N.push(G(sph(0.11), '#fff', 0, 1.07, front + 1.52));
      wheel(0, front + 1.7); wheel(-w / 2 + 0.05, -d.L * 0.18); wheel(w / 2 - 0.05, -d.L * 0.18);
    } else if (b.v === 'pickup') {
      const pts = [[0, 0.5], [d.cab, 0.5], [d.cab, 1.1], [1.55, 1.25], [1.05, 2.0], [0, 2.0]];
      S.push(G(extrude(pts, w - 0.15), body, 0, 0, front + 0.05, 0, -H), G(extrude([[1.6, 1.28], [1.13, 1.93], [1.18, 1.93], [1.66, 1.28]], w - 0.45), '#17263f', 0, 0, front + 0.05, 0, -H),
        G(extrude([[0.15, 1.3], [1.4, 1.3], [1.0, 1.88], [0.15, 1.88]], w - 0.11), '#17263f', 0, 0, front + 0.05, 0, -H), G(box(w, 0.22, 0.2), SILVER, 0, 0.6, front + d.cab + 0.05), G(box(w * 0.5, 0.25, 0.06), '#1c1f2b', 0, 0.92, front + d.cab + 0.06));
      for (const s of [-1, 1]) N.push(G(box(0.35, 0.2, 0.08), '#fff', s * w * 0.36, 0.93, front + d.cab + 0.06));
      for (const s of [-1, 1]) { wheel(s * (w / 2 - 0.12), front + d.cab - 0.6); wheel(s * (w / 2 - 0.12), -d.L * 0.22); }
    } else {
      const big = b.v === 'trailer', ch = big ? 3.1 : b.v === 'ten' ? 2.7 : 2.3, fz = front + d.cab;
      S.push(G(box(w - 0.1, ch - 0.6, d.cab), '#eef1f7', 0, 0.6 + (ch - 0.6) / 2, cz + 0.03), G(box(w - 0.06, 0.45, d.cab + 0.04), body, 0, 0.95, cz + 0.03),
        G(box(w - 0.35, ch * 0.33, 0.06), '#17263f', 0, ch * 0.76, fz + 0.04), G(box(w - 0.02, ch * 0.28, d.cab * 0.5), '#17263f', 0, ch * 0.77, cz + 0.15),
        G(box(w * 0.5, 0.42, 0.08), '#1c1f2b', 0, 1.08, fz + 0.05), G(box(w + 0.05, 0.35, 0.25), trim, 0, 0.5, fz + 0.05),
        ...[-1, 1].map(s => G(box(0.1, 0.55, 0.3), '#1c1f2b', s * (w / 2 + 0.17), ch * 0.72, fz - 0.05)));
      for (const s of [-1, 1]) N.push(G(cyl(0.17, 0.17, 0.08, 14), '#fff', s * w * 0.37, 1.02, fz + 0.06, H));
      if (big) for (const s of [-1, 1]) S.push(G(cyl(0.11, 0.11, 3.4, 12), SILVER, s * (w / 2 + 0.02), 2.4, front + 0.35), G(box(0.12, 0.5, d.L * 0.42), SILVER, s * (w / 2 - 0.05), 0.72, d.L * 0.06), G(cyl(0.12, 0.12, 0.5, 10), '#ffd400', s * 0.7, ch + 0.2, fz - 0.6, H));
      const rz = big ? [-d.L * 0.22, -d.L * 0.32, -d.L * 0.42, d.L * 0.34] : b.v === 'ten' ? [-d.L * 0.2, -d.L * 0.33] : [-d.L * 0.24];
      for (const s of [-1, 1]) { wheel(s * (w / 2 - 0.2), front + d.cab * 0.45); for (const z of rz) wheel(s * (w / 2 - 0.2), z); }
    }

    // หลังคาหน้ารถทรงเหลี่ยมแบบรถแห่
    const by = Math.max(top - 0.35, { tuk: 2.2, pickup: 2.15, six: 2.5, ten: 2.9, trailer: 3.3 }[b.v]), out = d.cab * (b.v === 'pickup' ? 0.45 : 0.75), hh = b.v === 'tuk' || b.v === 'pickup' ? 0.62 : 1.0;
    S.push(G(extrude([[0, by], [out * 0.8, by], [out, by + hh], [out * 0.55, by + hh + 0.25], [0, by + hh + 0.25]], w), body, 0, 0, front + 0.04, 0, -H));
    if (by > top - 0.2) for (const s of [-1, 1]) S.push(G(box(0.1, by - d.deck + 0.2, 0.1), trim, s * (w / 2 - 0.06), (by + d.deck) / 2, front + 0.08));
    const tilt = Math.atan2(out * 0.2, hh);
    for (const s of [-1, 1]) N.push(G(box(0.06, hh * 1.1, 0.08), '#fff', s * w * 0.51, by + hh / 2, front + 0.06 + out * 0.9, tilt), G(box(0.06, 0.07, out), '#fff', s * w * 0.51, by + hh + 0.24, front + out * 0.3));
    const st = signTex(b), sm = new THREE.MeshBasicMaterial({ map: st, toneMapped: false });
    const sign = add(new THREE.PlaneGeometry(w * 0.98, hh * 0.95), sm, false);
    sign.position.set(0, by + hh / 2, front + 0.1 + out * 0.9); sign.rotation.x = tilt;

    // ตัวตู้พร้อมลาย
    const pt = patternTex(b), pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.4, metalness: 0.2 });
    const core = add(box(iw, d.H, d.L - 0.06), pm); core.position.set(0, d.deck + d.H / 2, 0); core.receiveShadow = true;
    this.owned = [st, sm, pt, pm];
    add(merge(S), solidMat); add(merge(N), glowMats[b.neon], false);

    // อุปกรณ์
    let seed = 0; const sets = new Map(), at = new THREE.Object3D();
    for (const key of slotKeys(b.v)) for (const [x, y, z, ry] of slotPoses(b.v, key)) {
      const it = b.slots[key];
      if (it) { at.position.set(x, y, z); at.rotation.set(0, ry, 0); at.updateMatrix(); const mx = at.matrix.clone();
        const put = (geo, mat, k, amp) => { if (!sets.has(k)) sets.set(k, { geo, mat, amp, list: [] }); sets.get(k).list.push(mx); };
        const m = makePart(it[0], it[1], this.anim, seed++, put, it[2]); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); }
      const hit = new THREE.Mesh(slotGeo, it ? hitMat : slotMat);
      hit.position.set(x, y, z); hit.rotation.y = ry; hit.visible = !!this.editing; hit.userData.key = key; hit.userData.base = hit.material;
      g.add(hit); this.slots.push(hit);
    }
    this.sets = [];
    for (const { geo, mat, amp, list } of sets.values()) {
      const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = !amp && mat === solidInst; g.add(m); this.sets.push(m);
      if (amp) this.anim.cones.push([m, amp, m.instanceMatrix.array.slice()]);
    }
    this.group.add(g);
    this.height = Math.max(top + (Object.keys(b.slots).some(k => k[0] === 't') ? 1 : 0), by + hh + 0.3);
    if (this.tag) this.tag.position.y = this.height + 1;
  }

  setTag(text) {
    if (this.tag) { this.group.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); }
    this.tag = nameTag(text); this.tag.position.y = this.height + 1; this.group.add(this.tag);
  }
  setEditing(on) { this.editing = on; for (const s of this.slots) s.visible = on; }
  hover(key) { for (const s of this.slots) s.material = key && s.userData.key === key ? hotMat : s.userData.base; }

  // pulse 0..1 = แรงกระแทกของจังหวะ
  update(dt, speed, pulse, t) {
    this.wheelTurn += speed * dt;
    for (const [m, r] of this.wheels) m.rotation.x = this.wheelTurn / r;
    if (Math.abs(pulse - (this.lastPulse ?? -1)) > 0.004) {
      this.lastPulse = pulse;
      for (const [m, k, base] of this.anim.cones) { const a = m.instanceMatrix.array, s = 1 + pulse * k; for (let i = 8; i < a.length; i += 16) { a[i] = base[i] * s; a[i + 1] = base[i + 1] * s; a[i + 2] = base[i + 2] * s; } m.instanceMatrix.needsUpdate = true; }
    }
    for (const [h, s] of this.anim.heads) { h.rotation.x = 0.35 + Math.sin(t * 1.3 + s) * 0.55; h.rotation.z = Math.sin(t * 0.9 + s * 1.7) * 0.8; }
    for (const m of this.anim.bears) { m.rotation.z = Math.sin(t * 6) * 0.18 * (0.3 + pulse); m.position.y = pulse * 0.08; }
    for (const m of this.anim.balls) m.rotation.y = t * 1.2;
    this.inner.position.y = pulse * 0.025;
  }

  clear() {
    if (!this.inner) return;
    this.inner.traverse(o => { if (o.userData.own) o.geometry.dispose(); });
    this.owned.forEach(o => o.dispose()); this.sets.forEach(m => m.dispose()); this.lastPulse = -1;
    this.group.remove(this.inner);
  }
  dispose() { this.clear(); if (this.tag) { this.tag.material.map.dispose(); this.tag.material.dispose(); } this.group.removeFromParent(); }
}

// แสงไฟทุกคันเต้นพร้อมกันตามเพลง
export function updateGlow(pulse, t, playing, night) {
  glowMats.forEach((m, i) => m.color.set(COLORS[i]).multiplyScalar(i === 9 ? 1 : (playing ? 0.55 + pulse * 0.75 : 0.75)));
  coneMats.forEach(m => (m.emissiveIntensity = 0.12 + pulse * 0.5));
  beamMats.forEach(m => (m.opacity = (night ? 0.16 : 0.07) * (playing ? 0.7 + pulse * 0.6 : 0.6)));
  const x = eq.getContext('2d');
  x.fillStyle = '#070812'; x.fillRect(0, 0, 96, 80);
  for (let i = 0; i < 8; i++) {
    const v = playing ? Math.abs(Math.sin(t * (2 + i * 0.7) + i * 2)) * 0.6 + pulse * 0.4 : 0.12;
    for (let k = 0; k < v * 9; k++) { x.fillStyle = k > 6 ? '#ff2e63' : k > 4 ? '#ffd400' : '#3ddc5b'; x.fillRect(4 + i * 11.3, 70 - k * 8, 9, 6); }
  }
  eqTex.needsUpdate = true;
}
