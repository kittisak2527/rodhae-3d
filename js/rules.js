// กติกาและข้อมูลของเกม ไม่ยุ่งกับหน้าจอ จึงทดสอบด้วย node ได้
export const COLORS = ['#ff2e63', '#ff8a00', '#ffd400', '#3ddc5b', '#00d5e8', '#2979ff', '#9b4dff', '#ff66c4', '#f5f6fa', '#1c1f2b'];

export const PARTS = {
  horn:   { tab: 'spk', name: 'ฮอร์นคู่', icon: '📯', price: 50, power: 6, show: 0 },
  spk10:  { tab: 'spk', name: 'ดอก 10" ×4', icon: '🔈', price: 60, power: 8, show: 0 },
  spk12:  { tab: 'spk', name: 'ดอก 12" ×2', icon: '🔉', price: 90, power: 14, show: 0 },
  spk15:  { tab: 'spk', name: 'ดอก 15"', icon: '🔊', price: 140, power: 24, show: 1 },
  line:   { tab: 'spk', name: 'ไลน์อาเรย์', icon: '🎚️', price: 200, power: 32, show: 2 },
  sub18:  { tab: 'spk', name: 'ซับ 18" ยักษ์', icon: '💥', price: 260, power: 45, show: 3 },
  ledbar: { tab: 'light', name: 'ไฟเส้น LED', icon: '🌈', price: 40, power: 0, show: 5 },
  par:    { tab: 'light', name: 'ไฟพาร์', icon: '💡', price: 70, power: 0, show: 9 },
  ball:   { tab: 'light', name: 'ลูกบอลดิสโก้', icon: '🪩', price: 120, power: 0, show: 15 },
  beam:   { tab: 'light', name: 'ไฟบีมหมุน', icon: '🔦', price: 180, power: 0, show: 22 },
  screen: { tab: 'light', name: 'จอ LED', icon: '📺', price: 240, power: 0, show: 28 },
  flower: { tab: 'deco', name: 'พวงดอกไม้', icon: '🌼', price: 30, power: 0, show: 4 },
  flags:  { tab: 'deco', name: 'ธงราว', icon: '🎏', price: 30, power: 0, show: 4 },
  bear:   { tab: 'deco', name: 'น้องหมีแดนซ์', icon: '🧸', price: 100, power: 0, show: 12 },
  goldsub: { tab: 'prem', prem: true, name: 'ซับทองคำ', icon: '🏅', price: 0, power: 90, show: 30 },
  naga:    { tab: 'prem', prem: true, name: 'พญานาคทอง', icon: '🐉', price: 0, power: 0, show: 60 },
  crown:   { tab: 'prem', prem: true, name: 'มงกุฎรถแห่', icon: '👑', price: 0, power: 0, show: 50 },
  rocket:  { tab: 'prem', prem: true, name: 'ฮอร์นจรวด', icon: '🚀', price: 0, power: 70, show: 35 },
};
// ชุดแต่งลำโพง: กรอบครอบทับอุปกรณ์ที่ติดไว้แล้ว
export const SKINS = {
  sk_gold: { name: 'กรอบทองหรู', icon: '🥇' }, sk_neon: { name: 'กรอบนีออน', icon: '💠' }, sk_fire: { name: 'กรอบเปลวไฟ', icon: '🔥' },
  sk_star: { name: 'กรอบดาว', icon: '🌟' }, sk_flower: { name: 'กรอบพวงมาลัย', icon: '🌸' },
};
export const SKIN_SHOW = 10;
// ของแต่งภายในรถ
export const ROOM = {
  plant: { name: 'ต้นไม้', icon: '🪴', price: 60 }, fan: { name: 'พัดลม', icon: '🌀', price: 80 }, bean: { name: 'เบาะนั่ง', icon: '🫘', price: 120 },
  sofa: { name: 'โซฟา', icon: '🛋️', price: 150 }, fridge: { name: 'ตู้เย็น', icon: '🧊', price: 200 }, fish: { name: 'ตู้ปลา', icon: '🐠', price: 350 },
  tv: { name: 'ทีวีจอใหญ่', icon: '📺', price: 400 }, drum: { name: 'กลองชุด', icon: '🥁', price: 500 }, speaker: { name: 'ตู้ลำโพงบ้าน', icon: '🔊', price: 300 },
  arcade: { name: 'ตู้เกม', icon: '🕹️', price: 0, rare: true }, goldcat: { name: 'แมวกวักทอง', icon: '🐱', price: 0, rare: true }, throne: { name: 'บัลลังก์ดีเจ', icon: '💺', price: 0, rare: true },
};
export const ROOM_SLOTS = { tuk: 3, pickup: 4, six: 6, ten: 8, trailer: 12 };
export const KNOBS = { round: 'กลม', square: 'เหลี่ยม', star: 'แคปซูล' };
export const SKINPATS = { plain: 'เรียบ', stripe: 'ลายทาง', dots: 'ลายจุด', check: 'ตาราง' };
const newRoom = () => ({ wall: 6, floor: 1, lamp: 4, items: {} });
const newMixer = () => ({ body: 9, fader: 4, led: 2, knob: 'round', pat: 'plain' });

export const VEHICLES = {
  tuk:    { name: 'สามล้อแห่', price: 0, L: 3.2, W: 1.9, H: 1.8, deck: 0.7, cols: 3, rows: 2, rear: 2, cab: 1.9, speed: 13 },
  pickup: { name: 'กระบะแห่', price: 800, L: 4.3, W: 2.2, H: 1.85, deck: 0.9, cols: 4, rows: 2, rear: 2, cab: 2.7, speed: 16 },
  six:    { name: 'หกล้อแห่', price: 2500, L: 6.5, W: 2.5, H: 2.8, deck: 1.1, cols: 6, rows: 3, rear: 2, cab: 2.0, speed: 14 },
  ten:    { name: 'สิบล้อยักษ์', price: 6000, L: 10, W: 3.0, H: 3.7, deck: 1.2, cols: 9, rows: 4, rear: 3, cab: 2.2, speed: 13 },
  // ได้จากกาชาปองหรือประกอบชิ้นส่วนเท่านั้น
  trailer: { name: 'รถพ่วงยักษ์', price: 0, prize: true, L: 13.2, W: 3.3, H: 4.6, deck: 1.25, cols: 12, rows: 5, rear: 3, cab: 2.7, speed: 13 },
};

export const PATTERNS = { plain: 'สีล้วน', bolt: 'สายฟ้า', wave: 'คลื่น', fire: 'เปลวไฟ', star: 'ดาว', thai: 'ลายไทย' };

export const ZONES = [
  { id: 'market', name: 'ตลาดนัด', icon: '🛍️', x: -64, z: 20, need: 0, base: 60 },
  { id: 'wedding', name: 'แห่ขันหมาก', icon: '💍', x: 64, z: -20, need: 60, base: 110 },
  { id: 'temple', name: 'งานบุญที่วัด', icon: '🛕', x: -25, z: -64, need: 150, base: 180 },
  { id: 'fest', name: 'เวทีประกวดรถแห่', icon: '🏆', x: 25, z: 64, need: 350, base: 320 },
  { id: 'float', name: 'ตลาดน้ำ', icon: '🛶', x: -144, z: 50, need: 250, base: 260, edge: 130 },
  { id: 'beach', name: 'ปาร์ตี้ชายหาด', icon: '🏖️', x: 144, z: -50, need: 420, base: 380, edge: 130 },
  { id: 'newyear', name: 'เคานต์ดาวน์ปีใหม่', icon: '🎆', x: -40, z: -144, need: 500, base: 450, edge: 130 },
  { id: 'songkran', name: 'ถนนสงกรานต์', icon: '💦', x: 40, z: 144, need: 500, base: 450, edge: 130 },
];
export const ZONE_R = 9;
// ช่วงเทศกาลจริงตามปฏิทิน งานนั้นได้เหรียญเพิ่ม
export function season(d = new Date()) { const k = (d.getMonth() + 1) * 100 + d.getDate(); return k >= 1220 || k <= 107 ? 'newyear' : k >= 408 && k <= 420 ? 'songkran' : null; }

export const MISSIONS = [
  { id: 'spk4', name: 'ติดลำโพงให้ครบ 6 ช่อง', reward: 150, ok: s => countTab(s.build, 'spk') >= 6 },
  { id: 'show1', name: 'เปิดโชว์ครั้งแรก', reward: 100, ok: s => s.shows >= 1 },
  { id: 'light3', name: 'ติดไฟให้ครบ 3 ช่อง', reward: 120, ok: s => countTab(s.build, 'light') >= 3 },
  { id: 'friend', name: 'เล่นกับเพื่อนในห้องเดียวกัน', reward: 200, ok: s => s.friends >= 1 },
  { id: 'pow150', name: 'ทำพลังเสียงให้ถึง 150', reward: 300, ok: s => stats(s.build).power >= 150 },
  { id: 'zones', name: 'ไปโชว์ให้ครบ 4 งานในเมือง', reward: 800, ok: s => ZONES.slice(0, 4).every(z => s.zones.includes(z.id)) },
  { id: 'paint1', name: 'ชนะสาดสีสงกรานต์ครั้งแรก', reward: 300, ok: s => s.paintWins >= 1 },
  { id: 'hunt1', name: 'ชนะแปลงร่างซ่อนแอบครั้งแรก', reward: 300, ok: s => s.huntWins >= 1 },
  { id: 'big', name: 'เป็นเจ้าของสิบล้อยักษ์', reward: 1000, ok: s => s.owned.includes('ten') },
  { id: 'spin1', name: 'หมุนกาชาปองครั้งแรก', reward: 200, ok: s => s.spins >= 1 },
  { id: 'room3', name: 'แต่งภายในรถ 3 ชิ้น', reward: 250, ok: s => Object.keys(s.build.room.items).length >= 3 },
  { id: 'trade1', name: 'แลกของกับเพื่อนครั้งแรก', reward: 300, ok: s => s.trades >= 1 },
  { id: 'zones8', name: 'ไปโชว์ให้ครบทั้ง 8 งาน', reward: 2000, ok: s => ZONES.every(z => s.zones.includes(z.id)) },
  { id: 'trailer', name: 'เป็นเจ้าของรถพ่วงยักษ์', reward: 2000, ok: s => s.owned.includes('trailer') },
];

const countTab = (b, tab) => Object.values(b.slots).filter(([p]) => PARTS[p].tab === tab).length;

export function slotKeys(v) {
  const d = VEHICLES[v], out = [];
  for (let r = 0; r < d.rows; r++) for (let c = 0; c < d.cols; c++) out.push(`s${c}_${r}`);
  for (let r = 0; r < d.rows; r++) for (let c = 0; c < d.rear; c++) out.push(`b${c}_${r}`);
  for (let c = 0; c < d.cols; c++) out.push(`t${c}_0`);
  return out;
}
// ช่องทั้งหมดในแถวเดียวกัน
export const rowKeys = (v, key) => slotKeys(v).filter(k => k[0] === key[0] && k.split('_')[1] === key.split('_')[1]);

export function newBuild(v = 'tuk') {
  const slots = v === 'tuk' ? { s0_0: ['spk12', 0], s1_0: ['spk12', 2], b0_0: ['spk10', 4] } : {};
  return { v, body: v === 'tuk' ? 0 : 5, trim: 2, neon: 4, pat: 'bolt', sign: 'รถแห่ซิ่ง', slots, room: newRoom(), mixer: newMixer() };
}

export function stats(b) {
  let power = 0, show = 0;
  for (const [p, , skin] of Object.values(b.slots)) { power += PARTS[p].power; show += PARTS[p].show + (skin ? SKIN_SHOW : 0); }
  return { power, show };
}

const idx = (n, d) => (Number.isInteger(n) && n >= 0 && n < COLORS.length ? n : d);
export const cleanText = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

// ข้อมูลรถที่มาจากเพื่อนหรือไฟล์เซฟ ต้องกรองก่อนใช้เสมอ
export function sanitizeBuild(b) {
  b = b && typeof b === 'object' ? b : {};
  const v = Object.hasOwn(VEHICLES, b.v) ? b.v : 'tuk';
  const slots = {};
  for (const k of slotKeys(v)) {
    const s = b.slots && Object.hasOwn(b.slots, k) ? b.slots[k] : null;
    if (Array.isArray(s) && Object.hasOwn(PARTS, s[0])) slots[k] = [s[0], idx(s[1], 0), ...(typeof s[2] === 'string' && Object.hasOwn(SKINS, s[2]) ? [s[2]] : [])];
  }
  const R = newRoom(), M = newMixer(), items = {}, has = (o, q, d) => (typeof q === 'string' && Object.hasOwn(o, q) ? q : d);
  for (let i = 0; i < ROOM_SLOTS[v]; i++) { const q = has(ROOM, b.room?.items?.[i], null); if (q) items[i] = q; }
  return {
    v, slots, body: idx(b.body, 0), trim: idx(b.trim, 2), neon: idx(b.neon, 4),
    pat: Object.hasOwn(PATTERNS, b.pat) ? b.pat : 'plain', sign: cleanText(b.sign, 18),
    room: { wall: idx(b.room?.wall, R.wall), floor: idx(b.room?.floor, R.floor), lamp: idx(b.room?.lamp, R.lamp), items },
    mixer: { body: idx(b.mixer?.body, M.body), fader: idx(b.mixer?.fader, M.fader), led: idx(b.mixer?.led, M.led), knob: has(KNOBS, b.mixer?.knob, M.knob), pat: has(SKINPATS, b.mixer?.pat, M.pat) },
  };
}

// วาง/ถอดอุปกรณ์ ถอดแล้วได้เงินคืนเต็มเพื่อให้เด็กกล้าลอง
export function placeCost(b, key, part) {
  const old = b.slots[key];
  return (part ? PARTS[part].price : 0) - (old ? PARTS[old[0]].price : 0);
}

export function reward(zone, score, show, friendsNear, fest = null) {
  return Math.round((zone.base + score) * (1 + show / 200) * (1 + 0.25 * Math.min(3, friendsNear)) * (fest && fest === zone.id ? 1.5 : 1));
}

// รางวัลสาดสีสงกรานต์: แพ้ก็ได้เงิน เล่นไม่จบเพราะสนามปิดได้ตามเวลาที่เล่น
export function paintReward({ mine, other, splats, friends, level, frac }) {
  const win = mine > other && frac > 0.9, k = { easy: 1, normal: 1.2, hard: 1.5 }[level] ?? 1;
  return { win, coins: Math.round((150 + mine * 4 + (win ? 150 : 0)) * k * (1 + 0.25 * Math.min(3, friends)) * Math.min(1, Math.max(0, frac))) + Math.min(30, splats) * 10 };
}

// รางวัลซ่อนแอบ: คนซ่อนได้ตามเวลาที่รอด คนหาได้ตามจำนวนที่จับได้ โดนจับแล้วช่วยหาก็ได้เพิ่ม
export function huntReward({ role, win, lived, catches, taunts, friends, frac }) {
  const base = role === 'hide' ? 150 + lived * 1.5 : 150;
  return { win, coins: Math.round((base + (win ? 200 : 0)) * (1 + 0.25 * Math.min(3, friends)) * Math.min(1, Math.max(0, frac))) + Math.min(6, catches) * 70 + Math.min(10, taunts) * 15 };
}

// รหัสห้อง: ตั้งเองได้ 6-10 ตัว อังกฤษหรือตัวเลข
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
export function checkCode(raw) {
  const s = String(raw ?? '').trim(), c = cleanCode(s);
  if (/[^A-Za-z0-9\s-]/.test(s)) return 'รหัสใช้ได้เฉพาะตัวอังกฤษกับตัวเลข';
  if (c.length < 6 || s.replace(/[\s-]/g, '').length > 10) return 'รหัสต้องมี 6-10 ตัว';
  if (/^(.)\1+$/.test(c) || '01234567890'.includes(c) || '09876543210'.includes(c)) return 'รหัสนี้เดาง่ายเกินไป ลองผสมตัวอักษรกับตัวเลข';
  return '';
}

export function parseYouTube(text) {
  text = String(text ?? '').trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  let u;
  try { u = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/]+)/) || [])[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

// หาจังหวะเพลงจากเวลาที่เคาะ (มิลลิวินาที) prev = จังหวะที่ตั้งไว้ก่อนเริ่มเคาะรอบนี้
export function fitTaps(taps, prev = null) {
  const n = taps.length; if (n < 4) return null;
  const mi = (n - 1) / 2, mt = taps.reduce((a, b) => a + b, 0) / n;
  let up = 0, dn = 0; taps.forEach((t, i) => { up += (i - mi) * (t - mt); dn += (i - mi) ** 2; });
  const raw = 60000 / (up / dn);
  if (!(raw >= 50 && raw <= 220)) return null;
  const at = bpm => ({ bpm, t0: mt - mi * 60000 / bpm });
  if (prev && Math.abs(raw / prev.bpm - 1) < 0.04) {
    // เคาะซ้ำเพลงเดิม: ช่วงเวลายาวทำให้คำนวณความเร็วได้แม่นขึ้น
    const f = at(prev.bpm), k = Math.round((f.t0 - prev.t0) / 60000 * prev.bpm), exact = 60000 * k / (f.t0 - prev.t0);
    return k >= 32 && Math.abs(exact / prev.bpm - 1) < 0.015 ? { bpm: exact, t0: f.t0 } : f;
  }
  return at(n < 12 ? Math.round(raw) : Math.round(raw * 2) / 2);
}

export const MIX = { volume: 0.8, bass: 0.6, treble: 0.4, main: 0.8 };
export const MIX_PRESETS = { 'ปกติ': { bass: 0.3, treble: 0.4 }, 'เบสแน่น': { bass: 0.65, treble: 0.4 }, 'เบสถล่ม': { bass: 1, treble: 0.5 } };
export function sanitizeMix(m) {
  return Object.fromEntries(Object.entries(MIX).map(([k, d]) => [k, Number.isFinite(m?.[k]) ? Math.min(1, Math.max(0, m[k])) : d]));
}

export function fmtTime(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = Math.floor(sec) % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
}
