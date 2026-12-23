// กระเป๋า กาชาปอง แลกของ วางของ โหมดเจ้าของเกม และสำรองเซฟ
import { nameTag } from './truck.js';
import { CONFIG } from './config.js';
import { VEHICLES, ZONES, cleanText } from './rules.js';
import * as L from './loot.js';

const uid = () => Math.random().toString(36).slice(2, 10);
const sha = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');

export class Social {
  // env: { $, el, card, btn, toast, sfx, me(), net, friends, scene, world, pos(), hud(), save(), check(), rebuilt(), busy() }
  constructor(env) {
    this.env = env; this.drops = new Map(); this.asked = new Set(); this.trade = null; this.tab = 'mine'; this.sel = null; this.target = 'me';
    try { this.owner = sessionStorage.getItem('rodhae:owner') === '1'; } catch { this.owner = false; }
    const { $ } = env;
    $('bagbtn').onclick = () => { this.sel = null; this.drawBag(); $('bag').showModal(); };
    for (const b of document.querySelectorAll('[data-bag]')) b.onclick = () => { this.tab = b.dataset.bag; this.sel = null; this.drawBag(); };
    $('gachago').onclick = () => this.spin(); $('gachaclose').onclick = () => $('gacha').close();
    $('tradebox').addEventListener('cancel', e => { e.preventDefault(); this.cancel(); });
    $('tradeno').onclick = () => this.cancel(); $('tradeok').onclick = () => this.confirm();
    $('tradecoin').oninput = () => { const T = this.trade; if (!T || T.locked) return; T.mine = L.sanitizeOffer({ ...T.mine, coins: Math.min(+$('tradecoin').value || 0, env.me().coins) }); this.changed(); };
    $('askyes').onclick = () => this.answer(true); $('askno').onclick = () => this.answer(false);
    $('ownerbtn').onclick = () => { if (this.owner) { $('more').close(); this.drawOwner(); $('owner').showModal(); } else { $('ownerform').hidden = false; $('ownercode').focus(); } };
    $('ownerform').onsubmit = async e => {
      e.preventDefault(); const ok = await sha('rodhae-owner:' + $('ownercode').value.trim().toUpperCase()) === CONFIG.OWNER_HASH; $('ownercode').value = '';
      if (!ok) { env.sfx('no'); $('ownermsg').textContent = 'รหัสเจ้าของเกมไม่ถูก'; return; }
      this.owner = true; try { sessionStorage.setItem('rodhae:owner', '1'); } catch { /* ใช้ได้จนปิดแท็บ */ }
      $('ownermsg').textContent = ''; $('ownerform').hidden = true; $('more').close(); env.hello(); this.drawOwner(); $('owner').showModal();
    };
    $('giftcoin').onsubmit = e => { e.preventDefault(); const n = Math.floor(+$('coinnum').value); if (n > 0) this.gift({ coins: Math.min(n, 1e6) }); };
    $('rainbtn').onclick = () => { const [x, z] = env.pos(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, k = i % 4 === 0 ? 'prem' : i % 2 ? 'skin' : 'shard', all = L.ofKind(k); this.drop(all[Math.floor(Math.random() * all.length)], x + Math.cos(a) * 6, z + Math.sin(a) * 6, true); } env.sfx('win'); env.toast('โปรยของขวัญ 8 ชิ้นรอบตัวแล้ว'); };
    $('fwbtn').onclick = () => { env.fireworks(); env.net.send({ t: 'fw' }); $('owner').close(); };
  }
  after() { const e = this.env; e.hud(); e.save(); e.check(); }

  // ---------- กระเป๋าและประกอบ ----------
  itemCard(id, sub, on, off, fn) { return this.env.card(L.ITEMS[id].icon, L.ITEMS[id].name, sub, on, off, fn); }
  drawBag() {
    const { $, el, btn, card } = this.env, p = this.env.me(), B = $('bagbody');
    for (const b of document.querySelectorAll('[data-bag]')) b.setAttribute('aria-selected', b.dataset.bag === this.tab);
    if (this.tab === 'mine') {
      const ids = Object.keys(p.bag); if (this.sel && !p.bag[this.sel]) this.sel = null;
      B.replaceChildren(...(ids.length ? Object.entries(L.KINDS).flatMap(([k, name]) => { const list = ids.filter(i => L.ITEMS[i].kind === k); return list.length ? [el('h3', { textContent: name }), el('div', { className: 'grid' }, ...list.map(i => this.itemCard(i, ['×' + p.bag[i]], this.sel === i, false, () => { this.sel = i; this.drawBag(); })))] : []; })
        : [el('p', { className: 'note', textContent: 'กระเป๋ายังว่าง ออกไปโชว์ เปิดกล่องปริศนา หรือหมุนกาชาปองกัน!' })]));
      $('bagacts').replaceChildren(...(this.sel ? [el('span', { className: 'note', textContent: { prem: 'ใช้ในหน้าแต่งรถ แท็บ ✨ ของพิเศษ', skin: 'ใช้ในหน้าแต่งรถ แท็บ ✨ ของพิเศษ', room: 'ใช้ตอนแต่งภายในรถ', shard: 'สะสมไว้ประกอบรางวัล' }[L.ITEMS[this.sel].kind] }), btn('⬇ วางบนพื้น', false, () => { const [x, z, r] = this.env.pos(); if (this.drop(this.sel, x + Math.sin(r) * 2, z + Math.cos(r) * 2)) { this.env.toast('วางไว้แล้ว ใครเดินมาก็หยิบได้'); this.drawBag(); } })] : []));
    } else if (this.tab === 'craft') {
      B.replaceChildren(el('p', { className: 'note', textContent: `มีชิ้นส่วนรวม ${L.shardCount(p.bag)} ชิ้น ได้จากการโชว์และกล่องปริศนาในแต่ละงาน` }),
        el('div', { className: 'shards' }, ...L.ofKind('shard').map(i => el('span', { textContent: `${L.ITEMS[i].icon} ${p.bag[i] || 0}`, title: L.ITEMS[i].name }))),
        el('div', { className: 'grid' }, ...L.CRAFTS.filter(c => !c.car || !p.owned.includes(c.car)).map(c => { const ok = L.canCraft(p, c), z = { ...c, n: 1 }; return card(c.car ? '🚛' : L.ITEMS[c.item].icon, c.car ? VEHICLES[c.car].name : L.ITEMS[c.item].name, [c.car ? `ครบ 8 งาน งานละ ${c.each}` : `ชิ้นส่วน ${c.any} ชิ้น`], false, !ok, () => { if (!L.craft(p, c)) { this.env.sfx('no'); this.env.toast('ชิ้นส่วนยังไม่พอ'); return; } this.after(); this.reveal(z, 'ประกอบสำเร็จ!'); this.drawBag(); }); })));
      $('bagacts').replaceChildren();
    } else {
      const f = [...this.env.friends.entries()].filter(([, q]) => q.truck);
      B.replaceChildren(f.length ? el('div', { className: 'stack' }, ...f.map(([id, q]) => btn(`🤝 ชวน ${q.av} ${q.name} แลกของ`, false, () => { $('bag').close(); this.ask(id); }))) : el('p', { className: 'note', textContent: 'เข้าห้องเดียวกับเพื่อนก่อน แล้วชวนแลกของได้เลย' }));
      $('bagacts').replaceChildren();
    }
  }
  reveal(z, title) {
    const { $, sfx } = this.env; $('prizetitle').textContent = title; $('prizeicon').textContent = z.car ? '🚛' : z.coins ? '🪙' : L.ITEMS[z.item].icon; $('prizename').textContent = L.prizeText(z).replace(/^\S+ /, ''); $('prize').classList.toggle('bigwin', !!(z.big || z.car)); $('prize').showModal(); sfx(z.big || z.car ? 'win' : 'coin'); if (z.big || z.car) this.env.fireworks(4);
  }

  // ---------- กาชาปองและกล่องปริศนา ----------
  canSpin(z) { const d = L.today(this.env.me()); return d.spun.includes(z.id) ? 'done' : d.shows.includes(z.id) ? 'ok' : 'show'; }
  openGacha(z) { const { $ } = this.env; this.zone = z; $('gachaname').textContent = `🎰 กาชาปอง ${z.name}`; $('gachaodds').textContent = L.ODDS; $('gachago').disabled = false; $('capsule').className = ''; $('gacha').showModal(); }
  spin() {
    const { $, sfx } = this.env, p = this.env.me(), z = this.zone; if (this.canSpin(z) !== 'ok') return; $('gachago').disabled = true;
    // จ่ายรางวัลและเซฟก่อนเล่นภาพหมุน ปิดหน้ากลางคันของก็ไม่หาย
    const r = L.gacha(p, z.id), had = r.car && p.owned.includes(r.car); L.today(p).spun.push(z.id); p.spins = (p.spins || 0) + 1; L.grant(p, r); this.env.hud(); this.env.save();
    $('capsule').className = 'shake'; let n = 0; const tick = setInterval(() => { sfx('place'); if (++n > 4) { clearInterval(tick); $('gacha').close(); this.reveal(had ? { coins: 3000, big: true } : r, r.big ? '🎉 รางวัลใหญ่!' : 'ได้แล้ว!'); this.env.check(); } }, 320);
  }
  boxKey(z, i) { return `${z.id}${i}`; }
  boxReady(z, i) { return Date.now() - (this.env.me().boxes[this.boxKey(z, i)] || 0) > L.BOX_WAIT; }
  openBox(z, i) { const p = this.env.me(); if (!this.boxReady(z, i)) return; p.boxes[this.boxKey(z, i)] = Date.now(); const r = L.boxPrize(z.id); L.grant(p, r); this.after(); if (r.big) this.reveal(r, '🎉 เจอของหายาก!'); else { this.env.sfx('pop'); this.env.toast(`🎁 ได้ ${L.prizeText(r)}`); } }
  showDone(z) { const p = this.env.me(), d = L.today(p); if (!d.shows.includes(z.id)) d.shows.push(z.id); for (const r of L.showDrop(z.id)) { L.grant(p, r); this.env.toast(`${r.big ? '🎉 ของหายากดรอป' : '🎁 ของดรอป'}: ${L.prizeText(r)}`, 4500); } if (this.canSpin(z) === 'ok') this.env.toast('🎰 หมุนกาชาปองของงานนี้ฟรีได้แล้ว!', 5000); }

  // ---------- วางของบนพื้น: คนวางเป็นคนตัดสินว่าใครหยิบได้ก่อน ----------
  put(id, item, x, z, owner, free) { const s = nameTag(`${L.ITEMS[item].icon} ${L.ITEMS[item].name}`); s.scale.set(3.4, 0.64, 1); s.position.set(x, 1, z); this.env.scene.add(s); this.drops.set(id, { id, item, x, z, owner, free, s }); }
  unput(id) { const d = this.drops.get(id); if (!d) return; d.s.removeFromParent(); d.s.material.map.dispose(); d.s.material.dispose(); this.drops.delete(id); }
  drop(item, x, z, free = false) {
    const p = this.env.me(); if (!free) { if (p.ground.length >= 12) { this.env.toast('วางของบนพื้นได้ครั้งละ 12 ชิ้น'); return false; } if (!L.take(p.bag, item)) return false; p.ground.push(item); }
    const id = uid(); this.put(id, item, x, z, 'me', free); this.env.net.send({ t: 'dp', list: [[id, item, x, z]] }); this.env.save(); return true;
  }
  lift(d) { if (!d.free) { const g = this.env.me().ground, i = g.indexOf(d.item); if (i >= 0) g.splice(i, 1); } this.unput(d.id); }
  grab(d) {
    if (d.owner !== 'me') { this.asked.add(d.id); this.env.net.send({ t: 'dg', id: d.id, to: d.owner }); return; }
    this.lift(d); L.give(this.env.me().bag, d.item); this.env.net.send({ t: 'dw', id: d.id, to: null }); this.got(d.item);
  }
  got(item) { this.env.sfx('pop'); this.env.toast(`หยิบ ${L.ITEMS[item].icon} ${L.ITEMS[item].name} แล้ว`); this.env.hud(); this.env.save(); }
  nearDrop(x, z, r) { return [...this.drops.values()].find(d => Math.hypot(d.x - x, d.z - z) < r && !this.asked.has(d.id)); }
  bob(t) { let i = 0; for (const d of this.drops.values()) d.s.position.y = 1.1 + Math.sin(t * 3 + i++) * 0.15; }
  joined() { const list = [...this.drops.values()].filter(d => d.owner === 'me').map(d => [d.id, d.item, d.x, d.z]); if (list.length) this.env.net.send({ t: 'dp', list }); }
  left(id) { for (const d of [...this.drops.values()]) if (d.owner === id) this.unput(d.id); if (this.asking === id) this.hideAsk(); if (this.trade?.id === id) this.closeTrade('เพื่อนออกจากห้องแล้ว ยกเลิกการแลก'); }

  // ---------- แลกของ: คนชวนเป็นคนปิดการแลก สองฝั่งจึงได้ผลตรงกันเสมอ ----------
  ask(id) { if (this.trade) return; const f = this.env.friends.get(id); if (!f) return; this.trade = { id, key: uid(), host: true, wait: true }; this.env.net.send({ t: 'ta', to: id, k: this.trade.key }); this.env.toast(`ชวน ${f.name} แล้ว รอเพื่อนกดรับ`); clearTimeout(this.askT); const k = this.trade.key; this.askT = setTimeout(() => { if (this.trade?.key === k && this.trade.wait) { this.env.net.send({ t: 'tx', to: id, k }); this.trade = null; this.env.toast('เพื่อนยังไม่ว่างแลกของ'); } }, 20000); }
  hideAsk() { this.asking = null; this.env.$('askbar').hidden = true; }
  answer(ok) { const id = this.asking, k = this.askKey; this.hideAsk(); if (!id) return; if (!ok || this.env.busy()) { this.env.net.send({ t: 'tx', to: id, k }); return; } this.trade = { id, key: k, host: false }; this.env.net.send({ t: 'ty', to: id, k }); this.begin(); }
  begin() { const T = this.trade, { $ } = this.env; Object.assign(T, { wait: false, mine: L.sanitizeOffer(), theirs: L.sanitizeOffer(), rev: 0, trev: 0, locked: false, tlock: false }); for (const d of document.querySelectorAll('dialog[open]')) d.close(); $('tradecoin').value = ''; this.drawTrade(); $('tradebox').showModal(); }
  changed() { const T = this.trade; T.rev++; T.tlock = false; this.env.net.send({ t: 'to', to: T.id, k: T.key, o: T.mine, r: T.rev }); this.drawTrade(); }
  add(item, n) { const T = this.trade; if (T.locked) return; const have = (T.mine.items[item] || 0) + n; T.mine = L.sanitizeOffer({ coins: T.mine.coins, items: { ...T.mine.items, [item]: Math.min(have, this.env.me().bag[item] || 0) } }); this.changed(); }
  confirm() {
    const T = this.trade; if (!T || T.locked) return; if (!L.canOffer(this.env.me(), T.mine)) { this.env.toast('ของหรือเหรียญไม่พอ'); return; }
    T.locked = true; if (T.host) this.settle(); else this.env.net.send({ t: 'tk', to: T.id, k: T.key, a: T.rev, b: T.trev }); this.drawTrade();
  }
  // เฉพาะฝั่งคนชวน
  settle() { const T = this.trade; if (!T.locked || !T.tlock) return; this.env.net.send({ t: 'tc', to: T.id, k: T.key }); this.finish(); }
  finish() { const T = this.trade, p = this.env.me(); const ok = L.applyTrade(p, T.mine, T.theirs); this.closeTrade(ok ? '🤝 แลกของสำเร็จ!' : 'แลกไม่สำเร็จ'); if (ok) { p.trades = (p.trades || 0) + 1; this.env.sfx('win'); this.after(); } }
  cancel() { const T = this.trade; if (!T) { this.env.$('tradebox').close(); return; } this.env.net.send({ t: 'tx', to: T.id, k: T.key }); if (T.host || !T.locked) this.closeTrade('ยกเลิกการแลกแล้ว'); else this.env.$('trademsg').textContent = 'กำลังยกเลิก...'; }
  closeTrade(msg) { clearTimeout(this.askT); this.trade = null; this.env.$('tradebox').close(); if (msg) this.env.toast(msg); }
  drawTrade() {
    if (!this.trade) return;
    const { $, el } = this.env, T = this.trade, p = this.env.me(), f = this.env.friends.get(T.id);
    const list = (o, fn) => [...(o.coins ? [this.env.card('🪙', o.coins.toLocaleString(), [], false, false, () => {})] : []), ...Object.entries(o.items).map(([k, n]) => this.itemCard(k, ['×' + n], false, false, () => fn?.(k)))];
    $('tradewho').textContent = `🤝 แลกของกับ ${f?.name ?? 'เพื่อน'}`; $('trademine').replaceChildren(...list(T.mine, k => this.add(k, -1))); $('tradetheirs').replaceChildren(...list(T.theirs));
    $('tradebag').replaceChildren(...Object.keys(p.bag).filter(k => p.bag[k] > (T.mine.items[k] || 0)).map(k => this.itemCard(k, ['×' + (p.bag[k] - (T.mine.items[k] || 0))], false, T.locked, () => this.add(k, 1))));
    if (!Object.keys(p.bag).length) $('tradebag').append(el('p', { className: 'note', textContent: 'ไม่มีของในกระเป๋า ใช้เหรียญแลกได้' }));
    $('tradecoin').disabled = T.locked; $('tradeok').disabled = T.locked; $('tradeok').textContent = T.locked ? 'รอเพื่อนตกลง...' : '✅ ตกลงแลก';
    $('trademsg').textContent = T.tlock ? 'เพื่อนตกลงแล้ว รอเรากดตกลง' : 'แตะของในกระเป๋าเพื่อเพิ่ม แตะของที่เสนอเพื่อเอาออก';
  }

  // ---------- โหมดเจ้าของเกม ----------
  drawOwner() {
    const { $, btn, card } = this.env, who = [['me', `${this.env.me().avatar} ฉัน`], ['all', '👥 ทุกคนในห้อง'], ...[...this.env.friends.entries()].filter(([, f]) => f.truck).map(([id, f]) => [id, `${f.av} ${f.name}`])];
    if (!who.some(w => w[0] === this.target)) this.target = 'me';
    $('ownwho').replaceChildren(...who.map(([id, n]) => btn(n, this.target === id, () => { this.target = id; this.drawOwner(); })));
    $('owncoins').replaceChildren(...[500, 2000, 10000].map(n => btn(`🪙 ${n.toLocaleString()}`, false, () => this.gift({ coins: n }))));
    $('ownitems').replaceChildren(...Object.keys(VEHICLES).filter(k => k !== 'tuk').map(k => card({ pickup: '🛻', six: '🚚' }[k] ?? '🚛', VEHICLES[k].name, [], false, false, () => this.gift({ car: k }))), ...Object.keys(L.ITEMS).map(k => this.itemCard(k, [], false, false, () => this.gift({ item: k, n: 1 }))));
  }
  gift(g) {
    const to = this.target; if (!this.owner) return; if (to === 'me' || to === 'all') this.receive(g, 'เสกแล้ว');
    if (to !== 'me') { this.env.net.send({ t: 'gf', to, ...g }); this.env.toast(`ส่ง ${L.prizeText(g)} แล้ว`); }
  }
  receive(m, from) {
    const g = Object.hasOwn(VEHICLES, m.car ?? '') ? { car: m.car } : Object.hasOwn(L.ITEMS, m.item ?? '') ? { item: m.item, n: Math.min(99, Math.max(1, Math.floor(m.n) || 1)) } : m.coins > 0 && m.coins <= 1e6 ? { coins: Math.floor(m.coins) } : null;
    if (!g) return; L.grant(this.env.me(), g); this.after(); this.env.sfx('win'); this.env.toast(`👑 ${from}: ${L.prizeText(g)}`, 4500);
  }

  // ข้อความจากเพื่อน คืน true ถ้าเป็นเรื่องของที่นี่
  message(id, m) {
    const { net, friends, $ } = this.env, f = friends.get(id), mine = m.to === net.peer?.id, T = this.trade, ours = mine && T?.id === id && T.key === m.k;
    if (m.t === 'dp') { for (const q of Array.isArray(m.list) ? m.list.slice(0, 40) : []) if (Array.isArray(q) && typeof q[0] === 'string' && Object.hasOwn(L.ITEMS, q[1]) && Number.isFinite(q[2]) && Number.isFinite(q[3]) && !this.drops.has(q[0]) && this.drops.size < 150) this.put(q[0], q[1], q[2], q[3], id); }
    else if (m.t === 'dg') { const d = this.drops.get(m.id); if (mine && d?.owner === 'me') { this.lift(d); net.send({ t: 'dw', id: d.id, to: id }); this.env.save(); this.env.toast(`${f.name} หยิบ ${L.ITEMS[d.item].name} ไปแล้ว`); } }
    else if (m.t === 'dw') { const d = this.drops.get(m.id); if (d?.owner === id) { this.unput(d.id); if (mine && this.asked.has(d.id)) { L.give(this.env.me().bag, d.item); this.got(d.item); } this.asked.delete(d.id); } }
    else if (m.t === 'ta') { if (mine) { if (T || this.asking || this.env.busy()) net.send({ t: 'tx', to: id, k: m.k }); else { this.asking = id; this.askKey = m.k; $('asktext').textContent = `🤝 ${f.av} ${f.name} ชวนแลกของ`; $('askbar').hidden = false; this.env.sfx('coin'); } } }
    else if (m.t === 'ty') { if (ours && T.wait) { if (this.env.busy()) { this.trade = null; net.send({ t: 'tx', to: id, k: m.k }); } else this.begin(); } }
    else if (m.t === 'to') { if (ours && !T.wait) { T.theirs = L.sanitizeOffer(m.o); T.trev = m.r; T.tlock = false; if (T.locked && T.host) { T.locked = false; this.env.toast('เพื่อนเปลี่ยนของ ดูใหม่ก่อนตกลง'); } if (T.locked && !T.host) { T.locked = false; this.env.toast('เพื่อนเปลี่ยนของ ดูใหม่ก่อนตกลง'); } this.drawTrade(); } }
    else if (m.t === 'tk') { if (ours && T.host && !T.wait && m.a === T.trev && m.b === T.rev) { T.tlock = true; this.drawTrade(); this.settle(); } }
    else if (m.t === 'tc') { if (ours && !T.host) this.finish(); }
    else if (m.t === 'tx') { if (mine) { if (this.asking === id && this.askKey === m.k) this.hideAsk(); if (ours) { if (T.host && !T.wait) net.send({ t: 'tx', to: id, k: m.k }); this.closeTrade(T.wait ? 'เพื่อนยังไม่ว่างแลกของ' : 'การแลกถูกยกเลิก'); } } }
    else if (m.t === 'gf') { if ((mine || m.to === 'all') && f.owner) this.receive(m, `${f.name} เสกให้`); }
    else if (m.t === 'fw') { if (f.owner) this.env.fireworks(); }
    else return false;
    return true;
  }
}

// ---------- สำรองและย้ายเซฟ ----------
export function download(all) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([L.makeBackup(all)], { type: 'application/json' })), download: `rodhae-save-${L.dayKey()}.json` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const describe = p => `${cleanText(p.name, 14)} · 🪙 ${Number(p.coins || 0).toLocaleString()} · รถ ${Array.isArray(p.owned) ? p.owned.length : 1} คัน`;
export const zoneById = id => ZONES.find(z => z.id === id);
