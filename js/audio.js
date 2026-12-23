import { MIX, fitTaps } from './rules.js';
// เพลงแต่งเองในเกม (สังเคราะห์สด ไม่ติดลิขสิทธิ์) + เครื่องเล่น YouTube + นาฬิกาจังหวะ
const R = null;
export const SONGS = [
  { name: 'ซิ่งสายแห่', bpm: 124, root: 57, bass: [0, R, 0, 0, R, 0, 7, R, 0, R, 0, 0, R, 3, 5, 7], lead: [12, R, 15, 12, 10, R, 7, 10, 12, R, 15, 17, 15, 12, 10, R, 12, R, 15, 12, 10, R, 7, 5, 3, 5, 7, 10, 7, R, R, R] },
  { name: 'ม่วนหน้าฮ้าน', bpm: 108, root: 55, bass: [0, R, R, 0, 5, R, 5, R, 7, R, R, 7, 5, R, 3, R], lead: [7, 10, 12, R, 12, 10, 12, 15, 12, R, 10, 7, 5, R, 7, R, 3, 5, 7, R, 7, 5, 7, 10, 7, 5, 3, R, 0, R, R, R] },
  { name: 'เบสแน่นลั่นทุ่ง', bpm: 134, root: 52, bass: [0, 0, R, 0, R, 0, 0, R, 3, 3, R, 3, 5, R, 7, R], lead: [R, R, 12, R, 12, 15, R, 12, R, R, 10, R, 10, 12, R, R, R, R, 12, R, 17, 15, 12, R, 10, R, 7, R, 10, 12, R, R] },
];
const hz = n => 440 * 2 ** ((n - 69) / 12);

export class Music {
  constructor() { this.t0 = performance.now(); this.bpm = 120; this.kind = 'off'; this.level = 1; this.bassBoost = 0; this.taps = []; this.offs = []; this.slamAt = -9999; Object.assign(this, MIX); }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = c.createGain(); this.master.gain.value = 0.7;
    this.shelf = c.createBiquadFilter(); this.shelf.type = 'lowshelf'; this.shelf.frequency.value = 130;
    const comp = c.createDynamicsCompressor();
    this.high = c.createBiquadFilter(); this.high.type = 'highshelf'; this.high.frequency.value = 4500;
    this.shelf.connect(this.high).connect(this.master).connect(comp); this.output = c.createGain(); this.output.gain.value = 0.88; comp.connect(this.output).connect(c.destination);
    // bus = เพลงในเกม, drive = เบสของเกม (อัดให้แตกนิด ๆ ลำโพงเล็กจะได้ยินเบสด้วย)
    this.bus = c.createGain(); this.bus.connect(this.shelf);
    this.drive = c.createWaveShaper(); this.drive.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.4)); this.drive.oversample = '2x'; this.drive.connect(this.high);
    this.fx = c.createGain(); this.fx.gain.value = 0.5; this.fx.connect(comp);
    this.noise = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => this.schedule(), 40);
  }

  get playing() { return this.kind !== 'off' && !(this.kind === 'yt' && this.ytState !== 1); }
  beat(now = performance.now()) { return (now - this.t0) / 60000 * this.bpm; }
  pulse() {
    const slam = Math.exp(-(performance.now() - this.slamAt) / 260) * 1.6;
    if (!this.playing) return slam < 0.01 ? 0 : slam;
    const b = this.beat(); return Math.max(slam, Math.exp(-(b - Math.floor(b)) * 4.5));
  }

  playSong(i) {
    this.init(); this.stopYT();
    this.kind = 'syn'; this.song = SONGS[i] ?? SONGS[0]; this.songIndex = SONGS.indexOf(this.song);
    this.bpm = this.song.bpm; this.step = 0; this.next = this.ctx.currentTime + 0.12; this.t0 = performance.now() + 120;
  }
  stop() { this.kind = 'off'; this.stopYT(); }

  schedule() {
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.main * this.level, t, 0.05);
      this.bus.gain.setTargetAtTime(this.volume, t, 0.05);
      this.shelf.gain.setTargetAtTime(Math.min(20, this.bassBoost + this.bass * 15), t, 0.05);
      this.high.gain.setTargetAtTime((this.treble - 0.4) * 20, t, 0.05);
    }
    if (this.kind === 'yt') { this.trackYT(); this.layer(); }
    if (this.kind !== 'syn') return;
    const d = 60 / this.bpm / 4, now = this.ctx.currentTime;
    // แท็บถูกพักไว้นาน: ข้ามไปจังหวะปัจจุบันแทนการเล่นรวบ
    if (this.next < now - 0.2) { const k = Math.ceil((now - this.next) / d); this.step += k; this.next += k * d; }
    while (this.next < now + 0.18) { this.playStep(this.step++, this.next, d); this.next += d; }
  }

  // เกาะเวลาของคลิปไว้ คลิปสะดุดหรือวนใหม่จังหวะก็ยังตรง
  trackYT() {
    if (!this.ytReady || this.ytState !== 1) return;
    const v = this.yt.getCurrentTime(); if (!Number.isFinite(v) || v === this.lastV) return;
    this.lastV = v; this.offs.push(performance.now() - v * 1000); if (this.offs.length > 15) this.offs.shift();
    if (this.offs.length < 5 || !this.synced) return;
    const start = this.videoStart();
    if (this.anchor === null) { this.anchor = (this.t0 - start) / 1000; return; }
    const diff = start + this.anchor * 1000 - this.t0; this.t0 += Math.abs(diff) < 120 ? diff * 0.1 : diff;
  }
  videoStart() { return [...this.offs].sort((a, b) => a - b)[this.offs.length >> 1]; }
  // เบสกับฉาบของเกมที่เล่นทับเพลง YouTube (k นับทีละครึ่งจังหวะ)
  layer() {
    if (!this.synced || this.anchor === null || !this.playing) { this.k = null; return; }
    const now = performance.now(), half = 30000 / this.bpm, cur = Math.ceil((now + 15 - this.t0) / half);
    if (this.k == null || this.k < cur || this.k > cur + 4) this.k = cur;
    for (; this.t0 + this.k * half < now + 180; this.k++) {
      const t = this.ctx.currentTime + (this.t0 + this.k * half - now) / 1000, q = ((this.k % 8) + 8) % 8;
      const sub = this.bass * (1 + this.bassBoost / 18);
      if (sub > 0.02 && q % 2 === 0) this.boom(t, sub, 0.42);
      else if (sub > 0.5 && q === 7) this.boom(t, sub * 0.6, 0.22);
      if (this.treble > 0.02 && q % 2 === 1) this.hit(t, 0.07, 8000, this.treble * 0.45, this.high);
    }
  }
  boom(t, v, len, from = 130, to = 43) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len * 0.3); this.env(g, t, Math.min(1.3, v), len);
    o.connect(g).connect(this.drive); o.start(t); o.stop(t + len + 0.02);
  }
  // ปุ่มกระแทกเบส
  drop() {
    const now = performance.now(); if (!this.ctx || now - this.slamAt < 600) return false;
    this.slamAt = now; this.boom(this.ctx.currentTime + 0.01, 1.3, 1.5, 150, 34); return true;
  }

  playStep(n, t, d) {
    const s = this.song, q = n % 16, bar = Math.floor(n / 16);
    if (q % 4 === 0) this.kick(t);
    if (q === 4 || q === 12) this.hit(t, 0.16, 1800, 0.5);
    this.hit(t, q % 4 === 2 ? 0.09 : 0.03, 8000, q % 4 === 2 ? 0.28 : 0.12);
    if (bar % 4 === 3 && q >= 12) this.hit(t, 0.1, 1200, 0.35);
    const b = s.bass[q]; if (b !== R) this.tone(t, hz(s.root - 24 + b), d * 1.5, 'sawtooth', 0.34, 420);
    if (bar % 8 > 0) {
      const l = s.lead[Math.floor(n / 2) % 32];
      if (n % 2 === 0 && l !== R) { this.tone(t, hz(s.root + l), d * 1.9, 'square', 0.1, 2600); this.tone(t + 0.012, hz(s.root + l) * 1.006, d * 1.9, 'sawtooth', 0.08, 3000); }
    }
    if (q % 8 === 6) for (const k of [0, 7, 12]) this.tone(t, hz(s.root + k), d, 'triangle', 0.08, 2000);
  }
  env(g, t, v, len) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); }
  kick(t) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); this.env(g, t, 0.95, 0.3);
    o.connect(g).connect(this.bus); o.start(t); o.stop(t + 0.32);
  }
  hit(t, len, f, v, out = this.bus) {
    const s = this.ctx.createBufferSource(), h = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; h.type = 'highpass'; h.frequency.value = f; this.env(g, t, v, len);
    s.connect(h).connect(g).connect(out); s.start(t); s.stop(t + len + 0.02);
  }
  tone(t, f, len, type, v, cut, out = this.bus) {
    const o = this.ctx.createOscillator(), l = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = cut; this.env(g, t, v, len);
    o.connect(l).connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  // เสียงเอฟเฟกต์
  sfx(kind, vol = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, n = { coin: [76, 81, 88], place: [60, 67], sell: [67, 60], good: [84], no: [45, 43], horn: [65, 69, 72], win: [72, 76, 79, 84, 88], pop: [72, 79], taunt: [91, 86, 91, 96] }[kind];
    if (kind === 'squirt') { if (t - (this.sq || 0) > 0.09) { this.sq = t; this.hit(t, 0.06, 1500, 0.1, this.fx); } return; }
    if (kind === 'horn') n.forEach(k => this.tone(t, hz(k), 0.6, 'sawtooth', 0.25, 2400, this.fx));
    else n.forEach((k, i) => this.tone(t + i * 0.07, hz(k), 0.16, 'triangle', 0.4 * vol, 5000, this.fx));
  }

  // เคาะจังหวะเอง ใช้กับเพลง YouTube เพราะเบราว์เซอร์อ่านเสียงจาก YouTube ไม่ได้
  tap() {
    const now = performance.now();
    if (!this.taps.length || now - this.taps.at(-1) > 2000) { this.taps = []; this.before = this.synced ? { bpm: this.bpm, t0: this.t0 } : null; }
    this.taps.push(now); if (this.taps.length > 32) this.taps.shift();
    const f = fitTaps(this.taps, this.before); if (!f) return false;
    Object.assign(this, f); this.synced = true; this.anchor = this.offs.length >= 5 ? (this.t0 - this.videoStart()) / 1000 : null;
    return true;
  }
  nudge(ms) { if (!this.synced || this.anchor === null) return false; this.anchor += ms / 1000; this.t0 += ms; return true; }
  sync(bpm, anchor) { this.bpm = bpm; this.anchor = anchor; this.synced = true; if (this.offs.length >= 5) this.t0 = this.videoStart() + anchor * 1000; }

  // ---------- YouTube (ตัวเล่นทางการ ต้องเห็นบนจอตามกติกา YouTube) ----------
  loadAPI() {
    return (this.api ??= new Promise((ok, bad) => {
      const fail = m => { this.api = null; bad(new Error(m)); };
      window.onYouTubeIframeAPIReady = ok;
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => fail('โหลด YouTube ไม่ได้ ลองเช็กอินเทอร์เน็ต'); document.head.append(s);
      setTimeout(() => window.YT?.Player || fail('YouTube ตอบช้าเกินไป ลองใหม่อีกครั้ง'), 15000);
    }));
  }
  async playYT(id, pos = 0) {
    this.init(); this.kind = 'yt'; this.videoId = id; this.ytState = -1; this.bpm = 120; this.synced = false; this.anchor = null; this.taps = []; this.offs = [];
    document.getElementById('ytbox').hidden = false;
    await this.loadAPI();
    if (this.kind !== 'yt' || this.videoId !== id) return;
    if (this.yt) { if (this.ytReady) this.yt.loadVideoById({ videoId: id, startSeconds: pos }); return; }
    this.yt = new YT.Player('ytplayer', {
      width: 320, height: 200, videoId: id, playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: Math.floor(pos), origin: location.origin },
      events: {
        onReady: () => {
          this.ytReady = true;
          if (this.kind !== 'yt') this.yt.stopVideo();
          else if (this.videoId !== id) this.yt.loadVideoById(this.videoId);
          else this.yt.playVideo();
        },
        onStateChange: e => { this.ytState = e.data; this.offs = []; if (e.data === 0 && this.kind === 'yt') this.yt.playVideo(); },
        onError: e => this.onError?.([101, 150].includes(e.data) ? 'เจ้าของคลิปนี้ไม่ให้เล่นนอก YouTube ลองลิงก์อื่น' : 'เล่นคลิปนี้ไม่ได้ ลองลิงก์อื่น'),
      },
    });
  }
  stopYT() { document.getElementById('ytbox').hidden = true; if (this.ytReady) this.yt.stopVideo(); }
  setLevel(v) {
    this.level = v;
    const vol = Math.round(100 * this.volume * this.main * v);
    if (this.ytReady && this.kind === 'yt' && vol !== this.lastVol) this.yt.setVolume((this.lastVol = vol));
  }
  snapshot() {
    if (this.kind === 'yt') return { kind: 'yt', id: this.videoId, pos: this.ytReady ? this.yt.getCurrentTime() || 0 : 0, ...(this.synced && this.anchor !== null ? { bpm: this.bpm, a: this.anchor } : {}) };
    return this.kind === 'syn' ? { kind: 'syn', i: this.songIndex } : { kind: 'off' };
  }
}
