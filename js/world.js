import * as THREE from 'three';
import { G, merge, box, cyl, sph, extrude, solidMat, nameTag } from './truck.js';
import { ZONES, ZONE_R } from './rules.js';

const SIZE = 220, H = Math.PI / 2;
export const BOUND = 96;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export class World {
  constructor(scene) {
    this.scene = scene; this.obstacles = [];
    this.hemi = new THREE.HemisphereLight('#dff1ff', '#7c9a5a', 1.5);
    this.sun = new THREE.DirectionalLight('#fff2d6', 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.05;
    Object.assign(this.sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 90 });
    scene.add(this.hemi, this.sun, this.sun.target);
    this.ground(); this.buildings(); this.trees(); this.crowd(); this.markers();
    this.setNight(false);
  }

  ground() {
    const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 2048 }), x = c.getContext('2d'), k = 2048 / SIZE;
    x.fillStyle = '#79b651'; x.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(60,130,50,.25)' : 'rgba(190,220,110,.22)'; x.fillRect(rnd() * 2048, rnd() * 2048, 5, 5); }
    x.scale(k, k); x.translate(SIZE / 2, SIZE / 2);
    // ทุ่งนา
    for (const [ax, az] of [[-32, -26], [32, -26], [-32, 26], [32, 26]]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      x.fillStyle = (i + j) % 2 ? '#a5cf4a' : '#8fc23f'; x.fillRect(ax - 9 + i * 9.4, az - 11 + j * 11.4, 8.8, 10.8);
      x.strokeStyle = 'rgba(70,120,30,.35)'; x.lineWidth = 0.25;
      for (let q = 1; q < 9; q++) { x.beginPath(); x.moveTo(ax - 9 + i * 9.4, az - 11 + j * 11.4 + q * 1.2); x.lineTo(ax - 0.2 + i * 9.4, az - 11 + j * 11.4 + q * 1.2); x.stroke(); }
    }
    const road = () => { x.beginPath(); x.roundRect(-50, -50, 100, 100, 16); x.moveTo(0, -50); x.lineTo(0, 50); };
    x.strokeStyle = '#d9c08a'; x.lineWidth = 13; road(); x.stroke();
    // ลานงาน
    for (const z of ZONES) {
      x.fillStyle = '#d9c08a'; x.beginPath(); x.arc(z.x, z.z, ZONE_R + 3, 0, 7); x.fill();
      x.beginPath(); x.lineWidth = 9; x.strokeStyle = '#d9c08a'; x.moveTo(z.x, z.z); x.lineTo(Math.abs(z.x) > 50 ? Math.sign(z.x) * 50 : z.x, Math.abs(z.z) > 50 ? Math.sign(z.z) * 50 : z.z); x.stroke();
    }
    x.strokeStyle = '#555a66'; x.lineWidth = 10; road(); x.stroke();
    x.fillStyle = '#62687a'; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill();
    x.strokeStyle = '#fff3b0'; x.lineWidth = 0.35; x.setLineDash([3, 3]); road(); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#ffd400'; x.lineWidth = 0.5; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
    m.rotation.x = -H; m.receiveShadow = true;
    const far = new THREE.Mesh(new THREE.CircleGeometry(600, 40), new THREE.MeshStandardMaterial({ color: '#6fa84c', roughness: 1 }));
    far.rotation.x = -H; far.position.y = -0.15;
    this.scene.add(m, far);
  }

  buildings() {
    const S = [], put = (list, x, z, ry = 0) => { for (const g of list) { if (ry) g.rotateY(ry); g.translate(x, 0, z); S.push(g); } };
    const roof = (w, h, d, c, y, z = 0) => G(extrude([[-w / 2, 0], [0, h], [w / 2, 0]], d), c, 0, y, z);
    // บ้านไม้ใต้ถุนสูง
    const house = (x, z, ry, c) => {
      const L = [G(box(5, 2.6, 4.4), c, 0, 3.4), roof(6.4, 2.2, 5.6, '#a8452e', 4.7), G(box(1.1, 1.7, 0.1), '#5b3a21', 0, 3, 2.25), G(box(1.1, 0.9, 0.1), '#bfe6ff', -1.6, 3.5, 2.25), G(box(1.1, 0.9, 0.1), '#bfe6ff', 1.6, 3.5, 2.25), G(box(1.3, 0.15, 3), '#8a6239', 0, 1.1, 3.4, 0.72)];
      for (const a of [-2.1, 2.1]) for (const b of [-1.8, 1.8]) L.push(G(cyl(0.14, 0.14, 2.1, 8), '#6b4a2b', a, 1.05, b));
      put(L, x, z, ry); this.obstacles.push([x, z, 3.8]);
    };
    [[-70, -30, H, '#c99a62'], [-70, -8, H, '#7fb4c9'], [-72, 48, H, '#d9a5a0'], [70, 14, -H, '#c99a62'], [70, 36, -H, '#a9c98b'], [72, -46, -H, '#e0c27a'], [30, -66, 0, '#c99a62'], [52, -70, 0, '#d9a5a0'], [-30, 68, Math.PI, '#a9c98b'], [-54, 70, Math.PI, '#e0c27a'], [58, 68, Math.PI, '#7fb4c9']].forEach(a => house(...a));

    // วัด
    const T = [G(box(12, 0.8, 17), '#f3ead6', 0, 0.4), G(box(8, 5, 13), '#fffaf0', 0, 3.3), G(box(2, 3.2, 0.2), '#a3201d', 0, 2.4, 6.55), G(box(2.4, 0.3, 0.3), '#f2b705', 0, 4.1, 6.6)];
    [[12, 4.2, 15, '#1f8a4c', 5.6], [11, 4.2, 14.4, '#e8590c', 5.9], [9, 4, 11, '#1f8a4c', 7.2], [8.2, 4, 10.4, '#e8590c', 7.5]].forEach(a => T.push(roof(a[0], a[1], a[2], a[3], a[4])));
    for (const s of [-1, 1]) { T.push(G(new THREE.ConeGeometry(0.25, 2, 6), '#f2b705', 0, 12.2, s * 5.3), G(new THREE.ConeGeometry(0.25, 1.8, 6), '#f2b705', 0, 10.7, s * 7.4)); for (const z of [-5, 0, 5]) T.push(G(cyl(0.3, 0.3, 5, 10), '#f2b705', s * 5, 3.2, z)); }
    put(T, -25, -84); this.obstacles.push([-25, -80, 8], [-25, -88, 8]);
    const prof = [[3, 0], [3, 0.8], [2.5, 1], [2.4, 1.8], [1.9, 2], [2, 3.2], [1.4, 4.2], [0.7, 4.7], [0.6, 5.4], [0.25, 7.5], [0.02, 10]].map(p => new THREE.Vector2(...p));
    put([G(new THREE.LatheGeometry(prof, 20), '#f2b705')], -42, -80); this.obstacles.push([-42, -80, 3.6]);

    // เวทีประกวด
    put([G(box(16, 1.2, 6), '#2a2147', 0, 0.6), G(box(16, 7, 0.4), '#5a2ea6', 0, 4.6, 2.8), G(box(17, 0.5, 0.6), '#ffd400', 0, 8.2, 2.6), G(box(10, 3.2, 0.1), '#ff2e63', 0, 5, 2.55),
      ...[-1, 1].flatMap(s => [G(box(0.6, 8.4, 0.6), '#c9ced9', s * 8.2, 4.2, 2.4), G(box(1.8, 4.2, 1.6), '#14161c', s * 6.6, 3.3, 0.6)])], 25, 82);
    this.obstacles.push([19, 82, 4.5], [25, 82, 4.5], [31, 82, 4.5]);

    // ตลาด
    ['#ff2e63', '#ffd400', '#2979ff', '#3ddc5b', '#ff8a00'].forEach((c, i) => {
      const z = 6 + i * 6.5;
      put([G(new THREE.ConeGeometry(2.6, 1.3, 4).rotateY(Math.PI / 4), c, 0, 3), G(cyl(0.07, 0.07, 2.6, 6), '#eeeeee', 0, 1.3), G(box(1.5, 0.9, 2.8), '#9b6b3d', 0, 0.45), ...[-0.8, 0, 0.8].map((q, k) => G(sph(0.3, 8), ['#ff6b6b', '#ffd43b', '#69db7c'][k], 0, 1.1, q))], -79, z);
      this.obstacles.push([-79, z, 2.2]);
    });

    // ซุ้มงานแต่ง
    const W = [G(new THREE.TorusGeometry(3.6, 0.25, 8, 24, Math.PI), '#ffffff', 0, 2)];
    for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; W.push(G(sph(0.42, 8), ['#ff8fc7', '#ffffff', '#ffd6e8'][i % 3], Math.cos(a) * 3.6, 2 + Math.sin(a) * 3.6)); }
    for (const s of [-1, 1]) W.push(G(cyl(0.25, 0.25, 2, 8), '#ffffff', s * 3.6, 1));
    put(W, 79, -20, H); this.obstacles.push([79, -20, 4]);

    // อู่รถแห่
    put([G(box(11, 5.4, 0.3), '#c3cad9', 0, 2.7, -4), G(box(0.3, 5.4, 8), '#aab3c5', -5.4, 2.7), G(box(0.3, 5.4, 8), '#aab3c5', 5.4, 2.7), G(box(11.8, 0.35, 9), '#d6336c', 0, 5.5, 0.2), G(box(11.8, 1.1, 0.3), '#ffd400', 0, 6, 4.6), G(box(1.6, 1, 0.8), '#e03131', -3.8, 0.5, -3), G(cyl(0.5, 0.5, 0.35, 14), '#17181d', 3.6, 0.2, -2.8), G(cyl(0.5, 0.5, 0.35, 14), '#17181d', 3.6, 0.55, -2.8)], -22, 0, H);
    this.obstacles.push([-24, 0, 4.5], [-22, 5, 1.6], [-22, -5, 1.6]);
    const sign = nameTag('🔧 อู่รถแห่'); sign.scale.set(9, 1.7, 1); sign.position.set(-17, 8, 0); this.scene.add(sign);

    const m = new THREE.Mesh(merge(S), solidMat); m.castShadow = m.receiveShadow = true; this.scene.add(m);
  }

  trees() {
    const round = merge([G(cyl(0.2, 0.3, 2, 7), '#7a5230', 0, 1), G(new THREE.IcosahedronGeometry(1.6, 1), '#3f9142', 0, 3), G(new THREE.IcosahedronGeometry(1.1, 1), '#57ab4a', 0.7, 4)]);
    const leaves = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; leaves.push(G(box(2.5, 0.05, 0.5).translate(1.25, 0, 0).rotateZ(-0.35 - (i % 2) * 0.35).rotateY(a), i % 2 ? '#3a9a45' : '#59b84f', 0, 6, 0)); }
    const palm = merge([G(cyl(0.13, 0.24, 6, 7), '#93704a', 0, 3), ...leaves, ...[0, 2, 4].map(a => G(sph(0.2, 6), '#7a4b22', Math.cos(a) * 0.25, 5.75, Math.sin(a) * 0.25))]);
    const free = (x, z) => {
      const onLoop = Math.abs(Math.max(Math.abs(x), Math.abs(z)) - 50) < 9 || Math.hypot(Math.abs(x) - 42, Math.abs(z) - 42) < 9;
      const paddy = Math.abs(Math.abs(x) - 32) < 12 && Math.abs(Math.abs(z) - 26) < 14;
      return !onLoop && !paddy && Math.abs(x) > 9 && Math.hypot(x, z) > 30
        && ZONES.every(q => Math.hypot(q.x - x, q.z - z) > 17) && this.obstacles.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2] + 3);
    };
    for (const geo of [round, palm]) {
      const pts = [];
      for (let i = 0; i < 900 && pts.length < 60; i++) { const x = (rnd() - 0.5) * 205, z = (rnd() - 0.5) * 205; if (free(x, z)) pts.push([x, z]); }
      const im = new THREE.InstancedMesh(geo, solidMat, pts.length), o = new THREE.Object3D();
      pts.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = rnd() * 6; o.scale.setScalar(0.85 + rnd() * 0.5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); this.obstacles.push([x, z, 0.5]); });
      im.castShadow = true; im.frustumCulled = false; this.scene.add(im);
    }
  }

  crowd() {
    const N = 26;
    this.people = [];
    ZONES.forEach(z => {
      // ยืนเป็นวงโค้งด้านไกลถนน เหลือทางให้รถเข้า
      const away = Math.atan2(z.z > 50 ? 1 : z.z < -50 ? -1 : 0, z.x > 50 ? 1 : z.x < -50 ? -1 : 0);
      for (let i = 0; i < N; i++) { const a = away + (i / N - 0.5) * 3.6, r = ZONE_R + 0.8 + (i % 3) * 1.1; this.people.push({ x: z.x + Math.cos(a) * r, z: z.z + Math.sin(a) * r, ry: -a - H, zone: z, ph: rnd() * 6, s: 0.8 + rnd() * 0.35 }); }
    });
    const bodyGeo = merge([G(cyl(0.2, 0.26, 0.75, 8), '#fff', 0, 0.95), ...[-1, 1].flatMap(s => [G(cyl(0.06, 0.06, 0.6, 6), '#fff', s * 0.33, 1.5, 0, 0, 0, -s * 0.5), G(cyl(0.08, 0.08, 0.6, 6), '#444', s * 0.11, 0.3)])]);
    const headGeo = merge([G(sph(0.19, 10), '#dca072', 0, 1.55), G(sph(0.205, 10).scale(1, 0.75, 1), '#251a15', 0, 1.62, -0.03), ...[-1, 1].map(s => G(sph(0.08, 6), '#dca072', s * 0.48, 1.8))]);
    this.bodies = new THREE.InstancedMesh(bodyGeo, solidMat, this.people.length);
    this.heads = new THREE.InstancedMesh(headGeo, solidMat, this.people.length);
    const c = new THREE.Color();
    this.people.forEach((p, i) => this.bodies.setColorAt(i, c.setHSL(rnd(), 0.85, 0.6)));
    for (const m of [this.bodies, this.heads]) { m.frustumCulled = false; m.castShadow = true; this.scene.add(m); }
    this.o = new THREE.Object3D();
  }

  markers() {
    this.rings = ZONES.map(z => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(ZONE_R, 0.16, 6, 60), new THREE.MeshBasicMaterial({ color: '#ffd400', toneMapped: false }));
      m.rotation.x = H; m.position.set(z.x, 0.15, z.z);
      const s = nameTag(`${z.icon} ${z.name}`); s.scale.set(12, 2.25, 1); s.position.set(z.x, 11, z.z);
      this.scene.add(m, s);
      return m;
    });
  }

  setNight(n) {
    this.night = n;
    const sky = n ? '#141a3c' : '#9fd8ff';
    this.scene.background = new THREE.Color(sky); this.scene.fog = new THREE.Fog(sky, 90, n ? 230 : 280);
    this.hemi.intensity = n ? 0.8 : 2.3; this.sun.intensity = n ? 0.55 : 2.6; this.sun.color.set(n ? '#8fa6ff' : '#fff2d6');
  }

  // กันรถทะลุสิ่งของ
  collide(p, r) {
    let hit = false;
    for (const [x, z, or] of this.obstacles) {
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), min = r + or;
      if (d < min && d > 0.001) { p.x = x + dx / d * min; p.z = z + dz / d * min; hit = true; }
    }
    const cx = THREE.MathUtils.clamp(p.x, -BOUND, BOUND), cz = THREE.MathUtils.clamp(p.z, -BOUND, BOUND);
    if (cx !== p.x || cz !== p.z) { p.x = cx; p.z = cz; hit = true; }
    return hit;
  }

  update(t, focus, trucks, playing, beat, locked) {
    this.sun.position.set(focus.x + 18, 38, focus.z + 14); this.sun.target.position.copy(focus);
    const excited = new Set(ZONES.filter(z => playing && trucks.some(p => Math.hypot(p.x - z.x, p.z - z.z) < 20)));
    this.people.forEach((p, i) => {
      const e = excited.has(p.zone), b = beat * Math.PI;
      this.o.position.set(p.x, e ? Math.abs(Math.sin(b + (i % 2) * 0.4)) * 0.32 : 0, p.z);
      this.o.rotation.set(0, p.ry + (e ? Math.sin(b + p.ph) * 0.5 : Math.sin(t * 0.5 + p.ph) * 0.15), e ? Math.sin(b + p.ph) * 0.14 : 0);
      this.o.scale.setScalar(p.s); this.o.updateMatrix();
      this.bodies.setMatrixAt(i, this.o.matrix); this.heads.setMatrixAt(i, this.o.matrix);
    });
    this.bodies.instanceMatrix.needsUpdate = this.heads.instanceMatrix.needsUpdate = true;
    this.rings.forEach((m, i) => { m.material.color.set(locked(ZONES[i]) ? '#9aa0b5' : '#ffd400'); m.position.y = 0.2 + Math.sin(t * 2 + i) * 0.1; });
  }
}
