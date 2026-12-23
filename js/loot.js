// กระเป๋า ของสุ่ม ประกอบชิ้นส่วน แลกของ และไฟล์สำรองเซฟ ไม่ยุ่งกับหน้าจอ จึงทดสอบด้วย node ได้
import { PARTS, SKINS, ROOM, ZONES, VEHICLES, ROOM_SLOTS, placeCost, newBuild } from './rules.js';

export const CAR = 'trailer';
export const ITEMS = {
  ...Object.fromEntries(ZONES.map(z => ['sh_' + z.id, { kind: 'shard', name: 'ชิ้นส่วน' + z.name, icon: z.icon }])),
  ...Object.fromEntries(Object.entries(SKINS).map(([k, s]) => [k, { kind: 'skin', name: s.name, icon: s.icon }])),
  ...Object.fromEntries(Object.entries(PARTS).filter(([, p]) => p.prem).map(([k, p]) => [k, { kind: 'prem', name: p.name, icon: p.icon }])),
  ...Object.fromEntries(Object.entries(ROOM).filter(([, p]) => p.rare).map(([k, p]) => [k, { kind: 'room', name: p.name, icon: p.icon }])),
};
export const KINDS = { prem: 'อุปกรณ์พรีเมียม', skin: 'ชุดแต่งลำโพง', room: 'ของแต่งในรถ', shard: 'ชิ้นส่วน' };
export const ofKind = k => Object.keys(ITEMS).filter(i => ITEMS[i].kind === k);

const int = (n, a, b) => (Number.isFinite(n) ? Math.min(b, Math.max(a, Math.floor(n))) : a);
export function sanitizeBag(b, max = 999) {
  const out = {};
  for (const k in ITEMS) if (b && typeof b === 'object' && Object.hasOwn(b, k)) { const n = int(b[k], 0, max); if (n) out[k] = n; }
  return out;
}
export const give = (bag, id, n = 1) => { if (Object.hasOwn(ITEMS, id)) bag[id] = Math.min(999, (bag[id] || 0) + n); };
export function take(bag, id, n = 1) { if ((bag[id] || 0) < n) return false; bag[id] -= n; if (!bag[id]) delete bag[id]; return true; }

// ติด/ถอดอุปกรณ์บนรถ: ของพรีเมียมและชุดแต่งใช้จากกระเป๋า ถอดแล้วกลับเข้ากระเป๋า
export function setSlot(p, key, tool, color) {
  const b = p.builds[p.v], old = b.slots[key];
  if (Object.hasOwn(SKINS, tool ?? '')) {
    if (!old) return 'empty'; if (old[2] === tool) return 'same'; if (!take(p.bag, tool)) return 'none';
    if (old[2]) give(p.bag, old[2]); old[2] = tool; return 'ok';
  }
  if (tool === null ? !old : old && old[0] === tool && old[1] === color) return 'same';
  const cost = placeCost(b, key, tool), swap = old?.[0] !== tool; if (cost > p.coins) return 'poor';
  if (tool && PARTS[tool].prem && swap && !take(p.bag, tool)) return 'none';
  if (old && PARTS[old[0]].prem && swap) give(p.bag, old[0]);
  p.coins -= cost;
  if (tool) b.slots[key] = [tool, color, ...(old?.[2] ? [old[2]] : [])]; else { if (old[2]) give(p.bag, old[2]); delete b.slots[key]; }
  return 'ok';
}
export function setRoom(p, i, id) {
  const it = p.builds[p.v].room.items, old = it[i] ?? null; if (i < 0 || i >= ROOM_SLOTS[p.v]) return 'empty'; if (old === id) return 'same';
  const cost = (id ? ROOM[id].price : 0) - (old ? ROOM[old].price : 0); if (cost > p.coins) return 'poor';
  if (id && ROOM[id].rare && !take(p.bag, id)) return 'none';
  if (old && ROOM[old].rare) give(p.bag, old);
  p.coins -= cost; if (id) it[i] = id; else delete it[i];
  return 'ok';
}

// ---------- สุ่มรางวัล ----------
const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function today(p, d = dayKey()) { if (p.daily?.d !== d) p.daily = { d, shows: [], spun: [] }; return p.daily; }
export const BIG = 0.3, PITY = 4;
export const ODDS = 'รางวัลใหญ่ 30% (รถพ่วงยักษ์ 6% · อุปกรณ์พรีเมียม 14% · 3,000 เหรียญ 10%) · ชุดแต่งลำโพง 25% · ของแต่งในรถ 15% · ชิ้นส่วน 3 ชิ้น 15% · เหรียญ 300-800 15% · ไม่ได้รางวัลใหญ่ 4 ครั้งติด ครั้งที่ 5 ได้แน่นอน';
export function gacha(p, zoneId, r = Math.random) {
  const big = r() < BIG || (p.pity || 0) >= PITY; p.pity = big ? 0 : (p.pity || 0) + 1; const q = r();
  if (big) {
    if (q < 0.2) return p.owned.includes(CAR) ? { big, item: pick(ofKind('prem'), r), n: 2 } : { big, car: CAR };
    return q < 0.667 ? { big, item: pick(ofKind('prem'), r), n: 1 } : { big, coins: 3000 };
  }
  if (q < 0.357) return { item: pick(ofKind('skin'), r), n: 1 };
  if (q < 0.571) return { item: pick(ofKind('room'), r), n: 1 };
  if (q < 0.786) return { item: 'sh_' + zoneId, n: 3 };
  return { coins: 300 + Math.floor(r() * 6) * 100 };
}
// ของแถมหลังโชว์: ได้ชิ้นส่วนแน่ ๆ และลุ้นเพิ่มอีกชิ้น
export function showDrop(zoneId, r = Math.random) {
  const q = r(), out = [{ item: 'sh_' + zoneId, n: 1 }];
  if (q < 0.08) out.push({ big: true, item: pick(ofKind('prem'), r), n: 1 }); else if (q < 0.38) out.push({ item: pick(ofKind('skin'), r), n: 1 });
  return out;
}
export const BOX_WAIT = 240000;
export function boxPrize(zoneId, r = Math.random) {
  const q = r(); return q < 0.6 ? { item: 'sh_' + zoneId, n: 1 } : q < 0.85 ? { coins: 50 + Math.floor(r() * 4) * 50 } : q < 0.97 ? { item: pick(ofKind('skin'), r), n: 1 } : { big: true, item: pick(ofKind('prem'), r), n: 1 };
}
export function grant(p, z) {
  if (z.car && Object.hasOwn(VEHICLES, z.car)) { if (p.owned.includes(z.car)) p.coins += 3000; else { p.owned.push(z.car); p.builds[z.car] = newBuild(z.car); } }
  if (z.coins) p.coins += int(z.coins, 0, 1e6);
  if (z.item) give(p.bag, z.item, int(z.n ?? 1, 1, 99));
}
export const prizeText = z => (z.car ? `🚛 ${VEHICLES[z.car].name}` : z.coins ? `🪙 ${z.coins.toLocaleString()} เหรียญ` : `${ITEMS[z.item].icon} ${ITEMS[z.item].name}${z.n > 1 ? ' ×' + z.n : ''}`);

// ---------- ประกอบชิ้นส่วน ----------
export const CRAFTS = [{ car: CAR, each: 2 }, ...ofKind('prem').map(item => ({ item, any: 5 })), ...ofKind('room').map(item => ({ item, any: 4 }))];
export const shardCount = bag => ofKind('shard').reduce((n, k) => n + (bag[k] || 0), 0);
export const canCraft = (p, c) => (c.car ? !p.owned.includes(c.car) && ofKind('shard').every(k => (p.bag[k] || 0) >= c.each) : shardCount(p.bag) >= c.any);
export function craft(p, c) {
  if (!canCraft(p, c)) return false;
  if (c.car) for (const k of ofKind('shard')) take(p.bag, k, c.each);
  // ใช้ชิ้นที่มีเยอะที่สุดก่อน จะได้เหลือครบทุกแบบไว้ประกอบรถพ่วง
  else for (let i = 0; i < c.any; i++) take(p.bag, ofKind('shard').sort((a, b) => (p.bag[b] || 0) - (p.bag[a] || 0))[0]);
  grant(p, { ...c, n: 1 }); return true;
}

// ---------- แลกของ ----------
export function sanitizeOffer(o) { return { coins: int(o?.coins, 0, 1e6), items: sanitizeBag(o?.items, 99) }; }
export const canOffer = (p, o) => o.coins <= p.coins && Object.entries(o.items).every(([k, n]) => (p.bag[k] || 0) >= n);
export function applyTrade(p, mine, theirs) {
  if (!canOffer(p, mine)) return false;
  p.coins += theirs.coins - mine.coins;
  for (const [k, n] of Object.entries(mine.items)) take(p.bag, k, n);
  for (const [k, n] of Object.entries(theirs.items)) give(p.bag, k, n);
  return true;
}

// ---------- ไฟล์สำรอง ----------
export const makeBackup = all => JSON.stringify({ game: 'rodhae', ver: 1, at: new Date().toISOString(), profiles: all });
export function readBackup(text) {
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (j?.game !== 'rodhae' || !j.profiles || typeof j.profiles !== 'object') return null;
  const out = Object.entries(j.profiles).filter(([k, p]) => /^(p|fb_)\d+$/.test(k) && p && typeof p === 'object' && !Array.isArray(p));
  return out.length ? Object.fromEntries(out) : null;
}
