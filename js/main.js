import * as THREE from 'three';
import { CONFIG } from './config.js';
import * as X from './rules.js';
import { Truck, updateGlow } from './truck.js';
import { World, EDGE } from './world.js';
import * as L from './loot.js';
import { Social, download, describe } from './social.js';
import { Cabin, Kid } from './cabin.js';
import { Music, SONGS } from './audio.js';
import { Net } from './net.js';
import { Layout } from './layout.js';
import { PaintGame, WEAPONS, LEVELS } from './paint.js';
import { HuntGame, BOT_LEVELS } from './hunt.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const toast = (msg, ms = 2800) => { const d = el('div', { textContent: msg }); $('toasts').append(d); setTimeout(() => d.remove(), ms); };
const cleanCode = X.cleanCode, okCode = c => c.length >= 6;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const coarse = matchMedia('(pointer: coarse)').matches;
const AVATARS = ['😎', '🦁', '🐯', '🐵', '🐲', '🦖', '🐼', '🚀', '⚽', '👑'];

// ---------- เซฟเกม ----------
const KEY = 'rodhae:profiles';
const loadAll = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const num = (n, d = 0) => (Number.isFinite(n) && n >= 0 ? n : d);
function fixProfile(p, id) {
  const owned = ['tuk', ...(Array.isArray(p.owned) ? p.owned : [])].filter((v, i, a) => Object.hasOwn(X.VEHICLES, v) && a.indexOf(v) === i);
  const builds = {};
  for (const v of owned) builds[v] = X.sanitizeBuild(p.builds?.[v] ? { ...p.builds[v], v } : X.newBuild(v));
  return {
    id, name: X.cleanText(p.name, 14) || 'นักแห่', avatar: AVATARS.includes(p.avatar) ? p.avatar : '😎', coins: Math.round(num(p.coins, CONFIG.START_COINS)),
    sec: num(p.sec), shows: num(p.shows), zones: Array.isArray(p.zones) ? p.zones : [], done: Array.isArray(p.done) ? p.done : [], best: num(p.best), paintWins: num(p.paintWins), huntWins: num(p.huntWins),
    mix: X.sanitizeMix(p.mix), owned, builds, v: owned.includes(p.v) ? p.v : 'tuk',
    // ของที่วางค้างไว้บนพื้นตอนปิดเกม กลับเข้ากระเป๋า
    bag: (() => { const b = L.sanitizeBag(p.bag); for (const i of Array.isArray(p.ground) ? p.ground.slice(0, 50) : []) if (typeof i === 'string') L.give(b, i); return b; })(), ground: [],
    daily: p.daily && typeof p.daily.d === 'string' && Array.isArray(p.daily.shows) && Array.isArray(p.daily.spun) ? p.daily : null,
    boxes: p.boxes && typeof p.boxes === 'object' ? p.boxes : {}, pity: num(p.pity), spins: num(p.spins), trades: num(p.trades),
  };
}
function save() {
  if (!me) return;
  const all = loadAll(); all[me.id] = me;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { toast('เซฟเกมไม่ได้ ที่เก็บข้อมูลของเบราว์เซอร์เต็มหรือถูกปิดไว้'); }
}

// ---------- ฉาก 3D ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !coarse });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
renderer.shadowMap.enabled = !coarse; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
let shifted = 0;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, 0.3, 700);
const world = new World(scene), music = new Music(), cabin = new Cabin(renderer), fest = X.season();
const resize = () => { shifted = -1; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

let snap = true, me = null, truck = null, speed = 0, editing = false, show = null, lastBuildSent = 0, dj = 'me';
const friends = new Map(), keys = {}, cooldown = {};
const orbit = { yaw: 0.6, pitch: 0.3, zoom: 1 };
const demo = new Truck(X.sanitizeBuild({
  v: 'ten', body: 0, trim: 2, neon: 4, pat: 'fire', sign: 'รถแห่ซิ่ง',
  slots: Object.fromEntries(X.slotKeys('ten').map((k, i) => [k, k[0] === 't' ? ['beam', i % 8] : [k.endsWith('_0') ? 'sub18' : k.endsWith('_3') ? 'par' : i % 3 ? 'spk15' : 'spk12', (i * 3) % 8]])),
}));
demo.group.position.set(0, 0, 0); scene.add(demo.group);

const build = () => me.builds[me.v];
const friendNear = () => [...friends.values()].filter(f => f.truck);

// ---------- เข้าเกม ----------
let avatar = AVATARS[0];
function loginScreen() {
  const all = Object.values(loadAll());
  $('avatars').replaceChildren();
  $('profiles').replaceChildren(...all.map(p => fixProfile(p, p.id)).map(p => {
    const b = el('button', { type: 'button' }, el('span', { textContent: `${p.avatar} ${p.name}` }), el('span', { textContent: `🪙 ${p.coins.toLocaleString()}` }));
    b.onclick = () => start(p); return b;
  }));
  AVATARS.forEach(a => {
    const b = el('button', { type: 'button', textContent: a }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', a === avatar);
    b.onclick = () => { avatar = a; for (const o of $('avatars').children) o.setAttribute('aria-checked', o === b); };
    $('avatars').append(b);
  });
}
$('newform').onsubmit = e => {
  e.preventDefault();
  const name = X.cleanText($('nick').value, 14);
  if (!name) { $('loginmsg').textContent = 'ตั้งชื่อเล่นก่อนนะ'; $('nick').focus(); return; }
  start(fixProfile({ name, avatar }, 'p' + Date.now()));
};
if (CONFIG.FACEBOOK_APP_ID) {
  window.fbAsyncInit = () => { FB.init({ appId: CONFIG.FACEBOOK_APP_ID, version: 'v23.0', cookie: false, xfbml: false }); $('fbbtn').hidden = false; };
  document.head.append(el('script', { src: 'https://connect.facebook.net/th_TH/sdk.js', async: true, crossOrigin: 'anonymous' }));
  $('fbbtn').onclick = () => FB.login(r => {
    if (!r.authResponse) { $('loginmsg').textContent = 'ยังไม่ได้เข้าด้วย Facebook ใช้ชื่อเล่นแทนก็ได้'; return; }
    FB.api('/me', { fields: 'id,first_name' }, u => {
      if (!u || u.error) { $('loginmsg').textContent = 'Facebook ไม่ส่งข้อมูลกลับมา ลองใหม่อีกครั้ง'; return; }
      const id = 'fb_' + u.id; start(fixProfile(loadAll()[id] ?? { name: u.first_name, avatar }, id));
    });
  }, { scope: 'public_profile' });
}

function start(p) {
  me = p; demo.dispose(); music.init(); setMix(me.mix);
  truck = new Truck(build()); truck.group.position.set(Math.random() * 16 - 8, 0, Math.random() * 14 - 7); truck.group.rotation.y = -0.6; scene.add(truck.group);
  $('login').hidden = true; $('game').hidden = false; $('who').textContent = `${me.avatar} ${me.name}`;
  kid = new Kid(shirt()); hud(); save();
  if (fest) toast(fest === 'newyear' ? '🎆 เทศกาลปีใหม่! ไปโชว์ที่งานเคานต์ดาวน์ได้เหรียญเพิ่ม 50%' : '💦 เทศกาลสงกรานต์! ไปโชว์ที่ถนนสงกรานต์ได้เหรียญเพิ่ม 50%', 7000);
  if (!me.shows) toast('กด 🔧 แต่งรถ แล้วขับไปที่วงสีเหลืองเพื่อเปิดโชว์', 6000);
  const code = cleanCode(new URLSearchParams(location.search).get('room'));
  if (okCode(code)) { $('code').value = code; $('room').showModal(); }
}

function hud() {
  const s = X.stats(build());
  $('coins').textContent = me.coins.toLocaleString(); $('power').textContent = s.power; $('showpt').textContent = s.show; $('time').textContent = X.fmtTime(me.sec);
  music.bassBoost = Math.min(9, Object.values(build().slots).filter(q => q[0] === 'sub18' || q[0] === 'goldsub').length * 1.5);
}
function earn(n, why) { me.coins += n; toast(`+${n.toLocaleString()} 🪙 ${why}`); music.sfx('coin'); hud(); save(); }
function checkMissions() {
  const s = { build: build(), shows: me.shows, friends: friendNear().length, zones: me.zones, owned: me.owned, paintWins: me.paintWins, huntWins: me.huntWins, spins: me.spins, trades: me.trades };
  for (const m of X.MISSIONS) if (!me.done.includes(m.id) && m.ok(s)) { me.done.push(m.id); earn(m.reward, `ภารกิจสำเร็จ: ${m.name}`); }
}

// ---------- แต่งรถ ----------
let tab = 'spk', tool = 'spk12', color = 0, wholeRow = false, paintPart = 'body';
function setEditing(on) {
  if (on) setFoot(false);
  editing = on; truck.setEditing(on); $('editor').hidden = !on; $('editbtn').hidden = $('footbtn').hidden = on; $('drive').hidden = on; $('hint').hidden = on; speed = 0;
  if (on) { orbit.yaw = Math.PI / 2 + 0.25; orbit.pitch = 0.2; orbit.zoom = 1; drawEditor(); }
}
$('editbtn').onclick = () => setEditing(true);
$('editdone').onclick = () => setEditing(false);
document.querySelectorAll('[data-tab]').forEach(b => (b.onclick = () => {
  tab = b.dataset.tab;
  const first = Object.keys(X.PARTS).find(k => X.PARTS[k].tab === tab); if (first) tool = first;
  drawEditor();
}));
const pressBtn = (text, on, fn, cls = '') => { const b = el('button', { type: 'button', textContent: text, className: cls + (on ? ' on' : '') }); b.setAttribute('aria-pressed', !!on); b.onclick = fn; return b; };
const swatches = (cur, fn) => X.COLORS.map((c, i) => { const b = el('button', { type: 'button', className: 'sw' }); b.style.background = c; b.setAttribute('aria-label', 'สีที่ ' + (i + 1)); b.setAttribute('aria-pressed', i === cur); b.onclick = () => fn(i); return b; });
const card = (icon, name, sub, on, poor, fn) => { const b = el('button', { type: 'button', className: 'item' + (poor ? ' poor' : '') }, el('i', { textContent: icon }), el('b', { textContent: name }), ...sub.map(t => el('span', { textContent: t }))); b.setAttribute('aria-pressed', !!on); b.onclick = fn; return b; };

function drawEditor() {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  const b = build(), T = $('tools'), I = $('items'), left = I.scrollLeft;
  if (tab === 'paint') {
    T.replaceChildren(...[['body', 'ตัวรถ'], ['trim', 'ลายและคิ้ว'], ['neon', 'ไฟนีออน']].map(([k, n]) => pressBtn(n, paintPart === k, () => { paintPart = k; drawEditor(); })), ...swatches(b[paintPart], i => { b[paintPart] = i; rebuilt(); }));
    const inp = el('input', { value: b.sign, maxLength: 18, placeholder: 'ชื่อบนป้ายหน้ารถ' }); inp.setAttribute('aria-label', 'ชื่อบนป้ายหน้ารถ');
    inp.onchange = () => { b.sign = X.cleanText(inp.value, 18); rebuilt(); };
    T.append(inp);
    I.replaceChildren(...Object.entries(X.PATTERNS).map(([k, n]) => card({ plain: '⬛', bolt: '⚡', wave: '🌊', fire: '🔥', star: '⭐', thai: '🔶' }[k], n, [], b.pat === k, false, () => { b.pat = k; rebuilt(); })));
  } else if (tab === 'prem') {
    const own = [...L.ofKind('prem'), ...L.ofKind('skin')], isSkin = Object.hasOwn(X.SKINS, tool ?? '');
    T.replaceChildren(pressBtn('🧽 ถอดออก', tool === null, () => { tool = null; drawEditor(); }), ...(isSkin ? [] : swatches(color, i => { color = i; drawEditor(); })), el('span', { className: 'note', textContent: isSkin ? 'แตะลำโพงที่ติดไว้แล้วเพื่อครอบกรอบ' : 'ของพิเศษได้จากกาชาปอง ดรอป แลก หรือประกอบ' }));
    I.replaceChildren(...own.map(k => card(L.ITEMS[k].icon, L.ITEMS[k].name, ['มี ' + (me.bag[k] || 0), X.PARTS[k] ? (X.PARTS[k].power ? `เสียง +${X.PARTS[k].power}` : `ความสวย +${X.PARTS[k].show}`) : `ความสวย +${X.SKIN_SHOW}`], tool === k, !me.bag[k], () => { tool = k; drawEditor(); })));
  } else if (tab === 'cars') {
    T.replaceChildren(el('span', { textContent: 'รถใหญ่ขึ้น ติดลำโพงได้มากขึ้น แต่ละคันเก็บการแต่งแยกกัน' }));
    I.replaceChildren(...Object.entries(X.VEHICLES).map(([k, v]) => {
      const own = me.owned.includes(k);
      return card({ tuk: '🛺', pickup: '🛻', six: '🚚', ten: '🚛', trailer: '🚛' }[k], v.name, [`${X.slotKeys(k).length} ช่อง`, own ? (me.v === k ? 'ใช้อยู่' : 'กดเพื่อใช้') : v.prize ? '🎁 รางวัลใหญ่' : `🪙 ${v.price.toLocaleString()}`], me.v === k, !own && (v.prize || me.coins < v.price), () => pickCar(k));
    }));
  } else {
    T.replaceChildren(pressBtn('🧽 ถอดออก', tool === null, () => { tool = null; drawEditor(); }), pressBtn('↔ ทั้งแถว', wholeRow, () => { wholeRow = !wholeRow; drawEditor(); }), ...swatches(color, i => { color = i; drawEditor(); }), el('span', { className: 'note', textContent: 'แตะช่องบนรถเพื่อติด · ถอดแล้วได้เงินคืนเต็ม' }));
    I.replaceChildren(...Object.entries(X.PARTS).filter(([, p]) => p.tab === tab).map(([k, p]) => card(p.icon, p.name, [`🪙 ${p.price}`, p.power ? `เสียง +${p.power}` : `ความสวย +${p.show}`], tool === k, me.coins < p.price, () => { tool = k; drawEditor(); })));
  }
  I.scrollLeft = left;
}
function pickCar(k) {
  if (!me.owned.includes(k)) {
    const v = X.VEHICLES[k];
    if (v.prize) { music.sfx('no'); toast('คันนี้ได้จากกาชาปอง หรือประกอบชิ้นส่วนครบ 8 งานในกระเป๋า 🎒', 5000); return; }
    if (me.coins < v.price) { music.sfx('no'); toast(`ขาดอีก ${(v.price - me.coins).toLocaleString()} 🪙 ออกไปโชว์เก็บเงินก่อน`); return; }
    if (!confirm(`ซื้อ${v.name} ราคา ${v.price.toLocaleString()} เหรียญในเกมไหม`)) return;
    me.coins -= v.price; me.owned.push(k); me.builds[k] = X.newBuild(k); music.sfx('coin'); toast(`ได้${v.name}คันใหม่แล้ว!`);
  }
  me.v = k; rebuilt();
}
function rebuilt() {
  truck.setBuild(build()); truck.setEditing(editing); hud(); save(); drawEditor(); checkMissions();
  net.send({ t: 'hi', ...hello() });
}
function clickSlot(key) {
  const list = wholeRow ? X.rowKeys(me.v, key) : [key];
  let n = 0, broke = false;
  for (const k of list) {
    const r = L.setSlot(me, k, tool, color);
    if (r === 'ok') n++; else if (r === 'poor') { broke = true; break; } else if (r === 'none') { if (!n) { music.sfx('no'); toast('ไม่มีของชิ้นนี้ในกระเป๋าแล้ว'); } break; } else if (r === 'empty' && list.length === 1) toast('ติดลำโพงหรือไฟที่ช่องนี้ก่อน แล้วค่อยครอบกรอบ');
  }
  if (broke) { music.sfx('no'); toast('เงินไม่พอแล้ว ออกไปโชว์เก็บเงินกัน'); } else if (n) music.sfx(tool ? 'place' : 'sell');
  if (n) rebuilt();
}

// ---------- เมาส์ / นิ้ว / คีย์บอร์ด ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), touches = new Map(), view = $('view');
let moved = 0, pinch = 0;
const slotAt = e => { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(truck.slots, false)[0]; return h?.object.userData.key; };
view.onpointerdown = e => { view.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 1) moved = 0; pinch = 0; document.activeElement?.blur(); };
view.onpointermove = e => {
  const p = touches.get(e.pointerId);
  if (!p) { if (editing && tab !== 'paint' && tab !== 'cars') truck.hover(slotAt(e)); return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (touches.size === 2) {
    const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) orbit.zoom = THREE.MathUtils.clamp(orbit.zoom * pinch / d, 0.5, 2.2); pinch = d;
  } else { orbit.yaw -= dx * 0.006; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.005, 0.03, 1.3); }
};
view.onpointerup = view.onpointercancel = e => {
  if (e.type === 'pointerup' && editing && moved < 8 && touches.size === 1 && tab !== 'paint' && tab !== 'cars') { const k = slotAt(e); if (k) clickSlot(k); }
  touches.delete(e.pointerId); pinch = 0;
};
view.addEventListener('wheel', e => { e.preventDefault(); orbit.zoom = THREE.MathUtils.clamp(orbit.zoom * (1 + e.deltaY * 0.001), 0.5, 2.2); }, { passive: false });
view.oncontextmenu = e => e.preventDefault();

const CODE = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
const inGame = () => paint.active || hunt.active;
const typing = () => layout.on || inGame() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || document.querySelector('dialog[open]');
addEventListener('keydown', e => {
  if (!me || typing()) return;
  if (show) { const l = { KeyJ: 0, KeyK: 1, KeyL: 2, Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (l !== undefined && !e.repeat) hitLane(l); return; }
  if (CODE[e.code]) { keys[CODE[e.code]] = true; e.preventDefault(); }
  if (e.code === 'KeyH' && !e.repeat) horn();
  if (e.code === 'KeyB' && !e.repeat) slam();
  if (e.code === 'KeyM' && !e.repeat) openMini();
  if (e.code === 'KeyF' && !e.repeat && !cabin.active && !editing) setFoot(!foot);
  if (e.code === 'KeyE' && !e.repeat) $('acts').querySelector('button:not([hidden]):not(:disabled)')?.click();
});
addEventListener('keyup', e => { if (CODE[e.code]) keys[CODE[e.code]] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.querySelectorAll('[data-k]').forEach(b => {
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); keys[b.dataset.k] = true; };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => (keys[b.dataset.k] = false);
});
const horn = () => { music.sfx('horn'); net.send({ t: 'horn' }); };
$('hornbtn').onclick = horn;
$('nightbtn').onclick = () => { world.setNight(!world.night); $('nightbtn').textContent = world.night ? '☀️' : '🌙'; };

// เต็มจอ (iPhone ไม่รองรับ ปุ่มจึงซ่อนไว้)
const fsEl = () => document.fullscreenElement ?? document.webkitFullscreenElement;
$('fullbtn').hidden = !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled);
$('fullbtn').onclick = async () => {
  const d = document, r = d.documentElement;
  try {
    if (fsEl()) { await (d.exitFullscreen ?? d.webkitExitFullscreen).call(d); return; }
    await (r.requestFullscreen ?? r.webkitRequestFullscreen).call(r);
  } catch { toast('เครื่องนี้เปิดเต็มจอไม่ได้'); return; }
  if (coarse) try { await screen.orientation.lock('landscape'); } catch { /* บางเครื่องล็อกแนวจอไม่ได้ ไม่เป็นไร */ }
};
const layout = new Layout({ ui: $, coarse, before() { $('more').close(); leaveCabin(); setFoot(false); if (editing) setEditing(false); showMixer(false); speed = 0; for (const k in keys) keys[k] = false; } });
$('rotateskip').onclick = () => $('rotate').classList.add('skip');

// ---------- โชว์ตามจังหวะ ----------
const LANE = ['#ff2e63', '#ffd400', '#00d5e8'], LEAD = 1700, SHOW_SEC = 30, lanes = $('lanes'), L2 = lanes.getContext('2d'), HIT_Y = 400;
const zoneHere = () => X.ZONES.find(z => Math.hypot(truck.group.position.x - z.x, truck.group.position.z - z.z) < X.ZONE_R + 1);
function startShow(z) {
  if (show || editing) return;
  if (X.stats(build()).power < z.need) { music.sfx('no'); toast(`${z.name}ต้องการพลังเสียง ${z.need} ไปติดลำโพงเพิ่มก่อน`); return; }
  if (!music.playing) setMusic({ kind: 'syn', i: 0 });
  const now = performance.now(), ms = 60000 / music.bpm, first = Math.ceil(music.beat(now + 2600)), notes = [];
  for (let b = first; ; b++) {
    const t = music.t0 + b * ms; if (t > now + SHOW_SEC * 1000) break;
    if (b % 4 === 0 || Math.random() < 0.6) notes.push({ t, lane: Math.floor(Math.random() * 3) });
  }
  show = { z, notes, end: now + (SHOW_SEC + 1) * 1000, score: 0, combo: 0, hits: 0, flash: [0, 0, 0], text: '' };
  speed = 0; for (const k in keys) keys[k] = false;
  $('show').hidden = false; $('showname').textContent = `${z.icon} ${z.name}`; $('editbtn').hidden = true; $('drive').hidden = true; $('hint').hidden = true; $('footbtn').hidden = true;
  net.send({ t: 'show', z: z.id });
}
function hitLane(l) {
  if (!show) return;
  const now = performance.now(), n = show.notes.filter(q => !q.done && q.lane === l && Math.abs(q.t - now) < 210).sort((a, b) => Math.abs(a.t - now) - Math.abs(b.t - now))[0];
  show.flash[l] = 1;
  if (!n) return;
  n.done = true; const good = Math.abs(n.t - now) < 95;
  show.combo++; show.hits++; show.score += (good ? 3 : 2) + (show.combo >= 10 ? 1 : 0); show.text = good ? 'เป๊ะเวอร์!' : 'ม่วน!'; music.sfx('good');
}
lanes.onpointerdown = e => { const r = lanes.getBoundingClientRect(); hitLane(THREE.MathUtils.clamp(Math.floor((e.clientX - r.left) / r.width * 3), 0, 2)); };
function tickShow(dt) {
  const now = performance.now(), c = L2;
  c.fillStyle = '#0d1022'; c.fillRect(0, 0, 360, 460);
  for (let i = 0; i < 3; i++) {
    show.flash[i] = Math.max(0, show.flash[i] - dt * 5);
    c.globalAlpha = 0.1 + show.flash[i] * 0.4; c.fillStyle = LANE[i]; c.fillRect(i * 120 + 3, 0, 114, 460); c.globalAlpha = 1;
    c.strokeStyle = LANE[i]; c.lineWidth = 5; c.beginPath(); c.arc(i * 120 + 60, HIT_Y, 40, 0, 7); c.stroke();
    c.fillStyle = '#fff'; c.font = '600 26px Mitr, sans-serif'; c.textAlign = 'center'; c.fillText('JKL'[i], i * 120 + 60, HIT_Y + 9);
  }
  for (const n of show.notes) {
    if (n.done) continue;
    if (now - n.t > 210) { n.done = true; show.combo = 0; show.text = ''; continue; }
    if (n.t - now > LEAD) continue;
    const y = HIT_Y * (1 - (n.t - now) / LEAD), x = n.lane * 120 + 60;
    c.fillStyle = LANE[n.lane]; c.beginPath(); c.arc(x, y, 32, 0, 7); c.fill();
    c.fillStyle = '#14161c'; c.beginPath(); c.arc(x, y, 17, 0, 7); c.fill();
  }
  if (show.text) { c.fillStyle = '#fff'; c.font = '700 34px Mitr, sans-serif'; c.fillText(show.text + (show.combo > 2 ? ` x${show.combo}` : ''), 180, 110); }
  $('showscore').textContent = show.score; $('showleft').textContent = `${Math.max(0, Math.ceil((show.end - now) / 1000))} วิ`;
  if (now > show.end) endShow();
}
function endShow() {
  const { z, score, hits, notes } = show; show = null;
  const near = friendNear().filter(f => Math.hypot(f.truck.group.position.x - z.x, f.truck.group.position.z - z.z) < 16).length;
  $('show').hidden = true; $('editbtn').hidden = $('footbtn').hidden = false; $('drive').hidden = false; $('hint').hidden = false;
  cooldown[z.id] = performance.now() + 45000; me.shows++; if (!me.zones.includes(z.id)) me.zones.push(z.id);
  me.best = Math.max(me.best, score);
  earn(X.reward(z, score, X.stats(build()).show, near, fest), `กดโดน ${hits}/${notes.length}${near ? ' · โบนัสมากับเพื่อน' : ''}`);
  social.showDone(z); save(); checkMissions();
}
$('showbtn').onclick = () => { const z = zoneHere(); if (z) startShow(z); };

// ---------- มินิเกมสาดสีสงกรานต์ ----------
const paint = new PaintGame({ renderer, ui: $, send: m => net.send(m), myId: () => net.peer?.id ?? 'solo', sfx: k => music.sfx(k), done: paintDone });
const hunt = new HuntGame({ renderer, ui: $, send: m => net.send(m), myId: () => net.peer?.id ?? 'solo', sfx: (k, v) => music.sfx(k, v), done: huntDone });
let weapon = 'gun', level = 'easy', vs = false, game = 'paint', role = 'any', openMatch = null;
const GAMES = { paint: ['🎨', 'สาดสีสงกรานต์', 'ทาสีพื้นให้เยอะกว่าอีกทีม'], hunt: ['🎭', 'แปลงร่างซ่อนแอบ', 'ปลอมตัวเป็นของในงานวัด'] };
const ROLES = { hide: ['🙈', 'อยากซ่อน', 'แปลงร่างแล้วอยู่ให้รอด'], seek: ['🔎', 'อยากหา', 'จับให้ครบก่อนหมดเวลา'], any: ['🎲', 'อะไรก็ได้', 'ให้เกมสุ่มให้'] };
// การแข่งที่เพื่อนเปิดไว้และเป็นเกมเดียวกับที่เลือก
const matchFriend = () => (openMatch?.g === game ? friends.get(openMatch.id) : null);
function drawMini() {
  $('weapons').replaceChildren(...Object.entries(WEAPONS).map(([k, w]) => card(w.icon, w.name, [w.tip], weapon === k, false, () => { weapon = k; drawMini(); })));
  $('levels').replaceChildren(...Object.entries(LEVELS).map(([k, l]) => pressBtn(l.name, level === k, () => { level = k; drawMini(); })));
  $('gamepick').replaceChildren(...Object.entries(GAMES).map(([k, [i, n, s]]) => card(i, n, [s], game === k, false, () => { game = k; drawMini(); })));
  $('roles').replaceChildren(...Object.entries(ROLES).map(([k, [i, n, s]]) => card(i, n, [s], role === k, false, () => { role = k; drawMini(); })));
  $('teams').replaceChildren(pressBtn('🤝 ทีมเดียวกัน สู้บอท', !vs, () => { vs = false; drawMini(); }), pressBtn('⚔️ แบ่งทีมแข่งกันเอง', vs, () => { vs = true; drawMini(); }));
  $('paintopts').hidden = game !== 'paint'; $('huntopts').hidden = game !== 'hunt';
  const f = matchFriend(); $('paintgo').textContent = f ? `เข้าไปเล่นกับ ${f.name}` : game === 'paint' ? 'เริ่มสาดสี!' : 'เริ่มซ่อนแอบ!';
  $('teamrow').hidden = !!f || !net.online || game !== 'paint'; $('levelrow').hidden = !!f || (game === 'paint' && vs && net.online);
  $('levellbl').textContent = game === 'paint' ? 'ความเก่งของอีกทีม (ยิ่งเก่งยิ่งได้เหรียญเยอะ)' : 'ความเก่งของบอท';
}
function openMini() { if (!me || show || inGame()) return; leaveCabin(); if (editing) setEditing(false); drawMini(); $('mini').showModal(); }
$('minibtn').onclick = openMini;
$('joinpaint').onclick = () => { if (openMatch) game = openMatch.g; openMini(); };
const setMatch = (id, g = 'paint') => { const f = friends.get(id); openMatch = f ? { id, g } : null; $('joinpaint').hidden = !f || inGame(); if (f) $('joinpaint').textContent = `${GAMES[g][0]} ${f.name} ชวนเล่น${GAMES[g][1]}! กดเข้าร่วม`; if ($('mini').open) drawMini(); };
const endMatch = (id, g) => { if (openMatch?.id === id && openMatch.g === g) setMatch(null); };
$('paintgo').onclick = () => {
  $('mini').close(); speed = 0; for (const k in keys) keys[k] = false; showMixer(false);
  if (!music.playing) setMusic({ kind: 'syn', i: 2 });
  const who = { weapon, level, role, vs: vs && net.online, name: `${me.avatar} ${me.name}` }, G = game === 'paint' ? paint : hunt;
  if (matchFriend()) { G.join(openMatch.id, who); setTimeout(() => { if (!G.active && G.wait) { G.wait = null; toast('สนามนี้เต็มหรือจบไปแล้ว'); setMatch(null); } }, 4000); }
  else G.start(who);
  $('joinpaint').hidden = true;
};
function paintDone(r) {
  const q = X.paintReward(r); if (q.win) me.paintWins++;
  $('resulttitle').textContent = r.frac < 0.9 ? '👋 สนามปิดก่อนหมดเวลา' : q.win ? '🏆 ทีมเราชนะ!' : Math.abs(r.mine - r.other) < 0.05 ? '🤝 เสมอกัน!' : '💦 เกือบชนะแล้ว!';
  $('resA').style.cssText = `width:${r.mine}%;background:${r.colors[0]}`; $('resB').style.cssText = `width:${r.other}%;background:${r.colors[1]}`;
  $('restext').textContent = `ทีมเรา ${r.mine.toFixed(1)}% · อีกทีม ${r.other.toFixed(1)}% · สาดโดน ${r.splats} ครั้ง`; $('rescoin').textContent = `+${q.coins.toLocaleString()} 🪙`;
  $('paintresult').hidden = false; music.sfx(q.win ? 'win' : 'coin'); me.coins += q.coins; hud(); save(); checkMissions();
}
const reMatch = () => setMatch(openMatch?.id, openMatch?.g);
const leavePaint = () => { paint.quit(); $('paintresult').hidden = true; reMatch(); };
function huntDone(r) {
  const q = X.huntReward(r); if (q.win) me.huntWins++;
  $('huntresult').hidden = false;
  $('hunttitle').textContent = r.frac < 0.9 && !(r.role === 'seek' && !r.left) ? '👋 สนามปิดก่อนหมดเวลา' : r.role === 'hide' ? (r.survived ? '🏆 รอดแล้ว ซ่อนเก่งมาก!' : '🙈 โดนจับได้ แต่ช่วยเพื่อนหาต่อ!') : r.left ? `💨 หนีรอดไป ${r.left} คน` : '🏆 จับได้ครบทุกคน!';
  $('hunttext').textContent = [r.role === 'hide' ? `ซ่อนอยู่ได้ ${Math.round(r.lived)} วินาที` : '', r.catches || r.role === 'seek' ? `จับได้ ${r.catches} คน` : '', r.taunts ? `แหย่คนหา ${r.taunts} ครั้ง` : ''].filter(Boolean).join(' · ');
  $('huntcoin').textContent = `+${q.coins.toLocaleString()} 🪙`; music.sfx(q.win ? 'win' : 'coin'); me.coins += q.coins; hud(); save(); checkMissions();
}
const leaveHunt = () => { hunt.quit(); $('huntresult').hidden = true; reMatch(); };
$('huntback').onclick = leaveHunt;
$('huntagain').onclick = () => { leaveHunt(); game = 'hunt'; openMini(); };
$('huntquit').onclick = () => { if (hunt.over || confirm('ออกตอนนี้จะไม่ได้เหรียญรอบนี้ ออกเลยไหม')) leaveHunt(); };
$('paintback').onclick = leavePaint;
$('paintagain').onclick = () => { leavePaint(); game = 'paint'; openMini(); };
$('paintquit').onclick = () => { if (paint.over || confirm('ออกตอนนี้จะไม่ได้เหรียญรอบนี้ ออกเลยไหม')) leavePaint(); };

// ---------- เพลง: ทั้งห้องฟังเพลงเดียวกัน ----------
function setMusic(m, from = 'me') {
  dj = from;
  if (m.kind === 'syn') music.playSong(m.i);
  else if (m.kind === 'yt') {
    music.playYT(m.id, num(m.pos)).catch(e => { music.stop(); toast(e.message); drawMixer(); });
    if (goodSync(m)) music.sync(m.bpm, m.a);
    $('mixer').hidden = false;
  }
  else music.stop();
  if (from === 'me') net.send({ t: 'music', ...m });
  drawSongs();
}
function drawSongs() {
  $('songs').replaceChildren(...SONGS.map((s, i) => pressBtn(`🎶 ${s.name}`, music.kind === 'syn' && music.songIndex === i, () => setMusic({ kind: 'syn', i }))));
  drawMixer();
}
// ---------- มิกเซอร์ ----------
const goodSync = m => m.bpm >= 50 && m.bpm <= 220 && Number.isFinite(m.a);
const FADERS = { volume: 'เพลง', bass: 'เบส', treble: 'แหลม', main: 'รวม' };
$('faders').append(...Object.entries(FADERS).map(([k, n]) => {
  const r = el('input', { type: 'range', min: 0, max: 100, id: 'mix-' + k }), v = el('output', { id: 'val-' + k });
  r.oninput = () => setMix({ ...me.mix, [k]: r.value / 100 }); r.onchange = save; r.onpointerup = () => r.blur();
  return el('label', { className: 'fader ' + k }, v, r, el('span', { textContent: n }));
}));
$('presets').append(...Object.entries(X.MIX_PRESETS).map(([n, p]) => { const b = pressBtn(n, false, () => { setMix({ ...me.mix, ...p }); save(); }); b.dataset.preset = n; return b; }));
function setMix(m) { me.mix = X.sanitizeMix(m); Object.assign(music, me.mix); drawMixer(); }
function drawMixer() {
  if (!me) return;
  for (const k in FADERS) { $('mix-' + k).value = me.mix[k] * 100; $('val-' + k).textContent = Math.round(me.mix[k] * 100); }
  for (const b of $('presets').children) { const p = X.MIX_PRESETS[b.dataset.preset], on = p.bass === me.mix.bass && p.treble === me.mix.treble; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  const yt = music.kind === 'yt'; $('beatrow').hidden = !yt; $('early').disabled = $('late').disabled = !music.synced;
  $('mixmsg').textContent = !yt ? (music.kind === 'syn' ? `${music.song.name} · ${music.bpm} จังหวะ/นาที` : 'เปิดเพลงก่อน แล้วปรับเสียงได้เลย')
    : music.synced ? `${Math.round(music.bpm * 10) / 10} จังหวะ/นาที · เบสไม่ตรงเพลง เคาะใหม่หรือกดเลื่อน` : 'เคาะ 🥁 ตามเพลง 4 ครั้งขึ้นไป แล้วเบสรถแห่จะตบตามเพลง';
}
const sendSync = () => { drawMixer(); if (music.anchor !== null) net.send({ t: 'bpm', bpm: music.bpm, a: music.anchor }); };
// หน้ามิกเซอร์ใช้สีและทรงปุ่มที่แต่งไว้ในรถ
const PATS = { plain: 'none', stripe: 'repeating-linear-gradient(45deg,#ffffff26 0 10px,transparent 10px 24px)', dots: 'radial-gradient(#ffffff3d 25%,transparent 27%) 0 0/18px 18px', check: 'repeating-conic-gradient(#ffffff24 0 25%,transparent 0 50%) 0 0/28px 28px' };
function themeMixer() {
  const m = build().mixer, s = $('mixer').style, C = X.COLORS, light = [2, 3, 4, 8].includes(m.body);
  s.setProperty('--mxbg', C[m.body]); s.setProperty('--mxpat', PATS[m.pat]); s.setProperty('--mxfader', C[m.fader]); s.setProperty('--mxled', C[m.led]); s.setProperty('--mxtxt', light ? '#14172b' : '#f5f6ff'); s.setProperty('--mxr', { round: '99px', square: '3px', star: '14px 4px' }[m.knob]);
}
const showMixer = on => { if (me) themeMixer(); $('mixer').hidden = !on; $('mixbtn').setAttribute('aria-pressed', on); if (on) drawMixer(); };
$('mixbtn').onclick = () => showMixer($('mixer').hidden);
$('mixclose').onclick = () => showMixer(false);
$('openmix').onclick = () => { $('music').close(); showMixer(true); };
$('early').onclick = () => { if (music.nudge(-25)) sendSync(); };
$('late').onclick = () => { if (music.nudge(25)) sendSync(); };
const slam = () => { if (music.drop()) net.send({ t: 'drop' }); };
$('slambtn').onpointerdown = slam;
$('slambtn').onclick = e => { if (e.detail === 0) slam(); };
$('ytform').onsubmit = e => {
  e.preventDefault(); const id = X.parseYouTube($('yturl').value);
  if (!id) { toast('ลิงก์นี้ไม่ใช่คลิป YouTube ลองคัดลอกใหม่'); return; }
  setMusic({ kind: 'yt', id, pos: 0 }); $('yturl').value = ''; $('music').close();
};
$('stopbtn').onclick = () => setMusic({ kind: 'off' });
// จับตอนกดลง ไม่ใช่ตอนปล่อย จังหวะจะแม่นกว่า
$('tapbtn').onpointerdown = () => { if (music.tap()) sendSync(); };
$('tapbtn').onclick = e => { if (e.detail === 0 && music.tap()) sendSync(); };
music.onError = m => { toast(m, 4500); if (dj === 'me') setMusic({ kind: 'off' }); };

document.querySelectorAll('[data-open]').forEach(b => (b.onclick = () => {
  if (b.dataset.open === 'missions') $('mlist').replaceChildren(...X.MISSIONS.map(m => { const d = me.done.includes(m.id); return el('div', { className: 'mission' + (d ? ' done' : '') }, el('span', { textContent: `${d ? '✅' : '⬜'} ${m.name}` }), el('b', { textContent: `🪙 ${m.reward}` })); }));
  if (b.dataset.open === 'music') drawSongs();
  $(b.dataset.open).showModal();
}));

// ---------- ลงเดิน เข้าไปในรถ และปุ่มใกล้ตัว ----------
let foot = false, kid = null, footSpeed = 0, roomTab = 'item', roomSlot = 0, deco = false, actSig = '';
const shirt = () => Math.max(0, AVATARS.indexOf(me.avatar)) % 9, myId = () => net.peer?.id ?? 'me';
const here = () => { const g = foot ? kid.group : truck.group; return [g.position.x, g.position.z, g.rotation.y]; };
// ดันคนออกจากตัวรถ
function pushOut(p, T) {
  const g = T.group, d = T.def, dx = p.x - g.position.x, dz = p.z - g.position.z, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); let lx = dx * c - dz * s, lz = dx * s + dz * c;
  const w = d.W / 2 + 0.5, a = -d.L / 2 - 0.5, b = d.L / 2 + d.cab + 0.5; if (Math.abs(lx) > w || lz < a || lz > b) return;
  const m = Math.min(w - Math.abs(lx), lz - a, b - lz); if (m === w - Math.abs(lx)) lx = (Math.sign(lx) || 1) * w; else lz = m === lz - a ? a : b;
  p.x = g.position.x + lx * c + lz * s; p.z = g.position.z - lx * s + lz * c;
}
function gapTo(p, T) { const g = T.group, d = T.def, dx = p.x - g.position.x, dz = p.z - g.position.z, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.hypot(Math.max(0, Math.abs(lx) - d.W / 2), Math.max(0, -d.L / 2 - lz, lz - d.L / 2 - d.cab)); }
function setFoot(on) {
  if (!me || on === foot || show) return; if (editing && on) setEditing(false); foot = on; speed = footSpeed = 0; orbit.yaw = 0; snap = true;
  if (on) { const g = truck.group, r = g.rotation.y, o = truck.def.W / 2 + 1.2; kid.group.position.set(g.position.x + Math.cos(r) * o, 0, g.position.z - Math.sin(r) * o); kid.group.rotation.y = r; scene.add(kid.group); } else kid.group.removeFromParent();
  $('footbtn').textContent = on ? '🚚 ขึ้นรถ' : '🚶 ลงเดิน'; $('editbtn').hidden = on;
}
$('footbtn').onclick = () => { if (cabin.active) leaveCabin(); else setFoot(!foot); };
function walk(dt) {
  const g = kid.group, free = !typing(), gas = free ? (keys.up ? 1 : 0) - (keys.down ? 0.5 : 0) : 0, turn = free ? (keys.left ? 1 : 0) - (keys.right ? 1 : 0) : 0;
  footSpeed += (gas * 7 - footSpeed) * Math.min(1, dt * 9); g.rotation.y += turn * 2.7 * dt; g.position.x += Math.sin(g.rotation.y) * footSpeed * dt; g.position.z += Math.cos(g.rotation.y) * footSpeed * dt;
  world.collide(g.position, 0.4); pushOut(g.position, truck); for (const f of friends.values()) if (f.truck) pushOut(g.position, f.truck); g.position.y = 0;
  kid.update(dt, footSpeed); if (Math.abs(footSpeed) > 1 && !touches.size) orbit.yaw += wrapA(-orbit.yaw) * Math.min(1, dt * 1.5);
}
function enterCabin(id) {
  const T = id === 'me' ? truck : friends.get(id)?.truck; if (!T) return; const mine = id === 'me';
  cabin.open(id, T.build, { color: shirt() }); orbit.yaw = 0; orbit.pitch = 0.35; orbit.zoom = 1; deco = false; actSig = ''; footSpeed = 0;
  document.body.classList.add('incabin'); $('cabinui').hidden = false; $('decobtn').hidden = !mine; $('decor').hidden = true; $('footbtn').textContent = '🚪 ออกจากรถ';
  $('cabinname').textContent = mine ? 'รถของฉัน' : `รถของ ${friends.get(id).name}`;
}
function leaveCabin() { if (!cabin.active) return; cabin.close(); deco = false; snap = true; orbit.pitch = 0.3; document.body.classList.remove('incabin'); $('cabinui').hidden = true; $('footbtn').textContent = '🚚 ขึ้นรถ'; actSig = ''; }
$('decobtn').onclick = () => { deco = !deco; $('decor').hidden = !deco; roomSlot = 0; drawDecor(); };
document.querySelectorAll('[data-room]').forEach(b => (b.onclick = () => { roomTab = b.dataset.room; drawDecor(); }));
function redecor() { cabin.setBuild(build()); hud(); save(); drawDecor(); checkMissions(); themeMixer(); net.send({ t: 'hi', ...hello() }); }
let mixPart = 'body', roomPart = 'wall';
function drawDecor() {
  cabin.pickSlot(deco && roomTab === 'item' ? roomSlot : null); cabin.focus = deco ? roomTab : null; $('decobtn').textContent = deco ? 'เสร็จแล้ว ✓' : '🎨 แต่งภายใน'; if (!deco) return;
  for (const b of document.querySelectorAll('[data-room]')) b.setAttribute('aria-selected', b.dataset.room === roomTab);
  const b = build(), T = $('roomtools'), I = $('roomitems'), left = I.scrollLeft;
  if (roomTab === 'item') {
    const n = X.ROOM_SLOTS[b.v], set = id => { const r = L.setRoom(me, roomSlot, id); if (r === 'ok') { music.sfx(id ? 'place' : 'sell'); redecor(); } else if (r !== 'same') { music.sfx('no'); toast(r === 'poor' ? 'เหรียญไม่พอ' : 'ชิ้นนี้ได้จากกาชาปองหรือประกอบชิ้นส่วน'); } };
    T.replaceChildren(pressBtn('🧽 เอาออก', false, () => set(null)), ...Array.from({ length: n }, (_, i) => pressBtn(`จุด ${i + 1}${b.room.items[i] ? ' ' + X.ROOM[b.room.items[i]].icon : ''}`, roomSlot === i, () => { roomSlot = i; drawDecor(); })));
    I.replaceChildren(...Object.entries(X.ROOM).map(([k, r]) => card(r.icon, r.name, [r.rare ? `🎁 มี ${me.bag[k] || 0}` : `🪙 ${r.price}`], b.room.items[roomSlot] === k, r.rare ? !me.bag[k] : me.coins < r.price, () => set(k))));
  } else if (roomTab === 'color') {
    T.replaceChildren(...[['wall', 'ผนัง'], ['floor', 'พื้น'], ['lamp', 'ไฟ']].map(([k, n]) => pressBtn(n, roomPart === k, () => { roomPart = k; drawDecor(); })), ...swatches(b.room[roomPart], i => { b.room[roomPart] = i; redecor(); })); I.replaceChildren();
  } else {
    T.replaceChildren(...[['body', 'ตัวเครื่อง'], ['fader', 'คันโยก'], ['led', 'ไฟ LED']].map(([k, n]) => pressBtn(n, mixPart === k, () => { mixPart = k; drawDecor(); })), ...swatches(b.mixer[mixPart], i => { b.mixer[mixPart] = i; redecor(); }));
    I.replaceChildren(...Object.entries(X.KNOBS).map(([k, n]) => card({ round: '🔘', square: '🟦', star: '💊' }[k], 'ปุ่ม' + n, [], b.mixer.knob === k, false, () => { b.mixer.knob = k; redecor(); })), ...Object.entries(X.SKINPATS).map(([k, n]) => card({ plain: '⬛', stripe: '🦓', dots: '🐞', check: '🏁' }[k], n, [], b.mixer.pat === k, false, () => { b.mixer.pat = k; redecor(); })));
  }
  I.scrollLeft = left;
}
$('trymix').onclick = () => showMixer($('mixer').hidden);
// ปุ่มที่ขึ้นตามของใกล้ตัว
function nearby() {
  if (show || editing || cabin.active || Math.abs(foot ? 0 : speed) > 6) return []; const [x, z] = here(), p = { x, z }, out = [], dist = q => Math.hypot(q.x - x, q.z - z);
  const s = world.spots.find(q => Math.hypot(q.zone.x - x, q.zone.z - z) < 16);
  const d = social.nearDrop(x, z, foot ? 2.6 : 5); if (d) out.push([`🫳 หยิบ ${L.ITEMS[d.item].name}`, () => social.grab(d)]);
  if (s) {
    if (foot) { const i = s.boxes.findIndex((q, k) => dist(q) < 2.6 && social.boxReady(s.zone, k)); if (i >= 0) out.push(['🎁 เปิดกล่องปริศนา', () => social.openBox(s.zone, i)]); }
    if (dist(s.machine) < (foot ? 4 : 13)) { const c = social.canSpin(s.zone); out.push(c === 'ok' ? ['🎰 หมุนกาชาปองฟรี!', () => social.openGacha(s.zone)] : [c === 'done' ? '🎰 พรุ่งนี้มาหมุนใหม่' : '🎰 โชว์งานนี้ก่อน แล้วหมุนฟรี', null]); }
  }
  if (foot) { if (gapTo(p, truck) < 2.2) out.push(['🚪 เข้าไปในรถ', () => enterCabin('me')]); for (const [id, f] of friends) if (f.truck && gapTo(p, f.truck) < 2.2) { out.push([`👀 เข้าไปดูรถ ${f.name}`, () => enterCabin(id)]); break; } }
  for (const [id, f] of friends) if (f.truck && (gapTo(p, f.truck) < 6 || (f.kid?.group.parent && dist(f.kid.group.position) < 5))) { out.push([`🤝 แลกของกับ ${f.name}`, () => social.ask(id)]); break; }
  return out.slice(0, 3);
}
function drawActs() {
  const list = nearby(), sig = list.map(a => a[0]).join('|'); if (sig === actSig) return; actSig = sig;
  $('nearacts').replaceChildren(...list.map(([t, fn]) => { const b = el('button', { type: 'button', textContent: t, disabled: !fn, className: 'act' }); if (fn) b.onclick = () => { b.blur(); fn(); actSig = '?'; }; return b; }));
}
function moveFriend(f, id, dt) {
  const on = f.foot && !f.inn; if (!f.kid && f.foot) { f.kid = new Kid(Math.max(0, AVATARS.indexOf(f.av)) % 9); f.kid.setTag(`${f.owner ? '👑 ' : ''}${f.name}`); f.kid.group.position.set(f.foot[0], 0, f.foot[1]); }
  if (!f.kid) return; const g = f.kid.group; if (!on) { g.removeFromParent(); return; } if (!g.parent) { scene.add(g); g.position.set(f.foot[0], 0, f.foot[1]); }
  const a = 1 - Math.exp(-dt * 9), dx = f.foot[0] - g.position.x, dz = f.foot[1] - g.position.z; g.position.x += dx * a; g.position.z += dz * a; g.rotation.y += wrapA(f.foot[2] - g.rotation.y) * a; f.kid.update(dt, Math.hypot(dx, dz) * 9);
}
const social = new Social({
  $, el, card, btn: pressBtn, toast, sfx: k => music.sfx(k), me: () => me, get net() { return net; }, friends, scene, pos: here, hud, save, check: checkMissions,
  busy: () => !!(show || inGame() || layout.on || editing), hello: () => net.send({ t: 'hi', ...hello() }), fireworks: (sec = 12) => { world.party = clock.elapsedTime + sec; world.fxNext = 0; },
});
// สำรองและนำเซฟกลับมา
$('savebtn').onclick = () => { save(); download(loadAll()); toast('บันทึกไฟล์สำรองแล้ว เก็บไฟล์นี้ไว้ให้ดี', 5000); };
for (const id of ['loadbtn', 'loginload']) $(id).onclick = () => $('savefile').click();
$('savefile').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return; const got = file.size < 3e6 ? L.readBackup(await file.text()) : null; if (!got) { toast('ไฟล์นี้ไม่ใช่เซฟของเกมรถแห่', 4500); return; }
  save(); const all = loadAll(); let n = 0;
  for (const [id, raw] of Object.entries(got)) { const p = fixProfile(raw, id); if (all[id] && !confirm(`ในเครื่องนี้มีเซฟเดิมอยู่แล้ว\nในเครื่อง: ${describe(all[id])}\nในไฟล์: ${describe(p)}\n\nใช้เซฟจากไฟล์แทนไหม`)) continue; all[id] = p; n++; }
  if (!n) return; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { toast('เซฟเกมไม่ได้ ที่เก็บข้อมูลของเบราว์เซอร์เต็มหรือถูกปิดไว้'); return; }
  // เริ่มใหม่เพื่อไม่ให้เซฟที่เล่นอยู่ทับของที่เพิ่งนำเข้า
  me = null; net.leave(); location.reload();
};

// ---------- ออนไลน์ ----------
const hello = () => ({ name: me.name, av: me.avatar, build: build(), ow: social.owner });
const net = new Net({
  join(id) {
    if (!friends.has(id)) friends.set(id, { name: 'เพื่อน', av: '🙂', to: null });
    net.send({ t: 'hi', ...hello() }); if (net.isHost) net.send({ t: 'music', ...music.snapshot() }); social.joined();
    if (paint.active && paint.host && !paint.over) net.send({ t: 'po' });
    if (hunt.active && hunt.host && !hunt.over) net.send({ t: 'ho' });
    drawRoom();
  },
  leave(id) { const f = friends.get(id); if (!f) return; social.left(id); if (cabin.active && cabin.owner === id) leaveCabin(); f.kid?.dispose(); f.truck?.dispose(); friends.delete(id); paint.left(id); hunt.left(id); if (openMatch?.id === id) setMatch(null); toast(`${f.name} ออกจากห้องแล้ว`); if (dj === id) dj = 'me'; drawRoom(); },
  closed(why) { clearFriends(); toast(why, 5000); drawRoom(); },
  message(id, m) {
    let f = friends.get(id); if (!f) friends.set(id, (f = { name: 'เพื่อน', av: '🙂', to: null }));
    if (m.t === 'hi') {
      const isNew = !f.truck, b = X.sanitizeBuild(m.build);
      f.owner = m.ow === true; f.name = X.cleanText(m.name, 14) || 'เพื่อน'; f.av = AVATARS.includes(m.av) ? m.av : '🙂';
      if (isNew) { f.truck = new Truck(b); f.truck.group.position.set(6, 0, 4); f.speed = 0; scene.add(f.truck.group); toast(`${f.av} ${f.name} เข้ามาเล่นด้วยแล้ว!`); music.sfx('coin'); }
      else f.truck.setBuild(b);
      if (cabin.active && cabin.owner === id) cabin.setBuild(b);
      f.truck.setTag(`${f.owner ? '👑' : f.av} ${f.name}`); drawRoom(); if (isNew) checkMissions();
    } else if (m.t === 'pos' && Array.isArray(m.p) && m.p.length === 4 && m.p.every(Number.isFinite)) {
      const [x, z, r, s] = m.p; f.to = [THREE.MathUtils.clamp(x, EDGE.x0, EDGE.x1), THREE.MathUtils.clamp(z, EDGE.z0, EDGE.z1), r];
      f.foot = Array.isArray(m.f) && m.f.length === 3 && m.f.every(Number.isFinite) ? m.f.map(q => THREE.MathUtils.clamp(q, -180, 180)) : null; f.inn = typeof m.i === 'string' ? m.i : null; f.speed = THREE.MathUtils.clamp(s, -20, 20);
      if (f.mic !== !!m.mic) { f.mic = !!m.mic; drawRoom(); }
    } else if (m.t === 'music') {
      if (m.kind === 'yt') { const v = X.parseYouTube(m.id); const same = v && music.kind === 'yt' && music.videoId === v && Math.abs(music.snapshot().pos - num(m.pos)) < 3; if (v && !same) setMusic({ kind: 'yt', id: v, pos: m.pos, bpm: m.bpm, a: m.a }, id); }
      else if (m.kind === 'syn' && SONGS[m.i]) setMusic({ kind: 'syn', i: m.i }, id);
      else if (m.kind === 'off') setMusic({ kind: 'off' }, id);
    } else if (m.t === 'bpm') { if (music.kind === 'yt' && goodSync(m)) { music.sync(m.bpm, m.a); drawMixer(); } }
    else if (m.t === 'drop') music.drop();
    else if (m.t === 'po' || m.t === 'ho') { setMatch(id, m.t === 'po' ? 'paint' : 'hunt'); music.sfx('coin'); }
    else if (['hj', 'hs', 'hr', 'ha', 'hc', 'hf', 'ht', 'he', 'hx', 'hq'].includes(m.t)) { hunt.message(id, m); if (m.t === 'he' || m.t === 'hx') endMatch(id, 'hunt'); }
    else if (['pj', 'ps', 'pr', 'pa', 'ph', 'pe', 'px', 'pq'].includes(m.t)) { paint.message(id, m); if (m.t === 'pe' || m.t === 'px') endMatch(id, 'paint'); }
    else if (social.message(id, m)) { /* จัดการแล้ว */ }
    else if (m.t === 'horn') music.sfx('horn');
    else if (m.t === 'show') { const z = X.ZONES.find(q => q.id === m.z); if (z) toast(`${f.av} ${f.name} กำลังโชว์ที่${z.name}`); }
  },
});
function clearFriends() { if (cabin.active && cabin.owner !== 'me') leaveCabin(); for (const [id, f] of friends) { paint.left(id); hunt.left(id); social.left(id); f.kid?.dispose(); } setMatch(null); for (const f of friends.values()) f.truck?.dispose(); friends.clear(); dj = 'me'; }
function drawRoom() {
  $('roomoff').hidden = net.online; $('roomon').hidden = !net.online; $('roomcode').textContent = net.code || '';
  $('roomlbl').textContent = net.online ? `ห้อง ${net.code} (${friends.size + 1}/${CONFIG.MAX_PLAYERS})` : 'เล่นกับเพื่อน';
  if (me) $('players').replaceChildren(el('li', { textContent: `${me.avatar} ${me.name} (ฉัน)${net.mic ? ' 🎙️' : ''}` }), ...[...friends.values()].map(f => el('li', { textContent: `${f.av} ${f.name}${f.mic ? ' 🎙️' : ''}` })));
}
let busy = false;
async function connect(fn, wait) {
  if (busy) return; busy = true; $('roommsg').textContent = wait; $('hostbtn').disabled = true;
  clearFriends();
  try { await fn(); $('roommsg').textContent = ''; } catch (e) { clearFriends(); $('roommsg').textContent = e.message; }
  busy = false; $('hostbtn').disabled = false; drawRoom();
}
// จำรหัสที่ตั้งไว้ วันต่อไปจะได้ใช้รหัสเดิม
const ROOM_KEY = 'rodhae:room'; try { $('hostcode').value = cleanCode(localStorage.getItem(ROOM_KEY)); } catch { /* ไม่เป็นไร */ }
$('hostform').onsubmit = e => {
  e.preventDefault(); const raw = $('hostcode').value.trim(), bad = raw && X.checkCode(raw);
  if (bad) { $('roommsg').textContent = bad; return; }
  const c = cleanCode(raw); $('hostcode').value = c; try { localStorage.setItem(ROOM_KEY, c); } catch { /* ไม่เป็นไร */ }
  connect(() => net.host(c || undefined), 'กำลังสร้างห้อง...');
};
$('joinform').onsubmit = e => {
  e.preventDefault(); const c = cleanCode($('code').value);
  if (!okCode(c)) { $('roommsg').textContent = 'รหัสห้องต้องมี 6-10 ตัว'; return; }
  connect(() => net.join(c), 'กำลังเข้าห้อง...');
};
$('leavebtn').onclick = () => { net.leave(); clearFriends(); drawRoom(); };
$('copybtn').onclick = async () => {
  const url = `${location.origin}${location.pathname}?room=${net.code}`;
  try { await navigator.clipboard.writeText(url); toast('คัดลอกแล้ว ส่งให้เพื่อนได้เลย'); } catch { toast(url, 8000); }
};
$('micbtn').onclick = async () => {
  const on = !net.mic;
  try { await net.setMic(on); } catch (e) { toast(e.message, 4500); }
  $('micbtn').setAttribute('aria-pressed', !!net.mic); $('micbtn').querySelector('span').textContent = net.mic ? 'ไมค์เปิด' : 'ไมค์ปิด';
  if (net.mic && !net.online) toast('เปิดไมค์แล้ว เพื่อนจะได้ยินเมื่ออยู่ห้องเดียวกัน');
  drawRoom();
};
// ระหว่างเล่นมินิเกม รถจอดอยู่ ส่งตำแหน่งนาน ๆ ครั้งพอ
let posN = 0;
setInterval(() => { if (me && net.online && (!inGame() || posN++ % 12 === 0)) { const g = truck.group; net.send({ t: 'pos', p: [g.position.x, g.position.z, g.rotation.y, speed].map(n => +n.toFixed(3)), mic: !!net.mic, ...(foot ? { f: (cabin.active ? cabin.pos() : here()).map(n => +n.toFixed(3)), ...(cabin.active ? { i: cabin.owner === 'me' ? myId() : cabin.owner } : {}) } : {}) }); } }, 90);
addEventListener('pagehide', () => { save(); net.leave(); });

// ---------- เก็บเวลา ----------
setInterval(() => {
  if (!me || document.hidden) return;
  me.sec++; $('time').textContent = X.fmtTime(me.sec);
  if (me.sec % 300 === 0) earn(50, 'โบนัสเล่นครบ 5 นาที'); else if (me.sec % 15 === 0) save();
  if (CONFIG.BREAK_MINUTES && me.sec % (CONFIG.BREAK_MINUTES * 60) === 0) toast('เล่นมานานแล้ว พักสายตา ดื่มน้ำก่อนนะ 💧', 9000);
}, 1000);

// ---------- วงรอบเกม ----------
const clock = new THREE.Clock(), look = new THREE.Vector3(), want = new THREE.Vector3(), camAt = new THREE.Vector3(0, 6, 16);
function drive(dt) {
  const d = truck.def, g = truck.group, free = !foot && !editing && !show && !typing();
  const gas = free ? (keys.up ? 1 : 0) - (keys.down ? 1 : 0) : 0, turn = free ? (keys.left ? 1 : 0) - (keys.right ? 1 : 0) : 0;
  const target = gas > 0 ? d.speed : gas < 0 ? -d.speed * 0.4 : 0;
  speed += THREE.MathUtils.clamp(target - speed, -(gas ? 16 : 9) * dt, (gas ? 9 : 9) * dt);
  g.rotation.y += turn * THREE.MathUtils.clamp(speed / 5, -1, 1) * (d.L > 8 ? 1.15 : 1.5) * dt;
  g.position.x += Math.sin(g.rotation.y) * speed * dt; g.position.z += Math.cos(g.rotation.y) * speed * dt;
  g.position.y = 0; if (world.collide(g.position, d.W * 0.75)) speed *= 1 - Math.min(1, dt * 5);
  // กล้องค่อย ๆ กลับมาอยู่หลังรถตอนขับ
  if (!foot && Math.abs(speed) > 2 && !touches.size) orbit.yaw += wrapA(-orbit.yaw) * Math.min(1, dt * 1.5);
}
function frame() {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, pulse = music.pulse(), beat = music.beat();
  updateGlow(pulse, t, music.playing, world.night);
  if (paint.active) { music.setLevel(1); paint.frame(dt, t); return; }
  if (hunt.active) { music.setLevel(0.45); hunt.frame(dt, t); return; }
  if (cabin.active) {
    const own = cabin.owner === 'me' ? myId() : cabin.owner, list = [...friends.entries()].filter(([, f]) => f.inn === own && f.foot).map(([id, f]) => ({ id, name: f.name, color: Math.max(0, AVATARS.indexOf(f.av)) % 9, f: f.foot })), busy = typing();
    for (const f of friends.values()) if (f.truck && f.to) { f.truck.group.position.set(f.to[0], 0, f.to[1]); f.truck.group.rotation.y = f.to[2]; }
    music.setLevel(1); cabin.frame(dt, t, busy ? {} : keys, orbit, pulse, list, deco ? $('decor').offsetHeight : 0); shifted = -1; return;
  }
  if (!me) {
    demo.update(dt, 0, Math.exp(-((t * 2) % 1) * 4), t);
    const a = t * 0.18 + 0.7; cam.position.set(Math.sin(a) * 17, 6, Math.cos(a) * 17); cam.lookAt(0, 3, 0);
    world.update(t, demo.group.position, [], false, beat, () => false);
  } else {
    drive(dt); if (foot) walk(dt); truck.update(dt, speed, pulse, t);
    const g = foot ? kid.group : truck.group, spots = [truck.group.position];
    for (const [id, f] of friends) if (f.truck) {
      moveFriend(f, id, dt); const q = f.truck.group; spots.push(q.position);
      if (f.to) { const k = 1 - Math.exp(-dt * 9); q.position.x += (f.to[0] - q.position.x) * k; q.position.z += (f.to[1] - q.position.z) * k; q.rotation.y += wrapA(f.to[2] - q.rotation.y) * k; }
      f.truck.update(dt, f.speed, pulse, t);
    }
    const src = friends.get(dj)?.truck?.group.position ?? truck.group.position;
    music.setLevel(THREE.MathUtils.clamp(1.15 - g.position.distanceTo(src) / 90, 0.15, 1));
    const d = foot ? { L: 0, deck: 0.9, H: 1 } : truck.def, dist = (d.L * 0.85 + 6.5) * orbit.zoom * (editing ? innerHeight / (innerHeight - $('editor').offsetHeight) * 0.8 : 1) * (cam.aspect < 1 ? 1.5 : 1), yaw = g.rotation.y + Math.PI + orbit.yaw, h = Math.cos(orbit.pitch) * dist;
    look.set(g.position.x, d.deck + d.H * (editing ? 0.25 : 0.7), g.position.z);
    want.set(look.x + Math.sin(yaw) * h, Math.max(0.6, look.y + 1 + Math.sin(orbit.pitch) * dist), look.z + Math.cos(yaw) * h);
    if (snap) { camAt.copy(want); snap = false; } else camAt.lerp(want, 1 - Math.exp(-dt * 8)); cam.position.copy(camAt); cam.lookAt(look);
    world.update(t, g.position, spots, music.playing, beat, z => cooldown[z.id] > performance.now());
    world.tickFx(t, dt, g.position, fest); social.bob(t); for (const s of world.spots) s.boxes.forEach((b, i) => (b.m.visible = social.boxReady(s.zone, i))); drawActs();
    if (show) tickShow(dt);
    const z = !show && !editing && !foot && Math.abs(speed) < 6 ? zoneHere() : null, btn = $('showbtn'); btn.hidden = !z;
    if (z) {
      const wait = Math.ceil(((cooldown[z.id] || 0) - performance.now()) / 1000), txt = wait > 0 ? `คนดูพักกินน้ำ ${wait} วิ` : X.stats(build()).power < z.need ? `ต้องการพลังเสียง ${z.need}` : '🎤 เปิดโชว์!';
      if (btn.textContent !== txt) btn.textContent = txt; btn.disabled = wait > 0;
    }
  }
  // เลื่อนภาพขึ้นให้รถอยู่เหนือแผงแต่งรถ
  const up = editing ? $('editor').offsetHeight : 0;
  if (up !== shifted) { shifted = up; cam.clearViewOffset(); if (up) cam.setViewOffset(innerWidth, innerHeight, 0, up / 2, innerWidth, innerHeight); }
  renderer.render(scene, cam);
}
renderer.setAnimationLoop(frame);
loginScreen();
// ฟอนต์โหลดเสร็จแล้ววาดป้ายใหม่ให้ใช้ฟอนต์เกม
document.fonts?.load('700 40px Mitr', 'รถแห่').then(() => { if (!me) demo.setBuild(demo.build); }).catch(() => {});
if (location.hostname === 'localhost') window.__game = { get me() { return me; }, get truck() { return truck; }, get show() { return show; }, music, net, friends, orbit, renderer, world, hitLane, hud, frame, cam, paint, hunt, layout, social, cabin, setFoot, enterCabin, leaveCabin, zoneHere, X, L, startShow, endShow, get foot() { return foot; }, get kid() { return kid; } };
