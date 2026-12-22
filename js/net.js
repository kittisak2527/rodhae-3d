// ห้องเล่นด้วยกัน: เจ้าของห้องเป็นศูนย์กลาง เพื่อนต่อตรงถึงกันด้วย WebRTC (PeerJS ใช้แค่ช่วยจับคู่)
import { CONFIG } from './config.js';
const PREFIX = 'rodhae3d-v1-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => ABC[n % ABC.length]).join('');
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

const ERR = {
  'peer-unavailable': 'ไม่เจอห้องนี้ ลองเช็กรหัสอีกที', 'unavailable-id': 'รหัสห้องซ้ำ ลองสร้างใหม่', network: 'ต่ออินเทอร์เน็ตไม่ได้',
  'browser-incompatible': 'เบราว์เซอร์นี้เล่นออนไลน์ไม่ได้ ลองใช้ Chrome',
};

export class Net {
  // on: { join(id), leave(id), message(id, msg), closed(reason) }
  constructor(on) { this.on = on; this.members = new Set(); this.conns = new Map(); this.out = new Map(); this.voices = new Map(); this.seen = new Map(); }
  get online() { return !!this.code; }

  open(id) {
    return new Promise((ok, bad) => {
      if (!window.Peer) return bad(new Error('โหลดระบบออนไลน์ไม่ได้ เช็กอินเทอร์เน็ตแล้วเปิดเกมใหม่'));
      const p = this.peer = id ? new window.Peer(id) : new window.Peer();
      const to = setTimeout(() => bad(new Error('ต่อระบบห้องช้าเกินไป ลองใหม่อีกครั้ง')), 15000);
      p.on('open', () => { clearTimeout(to); ok(); });
      p.on('error', e => { clearTimeout(to); const m = new Error(ERR[e.type] || 'ต่อออนไลน์ไม่สำเร็จ ลองใหม่อีกครั้ง'); bad(m); this.failJoin?.(m); });
      p.on('disconnected', () => { if (this.peer === p && !p.destroyed) setTimeout(() => !p.destroyed && p.disconnected && p.reconnect(), 1500); });
      p.on('call', c => this.answer(c));
    });
  }

  async host() {
    this.leave(); const code = newCode();
    try { await this.open(PREFIX + code); } catch (e) { this.leave(); throw e; }
    this.isHost = true; this.code = code;
    this.peer.on('connection', c => {
      c.on('open', () => {
        if (this.conns.size >= CONFIG.MAX_PLAYERS - 1) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
        this.conns.set(c.peer, c); this.seen.set(c.peer, Date.now());
        this.roster(); this.on.join(c.peer);
      });
      c.on('data', m => {
        if (this.conns.get(c.peer) !== c || !m || typeof m !== 'object') return;
        this.seen.set(c.peer, Date.now());
        if (m.t === 'roster' || m.t === 'full') return;
        for (const [id, o] of this.conns) if (id !== c.peer && o.open) o.send({ ...m, from: c.peer });
        this.on.message(c.peer, m);
      });
      c.on('close', () => this.drop(c)); c.on('error', () => this.drop(c));
    });
    this.watch = setInterval(() => { for (const [id, c] of this.conns) if (Date.now() - this.seen.get(id) > 20000) { c.close(); this.drop(c); } }, 4000);
    return code;
  }
  drop(c) {
    if (this.conns.get(c.peer) !== c) return;
    this.conns.delete(c.peer); this.hang(c.peer); this.on.leave(c.peer); this.roster();
  }
  roster() {
    this.members = new Set([this.peer.id, ...this.conns.keys()]);
    for (const c of this.conns.values()) if (c.open) c.send({ t: 'roster', ids: [...this.members] });
    this.dial();
  }

  async join(code) {
    this.leave();
    try {
      await this.open();
      await new Promise((ok, bad) => {
        const c = this.peer.connect(PREFIX + code, { reliable: true }), to = setTimeout(() => bad(new Error('ต่อเข้าห้องไม่ได้ เน็ตบางที่บล็อกการต่อตรง ลองสลับไปใช้ Wi-Fi หรือเน็ตมือถือ')), 20000);
        this.failJoin = e => { clearTimeout(to); bad(e); };
        c.on('data', m => {
          if (!m || typeof m !== 'object') return;
          if (m.t === 'full') { this.failJoin?.(new Error('ห้องนี้เต็มแล้ว (เล่นได้ 3 คน)')); return; }
          if (m.t === 'roster' && Array.isArray(m.ids)) {
            const ids = new Set(m.ids.filter(i => typeof i === 'string').slice(0, CONFIG.MAX_PLAYERS)), old = this.members;
            this.members = ids; clearTimeout(to);
            if (!this.code) { this.code = code; this.conns.set(c.peer, c); this.failJoin = null; ok(); }
            for (const i of ids) if (!old.has(i) && i !== this.peer.id) this.on.join(i);
            for (const i of old) if (!ids.has(i)) { this.hang(i); this.on.leave(i); }
            this.dial();
          } else if (this.code) { const { from, ...msg } = m; const who = from ?? c.peer; if (this.members.has(who)) this.on.message(who, msg); }
        });
        c.on('close', () => { if (this.code && this.conns.get(c.peer) === c) { this.leave(); this.on.closed('เจ้าของห้องออกไปแล้ว เล่นคนเดียวต่อได้เลย'); } });
      });
    } catch (e) { this.leave(); throw e; }
    return code;
  }

  send(m) { for (const c of this.conns.values()) if (c.open) c.send(m); }

  // ---------- ไมค์: แต่ละคนโทรส่งเสียงของตัวเองหาเพื่อนทุกคน ----------
  async setMic(on) {
    if (on) {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('ไมค์ใช้ได้เมื่อเปิดเกมผ่าน https หรือในเครื่องนี้เท่านั้น');
      try { this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch { throw new Error('เปิดไมค์ไม่ได้ กดอนุญาตไมค์ในเบราว์เซอร์ก่อนนะ'); }
      this.dial();
    } else { this.mic?.getTracks().forEach(t => t.stop()); this.mic = null; for (const c of this.out.values()) c.close(); this.out.clear(); }
  }
  dial() {
    if (!this.mic || !this.code) return;
    for (const id of this.members) if (id !== this.peer.id && !this.out.has(id)) { const c = this.peer.call(id, this.mic); if (c) this.out.set(id, c); }
  }
  async answer(call) {
    for (let i = 0; i < 6 && !this.members.has(call.peer); i++) await new Promise(r => setTimeout(r, 500));
    if (!this.members.has(call.peer)) return call.close();
    call.on('stream', s => { this.mute(call.peer); const a = new Audio(); a.srcObject = s; a.autoplay = true; a.play().catch(() => {}); this.voices.set(call.peer, a); });
    call.on('close', () => this.mute(call.peer));
    call.answer();
  }
  mute(id) { const a = this.voices.get(id); if (a) { a.pause(); a.srcObject = null; this.voices.delete(id); } }
  hang(id) { this.out.get(id)?.close(); this.out.delete(id); this.mute(id); }

  leave() {
    clearInterval(this.watch);
    this.code = null; this.isHost = false; this.failJoin = null;
    for (const id of [...this.out.keys(), ...this.voices.keys()]) this.hang(id);
    const p = this.peer; this.peer = null; this.members = new Set(); this.conns.clear(); this.seen.clear();
    p?.destroy();
  }
}
