// ตัวละครเดินเท้า และห้องภายในรถแห่
import * as THREE from 'three';
import { G, merge, box, cyl, sph, solidMat, nameTag } from './truck.js';
import { kidParts } from './paint.js';
import { COLORS, VEHICLES, ROOM_SLOTS } from './rules.js';

const H = Math.PI / 2;
const kidSkin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), shirts = COLORS.map(c => new THREE.MeshStandardMaterial({ vertexColors: true, color: c, roughness: 0.6 }));
export class Kid {
  constructor(color = 0) {
    const p = kidParts(), g = (this.group = new THREE.Group()), add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
    add(p.body, shirts[color]); add(p.skin, kidSkin); this.legs = [-0.13, 0.13].map(x => { const l = add(p.leg, kidSkin); l.position.set(x, 0.62, 0); return l; }); this.walk = 0;
  }
  setTag(text) { this.untag(); this.tag = nameTag(text); this.tag.scale.set(3, 0.56, 1); this.tag.position.y = 2.5; this.group.add(this.tag); }
  untag() { if (this.tag) { this.group.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); this.tag = null; } }
  update(dt, speed) { this.walk += speed * dt * 2.6; const a = Math.min(1, Math.abs(speed) / 3) * 0.7; this.legs[0].rotation.x = Math.sin(this.walk) * a; this.legs[1].rotation.x = -Math.sin(this.walk) * a; }
  dispose() { this.untag(); this.group.removeFromParent(); }
}

// ---------- ของแต่งห้อง: หันหน้าไปทาง +Z ----------
const ITEMS = {
  plant: () => [G(cyl(0.3, 0.22, 0.5, 12), '#c8643c', 0, 0.25), ...[0, 1, 2, 3, 4, 5].map(i => G(sph(0.3, 8).scale(0.5, 1.5, 0.3), i % 2 ? '#2f9e44' : '#51b85c', Math.cos(i) * 0.2, 0.95 + (i % 3) * 0.12, Math.sin(i) * 0.2, 0, i, 0.4))],
  fan: () => [G(cyl(0.3, 0.34, 0.08, 14), '#3b4163', 0, 0.04), G(cyl(0.04, 0.04, 1.2, 8), '#c9ced9', 0, 0.6), G(new THREE.TorusGeometry(0.42, 0.035, 6, 22), '#ffffff', 0, 1.4, 0.1), ...[0, 1, 2].map(i => G(box(0.16, 0.38, 0.03).translate(0, 0.2, 0), '#4dc4ff', 0, 1.4, 0.08, 0, 0, i * 2.09)), G(sph(0.09, 8), '#ffffff', 0, 1.4, 0.1)],
  bean: () => [G(sph(0.55, 14).scale(1, 0.65, 1), '#ff8a00', 0, 0.35), G(sph(0.42, 12).scale(1, 1, 0.6), '#ffa733', 0, 0.65, -0.25)],
  sofa: () => [G(box(1.7, 0.4, 0.8), '#d6336c', 0, 0.35), G(box(1.7, 0.75, 0.25), '#c2255c', 0, 0.75, -0.32), ...[-0.85, 0.85].map(x => G(box(0.22, 0.6, 0.85), '#c2255c', x, 0.45)), ...[-0.4, 0.4].map(x => G(box(0.7, 0.14, 0.6), '#f06595', x, 0.6, 0.05))],
  fridge: () => [G(box(0.85, 1.8, 0.7), '#dfe6f2', 0, 0.9), G(box(0.8, 0.03, 0.02), '#8b93ab', 0, 1.2, 0.36), G(box(0.05, 0.4, 0.06), '#59607a', 0.3, 1.45, 0.38), G(box(0.05, 0.5, 0.06), '#59607a', 0.3, 0.8, 0.38), G(box(0.18, 0.18, 0.02), '#ff2e63', -0.15, 1.5, 0.36)],
  fish: () => [G(box(1.4, 0.7, 0.6), '#5b3a21', 0, 0.35), G(box(1.35, 0.75, 0.55), '#4dc4e8', 0, 1.1), G(box(1.42, 0.06, 0.62), '#22252f', 0, 1.5), ...[[-0.4, 1.15, '#ff8a00'], [0.1, 1.3, '#ffd400'], [0.4, 1, '#ff2e63']].flatMap(([x, y, c]) => [G(sph(0.1, 8).scale(1.4, 1, 0.5), c, x, y, 0.29), G(cyl(0.001, 0.08, 0.12, 4), c, x - 0.17, y, 0.29, 0, 0, -H)]), G(cyl(0.03, 0.05, 0.4, 6), '#2f9e44', 0.55, 0.95, 0.27)],
  tv: () => [G(box(1.6, 0.45, 0.45), '#3a2c22', 0, 0.22), G(box(1.7, 1, 0.08), '#101218', 0, 1.1), G(box(1.6, 0.9, 0.02), '#2979ff', 0, 1.1, 0.045), G(box(1.6, 0.3, 0.02), '#3ddc5b', 0, 0.8, 0.05), G(sph(0.14, 10).scale(1, 1, 0.1), '#ffd400', 0.5, 1.35, 0.06), G(box(0.3, 0.16, 0.02), '#ff2e63', -0.2, 1.02, 0.06)],
  drum: () => [G(cyl(0.42, 0.42, 0.45, 18), '#e03131', 0, 0.45, 0, H), G(cyl(0.39, 0.39, 0.47, 18), '#ffffff', 0, 0.45, 0, H), G(cyl(0.22, 0.22, 0.24, 14), '#e03131', -0.3, 1, -0.1), G(cyl(0.22, 0.22, 0.24, 14), '#e03131', 0.3, 1, -0.1), G(cyl(0.21, 0.21, 0.26, 14), '#fff', -0.3, 1, -0.1), G(cyl(0.21, 0.21, 0.26, 14), '#fff', 0.3, 1, -0.1), ...[-0.7, 0.7].flatMap(x => [G(cyl(0.02, 0.02, 1.4, 6), '#c9ced9', x, 0.7), G(cyl(0.001, 0.32, 0.06, 16), '#ffd400', x, 1.42)])],
  speaker: () => [G(box(0.9, 1.7, 0.7), '#14161c', 0, 0.85), ...[0.5, 1.15].flatMap(y => [G(new THREE.TorusGeometry(0.3, 0.03, 6, 20), '#c9ced9', 0, y, 0.36), G(cyl(0.28, 0.1, 0.06, 18), '#ff2e63', 0, y, 0.36, H)]), G(box(0.6, 0.05, 0.02), '#00d5e8', 0, 1.58, 0.36)],
  arcade: () => [G(box(0.95, 1.95, 0.7), '#9b4dff', 0, 0.97), G(box(0.8, 0.62, 0.05), '#101218', 0, 1.35, 0.36), G(box(0.7, 0.5, 0.02), '#00d5e8', 0, 1.35, 0.39), G(sph(0.09, 8), '#ffd400', -0.12, 1.3, 0.4), G(box(0.95, 0.1, 0.4), '#ffd400', 0, 0.92, 0.45), G(cyl(0.02, 0.02, 0.16, 6), '#fff', -0.25, 1.03, 0.48), G(sph(0.06, 8), '#ff2e63', -0.25, 1.13, 0.48), ...[0.05, 0.2, 0.35].map((x, i) => G(cyl(0.05, 0.05, 0.04, 10), ['#ff2e63', '#3ddc5b', '#2979ff'][i], x, 0.98, 0.48)), G(box(0.9, 0.2, 0.06), '#ff2e63', 0, 1.8, 0.37)],
  goldcat: () => [G(cyl(0.42, 0.5, 0.3, 16), '#d6336c', 0, 0.15), G(sph(0.42, 14).scale(1, 1.15, 0.9), '#ffcf33', 0, 0.75), G(sph(0.34, 14), '#ffcf33', 0, 1.35), ...[-1, 1].flatMap(s => [G(cyl(0.001, 0.12, 0.2, 5), '#ffcf33', s * 0.2, 1.68), G(sph(0.045, 6), '#14161c', s * 0.13, 1.4, 0.3)]), G(cyl(0.1, 0.1, 0.55, 10), '#ffcf33', 0.36, 1.35, 0.1, 0, 0, -0.2), G(sph(0.13, 8), '#fff0a8', 0.42, 1.66, 0.12), G(new THREE.TorusGeometry(0.27, 0.05, 6, 18), '#e03131', 0, 1.08, 0.04, H), G(sph(0.08, 8), '#fff0a8', 0, 1, 0.34), G(cyl(0.2, 0.2, 0.05, 16), '#fff0a8', -0.1, 0.7, 0.4, H)],
  throne: () => [G(box(1, 0.35, 0.9), '#ffcf33', 0, 0.3), G(box(0.85, 0.18, 0.8), '#c2255c', 0, 0.55, 0.03), G(box(1, 1.7, 0.18), '#ffcf33', 0, 1.2, -0.42), G(box(0.76, 1.2, 0.06), '#c2255c', 0, 1.15, -0.31), ...[-1, 1].flatMap(s => [G(box(0.16, 0.5, 0.85), '#ffcf33', s * 0.52, 0.72), G(sph(0.12, 8), '#ff2e63', s * 0.42, 2.12, -0.42)]), G(sph(0.16, 8), '#2979ff', 0, 2.2, -0.42)],
};
const cache = {}, geo = id => (cache[id] ??= merge(ITEMS[id]()));

export const roomSize = v => { const d = VEHICLES[v]; return { W: Math.max(4.6, d.W * 1.9), L: Math.max(5.2, d.L * 1.05), H: 3 }; };
// จุดวางของเรียงสองฝั่ง เว้นด้านหน้าไว้ให้บูทดีเจ
export function slotAt(v, i) {
  const { W, L } = roomSize(v), rows = Math.ceil(ROOM_SLOTS[v] / 2), s = i % 2 ? 1 : -1, z = -L / 2 + 1 + (rows === 1 ? 0 : Math.floor(i / 2) * (L - 3.4) / (rows - 1));
  return { x: s * (W / 2 - 0.65), z, ry: -s * H };
}

// วาดหน้าเครื่องมิกซ์ ใช้ทั้งในห้องและตัวอย่างในแผงแต่ง
export function drawMixer(c, m, pulse, t) {
  const x = c.getContext('2d'), w = c.width, h = c.height, dark = m.body !== 8;
  x.fillStyle = COLORS[m.body]; x.fillRect(0, 0, w, h); x.fillStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.12)';
  if (m.pat === 'stripe') for (let i = -h; i < w; i += 36) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.lineTo(i + h + 14, 0); x.lineTo(i + 14, h); x.fill(); }
  if (m.pat === 'dots') for (let i = 0; i < w; i += 28) for (let j = 0; j < h; j += 28) { x.beginPath(); x.arc(i + (j / 28 % 2) * 14, j, 6, 0, 7); x.fill(); }
  if (m.pat === 'check') for (let i = 0; i < w; i += 24) for (let j = 0; j < h; j += 24) if ((i + j) / 24 % 2) x.fillRect(i, j, 24, 24);
  const n = 8, q = w / n;
  for (let i = 0; i < n; i++) {
    const cx = i * q + q / 2, v = 0.35 + 0.5 * Math.abs(Math.sin(i * 1.7 + 1));
    for (let k = 0; k < 2; k++) {
      x.fillStyle = k ? COLORS[m.led] : COLORS[m.fader]; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); const r = q * 0.2, y = h * (0.12 + k * 0.16);
      if (m.knob === 'round') x.arc(cx, y, r, 0, 7); else if (m.knob === 'square') x.rect(cx - r, y - r, r * 2, r * 2); else x.roundRect(cx - r * 1.35, y - r * 0.75, r * 2.7, r * 1.5, r * 0.75);
      x.fill(); x.stroke();
    }
    x.fillStyle = '#05060c'; x.fillRect(cx - 3, h * 0.4, 6, h * 0.52); x.fillStyle = COLORS[m.fader]; x.fillRect(cx - q * 0.24, h * (0.86 - v * 0.42), q * 0.48, h * 0.07);
    const lit = Math.min(8, Math.round((0.25 + pulse * 0.6 + 0.2 * Math.abs(Math.sin(t * 5 + i))) * 8));
    for (let k = 0; k < 8; k++) { x.fillStyle = k < lit ? (k > 6 ? '#ff2e63' : COLORS[m.led]) : '#0008'; x.fillRect(cx + q * 0.3, h * (0.88 - k * 0.058), q * 0.13, h * 0.04); }
  }
}

export class Cabin {
  constructor(renderer) { this.renderer = renderer; this.active = false; this.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 80); this.others = new Map(); }
  open(owner, build, me) {
    this.active = true; this.owner = owner; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0b0d1a');
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f9c', 1.7)); this.lamp = new THREE.PointLight('#fff', 30, 20); this.scene.add(this.lamp);
    this.room = new THREE.Group(); this.scene.add(this.room);
    this.cv = Object.assign(document.createElement('canvas'), { width: 512, height: 220 }); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.kid = new Kid(me.color); this.scene.add(this.kid.group); this.setBuild(build);
    this.kid.group.position.set((Math.random() - 0.5) * 2, 0, -this.size.L / 2 + 1); this.snap = true; this.speed = 0; this.drawn = 0;
  }
  setBuild(b) {
    this.own?.forEach(o => o.dispose()); this.own = []; this.room.clear(); this.build = b; const { W, L, H: hh } = (this.size = roomSize(b.v)), r = b.room, S = this.room;
    const mat = c => { const m = new THREE.MeshStandardMaterial({ color: c, side: THREE.BackSide, roughness: 0.85 }); this.own.push(m); return m; }, wall = mat(COLORS[r.wall]), shell = box(W, hh, L);
    this.own.push(shell); const m = new THREE.Mesh(shell, [wall, wall, mat('#252a47'), mat(COLORS[r.floor]), wall, wall]); m.position.y = hh / 2; S.add(m);
    const neon = new THREE.MeshBasicMaterial({ color: COLORS[r.lamp], toneMapped: false }), strips = merge([...[-1, 1].flatMap(s => [G(box(0.06, 0.08, L - 0.2), '#fff', s * (W / 2 - 0.05), hh - 0.12, 0), G(box(0.05, 0.05, L - 0.2), '#fff', s * (W / 2 - 0.05), 0.08, 0)])]); this.own.push(neon, strips); S.add(new THREE.Mesh(strips, neon));
    this.lamp.color.set(COLORS[r.lamp]).lerp(new THREE.Color('#fff'), 0.45); this.lamp.position.set(0, hh - 0.5, 0);
    // บูทดีเจ
    const bw = Math.min(3, W - 1.6), desk = merge([G(box(bw, 0.95, 0.9), '#22263d', 0, 0.48, L / 2 - 1.2), G(box(bw + 0.1, 0.08, 1), COLORS[b.mixer.body], 0, 0.98, L / 2 - 1.2), G(box(0.5, 0.36, 0.04), '#101218', -bw / 2 + 0.3, 1.45, L / 2 - 0.75), ...[-1, 1].map(s => G(box(0.5, 1.5, 0.5), '#14161c', s * (bw / 2 + 0.35), 0.75, L / 2 - 0.5))]); this.own.push(desk); S.add(new THREE.Mesh(desk, solidMat));
    const top = new THREE.PlaneGeometry(bw * 0.92, 0.95), tm = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }); this.own.push(top, tm);
    // หน้าเครื่องเอียงเข้าหาคนเล่น
    const p = new THREE.Mesh(top, tm); p.rotation.set(-0.75, Math.PI, 0, 'YXZ'); p.position.set(0, 1.36, L / 2 - 1.2); S.add(p);
    for (let i = 0; i < ROOM_SLOTS[b.v]; i++) { const id = r.items[i]; if (!id) continue; const q = slotAt(b.v, i), o = new THREE.Mesh(geo(id), solidMat); o.position.set(q.x, 0, q.z); o.rotation.y = q.ry; S.add(o); }
    this.mark ??= new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 30).rotateX(H), new THREE.MeshBasicMaterial({ color: '#ffd400', toneMapped: false })); S.add(this.mark); this.pickSlot(this.slot ?? null);
  }
  pickSlot(i) { this.slot = i; this.mark.visible = i !== null; if (i !== null) { const q = slotAt(this.build.v, i); this.mark.position.set(q.x, 0.06, q.z); } }
  // เพื่อนที่อยู่ในห้องเดียวกัน: [{ id, name, color, f:[x,z,r] }]
  frame(dt, t, keys, orbit, pulse, friends, up) {
    const g = this.kid.group, { W, L } = this.size, gas = (keys.up ? 1 : 0) - (keys.down ? 0.6 : 0), turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    this.speed += (gas * 3.2 - this.speed) * Math.min(1, dt * 10); g.rotation.y += turn * 2.6 * dt;
    g.position.x = THREE.MathUtils.clamp(g.position.x + Math.sin(g.rotation.y) * this.speed * dt, -W / 2 + 0.4, W / 2 - 0.4); g.position.z = THREE.MathUtils.clamp(g.position.z + Math.cos(g.rotation.y) * this.speed * dt, -L / 2 + 0.4, L / 2 - 2);
    this.kid.update(dt, this.speed);
    const seen = new Set();
    for (const f of friends) {
      seen.add(f.id); let k = this.others.get(f.id); if (!k) { k = new Kid(f.color); k.setTag(f.name); k.group.position.set(f.f[0], 0, f.f[1]); this.scene.add(k.group); this.others.set(f.id, k); }
      const q = k.group, a = 1 - Math.exp(-dt * 9), dx = f.f[0] - q.position.x, dz = f.f[1] - q.position.z; q.position.x += dx * a; q.position.z += dz * a; q.rotation.y += Math.atan2(Math.sin(f.f[2] - q.rotation.y), Math.cos(f.f[2] - q.rotation.y)) * a; k.update(dt, Math.hypot(dx, dz) * 9);
    }
    for (const [id, k] of this.others) if (!seen.has(id)) { k.dispose(); this.others.delete(id); }
    if (t - this.drawn > 0.08) { this.drawn = t; drawMixer(this.cv, this.build.mixer, pulse, t); this.tex.needsUpdate = true; }
    this.lamp.intensity = 26 + pulse * 26; this.mark.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
    const yaw = g.rotation.y + Math.PI + orbit.yaw, dist = 4.2 * orbit.zoom, h = Math.cos(orbit.pitch) * dist, want = new THREE.Vector3(g.position.x + Math.sin(yaw) * h, Math.min(5.5, 1.6 + Math.sin(orbit.pitch) * dist), g.position.z + Math.cos(yaw) * h);
    if (Math.abs(this.speed) > 0.8) orbit.yaw += Math.atan2(Math.sin(-orbit.yaw), Math.cos(-orbit.yaw)) * Math.min(1, dt * 1.5);
    // ตอนแต่ง กล้องหันไปหาชิ้นที่กำลังแต่ง
    const look = new THREE.Vector3(g.position.x, 1.2, g.position.z); g.visible = !this.focus;
    if (this.focus === 'mixer') { want.set(0, 2.5, L / 2 - 3.3); look.set(0, 1.1, L / 2 - 1.2); }
    else if (this.focus === 'item' && this.slot !== null) { const q = slotAt(this.build.v, this.slot); want.set(-Math.sign(q.x) * (W / 2 - 0.7), 2.3, THREE.MathUtils.clamp(q.z + 1.6, -L / 2 + 0.3, L / 2 - 0.3)); look.set(q.x, 0.9, q.z); }
    else if (this.focus) { want.set(0, 2.4, -L / 2 + 0.4); look.set(0, 1, L / 2 - 1); }
    if (this.snap) { this.cam.position.copy(want); this.snap = false; } else this.cam.position.lerp(want, 1 - Math.exp(-dt * 8));
    this.cam.lookAt(look); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix();
    this.cam.clearViewOffset(); if (up) this.cam.setViewOffset(innerWidth, innerHeight, 0, up / 2, innerWidth, innerHeight);
    this.renderer.render(this.scene, this.cam);
  }
  pos() { const g = this.kid.group; return [g.position.x, g.position.z, g.rotation.y]; }
  close() { if (!this.active) return; this.active = false; this.slot = this.focus = null; this.mark.removeFromParent(); for (const k of this.others.values()) k.dispose(); this.others.clear(); this.kid.dispose(); this.own.forEach(o => o.dispose()); this.own = []; this.tex.dispose(); this.scene = null; }
}
