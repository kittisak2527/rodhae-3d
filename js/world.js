import * as THREE from 'three';
import { G, merge, box, cyl, sph, extrude, solidMat, solidInst, nameTag } from './truck.js';
import { ZONES, ZONE_R } from './rules.js';

const H = Math.PI / 2, OUT = 130;
// ขอบแมพ: ตะวันตกติดคลอง ตะวันออกติดทะเล
export const EDGE = { x0: -158, x1: 168, z0: -178, z1: 178 };
const edgeOf = z => z.edge ?? 50;
// ทิศที่หันออกจากถนนของแต่ละงาน
const awayOf = z => { const e = edgeOf(z); return Math.atan2(z.z > e ? 1 : z.z < -e ? -1 : 0, z.x > e ? 1 : z.x < -e ? -1 : 0); };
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
    this.things(); this.festival();
    this.setNight(false);
  }

  ground() {
    const far = new THREE.Mesh(new THREE.CircleGeometry(620, 40), new THREE.MeshStandardMaterial({ color: '#6fa84c', roughness: 1, depthWrite: false }));
    far.rotation.x = -H; far.renderOrder = -4;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 1200), new THREE.MeshStandardMaterial({ color: '#1f9fc4', roughness: 0.3, depthWrite: false })); sea.rotation.x = -H; sea.position.x = 384; sea.renderOrder = -3;
    this.scene.add(far, sea);
    // แผ่นนอกครอบทั้งแมพ แผ่นในละเอียดกว่าทับตรงตัวเมือง
    this.sheet(400, -2); this.sheet(220, -1);
  }

  sheet(SIZE, order) {
    const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 2048 }), x = c.getContext('2d'), k = 2048 / SIZE;
    x.fillStyle = '#79b651'; x.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(60,130,50,.25)' : 'rgba(190,220,110,.22)'; x.fillRect(rnd() * 2048, rnd() * 2048, 5, 5); }
    x.scale(k, k); x.translate(SIZE / 2, SIZE / 2);
    // คลอง หาดทราย ทะเล
    x.fillStyle = '#c9b27a'; x.fillRect(-164, -200, 3, 400); x.fillStyle = '#3f9fb8'; x.fillRect(-184, -200, 20, 400);
    x.fillStyle = '#f0dca0'; x.fillRect(153, -200, 24, 400); x.fillStyle = '#7fd3e6'; x.fillRect(174, -200, 4, 400); x.fillStyle = '#1f9fc4'; x.fillRect(176, -200, 40, 400);
    // ทุ่งนา
    for (const [ax, az] of [[-32, -26], [32, -26], [-32, 26], [32, 26], [-98, -98], [-98, 100], [98, 104], [98, -100]]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      x.fillStyle = (i + j) % 2 ? '#a5cf4a' : '#8fc23f'; x.fillRect(ax - 9 + i * 9.4, az - 11 + j * 11.4, 8.8, 10.8);
      x.strokeStyle = 'rgba(70,120,30,.35)'; x.lineWidth = 0.25;
      for (let q = 1; q < 9; q++) { x.beginPath(); x.moveTo(ax - 9 + i * 9.4, az - 11 + j * 11.4 + q * 1.2); x.lineTo(ax - 0.2 + i * 9.4, az - 11 + j * 11.4 + q * 1.2); x.stroke(); }
    }
    const road = () => { x.beginPath(); x.roundRect(-50, -50, 100, 100, 16); x.roundRect(-OUT, -OUT, OUT * 2, OUT * 2, 24); x.moveTo(0, -OUT); x.lineTo(0, OUT); for (const s of [-1, 1]) { x.moveTo(s * 50, 0); x.lineTo(s * OUT, 0); } };
    x.strokeStyle = '#d9c08a'; x.lineWidth = 13; road(); x.stroke();
    // ลานงาน
    for (const z of ZONES) {
      x.fillStyle = '#d9c08a'; x.beginPath(); x.arc(z.x, z.z, ZONE_R + 3, 0, 7); x.fill();
      x.beginPath(); x.lineWidth = 9; x.strokeStyle = '#d9c08a'; const e = edgeOf(z); x.moveTo(z.x, z.z); x.lineTo(Math.abs(z.x) > e ? Math.sign(z.x) * e : z.x, Math.abs(z.z) > e ? Math.sign(z.z) * e : z.z); x.stroke();
    }
    x.strokeStyle = '#555a66'; x.lineWidth = 10; road(); x.stroke();
    x.fillStyle = '#62687a'; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill();
    x.strokeStyle = '#fff3b0'; x.lineWidth = 0.35; x.setLineDash([3, 3]); road(); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#ffd400'; x.lineWidth = 0.5; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshStandardMaterial({ map: t, roughness: 1, depthWrite: false }));
    m.rotation.x = -H; m.receiveShadow = true; m.renderOrder = order;
    this.scene.add(m);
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
    [[-70, -30, H, '#c99a62'], [-70, -15, H, '#7fb4c9'], [-72, 48, H, '#d9a5a0'], [70, 14, -H, '#c99a62'], [70, 36, -H, '#a9c98b'], [72, -46, -H, '#e0c27a'], [30, -66, 0, '#c99a62'], [52, -70, 0, '#d9a5a0'], [-30, 68, Math.PI, '#a9c98b'], [-54, 70, Math.PI, '#e0c27a'], [58, 68, Math.PI, '#7fb4c9'], [-108, -60, H, '#e0c27a'], [-108, -40, H, '#a9c98b'], [-110, 24, H, '#7fb4c9'], [108, 40, -H, '#d9a5a0'], [108, 60, -H, '#c99a62'], [110, -24, -H, '#a9c98b'], [-62, -154, 0, '#c99a62'], [-92, -154, 0, '#7fb4c9'], [96, 154, Math.PI, '#e0c27a'], [-60, 154, Math.PI, '#d9a5a0']].forEach(a => house(...a));

    // ตึกแถวในย่านเมืองใหม่
    const shop = (x, z, ry, h, c) => {
      const L = [G(box(7, h, 8), c, 0, h / 2), G(box(7.3, 0.4, 8.3), '#f5f1e6', 0, h), G(box(7.2, 0.3, 1.6), ['#d6336c', '#2979ff', '#f2b705'][Math.floor(h) % 3], 0, 3.1, 4.6), G(box(5.6, 2.5, 0.1), '#28324d', 0, 1.35, 4.02)];
      for (let y = 4.6; y < h - 1; y += 2.8) for (const a of [-2, 0, 2]) L.push(G(box(1.3, 1.5, 0.1), '#bfe6ff', a, y, 4.03));
      put(L, x, z, ry); this.obstacles.push([x, z, 5]);
    };
    [-104, -96, -88, -80].forEach((x, i) => shop(x, -114, Math.PI, [9, 12, 8, 14][i], ['#e8b796', '#9fc5d8', '#f0d48a', '#c9a7d8'][i]));
    [64, 72, 80, 88].forEach((x, i) => shop(x, -114, Math.PI, [13, 8, 11, 9][i], ['#a9d3a0', '#e8b796', '#c9a7d8', '#9fc5d8'][i]));
    [66, 74, 82].forEach((x, i) => shop(x, 114, 0, [8, 12, 10][i], ['#f0d48a', '#9fc5d8', '#e8b796'][i]));
    // ภูเขาไกล ๆ
    for (const [x, z, r, h] of [[-250, -190, 70, 60], [-270, -60, 60, 42], [-260, 90, 75, 66], [-150, 270, 80, 58], [10, 280, 70, 44], [-60, -275, 85, 70], [90, -270, 66, 48]]) S.push(G(new THREE.ConeGeometry(r, h, 7), '#5c8f5a', x, h / 2 - 2, z), G(new THREE.ConeGeometry(r * 0.32, h * 0.32, 7), '#8db583', x, h * 0.84 - 1.8, z));

    // ตลาดน้ำ: เรือขายของ ศาลาท่าน้ำ
    [22, 36, 50, 64, 78].forEach((z, i) => put([G(sph(1, 12).scale(1.1, 0.45, 3.4), '#7a4b22', 0, 0.2), G(box(1.5, 0.1, 4.4), '#a9743c', 0, 0.55), G(sph(0.35, 8), ['#ff6b6b', '#ffd43b', '#69db7c'][i % 3], 0, 0.85, -1), G(sph(0.35, 8), ['#69db7c', '#ff8a00', '#ff66c4'][i % 3], 0.2, 0.85, -0.2), G(new THREE.ConeGeometry(0.55, 0.35, 12), '#e9d29a', 0, 1.75, 1.3), G(cyl(0.22, 0.28, 0.9, 8), ['#2979ff', '#d6336c'][i % 2], 0, 1.05, 1.3)], -169 - (i % 2) * 4, z));
    put([G(box(6, 0.3, 10), '#a9743c', 0, 0.3), roof(7.5, 2.2, 11, '#a8452e', 3.4), ...[-2.6, 2.6].flatMap(a => [-4.4, 4.4].map(b => G(cyl(0.12, 0.12, 3.3, 8), '#6b4a2b', a, 1.8, b)))], -160, 50); this.obstacles.push([-160, 47, 3], [-160, 53, 3]);
    // ชายหาด: ร่ม เตียงผ้าใบ ปราสาททราย
    [-86, -76, -66, -34, -24, -14].forEach((z, i) => put([G(new THREE.ConeGeometry(2.2, 0.9, 10), ['#ff2e63', '#ffd400', '#00b8d4'][i % 3], 0, 2.7), G(cyl(0.06, 0.06, 2.6, 6), '#ffffff', 0, 1.3), G(box(0.9, 0.2, 2.2), '#ffffff', 1.3, 0.35), G(box(0.9, 0.9, 0.15), '#ffffff', 1.3, 0.7, 1.1, 0.5)], 164, z));
    put([G(cyl(1.6, 2, 1, 10), '#e3c67a', 0, 0.5), ...[0, 1, 2, 3].map(i => G(cyl(0.5, 0.6, 1.8, 8), '#ecd394', Math.cos(i * 1.57) * 1.4, 0.9, Math.sin(i * 1.57) * 1.4)), ...[0, 1, 2, 3].map(i => G(new THREE.ConeGeometry(0.6, 0.8, 8), '#d9b45f', Math.cos(i * 1.57) * 1.4, 2.2, Math.sin(i * 1.57) * 1.4))], 163, -50); this.obstacles.push([163, -50, 2.4]);
    // ปีใหม่: ต้นไม้ยักษ์ประดับไฟ กล่องของขวัญ
    const tree = [G(cyl(0.6, 0.8, 2, 10), '#6b4a2b', 0, 1), ...[0, 1, 2, 3].map(i => G(new THREE.ConeGeometry(4.6 - i, 4.4, 14), i % 2 ? '#1f8a4c' : '#26a05a', 0, 3.6 + i * 2.4)), G(sph(0.6, 10), '#ffd400', 0, 13.4)];
    for (let i = 0; i < 60; i++) { const h = i / 60, a = i * 0.9, r = 4.5 * (1 - h) + 0.35; tree.push(G(sph(0.2, 6), ['#ff2e63', '#ffd400', '#00d5e8', '#ffffff'][i % 4], Math.cos(a) * r, 2.2 + h * 10.4, Math.sin(a) * r)); }
    put(tree, -40, -163); this.obstacles.push([-40, -163, 5]);
    [[-47, -160, '#ff2e63'], [-33, -161, '#2979ff'], [-49, -164, '#ffd400']].forEach(([x, z, c]) => { put([G(box(2, 1.7, 2), c, 0, 0.85), G(box(0.4, 1.75, 2.05), '#ffffff', 0, 0.87), G(box(2.05, 1.75, 0.4), '#ffffff', 0, 0.87)], x, z); this.obstacles.push([x, z, 1.5]); });
    // สงกรานต์: เจดีย์ทราย โอ่งน้ำ ซุ้มประตู
    put([[4, 1.2, 0.6], [3, 1.2, 1.8], [2, 1.2, 3], [1.1, 1.6, 4.4]].map(([r, h, y]) => G(cyl(r * 0.8, r, h, 16), '#e6c983', 0, y)).concat([G(new THREE.ConeGeometry(0.7, 2.4, 12), '#f2b705', 0, 6.3)]), 40, 164); this.obstacles.push([40, 164, 4.4]);
    this.jars = [[28, 156], [52, 156], [25, 146], [55, 146]];
    for (const [x, z] of this.jars) { put([G(cyl(1.1, 0.8, 1.7, 14), '#9a4f2b', 0, 0.85), G(new THREE.TorusGeometry(1.05, 0.14, 6, 18), '#b5653a', 0, 1.7, 0, H), G(cyl(1, 1, 0.05, 14), '#4fc3f7', 0, 1.6)], x, z); this.obstacles.push([x, z, 1.3]); }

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
      const onLoop = Math.abs(Math.max(Math.abs(x), Math.abs(z)) - 50) < 9 || Math.hypot(Math.abs(x) - 42, Math.abs(z) - 42) < 9
        || Math.abs(Math.max(Math.abs(x), Math.abs(z)) - OUT) < 9 || Math.hypot(Math.abs(x) - 118, Math.abs(z) - 118) < 11 || (Math.abs(x) > 50 && Math.abs(z) < 9) || x < -156 || x > 170;
      const paddy = (Math.abs(Math.abs(x) - 32) < 12 && Math.abs(Math.abs(z) - 26) < 14) || (Math.abs(Math.abs(x) - 98) < 12 && Math.abs(Math.abs(z) - 101) < 15);
      return !onLoop && !paddy && Math.abs(x) > 9 && Math.hypot(x, z) > 30
        && ZONES.every(q => Math.hypot(q.x - x, q.z - z) > 17) && this.obstacles.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2] + 3);
    };
    for (const geo of [round, palm]) {
      const pts = [];
      for (let i = 0; i < 2500 && pts.length < 130; i++) { const x = (rnd() - 0.5) * 350, z = (rnd() - 0.5) * 350; if (free(x, z)) pts.push([x, z]); }
      const im = new THREE.InstancedMesh(geo, solidInst, pts.length), o = new THREE.Object3D();
      pts.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = rnd() * 6; o.scale.setScalar(0.85 + rnd() * 0.5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); this.obstacles.push([x, z, 0.5]); });
      im.castShadow = true; im.frustumCulled = false; this.scene.add(im);
    }
  }

  crowd() {
    const N = 26;
    this.people = [];
    ZONES.forEach(z => {
      // ยืนเป็นวงโค้งด้านไกลถนน เหลือทางให้รถเข้า
      const away = awayOf(z);
      for (let i = 0; i < N; i++) { const a = away + (i / N - 0.5) * 3.6, r = ZONE_R + 0.8 + (i % 3) * 1.1; this.people.push({ x: z.x + Math.cos(a) * r, z: z.z + Math.sin(a) * r, ry: -a - H, zone: z, ph: rnd() * 6, s: 0.8 + rnd() * 0.35 }); }
    });
    const bodyGeo = merge([G(cyl(0.2, 0.26, 0.75, 8), '#fff', 0, 0.95), ...[-1, 1].flatMap(s => [G(cyl(0.06, 0.06, 0.6, 6), '#fff', s * 0.33, 1.5, 0, 0, 0, -s * 0.5), G(cyl(0.08, 0.08, 0.6, 6), '#444', s * 0.11, 0.3)])]);
    const headGeo = merge([G(sph(0.19, 10), '#dca072', 0, 1.55), G(sph(0.205, 10).scale(1, 0.75, 1), '#251a15', 0, 1.62, -0.03), ...[-1, 1].map(s => G(sph(0.08, 6), '#dca072', s * 0.48, 1.8))]);
    this.bodies = new THREE.InstancedMesh(bodyGeo, solidInst, this.people.length);
    this.heads = new THREE.InstancedMesh(headGeo, solidInst, this.people.length);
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

  // กล่องปริศนาและตู้กาชาปองประจำงาน อยู่ฝั่งถนนให้เดินถึงง่าย
  things() {
    const gift = merge([G(box(1.1, 0.9, 1.1), '#9b4dff', 0, 0.45), G(box(1.2, 0.25, 1.2), '#7a2fe0', 0, 1), G(box(0.22, 1.16, 1.22), '#ffd400', 0, 0.58), G(box(1.22, 1.16, 0.22), '#ffd400', 0, 0.58), G(sph(0.2, 8), '#ffd400', -0.18, 1.25), G(sph(0.2, 8), '#ffd400', 0.18, 1.25)]);
    const caps = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 0.62 * Math.sqrt(((i * 7) % 26) / 26); return G(sph(0.2, 7), ['#ff2e63', '#ffd400', '#3ddc5b', '#2979ff', '#ff66c4'][i % 5], Math.cos(a) * r, 1.95 + (i / 26) * 0.75, Math.sin(a) * r); });
    const machine = merge([G(box(1.7, 1.7, 1.7), '#ff2e63', 0, 0.85), G(box(1.3, 0.6, 0.1), '#ffffff', 0, 0.55, 0.86), G(cyl(0.24, 0.24, 0.14, 16), '#ffd400', 0, 1.2, 0.88, H), G(cyl(0.95, 0.95, 0.15, 20), '#ffd400', 0, 1.76), G(cyl(0.95, 0.95, 0.15, 20), '#ffd400', 0, 3), G(sph(0.5, 12).scale(1, 0.6, 1), '#ff2e63', 0, 3.1), ...caps]);
    const glass = new THREE.MeshStandardMaterial({ color: '#d6f3ff', transparent: true, opacity: 0.25, roughness: 0.1, depthWrite: false }), tube = cyl(0.88, 0.88, 1.2, 20, true).translate(0, 2.4, 0);
    this.spots = ZONES.map(z => {
      const back = awayOf(z) + Math.PI, at = (o, r) => [z.x + Math.cos(back + o) * r, z.z + Math.sin(back + o) * r];
      const boxes = [-1.15, -0.75, 1.15].map(o => { const [x, q] = at(o, 10.8), m = new THREE.Mesh(gift, solidMat); m.position.set(x, 0, q); m.castShadow = true; this.scene.add(m); return { x, z: q, m }; });
      const [x, q] = at(0.75, 11), g = new THREE.Group(), body = new THREE.Mesh(machine, solidMat); body.castShadow = true; g.add(body, new THREE.Mesh(tube, glass)); g.position.set(x, 0, q); g.rotation.y = Math.atan2(z.x - x, z.z - q); this.scene.add(g); this.obstacles.push([x, q, 1.2]);
      const tag = nameTag('🎰 กาชาปอง'); tag.position.set(x, 4.3, q); this.scene.add(tag);
      return { zone: z, boxes, machine: { x, z: q } };
    });
  }

  // พลุปีใหม่กับน้ำสงกรานต์ ใช้จุดชุดเดียววนใช้ซ้ำ
  festival() {
    const n = (this.fxN = 900), g = new THREE.BufferGeometry(); this.fxP = new Float32Array(n * 3).fill(-999); this.fxC = new Float32Array(n * 3); this.fxV = new Float32Array(n * 3); this.fxL = new Float32Array(n); this.fxG = new Float32Array(n); this.fxI = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.fxP, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.fxC, 3));
    this.fx = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.fx.frustumCulled = false; this.scene.add(this.fx);
    const d = new Date(), be = d.getFullYear() + 543 + (d.getMonth() > 5 ? 1 : 0);
    for (const [t, x, z] of [['🎉 สวัสดีปีใหม่ ' + be, -40, -157], ['💦 สุขสันต์วันสงกรานต์', 40, 157]]) { const s = nameTag(t); s.scale.set(15, 2.8, 1); s.position.set(x, 16, z); this.scene.add(s); }
    this.fxNext = 0; this.party = 0;
  }
  spark(x, y, z, vx, vy, vz, c, life, grav) {
    const i = this.fxI = (this.fxI + 1) % this.fxN, k = i * 3; this.fxP.set([x, y, z], k); this.fxV.set([vx, vy, vz], k); this.fxC.set([c.r, c.g, c.b], k); this.fxL[i] = life; this.fxG[i] = grav;
  }
  firework(x, z) {
    const c = new THREE.Color().setHSL(Math.random(), 1, 0.62), w = new THREE.Color('#fff6c0'), y = 24 + Math.random() * 14;
    for (let i = 0; i < 90; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), v = 9 + Math.random() * 3; this.spark(x, y, z, Math.cos(a) * r * v, u * v, Math.sin(a) * r * v, i % 5 ? c : w, 1.4 + Math.random() * 0.8, 5); }
  }
  tickFx(t, dt, p, season) {
    const ny = ZONES.find(z => z.id === 'newyear'), sk = Math.hypot(p.x - 40, p.z - 144) < 90;
    if (t > this.fxNext) {
      const near = Math.hypot(p.x - ny.x, p.z - ny.z) < 110, party = t < this.party;
      if (near) this.firework(ny.x + (Math.random() - 0.5) * 50, ny.z - 25 - Math.random() * 15);
      else if (party || season === 'newyear') { const a = Math.random() * 6.283, r = 45 + Math.random() * 20; this.firework(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r); }
      this.fxNext = t + (party ? 0.35 : near ? 0.9 : 4) * (0.6 + Math.random() * 0.8);
    }
    if (sk) { this.wc ??= new THREE.Color('#d4f4ff'); for (const [x, z] of this.jars) if (Math.random() < dt * 30) { const a = Math.atan2(144 - z, 40 - x) + (Math.random() - 0.5) * 0.7, v = 5 + Math.random() * 3; this.spark(x, 2, z, Math.cos(a) * v, 8 + Math.random() * 3, Math.sin(a) * v, this.wc, 1.9, 9.8); } }
    for (let i = 0; i < this.fxN; i++) {
      if (this.fxL[i] <= 0) continue; const k = i * 3; this.fxL[i] -= dt;
      if (this.fxL[i] <= 0 || this.fxP[k + 1] < 0) { this.fxL[i] = 0; this.fxP[k + 1] = -999; continue; }
      this.fxV[k + 1] -= this.fxG[i] * dt; for (let j = 0; j < 3; j++) this.fxP[k + j] += this.fxV[k + j] * dt;
    }
    this.fx.geometry.attributes.position.needsUpdate = this.fx.geometry.attributes.color.needsUpdate = true;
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
    const cx = THREE.MathUtils.clamp(p.x, EDGE.x0, EDGE.x1), cz = THREE.MathUtils.clamp(p.z, EDGE.z0, EDGE.z1);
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
