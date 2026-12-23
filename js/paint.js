// มินิเกม "สาดสีสงกรานต์": 3 ต่อ 3 ทาสีพื้นให้ได้มากกว่าอีกทีมเมื่อหมดเวลา
// คนเปิดสนามคุมบอทและเวลา ผู้เล่นแต่ละคนคุมตัวเอง
import * as THREE from 'three';
import { G, merge, box, cyl, sph, solidMat, nameTag } from './truck.js';
import { cleanText } from './rules.js';

export const HX = 21, HZ = 14, CELL = 0.5, NX = HX * 2 / CELL, NZ = HZ * 2 / CELL, MATCH_SEC = 90;
export const WEAPONS = {
  gun:    { name: 'ปืนฉีดน้ำสี', icon: '🔫', tip: 'ยิงรัว ยิงได้ไกล', cd: 0.14, ink: 1.5, dmg: 22 },
  roller: { name: 'ลูกกลิ้งทาสี', icon: '🖌️', tip: 'กลิ้งทาเป็นทางกว้าง', cd: 0.1, ink: 1.3, dmg: 18 },
  bucket: { name: 'ถังสาดสี', icon: '🪣', tip: 'สาดทีเดียวเป็นวงกว้าง', cd: 0.75, ink: 10, dmg: 24 },
};
export const LEVELS = { easy: { name: 'ง่าย', k: 0.5 }, normal: { name: 'ปกติ', k: 0.75 }, hard: { name: 'เก่ง', k: 1.05 } };
const PAIRS = [['#ff9500', '#2f5bff'], ['#ff3d9a', '#00c2b8'], ['#8b3dff', '#e8d400']];
const BOXES = [[0, 0, 4, 4, 1.7], [-8, 6, 3, 2, 1.5], [8, -6, 3, 2, 1.5], [-8, -6.5, 2, 3.4, 1.5], [8, 6.5, 2, 3.4, 1.5], [0, 9.5, 5, 1.4, 1.3], [0, -9.5, 5, 1.4, 1.3], [-14, 0, 1.4, 4.5, 1.2], [14, 0, 1.4, 4.5, 1.2]];
const inBox = (x, z, m = 0) => BOXES.find(b => Math.abs(x - b[0]) < b[2] / 2 + m && Math.abs(z - b[1]) < b[3] / 2 + m);
const clamp = THREE.MathUtils.clamp, rand = (a, b) => a + Math.random() * (b - a), fin = Number.isFinite;
const spawnOf = i => [(i < 3 ? -1 : 1) * 18.5, ((i % 3) - 1) * 4];
const BOTS = ['น้องส้มโอ', 'น้องขนุน', 'พี่มะม่วง', 'น้องแตงโม', 'พี่มังคุด', 'น้องลำไย'];

// ---------- สนามสี ----------
export class Turf {
  constructor() {
    this.g = new Uint8Array(NX * NZ); this.count = [0, 0, 0]; this.total = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (inBox((i + 0.5) * CELL - HX, (j + 0.5) * CELL - HZ)) this.g[j * NX + i] = 9; else this.total++;
  }
  at(x, z) { const i = Math.floor((x + HX) / CELL), j = Math.floor((z + HZ) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? 9 : this.g[j * NX + i]; }
  // team 0/1 เก็บเป็น 1/2
  splat(x, z, r, team) {
    const v = team + 1;
    for (let j = Math.max(0, Math.floor((z - r + HZ) / CELL)); j <= Math.min(NZ - 1, Math.floor((z + r + HZ) / CELL)); j++)
      for (let i = Math.max(0, Math.floor((x - r + HX) / CELL)); i <= Math.min(NX - 1, Math.floor((x + r + HX) / CELL)); i++) {
        const k = j * NX + i, o = this.g[k]; if (o === 9 || o === v) continue;
        if (((i + 0.5) * CELL - HX - x) ** 2 + ((j + 0.5) * CELL - HZ - z) ** 2 > r * r) continue;
        if (o) this.count[o]--; this.g[k] = v; this.count[v]++;
      }
  }
  pct() { return [this.count[1] / this.total * 100, this.count[2] / this.total * 100]; }
  dump() { return Array.from(this.g, v => (v === 9 ? 0 : v)).join(''); }
  load(s) { if (typeof s !== 'string' || s.length !== this.g.length) return false; this.count = [0, 0, 0]; for (let k = 0; k < s.length; k++) if (this.g[k] !== 9) { const v = s[k] === '1' ? 1 : s[k] === '2' ? 2 : 0; this.g[k] = v; if (v) this.count[v]++; } return true; }
}

// ---------- ตัวละคร ----------
const SKIN = '#e3a877', W = '#ffffff';
let geos;
export const kidParts = parts;
function parts() {
  return (geos ??= {
    body: merge([G(cyl(0.24, 0.3, 0.62, 12), W, 0, 0.95), G(sph(0.29, 14).scale(1, 0.62, 1), W, 0, 1.67, -0.01), G(box(0.36, 0.05, 0.26), W, 0, 1.62, 0.3), G(cyl(0.17, 0.17, 0.5, 12), W, 0, 1.0, -0.34)]),
    skin: merge([G(sph(0.27, 14), SKIN, 0, 1.52, 0.02), G(sph(0.04, 6), '#1c1f2b', -0.1, 1.53, 0.27), G(sph(0.04, 6), '#1c1f2b', 0.1, 1.53, 0.27), G(cyl(0.07, 0.07, 0.42, 8), SKIN, -0.27, 1.05, 0.18, 1.2, 0, 0.3), G(cyl(0.07, 0.07, 0.42, 8), SKIN, 0.27, 1.05, 0.18, 1.2, 0, -0.3), G(cyl(0.05, 0.05, 0.14, 8), '#c9ced9', 0, 1.3, -0.34)]),
    leg: merge([G(cyl(0.1, 0.09, 0.5, 8), '#2b3a67', 0, -0.25), G(box(0.18, 0.12, 0.3), W, 0, -0.52, 0.05)]),
    gun: merge([G(cyl(0.09, 0.09, 0.7, 10), W, 0.22, 1.0, 0.55, Math.PI / 2), G(cyl(0.13, 0.13, 0.28, 10), '#ffffff', 0.22, 1.14, 0.42, Math.PI / 2), G(box(0.08, 0.2, 0.1), '#22252e', 0.22, 0.86, 0.34)]),
    roller: merge([G(cyl(0.2, 0.2, 1.5, 14), W, 0, 0.22, 1.15, 0, 0, Math.PI / 2), G(cyl(0.04, 0.04, 1.1, 6), '#c9ced9', 0, 0.62, 0.75, -0.85)]),
    bucket: merge([G(cyl(0.3, 0.21, 0.42, 14, true), W, 0, 0.98, 0.55, 0.7), G(cyl(0.21, 0.21, 0.03, 14), '#c9ced9', 0, 0.84, 0.42, 0.7)]),
    duck: merge([G(sph(0.5, 14).scale(0.9, 0.62, 1.15), W, 0, 0.26), G(sph(0.29, 14), W, 0, 0.72, 0.3), G(cyl(0.05, 0.13, 0.22, 8), '#ff8a00', 0, 0.68, 0.62, Math.PI / 2), G(sph(0.045, 6), '#111111', -0.14, 0.8, 0.52), G(sph(0.045, 6), '#111111', 0.14, 0.8, 0.52), G(cyl(0.001, 0.16, 0.34, 6), W, 0, 0.45, -0.56, -0.8)]),
  });
}

class Actor {
  constructor(i, mat, scene) {
    this.i = i; this.team = i < 3 ? 0 : 1; this.owner = null; this.weapon = 'gun'; this.name = BOTS[i];
    const p = parts(), g = (this.group = new THREE.Group()), k = (this.kid = new THREE.Group()), add = (geo, m, to = k) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; to.add(o); return o; };
    this.mat = mat; add(p.body, mat); add(p.skin, solidMat);
    this.legs = [-0.13, 0.13].map(x => { const l = add(p.leg, solidMat); l.position.set(x, 0.62, 0); return l; });
    this.wmesh = add(p.gun, mat); this.duck = add(p.duck, mat, g); g.add(k); scene.add(g);
    this.reset();
  }
  reset() {
    const [x, z] = spawnOf(this.i);
    Object.assign(this, { x, z, yaw: this.team ? -Math.PI / 2 : Math.PI / 2, hp: 100, ink: 100, dead: 0, inv: 2, swim: false, fire: false, cd: 0, hurt: 9, step: 0, to: null, think: 0, goal: null, stuck: 0 });
  }
  setWeapon(w) { this.weapon = Object.hasOwn(WEAPONS, w) ? w : 'gun'; this.wmesh.geometry = parts()[this.weapon]; }
  setName(n, human) { this.name = n; if (this.tag) { this.group.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); } this.tag = nameTag(n); this.tag.scale.set(human ? 2.9 : 2.2, human ? 0.55 : 0.41, 1); this.tag.position.y = 2.5; this.group.add(this.tag); }
}

export class PaintGame {
  // env: { renderer, send(msg), myId(), sfx(kind), done(result), ui(id) }
  constructor(env) { this.env = env; this.active = false; this.keys = {}; this.joy = [0, 0]; this.bindInput(); }

  build(pair) {
    this.pair = pair; const s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color('#8fd6ff'); s.fog = new THREE.Fog('#8fd6ff', 60, 160);
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
    const sun = new THREE.DirectionalLight('#fff4dd', 2.4); sun.position.set(12, 30, 10); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, far: 70 }); s.add(sun, new THREE.HemisphereLight('#e8f6ff', '#b9a98a', 2));
    this.turf = new Turf();
    this.cv = Object.assign(document.createElement('canvas'), { width: HX * 40, height: HZ * 40 }); this.cx = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); Object.assign(this.tex, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, anisotropy: 4 });
    this.clearFloor();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    const land = new THREE.Mesh(new THREE.CircleGeometry(200, 32), new THREE.MeshStandardMaterial({ color: '#79b651', roughness: 1 })); land.rotation.x = -Math.PI / 2; land.position.y = -0.05; s.add(floor, land);
    // ตู้ลำโพงเป็นที่กำบัง รั้วและธงราวรอบสนาม
    const L = [];
    for (const [x, z, w, d, h] of BOXES) {
      L.push(G(box(w, h, d), '#1b1e28', x, h / 2, z), G(box(w + 0.1, 0.1, d + 0.1), '#ffd400', x, h, z));
      const nx = Math.max(1, Math.floor(w / 1.2)), nz = Math.max(1, Math.floor(d / 1.2)), cone = (px, pz, ry) => L.push(G(cyl(0.45, 0.45, 0.06, 18), '#c9ced9', px, h / 2, pz, Math.PI / 2, ry), G(cyl(0.36, 0.36, 0.08, 18), ['#ff2e63', '#00d5e8', '#3ddc5b'][L.length % 3], px, h / 2, pz, Math.PI / 2, ry));
      for (let i = 0; i < nx; i++) for (const q of [-1, 1]) cone(x - w / 2 + (i + 0.5) * w / nx, z + q * d / 2, 0);
      for (let i = 0; i < nz; i++) for (const q of [-1, 1]) cone(x + q * w / 2, z - d / 2 + (i + 0.5) * d / nz, Math.PI / 2);
    }
    for (const q of [-1, 1]) { L.push(G(box(HX * 2 + 0.8, 0.9, 0.4), '#f5f6fa', 0, 0.45, q * (HZ + 0.2)), G(box(0.4, 0.9, HZ * 2 + 0.8), pair[q < 0 ? 0 : 1], q * (HX + 0.2), 0.45, 0)); }
    const F = ['#ff2e63', '#ffd400', '#3ddc5b', '#2979ff', '#ff8a00'];
    for (const q of [-1, 1]) for (let i = 0; i <= 28; i++) { const x = -HX + i * 1.5; if (i % 7 === 0) L.push(G(cyl(0.09, 0.09, 4.4, 8), '#8a6239', x, 2.2, q * (HZ + 0.6))); L.push(G(cyl(0.34, 0.001, 0.6, 3).scale(1, 1, 0.15), F[i % 5], x, 3.9 - Math.sin((i % 7) / 7 * Math.PI) * 0.6, q * (HZ + 0.6))); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = rand(34, 60); L.push(G(cyl(0.3, 0.4, 3, 7), '#7a5230', Math.cos(a) * r, 1.5, Math.sin(a) * r), G(new THREE.IcosahedronGeometry(2.4, 1), i % 2 ? '#3f9142' : '#57ab4a', Math.cos(a) * r, 4.2, Math.sin(a) * r)); }
    const st = new THREE.Mesh(merge(L), solidMat); st.castShadow = st.receiveShadow = true; s.add(st);
    this.mats = pair.map(c => new THREE.MeshStandardMaterial({ vertexColors: true, color: c, roughness: 0.35, side: THREE.DoubleSide }));
    this.actors = Array.from({ length: 6 }, (_, i) => new Actor(i, this.mats[i < 3 ? 0 : 1], s));
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.2 }), 260); this.balls.frustumCulled = false; this.balls.count = 0; s.add(this.balls);
    this.shots = []; this.outbox = []; this.colors = pair.map(c => new THREE.Color(c));
  }
  clearFloor() {
    const c = this.cx; c.fillStyle = '#e9e4d8'; c.fillRect(0, 0, this.cv.width, this.cv.height); c.strokeStyle = '#d5cdbb'; c.lineWidth = 2;
    for (let x = 0; x <= HX * 2; x += 2) { c.beginPath(); c.moveTo(x * 20, 0); c.lineTo(x * 20, this.cv.height); c.stroke(); } for (let z = 0; z <= HZ * 2; z += 2) { c.beginPath(); c.moveTo(0, z * 20); c.lineTo(this.cv.width, z * 20); c.stroke(); }
    this.pair.forEach((p, t) => { c.globalAlpha = 0.28; c.fillStyle = p; c.fillRect(t ? (HX * 2 - 4) * 20 : 0, 0, 80, this.cv.height); }); c.globalAlpha = 1; this.dirty = true;
  }

  // ---------- เริ่ม / จบ ----------
  // vs = แบ่งทีมแข่งกันเอง เพื่อนที่เข้ามาจะสลับไปทีมที่คนน้อยกว่า
  start({ weapon, level, name, vs = false }) {
    this.build(PAIRS[Math.floor(Math.random() * PAIRS.length)]);
    this.host = true; this.hostId = this.env.myId(); this.vs = vs; this.level = vs ? 'normal' : LEVELS[level] ? level : 'easy'; this.time = MATCH_SEC; this.ready = 3.2;
    this.actors.forEach((a, i) => { a.setWeapon(['gun', 'roller', 'bucket'][(i + 1) % 3]); a.setName(BOTS[i], false); });
    this.take(0, 'me', weapon, name); this.enter(0); this.env.send({ t: 'po' });
  }
  join(hostId, { weapon, name }) { this.wait = { hostId, weapon, name, at: performance.now() }; this.env.send({ t: 'pj', to: hostId, w: weapon, n: name }); }
  take(i, owner, weapon, name) { const a = this.actors[i]; a.owner = owner; a.setWeapon(weapon); a.setName(name, true); }
  enter(i) {
    this.me = this.actors[i]; this.me.owner = 'me'; this.active = true; this.splats = 0; this.yaw = this.me.yaw; this.keys = {}; this.joy = [0, 0]; this.lastHit = {}; this.sendT = 0; this.texT = 0; this.net = 0; this.over = false; this.elapsed = 0; this.firing = this.ducking = false;
    this.env.ui('paintui').hidden = false; this.env.ui('barA').style.background = this.pair[this.me.team]; this.env.ui('barB').style.background = this.pair[1 - this.me.team]; this.hud();
  }
  finish(p, frac = 1) {
    if (this.over) return; this.over = true; this.env.ui('paintmsg').textContent = ''; if (document.pointerLockElement) document.exitPointerLock();
    const pct = p ?? this.turf.pct(), humans = this.actors.filter(a => a.owner && a.owner !== 'me').length;
    this.env.done({ mine: pct[this.me.team], other: pct[1 - this.me.team], splats: this.splats, friends: humans, level: this.level, frac, colors: [this.pair[this.me.team], this.pair[1 - this.me.team]] });
  }
  freeSlot() {
    const free = t => this.actors.find(a => a.team === t && !a.owner)?.i, n = t => this.actors.filter(a => a.team === t && a.owner).length;
    return this.vs && n(1) < n(0) ? free(1) ?? free(0) : free(0) ?? free(1);
  }
  // ออกกลางเกม: เจ้าของสนามออก สนามปิดทั้งหมด
  quit() { if (!this.active) return; if (!this.over) this.env.send(this.host ? { t: 'px' } : { t: 'pq' }); this.dispose(); }
  dispose() {
    this.active = false; this.env.ui('paintui').hidden = true; if (document.pointerLockElement) document.exitPointerLock();
    this.scene.traverse(o => { if (o.isMesh && !Object.values(parts()).includes(o.geometry)) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); });
    this.tex.dispose(); this.mats.forEach(m => m.dispose()); this.scene = null;
  }

  // ---------- ออนไลน์ ----------
  roster() { return this.actors.map(a => [a.owner === 'me' ? this.env.myId() : a.owner, a.weapon, a.name]); }
  applyRoster(s) { const my = this.env.myId(); s.forEach(([o, w, n], i) => { const a = this.actors[i], id = typeof o === 'string' ? o : null; a.owner = id === my ? 'me' : id; a.setWeapon(w); n = cleanText(n, 18) || BOTS[i]; if (n !== a.name || !a.tag) a.setName(n, !!id); }); }
  message(from, m) {
    if (this.wait && m.t === 'ps' && from === this.wait.hostId && m.to === this.env.myId()) {
      if (!Array.isArray(m.r) || m.r.length !== 6 || !m.r.every(Array.isArray) || !fin(m.T)) return;
      const i = m.r.findIndex(r => r[0] === this.env.myId()); if (i < 0) return;
      this.build(PAIRS[m.p] ?? PAIRS[0]); this.host = false; this.hostId = from; this.vs = !!m.v; this.level = LEVELS[m.l] ? m.l : 'easy'; this.time = clamp(m.T, 0, MATCH_SEC); this.ready = 0; this.wait = null;
      this.applyRoster(m.r); if (this.turf.load(m.g)) this.redraw(); this.enter(i); return;
    }
    if (!this.active || this.over) return;
    if (this.host) {
      if (m.t === 'pj' && m.to === this.env.myId()) {
        let i = this.actors.findIndex(a => a.owner === from); if (i < 0) i = this.freeSlot();
        if (i === undefined) return;
        this.take(i, from, m.w, cleanText(m.n, 18) || 'เพื่อน'); this.actors[i].reset();
        this.env.send({ t: 'ps', to: from, r: this.roster(), T: this.time, l: this.level, v: this.vs, p: PAIRS.indexOf(this.pair), g: this.turf.dump() }); this.env.send({ t: 'pr', r: this.roster() }); return;
      }
      if (m.t === 'pq') return this.left(from);
    } else if (from === this.hostId) {
      if (m.t === 'pr' && Array.isArray(m.r) && m.r.length === 6 && m.r.every(Array.isArray)) return this.applyRoster(m.r);
      if (m.t === 'pe') return this.finish(Array.isArray(m.p) && m.p.length === 2 && m.p.every(fin) ? m.p : null);
      if (m.t === 'px') return this.finish(null, this.elapsed / MATCH_SEC);
    }
    const isHost = from === this.hostId, mine = this.actors.find(a => a.owner === from);
    if (!mine) return;
    if (m.t === 'pa') {
      if (Array.isArray(m.a)) for (const r of m.a.slice(0, 6)) {
        if (!Array.isArray(r) || !r.every(fin)) continue;
        const a = this.actors[r[0]]; if (!a || !(a === mine || (isHost && !a.owner))) continue;
        a.to = [clamp(r[1], -HX, HX), clamp(r[2], -HZ, HZ), r[3]]; a.swim = !!(r[4] & 1); a.fire = !!(r[4] & 2); a.inv = r[4] & 8 ? 1 : 0;
        const dead = !!(r[4] & 4); if (dead && !a.dead) this.credit(a); a.dead = dead ? 1 : 0;
      }
      if (Array.isArray(m.s)) for (const q of m.s.slice(0, 80)) if (Array.isArray(q) && q.every(fin)) this.splat(clamp(q[0], -HX, HX), clamp(q[1], -HZ, HZ), clamp(q[2], 0.2, 2.2), isHost ? (q[3] ? 1 : 0) : mine.team, false);
      if (isHost && fin(m.T)) this.time = clamp(m.T, 0, MATCH_SEC);
    } else if (m.t === 'ph' && fin(m.d)) { const a = this.actors[m.i]; if (a && this.owns(a)) this.damage(a, clamp(m.d, 0, 60), null); }
  }
  left(id) {
    if (!this.active || this.over) return;
    if (id === this.hostId && !this.host) return this.finish(null, this.elapsed / MATCH_SEC);
    if (this.host) { const a = this.actors.find(q => q.owner === id); if (a) { a.owner = null; a.setName(BOTS[a.i], false); this.env.send({ t: 'pr', r: this.roster() }); } }
  }
  owns(a) { return a === this.me || (this.host && !a.owner); }

  // ---------- สี ----------
  draw(x, z, r, team) {
    const c = this.cx, px = (x + HX) * 20, pz = (z + HZ) * 20, R = r * 20; c.fillStyle = this.pair[team]; c.beginPath(); c.arc(px, pz, R, 0, 7);
    for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283, d = R * rand(0.75, 1.15), q = R * rand(0.14, 0.34); c.moveTo(px + Math.cos(a) * d + q, pz + Math.sin(a) * d); c.arc(px + Math.cos(a) * d, pz + Math.sin(a) * d, q, 0, 7); }
    c.fill(); this.dirty = true;
  }
  splat(x, z, r, team, local = true) { this.turf.splat(x, z, r, team); this.draw(x, z, r, team); if (local && this.outbox.length < 80) this.outbox.push([+x.toFixed(2), +z.toFixed(2), +r.toFixed(2), team]); }
  redraw() { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const v = this.turf.g[j * NX + i]; if (v === 1 || v === 2) this.draw((i + 0.5) * CELL - HX, (j + 0.5) * CELL - HZ, 0.36, v - 1); } }

  // ---------- โดนสี ----------
  damage(a, d, by) {
    if (a.dead || a.inv > 0) return;
    if (by === this.me) { this.lastHit[a.i] = performance.now(); this.env.sfx('good'); }
    if (!this.owns(a)) { this.env.send({ t: 'ph', i: a.i, d }); return; }
    a.hp -= d; a.hurt = 0;
    if (a.hp <= 0) { a.dead = 3; this.splat(a.x, a.z, 2, 1 - a.team); this.credit(a); if (a === this.me) { this.env.sfx('no'); this.say('เปียกโชก! รอแป๊บนะ'); } }
  }
  credit(a) { if (performance.now() - (this.lastHit[a.i] ?? -9e9) < 1500 && a.team !== this.me.team) { this.lastHit[a.i] = -9e9; this.splats++; this.env.sfx('coin'); this.say(`${a.name} เปียกโชก! +10 🪙`); } }
  say(t) { const e = this.env.ui('paintmsg'); e.textContent = t; clearTimeout(this.sayT); this.sayT = setTimeout(() => (e.textContent = ''), 1600); }

  shoot(a, dt, real) {
    const w = WEAPONS[a.weapon]; a.cd -= dt; if (!a.fire || a.swim || a.dead || a.cd > 0) return;
    if (real && a.ink < w.ink) { if (a === this.me && !this.dry) { this.dry = true; this.say('สีหมด! แปลงเป็นเป็ดบนสีทีมเราเพื่อเติม'); } return; }
    const bot = !a.owner, k = bot && a.team === 1 && !this.vs ? LEVELS[this.level].k : bot ? 0.7 : 1;
    a.cd = w.cd / k; if (real && !bot) a.ink -= w.ink; if (a === this.me) { this.dry = false; this.env.sfx('squirt'); }
    const sx = Math.sin(a.yaw), cz = Math.cos(a.yaw), foes = this.actors.filter(q => q.team !== a.team);
    if (a.weapon === 'roller') {
      if (!real) return;
      const x = a.x + sx * 1.15, z = a.z + cz * 1.15; this.splat(x, z, 1.05, a.team);
      for (const f of foes) if (Math.hypot(f.x - x, f.z - z) < 1.3) this.damage(f, w.dmg, a);
      return;
    }
    let yaw = a.yaw;
    if (a === this.me) { let best = 0.2; for (const f of foes) if (!f.dead && Math.hypot(f.x - a.x, f.z - a.z) < 10) { const d = Math.atan2(f.x - a.x, f.z - a.z) - a.yaw, q = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(q) < best) { best = Math.abs(q); yaw = a.yaw + q; } } }
    const n = a.weapon === 'bucket' ? 7 : 1;
    for (let i = 0; i < n; i++) {
      const y = yaw + (n > 1 ? (i - 3) * 0.13 : rand(-0.04, 0.04)) + (bot ? rand(-0.12, 0.12) : 0), v = n > 1 ? rand(8, 13) : rand(15, 18);
      if (this.shots.length < 255) this.shots.push({ x: a.x + sx * 0.8, y: 1.05, z: a.z + cz * 0.8, vx: Math.sin(y) * v, vy: rand(2.2, 3), vz: Math.cos(y) * v, a, real, dmg: w.dmg, drip: 0.12, big: n > 1 });
    }
  }
  fly(dt) {
    const keep = [];
    for (const s of this.shots) {
      s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; s.vy -= 18 * dt; s.drip -= dt; let end = s.y <= 0.05 || Math.abs(s.x) > HX || Math.abs(s.z) > HZ;
      if (s.real && s.drip <= 0 && !end) { s.drip = 0.13; if (!inBox(s.x, s.z)) this.splat(s.x, s.z, 0.55, s.a.team); }
      const b = inBox(s.x, s.z); if (b && s.y < b[4]) end = true;
      if (!end) for (const f of this.actors) if (f.team !== s.a.team && !f.dead && s.y < 1.9 && (f.x - s.x) ** 2 + (f.z - s.z) ** 2 < 0.5) { if (s.real) this.damage(f, s.dmg, s.a); end = true; break; }
      if (end) { if (s.real) this.splat(clamp(s.x, -HX, HX), clamp(s.z, -HZ, HZ), s.big ? 1.15 : 0.95, s.a.team); } else keep.push(s);
    }
    this.shots = keep; const o = (this.dummy ??= new THREE.Object3D());
    keep.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.scale.setScalar(s.big ? 1.5 : 1); o.updateMatrix(); this.balls.setMatrixAt(i, o.matrix); this.balls.setColorAt(i, this.colors[s.a.team]); });
    this.balls.count = keep.length; this.balls.instanceMatrix.needsUpdate = true; if (this.balls.instanceColor) this.balls.instanceColor.needsUpdate = true;
  }

  // ---------- เดิน ----------
  walk(a, mx, mz, dt) {
    const f = this.turf.at(a.x, a.z), own = f === a.team + 1, foe = f === 2 - a.team, len = Math.hypot(mx, mz);
    a.onOwn = own; let v = a.swim ? (own ? 10 : 3) : foe ? 3 : a.fire ? 4.6 : 6; if (!a.owner && a.team === 1 && !this.vs) v *= 0.8 + LEVELS[this.level].k * 0.2;
    a.moving = len > 0.1; if (a.moving) { a.x += mx / Math.max(1, len) * v * dt; a.z += mz / Math.max(1, len) * v * dt; }
    for (const [bx, bz, w, d] of BOXES) {
      const px = w / 2 + 0.42 - Math.abs(a.x - bx), pz = d / 2 + 0.42 - Math.abs(a.z - bz);
      if (px > 0 && pz > 0) { if (px < pz) a.x += Math.sign(a.x - bx || 1) * px; else a.z += Math.sign(a.z - bz || 1) * pz; }
    }
    // เข้าฐานอีกฝ่ายไม่ได้ กันดักหน้าจุดเกิด
    a.x = clamp(a.x, a.team ? -HX + 4.5 : -HX + 0.4, a.team ? HX - 0.4 : HX - 4.5); a.z = clamp(a.z, -HZ + 0.4, HZ - 0.4);
    a.inv = Math.max(0, a.inv - dt); a.hurt += dt; if (a.hurt > 2.5) a.hp = Math.min(100, a.hp + 35 * dt);
    a.ink = Math.min(100, a.ink + (a.swim && own ? 45 : a.fire ? 0 : 7) * dt);
  }
  dying(a, dt) { a.dead -= dt; if (a.dead <= 0) { const w = a.weapon; a.reset(); a.weapon = w; if (a === this.me) this.yaw = a.yaw; } }
  bot(a, dt) {
    a.think -= dt;
    const foe = this.actors.filter(f => f.team !== a.team && !f.dead && !(f.swim && f.onOwn)).map(f => [f, Math.hypot(f.x - a.x, f.z - a.z)]).sort((p, q) => p[1] - q[1])[0];
    const reach = a.weapon === 'gun' ? 7.5 : a.weapon === 'bucket' ? 5 : 3, fight = foe && foe[1] < reach;
    if (a.think <= 0 || !a.goal || Math.hypot(a.goal[0] - a.x, a.goal[1] - a.z) < 1) {
      a.think = rand(1.2, 2.6); let best = -1e9;
      for (let i = 0; i < 14; i++) { const x = rand(-HX + 5, HX - 5), z = rand(-HZ + 1, HZ - 1), t = this.turf.at(x, z); if (t === 9) continue; const s = (t === a.team + 1 ? -14 : t ? 3 : 0) - Math.hypot(x - a.x, z - a.z); if (s > best) { best = s; a.goal = [x, z]; } }
      a.side = Math.random() < 0.5 ? -1 : 1;
    }
    let want = Math.atan2(a.goal[0] - a.x, a.goal[1] - a.z), mx = Math.sin(want), mz = Math.cos(want);
    if (fight) { want = Math.atan2(foe[0].x - a.x, foe[0].z - a.z); const s = a.weapon === 'roller' ? 0 : a.side * 0.8, q = a.weapon === 'roller' ? 1 : foe[1] > reach * 0.6 ? 0.5 : -0.4; mx = Math.sin(want) * q - Math.cos(want) * s; mz = Math.cos(want) * q + Math.sin(want) * s; }
    if (a.stuck > 0) { a.stuck -= dt; const u = mx; mx = -mz * a.side; mz = u * a.side; }
    const d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); a.yaw += clamp(d, -5 * dt, 5 * dt);
    a.fire = this.time < MATCH_SEC - 0.5; const ox = a.x, oz = a.z; this.walk(a, mx, mz, dt);
    if (a.stuck <= 0 && Math.hypot(a.x - ox, a.z - oz) < dt * 0.9) { a.stuck = 0.6; a.side *= -1; }
  }
  mine(dt) {
    const a = this.me, k = this.keys; this.yaw += ((k.tl ? 1 : 0) - (k.tr ? 1 : 0)) * 2.4 * dt; a.yaw = this.yaw;
    const f = (k.up ? 1 : 0) - (k.down ? 1 : 0) - this.joy[1], r = (k.right ? 1 : 0) - (k.left ? 1 : 0) + this.joy[0], s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    a.swim = !!(k.duck || this.ducking); a.fire = !a.swim && !!(k.fire || this.firing); this.walk(a, s * f - c * r, c * f + s * r, dt);
  }

  frame(dt, t) {
    if (!this.active) return;
    if (!this.over) {
      if (this.ready > 0) { this.ready -= dt; this.say(this.ready > 0.2 ? String(Math.ceil(this.ready)) : 'สาดเลย!'); }
      else {
        this.time -= dt; this.elapsed += dt;
        for (const a of this.actors) {
          const own = this.owns(a);
          if (own) { if (a.dead > 0) { a.fire = a.swim = false; this.dying(a, dt); } else if (a === this.me) this.mine(dt); else this.bot(a, dt); }
          else if (a.to) { const q = 1 - Math.exp(-dt * 12), far = Math.hypot(a.to[0] - a.x, a.to[1] - a.z), ox = a.x, oz = a.z; if (far > 6) [a.x, a.z] = a.to; else { a.x += (a.to[0] - a.x) * q; a.z += (a.to[1] - a.z) * q; } a.moving = Math.hypot(a.x - ox, a.z - oz) > dt; const d = a.to[2] - a.yaw; a.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * q; a.onOwn = this.turf.at(a.x, a.z) === a.team + 1; }
          this.shoot(a, dt, own);
        }
        this.fly(dt); this.sync(dt);
        if (this.host && this.time <= 0) { const p = this.turf.pct(); this.env.send({ t: 'pe', p }); this.finish(p); } else if (!this.host && (this.net += dt) && this.time <= 0 && (this.late = (this.late || 0) + dt) > 4) this.finish(null);
      }
    }
    for (const a of this.actors) {
      const g = a.group; g.visible = !a.dead; g.position.set(a.x, 0, a.z); g.rotation.y = a.yaw; a.kid.visible = !a.swim; a.duck.visible = a.swim; a.duck.position.y = a.onOwn ? -0.22 + Math.sin(t * 9) * 0.04 : 0;
      if (a.tag) a.tag.visible = a !== this.me && !(a.swim && a.onOwn && a.team !== this.me.team);
      a.step += dt * (a.moving ? 11 : 0); const q = a.moving ? Math.sin(a.step) * 0.6 : 0; a.legs[0].rotation.x = q; a.legs[1].rotation.x = -q; a.kid.position.y = a.moving ? Math.abs(Math.sin(a.step)) * 0.05 : 0; a.kid.scale.setScalar(a.inv > 0 ? 1 + Math.sin(t * 20) * 0.04 : 1);
    }
    if ((this.texT -= dt) <= 0 && this.dirty) { this.texT = 0.07; this.dirty = false; this.tex.needsUpdate = true; this.hud(); }
    this.hudFast(); const m = this.me, s = Math.sin(this.yaw), c = Math.cos(this.yaw), P = this.cam.position, B = this.env.renderer.domElement;
    P.set(m.x - s * 5.6, 3.9, m.z - c * 5.6); this.cam.lookAt(m.x + s * 4, 0.9, m.z + c * 4);
    const asp = B.width / B.height; if (this.cam.aspect !== asp) { this.cam.aspect = asp; this.cam.fov = asp < 1 ? 75 : 60; this.cam.updateProjectionMatrix(); }
    this.env.renderer.render(this.scene, this.cam);
  }
  sync(dt) {
    if ((this.sendT -= dt) > 0) return; this.sendT = 0.09;
    const n = v => +v.toFixed(2), a = this.actors.filter(q => this.owns(q)).map(q => [q.i, n(q.x), n(q.z), n(q.yaw), (q.swim ? 1 : 0) | (q.fire ? 2 : 0) | (q.dead > 0 ? 4 : 0) | (q.inv > 0 ? 8 : 0)]);
    this.env.send({ t: 'pa', a, s: this.outbox, ...(this.host ? { T: n(this.time) } : {}) }); this.outbox = [];
  }
  hud() { const p = this.turf.pct(), a = p[this.me.team], b = p[1 - this.me.team], u = this.env.ui; u('pctA').textContent = Math.round(a) + '%'; u('pctB').textContent = Math.round(b) + '%'; u('barA').style.width = a + '%'; u('barB').style.width = b + '%'; }
  hudFast() { const u = this.env.ui, s = Math.max(0, Math.ceil(this.time)), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (u('painttime').textContent !== t) u('painttime').textContent = t; u('inkfill').style.height = this.me.ink + '%'; u('inkfill').style.background = this.pair[this.me.team]; u('hurt').style.opacity = this.me.dead ? 0.55 : (1 - this.me.hp / 100) * 0.6; u('hurt').style.boxShadow = `inset 0 0 120px 50px ${this.pair[1 - this.me.team]}`; }

  // ---------- ปุ่มควบคุม ----------
  bindInput() {
    const K = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', Space: 'fire', ShiftLeft: 'duck', ShiftRight: 'duck' }, u = this.env.ui, on = () => this.active && !this.over;
    addEventListener('keydown', e => { if (on() && K[e.code] && !document.querySelector('dialog[open]')) { this.keys[K[e.code]] = true; e.preventDefault(); } });
    addEventListener('keyup', e => { if (K[e.code]) this.keys[K[e.code]] = false; });
    addEventListener('blur', () => { this.keys = {}; this.firing = this.ducking = false; this.joy = [0, 0]; });
    const area = u('paintarea'), turn = (e, k) => { this.yaw -= e.movementX * k; };
    area.onpointerdown = e => { if (!on()) return; if (e.pointerType === 'mouse') { this.firing = e.button === 0; if (e.button === 2) this.ducking = true; if (!document.pointerLockElement) try { area.requestPointerLock()?.catch?.(() => {}); } catch {} } this.drag = [e.pointerId, e.clientX]; };
    addEventListener('pointermove', e => { if (!on()) return; if (document.pointerLockElement === area) turn(e, 0.0028); else if (this.drag?.[0] === e.pointerId) { this.yaw -= (e.clientX - this.drag[1]) * 0.007; this.drag[1] = e.clientX; } });
    const up = e => { if (this.drag?.[0] === e.pointerId) this.drag = null; if (e.pointerType === 'mouse') { this.firing = false; this.ducking = false; } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); area.oncontextmenu = e => e.preventDefault();
    // ปุ่มยิงบนจอสัมผัส ลากนิ้วเพื่อหันไปด้วยได้
    const hold = (id, k) => { const b = u(id); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); this[k] = true; this.drag = [e.pointerId, e.clientX]; }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => (this[k] = false); b.oncontextmenu = e => e.preventDefault(); };
    hold('firebtn', 'firing'); hold('duckbtn', 'ducking');
    const j = u('joy'), nub = u('nub'), move = e => { const r = j.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); this.joy = [x / l, y / l]; nub.style.transform = `translate(${this.joy[0] * 36}px,${this.joy[1] * 36}px)`; };
    j.onpointerdown = e => { j.setPointerCapture(e.pointerId); this.joyId = e.pointerId; move(e); }; j.onpointermove = e => { if (this.joyId === e.pointerId) move(e); };
    j.onpointerup = j.onpointercancel = () => { this.joyId = null; this.joy = [0, 0]; nub.style.transform = ''; };
  }
}
