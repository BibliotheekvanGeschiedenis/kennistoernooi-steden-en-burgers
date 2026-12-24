/* =================== Geluid =================== */
const SND = {
  ctx: null, on: store('sound') !== false,
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); MUSIC.start(); },
  tone(f, d, type, vol, t0) { if (!this.on || !this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (t0 || 0); o.type = type || 'square'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02); },
  noise(d, vol, t0, freq) { if (!this.on || !this.ctx) return; const c = this.ctx, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900; const g = c.createGain(); g.gain.value = vol || .5; s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + (t0 || 0)); },
  tick(fast) { this.noise(.03, fast ? .5 : .25, 0, fast ? 3200 : 1800); this.tone(fast ? 520 : 390, .04, 'triangle', .06); },  // ratel van de windas
  good() { this.tone(587, .12, 'triangle', .16); this.tone(880, .22, 'triangle', .16, .1); },
  bad() { this.tone(140, .22, 'sawtooth', .07); },
  shoot() { this.tone(210, .16, 'triangle', .3); this.tone(95, .25, 'triangle', .25); this.noise(.22, .35, .02, 4200); this.noise(.18, .9, .2, 500); this.tone(82, .3, 'sine', .35, .2); this.tone(1250, .25, 'triangle', .07, .2); },
  win() { [[587, 0], [587, .14], [587, .28], [880, .42], [784, .7], [880, .84]].forEach(([f, t]) => { this.tone(f, .3, 'sawtooth', .05, t); this.tone(f / 2, .3, 'square', .03, t); }); },
  go() { this.tone(587, .1, 'triangle', .14); }
};
/* Muziek: zelfgeschreven dansmelodie (estampie, D-dorisch, 6/8) met doedelzakbourdon, luit en trommel.
   Uitgangspunt: aan op de docentlaptop en bij lokaal spelen, uit op leerlinglaptops. */
const MUSIC = {
  student: false, timer: null, tempo: 1, bus: null, i: 0, t: 0,
  // [noot (halve tonen vanaf D4), lengte in achtsten]
  A: [[7,2],[5,1],[3,2],[5,1], [7,1],[8,1],[7,1],[5,3], [3,2],[2,1],[0,2],[2,1], [3,1],[5,1],[3,1],[2,3],
      [7,2],[5,1],[3,2],[5,1], [7,1],[9,1],[10,1],[9,3], [7,1],[5,1],[3,1],[2,2],[-2,1], [0,6]],
  B: [[12,2],[10,1],[9,2],[10,1], [12,1],[10,1],[9,1],[7,3], [9,2],[7,1],[5,2],[7,1], [9,1],[7,1],[5,1],[3,3],
      [12,2],[10,1],[9,2],[7,1], [5,1],[7,1],[9,1],[7,3], [5,1],[3,1],[2,1],[0,1],[2,1],[-2,1], [0,6]],
  wanted() { const s = store('music'); return s === null ? !this.student : s; },
  label() { return this.wanted() ? '🎵' : '<span style="opacity:.4">🎵</span>'; },
  toggle() { store('music', !this.wanted()); this.start(); },
  start() {
    const c = SND.ctx;
    if (!this.wanted()) { if (this.timer) { clearInterval(this.timer); this.timer = null; this.bus.gain.setTargetAtTime(0, c.currentTime, .1); try { speechSynthesis.cancel(); } catch (e) {} const b = this.bus; setTimeout(() => b.disconnect(), 800); } return; }
    if (this.timer || !c) return;
    this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.gain.setTargetAtTime(.5, c.currentTime, .6); this.bus.connect(c.destination);
    for (const [f, v] of [[146.83, .035], [220, .02], [73.42, .04]]) { const o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 700; g.gain.value = v; o.connect(l).connect(g).connect(this.bus); o.start(); this.bus._o = (this.bus._o || []).concat(o); }
    this.seq = [...this.A, ...this.A, ...this.B, ...this.B]; this.i = 0; this.t = c.currentTime + .15; this.beat = 0; this.next = this.t;
    this.timer = setInterval(() => this.fill(), 60);
  },
  pluck(f, t, d) { const c = SND.ctx; for (const [mul, v, ty] of [[1, .16, 'triangle'], [1, .045, 'sawtooth'], [2, .03, 'triangle']]) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = ty; o.frequency.value = f * mul; l.type = 'lowpass'; l.frequency.value = 2400; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + d + .12); o.connect(l).connect(g).connect(this.bus); o.start(t); o.stop(t + d + .15); } },
  drum(t, hard) { const c = SND.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(hard ? 130 : 190, t); o.frequency.exponentialRampToValueAtTime(hard ? 55 : 110, t + .12); g.gain.setValueAtTime(hard ? .3 : .12, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(this.bus); o.start(t); o.stop(t + .18); },
  fill() {
    const c = SND.ctx; if (c.state !== 'running') return; if (this.t < c.currentTime - .5) { this.next += c.currentTime + .05 - this.t; this.t = c.currentTime + .05; }
    while (this.t < c.currentTime + .25) {
      const e = .19 / this.tempo, [n, len] = this.seq[this.i]; this.pluck(293.66 * Math.pow(2, n / 12), this.t, len * e * .9);
      for (let k = 0; k < len; k++, this.beat++) { const b = this.beat % 6; if (b === 0) this.drum(this.t + k * e, true); else if (b === 3 || b === 5) this.drum(this.t + k * e, false); }
      this.t += len * e; this.i = (this.i + 1) % this.seq.length;
    }
  }
};
function soundButtons(id) { return `<button class="btn sm g" id="${id}" title="Geluid aan/uit">${SND.on ? '🔊' : '🔇'}</button><button class="btn sm g" id="${id}M" title="Muziek en omroeper aan/uit">${MUSIC.label()}</button>`; }
function bindSound(id) {
  const s = document.getElementById(id), m = document.getElementById(id + 'M');
  s.onclick = () => { SND.on = !SND.on; store('sound', SND.on); s.textContent = SND.on ? '🔊' : '🔇'; };
  m.onclick = () => { MUSIC.toggle(); m.innerHTML = MUSIC.label(); };
}
/* Middelnederlands tellen; say = uitspraakspelling voor de voorleesstem van de browser */
const MNL = ['', 'een', 'twee', 'drie', 'viere', 'vive', 'sesse', 'sevene', 'achte', 'neghene', 'tiene', 'elleve', 'twaleve', 'dertiene', 'viertiene', 'vijftiene', 'sestiene', 'seventiene', 'achtiene', 'neghentiene'];
const MNL_SAY = {1: 'één', 5: 'vieve', 6: 'sesse', 7: 'zevene', 9: 'negene'};
function mnl(n) { if (n < 20) return MNL[n] || ''; const t = {2: 'twintich', 3: 'dertich', 4: 'viertich'}[Math.floor(n / 10)] || 'vijftich'; return n % 10 ? MNL[n % 10] + ' ende ' + t : t; }
function herald(n) { // stem telt mee, alleen als de browser een Nederlandse stem heeft
  if (!SND.on || !MUSIC.wanted() || !window.speechSynthesis) return;
  try { const v = speechSynthesis.getVoices().find(x => /^nl/i.test(x.lang)); if (!v) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(typeof n === 'string' ? n : (MNL_SAY[n] || MNL[n])); u.voice = v; u.lang = v.lang; u.rate = 1.15; u.pitch = .7; speechSynthesis.speak(u); } catch (e) {}
}
document.addEventListener('pointerdown', () => SND.init(), {capture: true});
document.addEventListener('keydown', () => SND.init(), {capture: true});
