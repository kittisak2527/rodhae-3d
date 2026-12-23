// จัดปุ่มบนจอเอง: ลากย้าย ปรับขนาด เก็บแยกตามเครื่อง และแยกแนวนอนกับแนวตั้ง
const KEY = 'rodhae:layout', MIN = 0.6, MAX = 1.8;
// ปุ่มที่ทำหน้าที่เดียวกันในสองมินิเกมใช้ตำแหน่งร่วมกัน
const ITEMS = {
  left: ['[data-k=left]'], right: ['[data-k=right]'], down: ['[data-k=down]'], up: ['[data-k=up]'], horn: ['#hornbtn'], edit: ['#editbtn'], foot: ['#footbtn'],
  joy: ['#joy', '#hjoy'], main: ['#firebtn', '#huntact'], second: ['#duckbtn', '#hunttaunt'],
};
const NAMES = { left: 'เลี้ยวซ้าย', right: 'เลี้ยวขวา', down: 'ถอยหลัง', up: 'เดินหน้า', horn: 'แตร', edit: 'แต่งรถ', foot: 'ลงเดิน / ขึ้นรถ', joy: 'จอยเดิน', main: 'ปุ่มหลัก (สาดสี / จับ / แปลงร่าง)', second: 'ปุ่มรอง (เป็ด / แหย่)' };
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
export function sanitizeLayout(j) {
  const out = { show: !!j?.show, l: {}, p: {} };
  for (const o of ['l', 'p']) for (const k in ITEMS) { const q = j?.[o]?.[k]; if (q && typeof q === 'object') out[o][k] = { x: num(q.x, -1, 1, 0), y: num(q.y, -1, 1, 0), s: num(q.s, MIN, MAX, 1) }; }
  return out;
}

export class Layout {
  // env: { ui(id), coarse, before() ก่อนเปิดโหมดจัดปุ่ม }
  constructor(env) {
    this.env = env; this.on = false; const u = env.ui;
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY)); } catch { /* ค่าเสีย ใช้ค่าเริ่มต้น */ }
    this.data = sanitizeLayout(j); this.apply(); addEventListener('resize', () => { this.apply(); if (this.on) this.panel(); });
    u('layoutbtn').onclick = () => this.open(); u('layoutdone').onclick = () => this.close();
    u('layoutreset').onclick = () => { this.data[this.dir()] = {}; this.save(); this.panel(); };
    u('layoutsize').oninput = e => { if (this.sel) { this.item(this.sel).s = e.target.value / 100; this.fit(this.sel); this.save(); this.panel(); } };
    u('layoutshow').onclick = () => { this.data.show = !this.data.show; this.save(); this.panel(); };
    for (const b of document.querySelectorAll('[data-lay]')) b.onclick = () => this.tab(b.dataset.lay);
    // ดักก่อนถึงปุ่มจริง ระหว่างจัดปุ่มจะได้ไม่บีบแตรหรือขับรถ
    const grab = e => {
      if (!this.on || u('layoutui').contains(e.target)) return; e.preventDefault(); e.stopPropagation();
      if (e.type === 'pointerdown') { const k = this.hit(e); if (!k) return; this.sel = k; this.item(k); this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.panel(); }
      else if (e.type === 'pointermove' && this.drag?.id === e.pointerId) { const q = this.item(this.sel); q.x += (e.clientX - this.drag.x) / innerWidth; q.y += (e.clientY - this.drag.y) / innerHeight; this.drag.x = e.clientX; this.drag.y = e.clientY; this.apply(); }
      else if ((e.type === 'pointerup' || e.type === 'pointercancel') && this.drag?.id === e.pointerId) { this.drag = null; this.fit(this.sel); this.save(); }
    };
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'contextmenu']) addEventListener(t, grab, true);
  }
  dir() { return innerWidth >= innerHeight ? 'l' : 'p'; }
  item(k) { return (this.data[this.dir()][k] ??= { x: 0, y: 0, s: 1 }); }
  el(k) { return ITEMS[k].map(q => document.querySelector(q)).find(e => e.getBoundingClientRect().width); }
  hit(e) {
    let best = null, bd = 1e9;
    for (const k in ITEMS) { const r = this.el(k)?.getBoundingClientRect(); if (!r || getComputedStyle(this.el(k)).visibility === 'hidden') continue; const m = 10; if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) continue; const d = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  // ดึงปุ่มที่หลุดขอบกลับเข้าจอทั้งปุ่ม
  fit(k) {
    this.apply(); const r = this.el(k)?.getBoundingClientRect(); if (!r) return; const q = this.item(k), m = 4;
    const dx = r.left < m ? m - r.left : r.right > innerWidth - m ? innerWidth - m - r.right : 0, dy = r.top < m ? m - r.top : r.bottom > innerHeight - m ? innerHeight - m - r.bottom : 0;
    q.x += dx / innerWidth; q.y += dy / innerHeight; this.apply();
  }
  apply() {
    const d = this.data[this.dir()]; document.body.classList.toggle('touch', this.data.show || this.env.coarse);
    for (const k in ITEMS) for (const s of ITEMS[k]) { const e = document.querySelector(s), q = d[k]; e.style.translate = q ? `${(q.x * 100).toFixed(3)}vw ${(q.y * 100).toFixed(3)}vh` : ''; e.style.scale = q && q.s !== 1 ? q.s : ''; e.classList.toggle('laysel', this.on && this.sel === k); }
  }
  save() { this.apply(); try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* เก็บไม่ได้ก็ใช้ได้จนปิดเกม */ } }
  open() { this.env.before(); this.on = true; document.body.classList.add('layout'); this.env.ui('layoutui').hidden = false; this.tab('drive'); }
  close() { this.on = false; this.drag = null; document.body.classList.remove('layout'); this.env.ui('layoutui').hidden = true; this.env.ui('paintui').hidden = true; this.save(); }
  tab(t) { this.view = t; this.env.ui('paintui').hidden = t !== 'mini'; this.sel = t === 'mini' ? 'joy' : 'up'; this.panel(); }
  panel() {
    const u = this.env.ui, q = this.data[this.dir()][this.sel]; this.apply();
    for (const b of document.querySelectorAll('[data-lay]')) { const on = b.dataset.lay === this.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    u('layoutname').textContent = `${NAMES[this.sel]} · ${Math.round((q?.s ?? 1) * 100)}%`; u('layoutsize').value = (q?.s ?? 1) * 100;
    u('layoutshow').hidden = this.env.coarse; u('layoutshow').textContent = this.data.show ? '✅ โชว์ปุ่มบนจอตอนเล่น' : '⬜ โชว์ปุ่มบนจอตอนเล่น'; u('layoutshow').setAttribute('aria-pressed', this.data.show);
  }
}
