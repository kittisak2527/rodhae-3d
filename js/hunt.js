// มินิเกม "แปลงร่างซ่อนแอบ": คนซ่อนปลอมตัวเป็นของในงานวัด คนหาต้องแตะให้ถูกตัวก่อนหมดเวลา
// คนเปิดสนามคุมบอท เวลา และตัดสินว่าใครโดนจับ ผู้เล่นแต่ละคนคุมตัวเอง
import * as THREE from 'three';
import { G, merge, box, cyl, sph, solidMat, nameTag } from './truck.js';
import { kidParts } from './paint.js';
import { cleanText } from './rules.js';

export const HALF = 24, HIDE_SEC = 15, SEEK_SEC = 100, SEEKERS = 2, REACH = 1.7;
export const BOT_LEVELS = { easy: { name: 'ง่าย', spot: 0.01, help: 0.06, taunt: 13 }, normal: { name: 'ปกติ', spot: 0.025, help: 0.04, taunt: 19 }, hard: { name: 'เก่ง', spot: 0.05, help: 0.02, taunt: 26 } };
const clamp = THREE.MathUtils.clamp, fin = Number.isFinite, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const NAMES = ['พี่มะม่วง', 'น้องแตงโม', 'น้องส้มโอ', 'น้องขนุน', 'พี่มังคุด', 'น้องลำไย'];
const H = Math.PI / 2;

// สิ่งกีดขวางใหญ่ [x, z, กว้าง, ลึก, สูง, ชนิด]
export const BLOCKS = [[0, 0, 8, 6, 5, 'wat'], [0, -20.5, 11, 4, 3, 'stage'],
  [-14, -10, 4.4, 2.6, 2.9, 'stall'], [-14, 2, 4.4, 2.6, 2.9, 'stall'], [-13, 14, 4.4, 2.6, 2.9, 'stall'], [14, -10, 4.4, 2.6, 2.9, 'stall'], [14, 2, 4.4, 2.6, 2.9, 'stall'], [13, 14, 4.4, 2.6, 2.9, 'stall'], [0, 14, 4.4, 2.6, 2.9, 'stall']];
const blockAt = (x, z, m = 0) => BLOCKS.find(b => Math.abs(x - b[0]) < b[2] / 2 + m && Math.abs(z - b[1]) < b[3] / 2 + m);

// ของที่แปลงร่างได้ r = รัศมี
export const PROPS = {
  speaker: { name: 'ตู้ลำโพง', r: 0.55, make: () => [G(box(0.9, 1.3, 0.7), '#454b63', 0, 0.65), G(cyl(0.34, 0.34, 0.06, 18), '#c9ced9', 0, 0.42, 0.35, H), G(cyl(0.28, 0.28, 0.08, 18), '#ff2e63', 0, 0.42, 0.35, H), G(cyl(0.18, 0.18, 0.08, 14), '#ffd400', 0, 0.98, 0.35, H)] },
  drum:    { name: 'ถังน้ำสีฟ้า', r: 0.48, make: () => [G(cyl(0.44, 0.44, 1.15, 18), '#2979ff', 0, 0.58), G(cyl(0.47, 0.47, 0.07, 18), '#1c57c4', 0, 0.38), G(cyl(0.47, 0.47, 0.07, 18), '#1c57c4', 0, 0.8), G(cyl(0.38, 0.38, 0.03, 18), '#8fd6ff', 0, 1.16)] },
  jar:     { name: 'โอ่งมังกร', r: 0.55, make: () => [G(sph(0.55, 16).scale(1, 0.95, 1), '#8a4a2b', 0, 0.55), G(cyl(0.36, 0.42, 0.16, 16), '#6e3820', 0, 1.06), G(cyl(0.4, 0.4, 0.06, 16), '#c98a4b', 0, 1.16), G(cyl(0.555, 0.555, 0.08, 16), '#d9a45f', 0, 0.62)] },
  plant:   { name: 'กระถางต้นไม้', r: 0.45, make: () => [G(cyl(0.38, 0.27, 0.5, 14), '#c4623a', 0, 0.25), G(cyl(0.05, 0.05, 0.5, 6), '#7a5230', 0, 0.7), G(new THREE.IcosahedronGeometry(0.46, 1), '#3f9142', 0, 1.15), G(sph(0.09, 8), '#ff66c4', 0.3, 1.3, 0.25), G(sph(0.09, 8), '#ff66c4', -0.28, 1.1, 0.33), G(sph(0.09, 8), '#ff66c4', 0.05, 1.5, -0.2)] },
  cone:    { name: 'กรวยจราจร', r: 0.38, make: () => [G(box(0.68, 0.07, 0.68), '#ff7a1a', 0, 0.035), G(cyl(0.05, 0.25, 0.86, 14), '#ff7a1a', 0, 0.5), G(cyl(0.125, 0.172, 0.2, 14), '#ffffff', 0, 0.58)] },
  crate:   { name: 'ลังไม้', r: 0.55, make: () => [G(box(0.9, 0.85, 0.9), '#b98549', 0, 0.43), ...[-1, 1].flatMap(q => [G(box(0.96, 0.1, 0.96), '#8a6239', 0, 0.43 + q * 0.37), G(box(0.1, 0.85, 0.96), '#8a6239', q * 0.4, 0.43)])] },
  tyre:    { name: 'กองยางรถ', r: 0.52, make: () => [0.16, 0.44, 0.72].map((y, i) => G(new THREE.TorusGeometry(0.35, 0.15, 8, 18), i % 2 ? '#2f333f' : '#1f222b', 0, y, 0, H)) },
  stool:   { name: 'เก้าอี้พลาสติก', r: 0.38, make: () => [G(box(0.55, 0.06, 0.55), '#ff2e63', 0, 0.66), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => G(cyl(0.035, 0.045, 0.64, 6), '#e3244f', a * 0.23, 0.32, b * 0.23))] },
  ice:     { name: 'ถังไอติม', r: 0.5, make: () => [G(box(0.9, 0.7, 0.62), '#f5f6fa', 0, 0.55), G(box(0.96, 0.1, 0.68), '#ff66c4', 0, 0.93), G(cyl(0.16, 0.16, 0.08, 12), '#22252e', -0.3, 0.16, 0.3, H), G(cyl(0.16, 0.16, 0.08, 12), '#22252e', 0.3, 0.16, 0.3, H), G(cyl(0.13, 0.02, 0.3, 10), '#d9a45f', 0, 0.55, 0.33), G(sph(0.14, 10), '#ff9ecb', 0, 0.74, 0.33)] },
  bear:    { name: 'ตุ๊กตาหมี', r: 0.48, make: () => [G(sph(0.42, 14).scale(1, 1.05, 0.9), '#c98a4b', 0, 0.44), G(sph(0.31, 14), '#c98a4b', 0, 1.02), G(sph(0.1, 8), '#a86f38', -0.24, 1.27), G(sph(0.1, 8), '#a86f38', 0.24, 1.27), G(sph(0.13, 10), '#f0d3a4', 0, 0.96, 0.25), G(sph(0.035, 6), '#111111', -0.11, 1.09, 0.27), G(sph(0.035, 6), '#111111', 0.11, 1.09, 0.27), G(sph(0.14, 8), '#a86f38', -0.27, 0.12, 0.28), G(sph(0.14, 8), '#a86f38', 0.27, 0.12, 0.28)] },
};
export const TYPES = Object.keys(PROPS);
let geoms; const propGeo = i => (geoms ??= TYPES.map(k => merge(PROPS[k].make())))[i];
let netGeo; const catchNet = () => (netGeo ??= merge([G(cyl(0.03, 0.03, 1.1, 6), '#c9ced9', 0.24, 1.15, 0.5, 1.1), G(new THREE.TorusGeometry(0.26, 0.03, 6, 18), '#ff2e63', 0.24, 1.42, 1.2, 0.5), G(sph(0.24, 10).scale(1, 1, 0.5), '#ffffff', 0.24, 1.35, 1.08)]));

// สุ่มแบบมีเมล็ด ทุกเครื่องจึงได้ฉากเดียวกัน
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function layout(seed) {
  const R = rng(seed), out = [];
  for (let c = 0; c < 50; c++) {
    const type = c < TYPES.length ? c : Math.floor(R() * TYPES.length), cx = (R() * 2 - 1) * (HALF - 2.5), cz = (R() * 2 - 1) * (HALF - 2.5), n = 2 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const x = clamp(cx + (R() - 0.5) * 4.4, -HALF + 1, HALF - 1), z = clamp(cz + (R() - 0.5) * 4.4, -HALF + 1, HALF - 1), yaw = R() * 6.283, r = PROPS[TYPES[type]].r;
      if (blockAt(x, z, r + 0.15) || Math.hypot(x, z - 7) < 3 || Math.hypot(x, z + 7) < 3 || out.some(d => Math.hypot(d.x - x, d.z - z) < d.r + r + 0.12)) continue;
      out.push({ x, z, yaw, type, r });
    }
  }
  return out;
}

class Player {
  constructor(i, scene, mat) {
    this.i = i; this.owner = null; this.role = i < SEEKERS ? 1 : 0; this.name = NAMES[i];
    const p = kidParts(), g = (this.group = new THREE.Group()), k = (this.kid = new THREE.Group()), add = (geo, m, to) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; to.add(o); return o; };
    add(p.body, mat, k); add(p.skin, solidMat, k); add(catchNet(), solidMat, k); this.legs = [-0.13, 0.13].map(x => { const l = add(p.leg, solidMat, k); l.position.set(x, 0.62, 0); return l; });
    this.prop = add(propGeo(0), solidMat, g); this.prop.receiveShadow = true; g.add(k); scene.add(g); this.setType(i); this.spawn();
  }
  spawn() { const s = this.role ? 7 : -7; Object.assign(this, { x: ((this.i % 4) - 1.5) * 1.1, z: s, yaw: this.role ? 0 : Math.PI, stun: 0, moving: false, step: 0, to: null, found: false, goal: null, wait: 0, stuck: 0, side: 1, tauntT: rand(6, 14), show: 0, busy: 0 }); }
  setType(t) { this.type = TYPES[t] ? t : 0; this.prop.geometry = propGeo(this.type); this.r = PROPS[TYPES[this.type]].r; }
  setName(n, human) { this.name = n; this.human = human; if (this.tag) { this.group.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); } this.tag = nameTag(n); this.tag.scale.set(human ? 2.9 : 2.2, human ? 0.55 : 0.41, 1); this.group.add(this.tag); }
}

export class HuntGame {
  // env: { renderer, send(msg), myId(), sfx(kind, ระดับเสียง), done(result), ui(id) }
  constructor(env) { this.env = env; this.active = false; this.keys = {}; this.joy = [0, 0]; this.bindInput(); }

  build(seed) {
    this.seed = seed; const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color('#ffb38a'); s.fog = new THREE.Fog('#ffb38a', 45, 130);
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 260);
    const sun = new THREE.DirectionalLight('#ffe2b8', 2.3); sun.position.set(-16, 28, 14); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 28, bottom: -28, far: 80 });
    s.add(sun, new THREE.HemisphereLight('#ffeede', '#a08b78', 2.1));
    const plane = (w, c, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.rotation.x = -H; m.position.y = y; m.receiveShadow = true; s.add(m); };
    plane(300, '#7fb057', -0.04); plane(HALF * 2, '#dcc093', 0);
    const L = [], F = ['#ff2e63', '#ffd400', '#3ddc5b', '#2979ff', '#ff8a00'];
    BLOCKS.forEach(([x, z, w, d, h, kind], i) => {
      if (kind === 'wat') {
        L.push(G(box(w, 0.5, d), '#e8dcc6', x, 0.25, z), G(box(w - 0.8, 2.8, d - 0.8), '#fff6e2', x, 1.9, z), G(box(1.5, 2, 0.1), '#8f2a1c', x, 1.5, z + d / 2 - 0.38), G(box(1.5, 2, 0.1), '#8f2a1c', x, 1.5, z - d / 2 + 0.38));
        for (let k = 0; k < 3; k++) L.push(G(new THREE.CylinderGeometry(0.001, 1, 1.5, 4, 1).rotateY(Math.PI / 4).scale((w - k * 2.2) * 0.75, 1, (d - k * 1.6) * 0.75), k % 2 ? '#e0a526' : '#c0392b', x, 4 + k * 0.9, z));
        L.push(G(cyl(0.02, 0.14, 1.4, 8), '#ffd400', x, 7, z));
      } else if (kind === 'stage') {
        L.push(G(box(w, 1.1, d), '#4a2f6b', x, 0.55, z), G(box(w, 3.6, 0.3), '#ff2e63', x, 2.6, z - d / 2 + 0.2));
        for (let k = 0; k < 9; k++) L.push(G(sph(0.17, 8), F[k % 5], x - w / 2 + 0.7 + k * 1.2, 4.2, z - d / 2 + 0.45));
        for (const q of [-1, 1]) L.push(G(box(1.2, 2.2, 1), '#1b1e28', x + q * 4.6, 2.2, z), G(cyl(0.45, 0.45, 0.1, 18), '#00d5e8', x + q * 4.6, 2.6, z + 0.5, H), G(cyl(0.45, 0.45, 0.1, 18), '#ffd400', x + q * 4.6, 1.7, z + 0.5, H));
      } else {
        const c = F[i % 5]; L.push(G(box(w, 0.95, d), '#b98549', x, 0.48, z), G(box(w + 0.1, 0.1, d + 0.1), '#f5f6fa', x, 1, z));
        for (const a of [-1, 1]) for (const b of [-1, 1]) L.push(G(cyl(0.05, 0.05, 2.6, 6), '#f5f6fa', x + a * (w / 2 - 0.1), 1.3, z + b * (d / 2 - 0.1)));
        for (let k = 0; k < 6; k++) L.push(G(box(w / 6, 0.12, d + 0.5), k % 2 ? '#ffffff' : c, x - w / 2 + (k + 0.5) * w / 6, 2.65, z));
        for (let k = 0; k < 7; k++) L.push(G(sph(0.16, 8), F[(k + i) % 5], x - w / 2 + 0.5 + k * 0.56, 1.18, z + (k % 2 - 0.5) * 0.9));
      }
    });
    for (const q of [-1, 1]) { L.push(G(box(HALF * 2 + 0.6, 1.3, 0.25), '#c0392b', 0, 0.65, q * (HALF + 0.15)), G(box(0.25, 1.3, HALF * 2 + 0.6), '#c0392b', q * (HALF + 0.15), 0.65, 0), G(box(HALF * 2 + 0.7, 0.1, 0.35), '#ffd400', 0, 1.33, q * (HALF + 0.15)), G(box(0.35, 0.1, HALF * 2 + 0.7), '#ffd400', q * (HALF + 0.15), 1.33, 0)); }
    // ไฟราวเหนือลาน ชิงช้าสวรรค์และต้นไม้ด้านนอก
    for (const z of [-15, -5, 7, 18]) for (let i = 0; i <= 24; i++) { const x = -HALF + i * 2; if (i % 24 === 0) L.push(G(cyl(0.08, 0.08, 5.4, 6), '#8a6239', x, 2.7, z)); L.push(G(sph(0.13, 6), F[i % 5], x, 5.2 - Math.sin((i % 12) / 12 * Math.PI) * 0.9, z)); }
    L.push(G(new THREE.TorusGeometry(9, 0.25, 6, 40), '#ff2e63', 22, 11, -42), G(new THREE.TorusGeometry(6.5, 0.15, 6, 36), '#ffd400', 22, 11, -42), G(cyl(0.3, 0.3, 12, 6), '#f5f6fa', 19.5, 5.5, -42, 0, 0, -0.42), G(cyl(0.3, 0.3, 12, 6), '#f5f6fa', 24.5, 5.5, -42, 0, 0, 0.42));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; L.push(G(cyl(0.09, 0.09, 18, 5), '#f5f6fa', 22, 11, -42, 0, 0, a / 2), G(box(1.5, 1.2, 1.4), F[i % 5], 22 + Math.cos(a) * 9, 11 + Math.sin(a) * 9 - 0.6, -42)); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 38 + (i * 7 % 5) * 3; if (Math.abs(a - 5.2) < 0.45) continue; L.push(G(cyl(0.3, 0.4, 3, 7), '#7a5230', Math.cos(a) * r, 1.5, Math.sin(a) * r), G(new THREE.IcosahedronGeometry(2.5, 1), i % 2 ? '#3f9142' : '#57ab4a', Math.cos(a) * r, 4.2, Math.sin(a) * r)); }
    const st = new THREE.Mesh(merge(L), solidMat); st.castShadow = st.receiveShadow = true; s.add(st); this.ownGeo = [st.geometry];
    // ของจริงที่ตั้งอยู่ในงาน
    this.decoys = layout(seed); const o = new THREE.Object3D();
    TYPES.forEach((_, t) => { const D = this.decoys.filter(d => d.type === t), m = new THREE.InstancedMesh(propGeo(t), solidMat, D.length); D.forEach((d, i) => { o.position.set(d.x, 0, d.z); o.rotation.y = d.yaw; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; s.add(m); });
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#ffd400', roughness: 0.4, side: THREE.DoubleSide });
    this.players = NAMES.map((_, i) => new Player(i, s, this.mat));
    const ring = (r, c) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.13, 30), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })); m.rotation.x = -H; m.visible = false; m.renderOrder = 5; s.add(m); return m; };
    this.aim = ring(0.72, '#ffffff'); this.mark = ring(0.66, '#3ddc5b');
    this.bubbles = this.players.map(() => { const b = nameTag('🎵 แบร่!'); b.material.depthTest = false; b.scale.set(3.4, 0.64, 1); b.visible = false; s.add(b); return b; });
  }

  // ---------- เริ่ม / จบ ----------
  start({ role, level, name }) {
    this.build(Math.floor(Math.random() * 1e9)); this.host = true; this.hostId = this.env.myId(); this.level = BOT_LEVELS[level] ? level : 'easy'; this.time = HIDE_SEC + SEEK_SEC;
    this.players.forEach((a, i) => { a.setName(NAMES[i], false); a.setType(Math.floor(Math.random() * TYPES.length)); });
    const a = this.slot(role); a.owner = 'me'; a.setName(name, true); this.enter(a.i); this.env.send({ t: 'ho' });
  }
  // หาที่ว่างตามที่อยากเล่นก่อน ถ้าเต็มให้อีกฝ่าย
  slot(role) { const want = role === 'seek' ? 1 : role === 'hide' ? 0 : Math.random() < 0.35 ? 1 : 0, free = this.players.filter(a => !a.owner && !a.found); return free.find(a => a.role === want) ?? free[0] ?? this.players.find(a => !a.owner); }
  join(hostId, { role, name }) { this.wait = { hostId }; this.env.send({ t: 'hj', to: hostId, r: role, n: name }); }
  enter(i) {
    this.me = this.players[i]; this.me.owner = 'me'; this.active = true; this.over = false; this.startRole = this.me.role; this.catches = this.taunts = this.lived = 0; this.yaw = this.me.role ? 0 : Math.PI; this.keys = {}; this.joy = [0, 0]; this.sendT = 0; this.late = 0; this.elapsed = 0; this.tauntCd = 0; this.changeCd = 0; this.snapCam = true; this.asked = 0; this.phase = null; this.from = this.time;
    this.env.ui('huntui').hidden = false; this.buttons();
    this.say(this.me.role ? 'หลับตาก่อนนะ รอเพื่อนไปซ่อน!' : 'รีบหาที่ซ่อน แล้วกดแปลงร่าง!', 3200);
  }
  buttons() {
    const s = this.me.role, u = this.env.ui; u('huntact').innerHTML = s ? '🖐️<small>จับ!</small>' : '🎭<small>แปลงร่าง</small>'; u('hunttaunt').hidden = !!s;
    u('hunthint').textContent = s ? 'เดิน W A S D · หันด้วยเมาส์หรือ ← → · เดินไปใกล้ของที่สงสัย แล้วคลิกหรือกด Space เพื่อจับ · Esc ปล่อยเมาส์' : 'เดิน W A S D · หันด้วยเมาส์หรือ ← → · คลิกหรือ Space แปลงร่าง · F แหย่คนหาได้เหรียญเพิ่ม · อยู่นิ่ง ๆ จะเนียนที่สุด';
  }
  // เวลาที่ซ่อนรอดจริง นับจากตอนเข้ามาเล่น
  stayed() { return clamp(Math.min(SEEK_SEC, this.from) - this.time, 0, SEEK_SEC); }
  hiders() { return this.players.filter(a => !a.role); }
  finish(frac = 1) {
    if (this.over) return; this.over = true; this.env.ui('huntmsg').textContent = ''; if (document.pointerLockElement) document.exitPointerLock();
    const left = this.hiders().length, hid = this.startRole === 0, safe = hid && !this.me.role;
    if (safe) this.lived = this.stayed();
    this.env.done({ role: hid ? 'hide' : 'seek', survived: safe, win: frac > 0.9 && (hid ? safe : !left), left, catches: this.catches, taunts: this.taunts, lived: this.lived, friends: this.players.filter(a => a.owner && a.owner !== 'me').length, frac });
  }
  quit() { if (!this.active) return; if (!this.over) this.env.send(this.host ? { t: 'hx' } : { t: 'hq' }); this.dispose(); }
  dispose() {
    this.active = false; this.env.ui('huntui').hidden = true; if (document.pointerLockElement) document.exitPointerLock();
    this.scene.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); if (o.isMesh && ['PlaneGeometry', 'RingGeometry'].includes(o.geometry.type)) { o.geometry.dispose(); o.material.dispose(); } if (o.isDirectionalLight) o.dispose(); });
    this.ownGeo.forEach(g => g.dispose()); this.mat.dispose(); this.scene = null;
  }

  // ---------- ออนไลน์ ----------
  roster() { return this.players.map(a => [a.owner === 'me' ? this.env.myId() : a.owner, a.name, a.role, a.found ? 1 : 0]); }
  applyRoster(r) { const my = this.env.myId(); r.forEach(([o, n, role, f], i) => { const a = this.players[i], id = typeof o === 'string' ? o : null; a.owner = id === my ? 'me' : id; a.role = role ? 1 : 0; a.found = !!f; n = cleanText(n, 18) || NAMES[i]; if (n !== a.name || !a.tag) a.setName(n, !!id); }); }
  okRoster(r) { return Array.isArray(r) && r.length === NAMES.length && r.every(Array.isArray); }
  pack(a) { const n = v => +v.toFixed(2); return [a.i, n(a.x), n(a.z), n(a.yaw), a.type, a.stun > 0 ? 1 : 0]; }
  message(from, m) {
    if (this.wait && m.t === 'hs' && from === this.wait.hostId && m.to === this.env.myId()) {
      if (!this.okRoster(m.r) || !fin(m.T) || !Number.isInteger(m.s) || !Array.isArray(m.a)) return;
      const i = m.r.findIndex(r => r[0] === this.env.myId()); if (i < 0) return;
      this.build(m.s); this.host = false; this.hostId = from; this.level = BOT_LEVELS[m.l] ? m.l : 'easy'; this.time = clamp(m.T, 0, HIDE_SEC + SEEK_SEC); this.wait = null; this.applyRoster(m.r);
      for (const r of m.a) if (this.okState(r)) { const a = this.players[r[0]]; [a.x, a.z, a.yaw] = [clamp(r[1], -HALF, HALF), clamp(r[2], -HALF, HALF), r[3]]; a.setType(r[4]); }
      this.enter(i); this.elapsed = HIDE_SEC + SEEK_SEC - this.time; return;
    }
    if (!this.active || this.over) return;
    if (this.host) {
      if (m.t === 'hj' && m.to === this.env.myId()) {
        const a = this.players.find(q => q.owner === from) ?? this.slot(m.r); if (!a) return;
        a.owner = from; a.setName(cleanText(m.n, 18) || 'เพื่อน', true); a.to = null; if (this.time > SEEK_SEC) { const t = a.type; a.spawn(); a.setType(t); }
        this.env.send({ t: 'hs', to: from, r: this.roster(), s: this.seed, T: this.time, l: this.level, a: this.players.map(q => this.pack(q)) }); this.env.send({ t: 'hr', r: this.roster() }); return;
      }
      if (m.t === 'hq') return this.left(from);
      if (m.t === 'hc') { const by = this.players.find(q => q.owner === from), a = this.players[m.k]; if (by?.role && a && !a.role && this.time < SEEK_SEC && Math.hypot(by.x - a.x, by.z - a.z) < 6) this.caught(a, by); return; }
    } else if (from === this.hostId) {
      if (m.t === 'hr' && this.okRoster(m.r)) return this.applyRoster(m.r);
      if (m.t === 'hf') { const a = this.players[m.k], by = this.players[m.b]; if (a && by && !a.role) this.caught(a, by); return; }
      if (m.t === 'he') return this.finish();
      if (m.t === 'hx') return this.finish(this.elapsed / (HIDE_SEC + SEEK_SEC));
    }
    const isHost = from === this.hostId, mine = this.players.find(a => a.owner === from), may = a => a && a !== this.me && (a === mine || (isHost && !a.owner));
    if (m.t === 'ha' && Array.isArray(m.a)) {
      for (const r of m.a.slice(0, 6)) if (this.okState(r) && may(this.players[r[0]])) { const a = this.players[r[0]]; a.to = [clamp(r[1], -HALF, HALF), clamp(r[2], -HALF, HALF), r[3]]; if (r[4] !== a.type) a.setType(r[4]); a.stun = r[5] ? 0.3 : 0; }
      if (isHost && fin(m.T)) this.time = clamp(m.T, 0, HIDE_SEC + SEEK_SEC);
    } else if (m.t === 'ht' && may(this.players[m.i])) this.bubble(this.players[m.i]);
  }
  okState(r) { return Array.isArray(r) && r.length === 6 && r.every(fin) && !!this.players[r[0]] && !!TYPES[r[4]]; }
  left(id) {
    if (!this.active || this.over) return;
    if (id === this.hostId && !this.host) return this.finish(this.elapsed / (HIDE_SEC + SEEK_SEC));
    if (this.host) { const a = this.players.find(q => q.owner === id); if (a) { a.owner = null; a.goal = null; a.stun = 0; a.setName(NAMES[a.i], false); this.env.send({ t: 'hr', r: this.roster() }); } }
  }
  owns(a) { return a === this.me || (this.host && !a.owner); }

  // ---------- จับและแหย่ ----------
  // ของจริงกับคนปลอมตัวต้องเล็งได้เหมือนกันทุกอย่าง ไม่อย่างนั้นวงเล็งจะเฉลย
  target() {
    const a = this.me; let best = null, bs = 9;
    const look = (o, who) => { const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz) - o.r; if (d > REACH) return; const q = Math.abs(wrapA(Math.atan2(dx, dz) - a.yaw)); if (q > 0.75) return; const s = d + q * 2.2; if (s < bs) { bs = s; best = { o, who }; } };
    for (const d of this.decoys) look(d, null); for (const p of this.players) if (!p.role) look(p, p); return best;
  }
  grab() {
    const a = this.me; if (!a.role || a.stun > 0 || this.time > SEEK_SEC) return; const q = this.target(); if (!q) { this.say('เดินเข้าไปใกล้ ๆ ของที่สงสัยก่อน'); return; }
    if (q.who) { if (this.host) this.caught(q.who, a); else if (performance.now() - this.asked > 400) { this.asked = performance.now(); this.env.send({ t: 'hc', k: q.who.i }); } }
    else { a.stun = 1.8; this.env.sfx('no'); this.say(`นั่น${PROPS[TYPES[q.o.type]].name}ของจริง! 😵`); }
  }
  caught(a, by) {
    if (a.role) return; a.role = 1; a.found = true; a.stun = 1.6; a.goal = null; if (this.host) this.env.send({ t: 'hf', k: a.i, b: by.i });
    this.env.sfx('good'); this.changed = true;
    if (a === this.me) { this.lived = this.stayed(); this.yaw = a.yaw; this.buttons(); this.env.sfx('no'); this.say(`${by.name} จับได้แล้ว! มาช่วยหาคนอื่นกัน`, 3000); }
    else if (by === this.me) { this.catches++; this.env.sfx('coin'); this.say(`จับ ${a.name} ได้แล้ว! 🎉`, 2200); } else this.say(`${by.name} จับ ${a.name} ได้!`, 2000);
    if (this.host && !this.hiders().length) { this.env.send({ t: 'he' }); this.finish(); }
  }
  bubble(a) { if (a.role) return; a.show = 1.5; const b = this.bubbles[a.i]; b.position.set(a.x + rand(-2, 2), 2.6, a.z + rand(-2, 2)); this.env.sfx('taunt', clamp(1.1 - Math.hypot(a.x - this.me.x, a.z - this.me.z) / 26, 0.08, 1)); if (this.host) for (const s of this.players) if (s.role && !s.owner && Math.hypot(s.x - a.x, s.z - a.z) < 16 && Math.random() < BOT_LEVELS[this.level].spot * 5) { s.goal = { a }; s.busy = 7; } }
  taunt(a) { if (a.role || this.time > SEEK_SEC) return; a.tauntT = a.owner ? 24 : BOT_LEVELS[this.level].taunt * rand(0.8, 1.2); this.bubble(a); this.env.send({ t: 'ht', i: a.i }); }
  tease() { if (this.me.role || this.time > SEEK_SEC || this.tauntCd > 0) return; this.tauntCd = 8; this.taunts++; this.taunt(this.me); this.say('แบร่! +15 🪙'); }
  change() { const a = this.me; if (a.role || this.changeCd > 0) return; this.changeCd = 0.25; a.setType((a.type + 1) % TYPES.length); this.env.sfx('pop'); this.say(`แปลงเป็น${PROPS[TYPES[a.type]].name}`); }
  act() { if (this.me.role) this.grab(); else this.change(); }
  say(t, ms = 1600) { const e = this.env.ui('huntmsg'); e.textContent = t; clearTimeout(this.sayT); this.sayT = setTimeout(() => (e.textContent = ''), ms); }

  // ---------- เดิน ----------
  walk(a, mx, mz, dt, v) {
    const len = Math.hypot(mx, mz), r = a.role ? 0.38 : a.r; a.moving = len > 0.1 && !(a.stun > 0);
    if (a.moving) { a.x += mx / Math.max(1, len) * v * dt; a.z += mz / Math.max(1, len) * v * dt; }
    for (const d of this.decoys) { const dx = a.x - d.x, dz = a.z - d.z, q = Math.hypot(dx, dz) || 0.01, m = d.r + r; if (q < m) { a.x = d.x + dx / q * m; a.z = d.z + dz / q * m; } }
    for (const [bx, bz, w, d] of BLOCKS) { const px = w / 2 + r - Math.abs(a.x - bx), pz = d / 2 + r - Math.abs(a.z - bz); if (px > 0 && pz > 0) { if (px < pz) a.x += Math.sign(a.x - bx || 1) * px; else a.z += Math.sign(a.z - bz || 1) * pz; } }
    a.x = clamp(a.x, -HALF + r, HALF - r); a.z = clamp(a.z, -HALF + r, HALF - r);
  }
  mine(dt) {
    const a = this.me, k = this.keys; this.yaw += ((k.tl ? 1 : 0) - (k.tr ? 1 : 0)) * 2.4 * dt; this.tauntCd -= dt; this.changeCd -= dt;
    const f = (k.up ? 1 : 0) - (k.down ? 1 : 0) - this.joy[1], r = (k.right ? 1 : 0) - (k.left ? 1 : 0) + this.joy[0], s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    if (a.role && this.time > SEEK_SEC) { a.moving = false; a.yaw = this.yaw; return; }
    this.walk(a, s * f - c * r, c * f + s * r, dt, a.role ? 5.6 : 5); if (a.role) a.yaw = this.yaw; else if (a.moving) a.yaw = Math.atan2(s * f - c * r, c * f + s * r);
  }
  hideSpot(a) { for (let i = 0; i < 20; i++) { const d = pick(this.decoys), q = Math.random() * 6.283, r = PROPS[TYPES[d.type]].r, m = d.r + r + 0.12, x = d.x + Math.sin(q) * m, z = d.z + Math.cos(q) * m; if (Math.abs(x) > HALF - r || Math.abs(z) > HALF - r || blockAt(x, z, r) || this.decoys.some(e => e !== d && Math.hypot(e.x - x, e.z - z) < e.r + r)) continue; a.setType(d.type); return { x, z }; } return { x: a.x, z: a.z }; }
  bot(a, dt) {
    const seek = this.time <= SEEK_SEC, L = BOT_LEVELS[this.level]; if (a.role && !seek) { a.moving = false; return; } if (a.stun > 0) { a.moving = false; return; }
    if (!a.role) {
      if (!a.goal) a.goal = this.hideSpot(a);
      const d = Math.hypot(a.goal.x - a.x, a.goal.z - a.z); if (a.hidden) { a.moving = false; const near = this.players.some(s => s.role && Math.hypot(s.x - a.x, s.z - a.z) < 3.2); if (seek && near && Math.random() < dt * 0.1) { a.hidden = false; a.goal = this.hideSpot(a); } return; }
      if (d < 0.12 || (d < 1 && a.stuck > 0)) { a.hidden = true; a.yaw = Math.random() * 6.283; a.moving = false; return; }
    } else {
      // มีเด็กเป็นคนหา: บอทเป็นผู้ช่วย ระดับง่ายจะช่วยเก่งกว่า
      const helper = this.players.some(s => s.owner && s.role && !s.found), spot = helper ? L.help : L.spot;
      a.busy -= dt; if (a.goal?.a?.role) a.goal = null;
      // เห็นของที่ขยับได้ บอทจะสงสัย
      for (const h of this.players) if (!h.role && h.moving && h !== a.goal?.a && Math.hypot(h.x - a.x, h.z - a.z) < 9 && Math.random() < dt * (0.08 + spot * 5)) { a.goal = { a: h }; a.busy = 6; }
      if (!a.goal || a.busy <= 0) { const h = pick(this.hiders()); a.goal = h && Math.random() < spot ? { a: h } : { d: pick(this.decoys) }; a.busy = 8; }
      const o = a.goal.a ?? a.goal.d; if (Math.hypot(o.x - a.x, o.z - a.z) - o.r < 1) { if (a.goal.a) this.caught(a.goal.a, a); else a.stun = 1.8; a.goal = null; a.moving = false; return; }
    }
    const o = a.goal.a ?? a.goal.d ?? a.goal, want = Math.atan2(o.x - a.x, o.z - a.z); let mx = Math.sin(want), mz = Math.cos(want);
    if (a.stuck > 0) { a.stuck -= dt; const u = mx; mx = mx * 0.3 - mz * a.side; mz = mz * 0.3 + u * a.side; }
    a.yaw += clamp(wrapA(Math.atan2(mx, mz) - a.yaw), -7 * dt, 7 * dt); const ox = a.x, oz = a.z, v = Math.min(a.role ? 4.6 : 5, Math.hypot(o.x - a.x, o.z - a.z) / dt); this.walk(a, mx, mz, dt, v);
    if (a.stuck <= 0 && Math.hypot(a.x - ox, a.z - oz) < v * dt * 0.4) { a.stuck = rand(0.5, 1.4); a.side *= -1; }
  }

  frame(dt, t) {
    if (!this.active) return; const me = this.me;
    if (!this.over) {
      this.time -= dt; this.elapsed += dt; const phase = this.time > SEEK_SEC ? 0 : 1;
      if (phase !== this.phase) { if (this.phase === 0) { this.env.sfx('horn'); this.say(me.role ? 'ไปหากันเลย! ของชิ้นไหนน่าสงสัย?' : 'คนหาออกมาแล้ว อยู่นิ่ง ๆ นะ!', 2600); } this.phase = phase; }
      for (const a of this.players) {
        a.stun = Math.max(0, a.stun - dt); a.show = Math.max(0, a.show - dt);
        if (this.owns(a)) { if (a === me) this.mine(dt); else this.bot(a, dt); if (phase && !a.role && (a.tauntT -= dt) <= 0) this.taunt(a); if (this.over) break; }
        else if (a.to) { const q = 1 - Math.exp(-dt * 12), ox = a.x, oz = a.z, far = Math.hypot(a.to[0] - a.x, a.to[1] - a.z); if (far > 6 || far < 0.02) [a.x, a.z] = a.to; else { a.x += (a.to[0] - a.x) * q; a.z += (a.to[1] - a.z) * q; } a.moving = Math.hypot(a.x - ox, a.z - oz) > dt * 0.5; a.yaw += wrapA(a.to[2] - a.yaw) * q; }
      }
      if (!this.over) { this.sync(dt); if (this.time <= 0) { if (this.host) { this.env.send({ t: 'he' }); this.finish(); } else if ((this.late += dt) > 4) this.finish(); } }
    }
    for (const a of this.players) {
      const g = a.group; g.position.set(a.x, 0, a.z); g.rotation.y = a.yaw; a.kid.visible = !!a.role; a.prop.visible = !a.role;
      a.step += dt * (a.moving ? 11 : 0); const q = a.moving ? Math.sin(a.step) : 0; a.legs[0].rotation.x = q * 0.6; a.legs[1].rotation.x = -q * 0.6; a.kid.rotation.z = a.stun > 0 ? Math.sin(t * 16) * 0.12 : 0;
      a.prop.position.y = a.moving && !a.role ? Math.abs(q) * 0.16 : 0; a.prop.rotation.z = a.moving && !a.role ? Math.cos(a.step) * 0.09 : 0;
      if (a.tag) { a.tag.position.y = a.role ? 2.45 : 1.95; a.tag.visible = a !== me && (!!a.role || !me.role || this.over); } this.bubbles[a.i].visible = a.show > 0 && a !== me;
    }
    this.mark.visible = !me.role; this.mark.position.set(me.x, 0.04, me.z);
    const aim = me.role && !this.over && this.time <= SEEK_SEC && !(me.stun > 0) ? this.target() : null; this.aim.visible = !!aim; if (aim) { this.aim.position.set(aim.o.x, 0.05, aim.o.z); this.aim.scale.setScalar(1 + Math.sin(t * 8) * 0.05); }
    this.hud(); this.look(dt); this.env.renderer.render(this.scene, this.cam);
  }
  // กล้องอยู่หลังตัว ถ้ามีร้านหรือวัดบังให้ขยับเข้ามาใกล้
  look(dt) {
    const m = this.me, s = Math.sin(this.yaw), c = Math.cos(this.yaw), B = this.env.renderer.domElement; let d = 1.4;
    while (d < 5.8 && !blockAt(m.x - s * (d + 0.3), m.z - c * (d + 0.3), 0.3)) d += 0.3;
    this.dist = this.snapCam ? d : d < this.dist ? d : this.dist + (d - this.dist) * Math.min(1, dt * 5); this.snapCam = false;
    this.cam.position.set(m.x - s * this.dist, 1.9 + this.dist * 0.36, m.z - c * this.dist); this.cam.lookAt(m.x + s * 3, 0.9, m.z + c * 3);
    const asp = B.width / B.height; if (this.cam.aspect !== asp) { this.cam.aspect = asp; this.cam.fov = asp < 1 ? 75 : 60; this.cam.updateProjectionMatrix(); }
  }
  sync(dt) { if ((this.sendT -= dt) > 0) return; this.sendT = 0.1; this.env.send({ t: 'ha', a: this.players.filter(a => this.owns(a)).map(a => this.pack(a)), ...(this.host ? { T: +this.time.toFixed(2) } : {}) }); }
  hud() {
    const u = this.env.ui, set = (id, v) => { if (u(id).textContent !== v) u(id).textContent = v; }, hide = this.time > SEEK_SEC, s = Math.max(0, Math.ceil(hide ? this.time - SEEK_SEC : this.time)), n = this.hiders().length;
    set('huntcount', `🙈 ซ่อน ${n} · 🔎 หา ${this.players.length - n}`); set('hunttime', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); set('huntphase', hide ? 'เวลาซ่อน' : 'เวลาหา');
    const blind = !!this.me.role && hide && !this.over; if (u('blind').hidden === blind) u('blind').hidden = !blind; if (blind) set('blindnum', String(s));
    const cd = this.tauntCd > 0; if (u('hunttaunt').disabled !== (cd || hide)) u('hunttaunt').disabled = cd || hide;
  }

  // ---------- ปุ่มควบคุม ----------
  bindInput() {
    const K = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr' }, u = this.env.ui, on = () => this.active && !this.over;
    addEventListener('keydown', e => { if (!on() || document.querySelector('dialog[open]')) return; if (K[e.code]) this.keys[K[e.code]] = true; else if (e.code === 'Space') { if (!e.repeat) this.act(); } else if (e.code === 'KeyF') { if (!e.repeat) this.tease(); } else return; e.preventDefault(); });
    addEventListener('keyup', e => { if (K[e.code]) this.keys[K[e.code]] = false; });
    addEventListener('blur', () => { this.keys = {}; this.joy = [0, 0]; });
    const area = u('huntarea');
    area.onpointerdown = e => { if (!on()) return; this.drag = [e.pointerId, e.clientX]; if (e.pointerType !== 'mouse') return; if (document.pointerLockElement === area) { if (e.button === 0) this.act(); } else try { area.requestPointerLock()?.catch?.(() => {}); } catch {} };
    addEventListener('pointermove', e => { if (!on()) return; if (document.pointerLockElement === area) this.yaw -= e.movementX * 0.0028; else if (this.drag?.[0] === e.pointerId) { this.yaw -= (e.clientX - this.drag[1]) * 0.007; this.drag[1] = e.clientX; } });
    const up = e => { if (this.drag?.[0] === e.pointerId) this.drag = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); area.oncontextmenu = e => e.preventDefault();
    const tap = (id, fn) => { const b = u(id); b.onpointerdown = e => { if (on()) fn(); e.preventDefault(); }; b.oncontextmenu = e => e.preventDefault(); }; tap('huntact', () => this.act()); tap('hunttaunt', () => this.tease());
    const j = u('hjoy'), nub = u('hnub'), move = e => { const r = j.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); this.joy = [x / l, y / l]; nub.style.transform = `translate(${this.joy[0] * 36}px,${this.joy[1] * 36}px)`; };
    j.onpointerdown = e => { j.setPointerCapture(e.pointerId); this.joyId = e.pointerId; move(e); }; j.onpointermove = e => { if (this.joyId === e.pointerId) move(e); };
    j.onpointerup = j.onpointercancel = () => { this.joyId = null; this.joy = [0, 0]; nub.style.transform = ''; };
  }
}
