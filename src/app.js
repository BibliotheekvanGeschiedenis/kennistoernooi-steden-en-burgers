// Eigen vragenlijst van deze laptop; oudere lijsten zonder deelvraag worden aangevuld vanuit de standaardlijst
function loadQuestions() {
  try {
    const q = JSON.parse(localStorage.getItem('ktsb_questions'));
    if (Array.isArray(q) && q.length >= 5 && q.every(x => x && x.q && Array.isArray(x.a) && x.a.length)) { const dv = new Map(DEFAULT_QUESTIONS.map(x => [x.q, x.d])); return q.map(x => Object.assign({}, x, {d: x.d != null ? x.d : (dv.get(x.q) || 0)})); }
  } catch (e) {}
  return cloneQs(DEFAULT_QUESTIONS);
}
function cloneQs(l) { return l.map(x => Object.assign({}, x, {a: x.a.slice()})); }
let QUESTIONS = loadQuestions();
'use strict';
/* =================== Basis =================== */
const APP_PREFIX = 'ktsteden1050-v1-';
const VERSION = '1.2';
const app = document.getElementById('app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now = () => performance.now();
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CATS = {P:'Persoon of groep', G:'Gebeurtenis of plaats', B:'Begrip', J:'Jaartal of eeuw', K:'Kenmerkend aspect'};
const PARTS = {1: 'Deelvraag 1: opkomst van de burgerij (1050–1302)', 2: 'Deelvraag 2: burgerij en vorsten (1302–1602)', 3: 'Deelvraag 3: de Gouden Eeuw (1602–1700)', 0: 'Eigen vragen'};
const MIN_QS = 10;
function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('ktsb_' + k)); localStorage.setItem('ktsb_' + k, JSON.stringify(v)); } catch (e) { return null; } }
function toast(msg, ms) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms || 2500); }
function heartsHtml(l, tot) { let s = ''; for (let i = 0; i < tot; i++) s += i < l ? '♥' : '<span class="lost">♥</span>'; return s; }

/* =================== Vragenkeuze van de docent =================== */
let QPICK = Object.assign({d: [1, 2, 3, 0], c: Object.keys(CATS)}, store('qpick') || {}); // welke deelvragen en soorten meedoen
function qActive(q, pick) { pick = pick || QPICK; return !q.off && pick.d.includes(+q.d || 0) && pick.c.includes(q.c); }
function activeCount(pick) { return QUESTIONS.filter(q => qActive(q, pick)).length; }
const QLOG = {stat: new Map(), wrong: []}; // resultaten van dit toernooi (alleen op de docentlaptop)
function logQ(q, ok, text, name) {
  const s = QLOG.stat.get(q.q) || {q: q.q, a: q.a[0], ok: 0, bad: 0}; s[ok ? 'ok' : 'bad']++; QLOG.stat.set(q.q, s);
  if (!ok && text && !QLOG.wrong.some(w => w.q === q.q && akey(w.text) === akey(text))) { QLOG.wrong.unshift({q: q.q, a: q.a[0], text, name}); QLOG.wrong.length = Math.min(QLOG.wrong.length, 60); }
}
function saveQuestions(list) { QUESTIONS = list; try { localStorage.setItem('ktsb_questions', JSON.stringify(list)); return true; } catch (e) { return false; } }

/* =================== Nakijken =================== */
function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
const STOP = new Set(['de','het','een','van','der','den','the','in','op','t']);
function akey(s) { return norm(s).split(' ').filter(w => w && !STOP.has(w)).join(''); }
function lev(a, b) {
  if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
  let p = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
function checkAnswer(input, q) {
  const k = akey(input); if (!k) return false;
  if (q.a.every(v => /^\d{4}$/.test(v))) { const ys = [...new Set(String(input).match(/\d{4}/g) || [])]; return ys.length === 1 && q.a.includes(ys[0]); }
  if (q.a.some(v => /^\d{1,2}e?$/.test(v))) { const c = x => akey(x).replace(/eeuw$/, ''); return q.a.some(v => c(v) === c(input)); } // eeuwen: exact
  if (q.a.some(v => akey(v) === k)) return true;
  if (QUESTIONS.some(o => o !== q && o.a.some(v => akey(v) === k))) return false; // precies het antwoord op een andere vraag (Utrecht/Atrecht) is geen typefout
  for (const v of q.a) {
    const kv = akey(v); if (!kv) continue;
    if (kv.length <= 3) { if (k === kv || norm(input).split(' ').includes(norm(v))) return true; continue; }
    const tol = kv.length >= 9 ? 2 : (kv.length >= 5 ? 1 : 0);
    if (lev(k, kv) <= tol) return true;
    if (k.includes(kv) && (q.m === 'c' || k.length <= kv.length + 12)) return true;
    if (q.m === 'c') { // ruime controle: ook met spelfout binnen de zin
      for (let i = 0; i + kv.length - 1 <= k.length; i++) if (lev(k.substr(i, kv.length), kv) <= tol) return true;
    }
  }
  return false;
}

/* =================== Duel-engine (draait op host of lokaal) =================== */
const COUNT_MS = 800; // duur van één tel bij het aftellen
class Duel { // 2, 3 of 4 spelers; de beurt gaat met de klok mee, wie geen levens meer heeft valt af
  constructor(o) {
    this.id = o.id; this.label = o.label || ''; this.players = o.players; // [{pid,name,av}]
    this.secs = o.settings.secs; this.maxLives = o.settings.lives; this.weapon = o.settings.weapon;
    const N = this.players.length; this.lives = Array(N).fill(this.maxLives); this.holder = rnd(N); this.from = -1; this.phase = 'countdown'; this.phaseEnd = now() + 5 * COUNT_MS;
    this.deadline = 0; this.q = null; this.usedQ = new Set(); this.usedA = new Set(); this.lastWrong = ''; this.reveal = ''; this.winner = -1;
    this.ev = 'start'; this.seq = 0; this.onChange = o.onChange || (() => {}); this.seen = o.seen || this.players.map(() => new Set()); this.final = !!o.final;
    this.stats = this.players.map(() => ({ok: 0, bad: 0})); this.lastOk = '';
    this.emit('start');
  }
  pick() {
    const seen = this.seen[this.holder];
    const on = QUESTIONS.map((q, i) => qActive(q) ? i : -1).filter(i => i >= 0), all = on.length ? on : QUESTIONS.map((_, i) => i);
    if (all.every(i => this.usedQ.has(i))) { this.usedQ.clear(); this.usedA.clear(); }
    const pools = [i => !this.usedQ.has(i) && !this.usedA.has(akey(QUESTIONS[i].a[0])) && !seen.has(i), i => !this.usedQ.has(i) && !this.usedA.has(akey(QUESTIONS[i].a[0])), i => !this.usedQ.has(i), () => true];
    let cand = [];
    for (const f of pools) { cand = all.filter(f); if (cand.length) break; }
    const i = cand[rnd(cand.length)]; this.usedQ.add(i); this.usedA.add(akey(QUESTIONS[i].a[0])); seen.add(i); this.q = QUESTIONS[i]; this.qi = i;
  }
  alive() { return this.lives.map((l, i) => l > 0 ? i : -1).filter(i => i >= 0); }
  nextAlive(i) { const N = this.players.length; for (let k = 1; k <= N; k++) { const j = (i + k) % N; if (this.lives[j] > 0) return j; } return i; }
  finish() { this.winner = this.alive()[0]; this.phase = 'over'; this.emit('over'); }
  emit(ev) { this.ev = ev; this.seq++; this.onChange(this, ev); }
  turnMs() { // basistijd + extra tijd voor lange antwoorden en lange vragen
    const L = akey(this.q.a[0]).length, Q = this.q.q.length;
    return Math.round((this.secs + Math.min(8, Math.max(0, L - 5) * 0.4) + Math.min(3, Math.max(0, Q - 60) * 0.05)) * 1000);
  }
  newTurn(t, ev) { this.pick(); this.phase = 'play'; this.turnTotal = this.turnMs(); this.deadline = t + this.turnTotal; this.lastWrong = ''; this.reveal = ''; this.emit(ev); }
  tick(t) {
    if (this.phase === 'countdown' && t >= this.phaseEnd) this.newTurn(t, 'go');
    else if (this.phase === 'play' && t >= this.deadline) { logQ(this.q, false); this.lives[this.holder]--; this.phase = 'boom'; this.reveal = this.q.a[0]; this.phaseEnd = t + 3600; this.emit('boom'); }
    else if (this.phase === 'boom' && t >= this.phaseEnd) {
      if (this.alive().length < 2) this.finish();
      else { this.holder = this.nextAlive(this.holder); this.phase = 'countdown'; this.phaseEnd = t + 3 * COUNT_MS; this.q = null; this.emit('countdown'); }
    }
  }
  answer(idx, text) {
    if (this.phase !== 'play' || idx !== this.holder) return;
    text = String(text || '').slice(0, 80); if (!text.trim()) return;
    if (checkAnswer(text, this.q)) { this.stats[idx].ok++; logQ(this.q, true); this.lastOk = text; this.from = this.holder; this.holder = this.nextAlive(this.holder); this.newTurn(now(), 'correct'); }
    else { this.stats[idx].bad++; logQ(this.q, false, text, this.players[idx].name); this.lastWrong = text; this.emit('wrong'); }
  }
  skip(idx) { if (this.phase !== 'play' || idx !== this.holder) return; const before = this.turnTotal; this.pick(); this.turnTotal = this.turnMs(); this.deadline += Math.max(0, this.turnTotal - before); this.lastWrong = ''; this.emit('skip'); }
  forfeit(idx) { if (this.phase === 'over' || !(this.lives[idx] > 0)) return; this.lives[idx] = 0; if (this.alive().length < 2) return this.finish(); if (idx === this.holder && this.phase !== 'boom') { this.holder = this.nextAlive(idx); this.phase = 'countdown'; this.phaseEnd = now() + 3 * COUNT_MS; this.q = null; this.emit('countdown'); } else this.emit('forfeit'); }
  view() {
    const t = now();
    return {id: this.id, label: this.label, weapon: this.weapon, players: this.players.map(p => ({name: p.name, av: p.av})), lives: this.lives.slice(), maxLives: this.maxLives,
      holder: this.holder, from: this.from, phase: this.phase, q: this.q ? this.q.q : '', cat: this.q ? CATS[this.q.c] : '', tLeft: Math.max(0, Math.round((this.phase === 'play' ? this.deadline : this.phaseEnd) - t)),
      tTotal: this.turnTotal || this.secs * 1000, lastWrong: this.lastWrong, lastOk: this.ev === 'correct' ? this.lastOk : '', reveal: this.reveal, winner: this.winner, ev: this.ev, seq: this.seq};
  }
}
const ACTIVE_DUELS = new Set();
setInterval(() => { const t = now(); for (const d of ACTIVE_DUELS) { d.tick(t); if (d.phase === 'over') ACTIVE_DUELS.delete(d); } }, 50);

/* =================== Duel-weergave =================== */
const SEATS = {2: ['l', 'r'], 3: ['l', 'r rb', 'r'], 4: ['l', 'l lb', 'r rb', 'r']};
class DuelView {
  // mode: 'player' (eigen laptop), 'local' (twee spelers één laptop), 'spec' (kijker/bord)
  constructor(root, o) {
    this.o = o; this.mode = o.mode; this.v = null; this.lastSeq = -1; this.lastSec = -1; this.sound = o.sound !== false;
    const el = this.el = document.createElement('div'); el.className = 'duel' + (o.big ? ' big' : '');
    el.innerHTML = `<div class="dlabel"></div><div class="arena"><div class="weapon"><img class="pix" alt=""></div><div class="count"></div></div>
      <div class="qbox"><div class="cat"></div><div class="q"></div><div class="wrong"></div></div>
      <div class="timer"><div class="bar"></div><span class="secs"></span></div>
      <div class="inrow ${this.mode === 'spec' ? 'hidden' : ''}"><input class="ans" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Typ je antwoord en druk op Enter"><button class="btn ok">OK</button><button class="btn g pass" title="Nieuwe vraag; de tijd loopt door">Pas</button></div>
      <div class="status"></div><div class="overlay hidden"></div>`;
    root.appendChild(el);
    this.$ = s => el.querySelector(s);
    this.inp = this.$('.ans');
    const submit = () => { const t = this.inp.value; if (!t.trim()) return; this.o.onAnswer && this.o.onAnswer(t, this.v ? this.v.holder : 0); };
    this.inp.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
    this.$('.ok').onclick = submit;
    this.$('.pass').onclick = () => { this.o.onSkip && this.o.onSkip(this.v ? this.v.holder : 0); this.inp.focus(); };
    this.raf = requestAnimationFrame(() => this.frame());
  }
  destroy() { cancelAnimationFrame(this.raf); this.el.remove(); this.dead = true; }
  canType(v) { return v.phase === 'play' && (this.mode === 'local' || (this.mode === 'player' && v.you === v.holder)); }
  update(v) {
    const prev = this.v; this.v = v; v.recv = now();
    const $ = this.$, N = v.players.length, ar = $('.arena');
    if (this.n !== N) { // plaatsen voor 2, 3 of 4 ridders, met de klok mee vanaf linksvoor
      this.n = N; ar.classList.toggle('many', N > 2); ar.style.backgroundImage = 'url(' + sceneryURL() + ')'; ar.querySelectorAll('.pl').forEach(e => e.remove());
      SEATS[N].forEach((seat, i) => { const d = document.createElement('div'); d.className = 'pl p' + i + ' ' + seat; d.innerHTML = '<div class="hearts"></div><img class="av pix" alt=""><div class="nm"></div>'; ar.appendChild(d); });
    }
    this.left = i => SEATS[N][i][0] === 'l'; this.back = i => SEATS[N][i].endsWith('b');
    $('.dlabel').textContent = v.label || '';
    for (let i = 0; i < N; i++) {
      const pl = $('.p' + i), p = v.players[i];
      const img = pl.querySelector('img'); const src = avatarURL(p.av); if (img.getAttribute('src') !== src) img.src = src;
      pl.querySelector('.nm').textContent = p.name + (this.mode === 'player' && v.you === i ? ' (jij)' : '');
      pl.querySelector('.hearts').innerHTML = heartsHtml(v.lives[i], v.maxLives);
      pl.classList.toggle('hold', v.holder === i && v.phase !== 'over'); pl.classList.toggle('dead', v.lives[i] <= 0 && !(v.phase === 'boom' && v.holder === i));
    }
    $('.weapon').style.transform = `translateX(-50%) scaleX(${this.left(v.holder) ? -1 : 1}) rotate(${this.back(v.holder) ? -13 : 0}deg)`;
    $('.cat').textContent = v.q ? v.cat : '';
    { const qt = v.phase === 'play' || v.phase === 'boom' ? v.q : ''; const qh = esc(qt).replace(/_{3,}/g, '<span class="blank">?</span>'); if ($('.q').dataset.h !== qh) { $('.q').innerHTML = qh; $('.q').dataset.h = qh; } }
    $('.wrong').textContent = v.lastWrong ? '✗ ' + v.lastWrong : (v.lastOk ? '' : '');
    const can = this.canType(v);
    this.inp.disabled = !can; this.$('.ok').disabled = !can; this.$('.pass').disabled = !can;
    const holderName = v.players[v.holder].name;
    let st = '';
    if (v.phase === 'play') st = this.mode === 'player' ? (v.you === v.holder ? '🎯 De schutter richt op jou! Snel antwoorden.' : (v.lives[v.you] > 0 ? 'Wacht… ' : 'Je ligt eruit. ') + holderName + ' moet antwoorden.') : 'Beurt: ' + holderName;
    $('.status').textContent = st;
    // gebeurtenissen (één keer per seq)
    if (v.seq !== this.lastSeq) {
      const first = this.lastSeq === -1; this.lastSeq = v.seq;
      if (!first || v.ev === 'start') this.event(v, prev);
      if (can && ['go','correct','skip','start','countdown'].includes(v.ev)) { this.inp.value = ''; }
      if (can) setTimeout(() => { if (!this.inp.disabled) this.inp.focus(); }, 30);
    }
    this.overlay(v);
  }
  event(v, prev) {
    const snd = this.sound;
    if (v.ev === 'correct') { if (snd) SND.good(); if (v.from >= 0) this.flash(v.from, '#5fbf4a'); }
    if (v.ev === 'wrong') { if (snd) SND.bad(); if (this.canType(v)) { this.inp.classList.remove('shake'); void this.inp.offsetWidth; this.inp.classList.add('shake'); this.inp.select(); } }
    if (v.ev === 'go') { }
    if (v.ev === 'boom') { if (snd) SND.shoot(); this.shoot(v.holder); }
    if (v.ev === 'over') { if (snd) SND.win(); }
  }
  flash(i, col) { const pl = this.$('.p' + i); pl.animate([{filter: 'drop-shadow(0 0 0 ' + col + ')'}, {filter: 'drop-shadow(0 0 14px ' + col + ')'}, {filter: 'none'}], {duration: 500}); }
  shoot(i) { // de schutter schiet zijn pijl op ridder i
    const ar = this.$('.arena'), pl = this.$('.p' + i), r = ar.getBoundingClientRect(), pr = pl.querySelector('.av').getBoundingClientRect(), wr = this.$('.weapon').getBoundingClientRect();
    const dir = this.left(i) ? -1 : 1, cx = pr.left - r.left + pr.width / 2, cy = pr.top - r.top + pr.height * .5;
    const gx = (dir < 0 ? wr.left : wr.right) - r.left, gy = wr.top - r.top + wr.height * (this.back(i) ? .3 : .43);
    const b = document.createElement('div'); b.className = 'bolt'; b.style.cssText = `left:${gx}px;top:${gy}px`; ar.appendChild(b);
    const rot = Math.atan2(cy - gy, cx - gx) * 180 / Math.PI;
    b.animate([{transform: `translate(-50%,-50%) rotate(${rot}deg)`}, {transform: `translate(calc(-50% + ${cx - gx}px), calc(-50% + ${cy - gy}px)) rotate(${rot}deg)`}], {duration: 200, fill: 'both'}).onfinish = () => {
      b.remove(); pl.classList.remove('hit'); void pl.offsetWidth; pl.classList.add('hit');
      this.burst(ar, cx, cy, 30, ['#8a5a2e', '#c9b27a', '#dfe5ea', '#9aa3ad', '#d9a51f']);
      this.el.classList.remove('shakeall'); void this.el.offsetWidth; this.el.classList.add('shakeall');
    };
  }
  burst(ar, cx, cy, n, cols) {
    for (let k = 0; k < n; k++) {
      const p = document.createElement('div'); p.className = 'fxp'; const s = 8 + rnd(14); p.style.cssText = `left:${cx}px;top:${cy}px;width:${s}px;height:${s}px;background:${cols[rnd(cols.length)]}`; ar.appendChild(p);
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 140;
      p.animate([{transform: 'translate(-50%,-50%)', opacity: 1}, {transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px))`, opacity: 0}], {duration: 700 + rnd(500), easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards'}).onfinish = () => p.remove();
    }
  }
  overlay(v) {
    const ov = this.$('.overlay'); let html = '';
    const names = v.players.map(p => esc(p.name)).join(' vs ');
    if (v.phase === 'countdown') { const s = Math.max(1, Math.ceil((v.tLeft - (now() - v.recv)) / COUNT_MS)); html = `<div class="medtxt">${v.ev === 'start' ? names : 'Volgende ronde'}</div><div class="bigtxt">${MNL[Math.min(s, 5)]}</div><div class="medtxt">De schutter richt eerst op ${esc(v.players[v.holder].name)}</div>`; if (this.lastCount !== s) { this.lastCount = s; if (this.sound) { SND.go(); herald(Math.min(s, 5)); } } }
    else if (v.phase === 'boom') { if (now() - v.recv > 900 || v.tLeft < 2700) html = `<div class="bigtxt">Gheraect!</div><div class="medtxt">${esc(v.players[v.holder].name)} ${v.lives[v.holder] > 0 ? 'verliest een leven' : (v.players.length > 2 && v.lives.filter(l => l > 0).length > 1 ? 'valt af' : 'verliest het laatste leven')}</div><div class="medtxt" style="color:#9fe28b">Goed antwoord: ${esc(v.reveal)}</div>`; }
    else if (v.phase === 'over') { const wn = v.players[v.winner]; const me = this.mode === 'player' ? (v.you === v.winner ? 'Je hebt gewonnen! 🏆' : 'Helaas, je hebt verloren.') : ''; html = `<img class="pix" src="${avatarURL(wn.av)}" style="height:120px"><div class="bigtxt">${esc(wn.name)} wint!</div><div class="medtxt">${me}</div>`; }
    if (v.phase !== 'countdown') this.lastCount = -1; ov.classList.toggle('hidden', !html);
    if (html && ov.dataset.h !== html) { ov.innerHTML = html; ov.dataset.h = html; }
  }
  frame() {
    if (this.dead) return; this.raf = requestAnimationFrame(() => this.frame());
    const v = this.v; if (!v) return;
    const left = Math.max(0, v.tLeft - (now() - v.recv));
    const bar = this.$('.bar'), secs = this.$('.secs'), w = this.$('.weapon'), cnt = this.$('.count'); let stage = 0;
    if (v.phase === 'play') {
      const f = left / v.tTotal; bar.style.width = (f * 100) + '%'; bar.style.background = f > .5 ? '#5fbf4a' : (f > .25 ? '#f2c230' : '#e04545');
      const s = Math.ceil(left / 1000); secs.textContent = mnl(s) + ' · ' + s; stage = f > .75 ? 0 : (f > .5 ? 1 : 2); if (this.sound) MUSIC.tempo = f > .5 ? 1 : (f > .25 ? 1.12 : 1.28);
      cnt.textContent = s > 0 && s <= 5 ? MNL[s] : '';
      if (s !== this.lastSec && s > 0) { this.lastSec = s; if (this.sound) { SND.tick(s <= 3); if (s <= 5) herald(s); } }
      w.classList.toggle('danger', s <= 3);
    } else {
      bar.style.width = v.phase === 'over' ? '0' : '100%'; bar.style.background = '#5d6075'; secs.textContent = ''; this.lastSec = -1; w.classList.remove('danger');
      if (this.sound) MUSIC.tempo = 1; stage = v.phase === 'boom' ? 3 : 0; cnt.textContent = v.phase === 'boom' ? 'Sciet!' : '';
      if (v.phase === 'countdown' || v.phase === 'boom') this.overlay(v);
    }
    if (this.stage !== stage) { this.stage = stage; w.querySelector('img').src = shooterURL(stage); }
  }
}

/* =================== Verbindingslaag (PeerJS, met testmodus) =================== */
function makePeer(id) {
  const opts = {debug: 1};
  return id ? new Peer(id, opts) : new Peer(opts);
}
// Testmodus zonder internet: open bestand met #mock in meerdere tabbladen van dezelfde browser.
if (location.hash.includes('mock')) {
  const bc = new BroadcastChannel('ktsb-mock'); const peers = {}; const pending = {};
  class MEm { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } fire(e, ...a) { (this.h[e] || []).forEach(f => f(...a)); } }
  class MConn extends MEm { constructor(peer, other, cid) { super(); this.peer = other; this.cid = cid; this.me = peer; this.open = false; } send(d) { bc.postMessage({k: 'data', to: this.peer, cid: this.cid, d: JSON.parse(JSON.stringify(d))}); } close() { if (!this.open) return; this.open = false; bc.postMessage({k: 'close', to: this.peer, cid: this.cid}); this.fire('close'); } }
  class MPeer extends MEm {
    constructor(id) { super(); if (typeof id === 'object') id = null; this.id = id || 'm' + Math.random().toString(36).slice(2, 10); this.conns = {}; this.disconnected = false; pending[this.id] = this;
      setTimeout(() => { bc.postMessage({k: 'who', id: this.id}); setTimeout(() => { delete pending[this.id]; if (this.taken || peers[this.id]) this.fire('error', {type: 'unavailable-id'}); else { peers[this.id] = this; this.fire('open', this.id); } }, 150); }, 30); }
    connect(other) { const cid = Math.random().toString(36).slice(2); const c = new MConn(this, other, cid); this.conns[cid] = c; bc.postMessage({k: 'conn', to: other, from: this.id, cid}); c._t = setTimeout(() => { if (!c.open) this.fire('error', {type: 'peer-unavailable', message: 'Could not connect to peer ' + other}); }, 1500); return c; }
    destroy() { Object.values(this.conns).forEach(c => c.close()); delete peers[this.id]; this.destroyed = true; }
    reconnect() {}
  }
  bc.onmessage = e => { const m = e.data;
    if (m.k === 'who') { if (peers[m.id]) bc.postMessage({k: 'taken', id: m.id}); return; }
    if (m.k === 'taken') { if (pending[m.id]) pending[m.id].taken = true; return; }
    const p = peers[m.to]; if (!p) return;
    if (m.k === 'conn') { const c = new MConn(p, m.from, m.cid); p.conns[m.cid] = c; c.open = true; bc.postMessage({k: 'ack', to: m.from, cid: m.cid}); p.fire('connection', c); setTimeout(() => c.fire('open'), 10); }
    if (m.k === 'ack') { const c = p.conns[m.cid]; if (c) { c.open = true; clearTimeout(c._t); c.fire('open'); } }
    if (m.k === 'data') { const c = p.conns[m.cid]; if (c && c.open) c.fire('data', m.d); }
    if (m.k === 'close') { const c = p.conns[m.cid]; if (c && c.open) { c.open = false; c.fire('close'); } }
  };
  window.Peer = MPeer; window.__MOCK = true;
}
function waitFor(em, ok, bad, ms) { return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); em.on(ok, x => { clearTimeout(t); res(x); }); if (bad) em.on(bad, e => { clearTimeout(t); rej(e); }); }); }

/* =================== Relay-route: MQTT via WebSocket (fallback als PeerJS niet werkt) =================== */
const NO_PEERJS = location.hash.includes('nopeer');
const RELAY_BROKERS = (() => {
  const m = location.hash.match(/relay=([^&]+)/); if (m) return decodeURIComponent(m[1]).split(',').map(url => ({url}));
  if (location.hash.includes('mock')) return [];
  return [
    {url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public', name: 'shiftr.io'},
    {url: 'wss://broker.emqx.io:8084/mqtt', name: 'EMQX'},
    {url: 'wss://broker.hivemq.com:8884/mqtt', name: 'HiveMQ'},
    {url: 'wss://test.mosquitto.org:8081/mqtt', name: 'Mosquitto'}];
})();
const TOPIC = 'ktsteden1050/v1/';
const _te = new TextEncoder(), _td = new TextDecoder();
const mStr = s => { const b = _te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function mPkt(type, body) { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0); const out = new Uint8Array(1 + len.length + body.length); out[0] = type; out.set(len, 1); out.set(body, 1 + len.length); return out; }
class Em { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } fire(e, ...a) { (this.h[e] || []).slice().forEach(f => { try { f(...a); } catch (x) { console.error(x); } }); } }
class Mqtt extends Em {
  constructor(b) { super(); this.b = b; this.open = false; this.buf = new Uint8Array(0); this.pid = 1; }
  connect(timeout) {
    return new Promise((res, rej) => {
      let done = false; const fin = (ok, e) => { if (done) return; done = true; clearTimeout(t); if (ok) res(this); else { this.close(); rej(e); } };
      const t = setTimeout(() => fin(false, new Error('timeout')), timeout || 8000);
      let ws; try { ws = new WebSocket(this.b.url, ['mqtt']); } catch (e) { return fin(false, e); }
      this.ws = ws; ws.binaryType = 'arraybuffer';
      ws.onopen = () => {
        const cid = 'ktc' + Math.random().toString(36).slice(2, 14); const u = this.b.user, p = this.b.pass;
        const body = [...mStr('MQTT'), 4, 0x02 | (u ? 0x80 : 0) | (p ? 0x40 : 0), 0, 30, ...mStr(cid), ...(u ? mStr(u) : []), ...(p ? mStr(p) : [])];
        ws.send(mPkt(0x10, body));
      };
      ws.onerror = () => fin(false, new Error('websocket'));
      ws.onclose = () => { const was = this.open; this.open = false; clearInterval(this.ka); fin(false, new Error('closed')); if (was) this.fire('close'); };
      ws.onmessage = ev => this.recv(new Uint8Array(ev.data), fin);
    });
  }
  recv(chunk, fin) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
    for (;;) {
      const buf = this.buf; if (buf.length < 2) return;
      let len = 0, mult = 1, i = 1, byte; do { if (i >= buf.length) return; byte = buf[i++]; len += (byte & 127) * mult; mult *= 128; } while (byte & 128);
      if (buf.length < i + len) return;
      const type = buf[0], pkt = buf.slice(i, i + len); this.buf = buf.slice(i + len);
      const kind = type >> 4;
      if (kind === 2) { if (pkt[1] === 0) { this.open = true; this.ka = setInterval(() => this.raw(new Uint8Array([0xC0, 0])), 20000); fin(true); } else fin(false, new Error('connack ' + pkt[1])); }
      else if (kind === 3) {
        const qos = (type >> 1) & 3, tl = (pkt[0] << 8) | pkt[1], topic = _td.decode(pkt.slice(2, 2 + tl)); let msg = null;
        try { msg = JSON.parse(_td.decode(pkt.slice(2 + tl + (qos ? 2 : 0)))); } catch (e) {}
        if (msg) this.fire('msg', topic, msg);
      }
    }
  }
  raw(a) { try { if (this.ws && this.ws.readyState === 1) this.ws.send(a); } catch (e) {} }
  subscribe(topic) { const id = this.pid++ & 0xffff || 1; this.raw(mPkt(0x82, [id >> 8, id & 255, ...mStr(topic), 0])); }
  publish(topic, obj) { const p = _te.encode(JSON.stringify(obj)); const t = mStr(topic); const body = new Uint8Array(t.length + p.length); body.set(t); body.set(p, t.length); this.raw(mPkt(0x30, body)); }
  close() { this.raw(new Uint8Array([0xE0, 0])); try { this.ws && this.ws.close(); } catch (e) {} }
}
class RelayConn extends Em {
  constructor(peer, other, cid, broker) { super(); this.me = peer; this.peer = other; this.cid = cid; this.broker = broker; this.open = false; this.seen = now(); }
  start() { this.open = true; this.seen = now(); this.hb = setInterval(() => { if (now() - this.seen > 16000) this.drop(); else this.pub({k: 'hb', cid: this.cid}); }, 5000); }
  pub(m) { if (this.broker && this.broker.open) this.broker.publish(TOPIC + this.peer, m); }
  send(d) { if (this.open) this.pub({k: 'data', cid: this.cid, d}); }
  drop() { if (!this.open) return; this.open = false; clearInterval(this.hb); delete this.me.conns[this.cid]; this.fire('close'); }
  close() { if (this.open) this.pub({k: 'close', cid: this.cid}); this.drop(); }
}
class RelayPeer extends Em {
  constructor(id) {
    super(); this.id = id || 'r' + Math.random().toString(36).slice(2, 12); this.conns = {}; this.brokers = []; this.open = false; this.disconnected = true; this.tried = 0;
    this.ready = Promise.all(RELAY_BROKERS.map(b => this.connectBroker(b))).then(() => { if (!this.brokers.length && !this.destroyed) this.fire('error', {type: 'network', message: 'Geen relay-server bereikbaar'}); return this.brokers.length; });
  }
  connectBroker(b) {
    return new Mqtt(b).connect(9000).then(m => {
      if (this.destroyed) { m.close(); return; }
      this.brokers.push(m); m.subscribe(TOPIC + this.id); m.on('msg', (t, msg) => this.recv(m, msg));
      m.on('close', () => { this.brokers = this.brokers.filter(x => x !== m); Object.values(this.conns).forEach(c => { if (c.broker === m) c.drop(); }); if (!this.destroyed) setTimeout(() => this.connectBroker(b), 4000); });
      if (!this.open) { this.open = true; this.disconnected = false; this.fire('open', this.id); }
    }).catch(() => {});
  }
  recv(m, msg) {
    const c = this.conns[msg.cid];
    if (msg.k === 'conn') { if (c || !msg.from) return; const n = new RelayConn(this, String(msg.from), msg.cid, m); this.conns[msg.cid] = n; n.start(); m.publish(TOPIC + msg.from, {k: 'ack', cid: msg.cid}); this.fire('connection', n); setTimeout(() => n.fire('open'), 5); return; }
    if (!c) return;
    if (msg.k === 'ack') { if (!c.open) { c.broker = m; clearTimeout(c._t); c.start(); c.fire('open'); } return; }
    if (c.broker !== m) return;
    c.seen = now();
    if (msg.k === 'data') { if (c.open) c.fire('data', msg.d); }
    else if (msg.k === 'close') c.drop();
  }
  connect(other) {
    const cid = Math.random().toString(36).slice(2, 12); const c = new RelayConn(this, other, cid, null); this.conns[cid] = c;
    const go = () => this.brokers.forEach(m => m.publish(TOPIC + other, {k: 'conn', from: this.id, cid}));
    if (this.open) go(); else this.on('open', go);
    c._t = setTimeout(() => { if (!c.open) { delete this.conns[cid]; c.fire('error', {type: 'peer-unavailable'}); this.fire('error', {type: 'peer-unavailable', message: 'relay'}); } }, 9000);
    return c;
  }
  reconnect() {}
  destroy() { this.destroyed = true; Object.values(this.conns).forEach(c => c.close()); this.brokers.forEach(m => m.close()); this.brokers = []; this.open = false; }
}

async function connectionTest(out, code) {
  out.innerHTML = '';
  const line = (txt, cls) => { const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = txt; out.appendChild(d); return d; };
  const set = (l, cls, txt) => { l.className = cls; l.innerHTML = txt; };
  const peers = []; let pjOk = false, directOk = false, relayOk = false;
  try {
    const rtc = !!(window.RTCPeerConnection || window.webkitRTCPeerConnection);
    line(rtc ? '✅ Browser ondersteunt WebRTC' : '⚠️ Deze browser ondersteunt geen WebRTC; alleen de relay-route kan werken.', rtc ? 'ok' : 'warn');
    // Route 1: PeerJS
    const l1 = line('⏳ Route 1: PeerJS-server (0.peerjs.com)…');
    const l3 = line('⏳ Route 2: relay-servers (WebSocket)…');
    const relay = new RelayPeer(); peers.push(relay);
    const pjTask = (async () => {
      if (NO_PEERJS || typeof Peer === 'undefined' || !rtc) { set(l1, 'warn', '⚠️ Route 1 (PeerJS) niet beschikbaar in deze browser'); return; }
      const p1 = makePeer(); peers.push(p1);
      try { await waitFor(p1, 'open', 'error', 20000); pjOk = true; }
      catch (e) { set(l1, 'bad', '❌ Route 1: PeerJS-server reageert niet' + (e && e.type ? ' (' + esc(e.type) + ')' : ' binnen 20 s') + '. De gratis server is soms traag of wordt door het netwerk geblokkeerd.'); return; }
      set(l1, 'warn', '⏳ Route 1: server bereikt, directe verbinding testen…');
      const p2 = makePeer(); peers.push(p2);
      try {
        await waitFor(p2, 'open', 'error', 15000); p2.on('connection', c => c.on('data', d => c.send(d)));
        const c = p1.connect(p2.id, {reliable: true}); await waitFor(c, 'open', 'error', 12000); const t0 = now(); c.send({echo: 1}); await waitFor(c, 'data', null, 6000);
        directOk = true; set(l1, 'ok', '✅ Route 1 (PeerJS, direct) werkt (' + Math.round(now() - t0) + ' ms)');
      } catch (e) { set(l1, 'bad', '❌ Route 1: PeerJS-server bereikbaar, maar een firewall blokkeert de directe verbinding (WebRTC).'); }
    })();
    const relayTask = (async () => {
      const n = await relay.ready; relayOk = n > 0;
      set(l3, relayOk ? 'ok' : 'bad', relayOk ? '✅ Route 2 (relay) werkt: ' + n + ' van ' + RELAY_BROKERS.length + ' servers bereikbaar' : '❌ Route 2: geen relay-server bereikbaar (WebSockets geblokkeerd?)');
    })();
    await Promise.all([pjTask, relayTask]);
    if (code) {
      const l = line('⏳ Docentlaptop met code ' + esc(code) + ' zoeken…');
      const tryHost = (peer, label) => new Promise(res => {
        if (!peer) return res(null);
        const c = peer.connect(APP_PREFIX + code, {reliable: true}); let t0;
        const to = setTimeout(() => res(null), 12000);
        c.on('open', () => { t0 = now(); c.send({t: 'ping', ts: t0}); });
        c.on('data', d => { if (d && d.t === 'pong') { clearTimeout(to); res(label + ', ' + Math.round(now() - t0) + ' ms'); setTimeout(() => { try { c.close(); } catch (e) {} }, 100); } });
        c.on('error', () => { clearTimeout(to); res(null); });
      });
      const pjPeer = directOk ? peers[1] : null;
      const rs = (await Promise.all([tryHost(pjPeer, 'route 1'), relayOk ? tryHost(relay, 'route 2') : null])).filter(Boolean);
      if (rs.length) set(l, 'ok', '✅ Docentlaptop bereikbaar (' + rs.join(' · ') + ')');
      else { set(l, 'bad', '❌ Geen docentlaptop gevonden met code ' + esc(code) + '. Klopt de code en staat het toernooi aan?'); return false; }
    } else line('ℹ️ Vul de toernooicode in om ook de verbinding met de docentlaptop te testen.', 'mut');
    if (directOk || relayOk) { line('<b>Je kunt meedoen' + (directOk ? '' : ' via de relay-route') + '.</b>', 'ok'); return true; }
    if (FRAMED) line('<b>Dit komt waarschijnlijk door het voorbeeldvenster.</b> Download het bestand en open het in Chrome of Edge.', 'warn');
    line('<b>Geen enkele route werkt op dit netwerk.</b> Probeer een hotspot van een telefoon, of speel lokaal op één laptop.', 'bad'); return false;
  } catch (e) { line('❌ Fout: ' + esc(e.message || e.type || e), 'bad'); return false; }
  finally { setTimeout(() => peers.forEach(p => { try { p.destroy(); } catch (e) {} }), 400); }
}

/* =================== Schermen: start =================== */
const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const FRAME_WARN = `<div class="panel" style="border-color:#c08f14;background:#4a3a10"><h2 style="margin:0 0 6px">⚠️ Je opent het spel in een voorbeeldvenster</h2><p style="margin:0">Voorbeeldvensters (zoals in Teams of Claude) blokkeren de internetverbinding, dus samen spelen werkt hier niet. <b>Download het bestand</b> en open het in <b>Chrome of Edge</b> (dubbelklik op het gedownloade bestand). Lokaal oefenen op één laptop werkt wel.</p></div>`;
// Docentmodus: alleen zichtbaar via de docentlink (?docent=SLEUTEL). Hier staat alleen de SHA-256-hash van de sleutel.
const TEACHER_HASH = '90c95802e3c5649b3b06ab5ecb9e5bd65a614627781158061fea9f087f007d6c';
let IS_TEACHER = store('teacher') === true;
// Eigen SHA-256, omdat crypto.subtle niet in elke browser werkt bij een lokaal geopend bestand
function sha256(str) {
  const b = [...new TextEncoder().encode(str)], bits = b.length * 8, K = [], H = [], rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let n = 2; K.length < 64; n++) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (!p) continue; if (H.length < 8) H.push((Math.sqrt(n) % 1) * 2 ** 32 | 0); K.push((Math.cbrt(n) % 1) * 2 ** 32 | 0); }
  b.push(128); while (b.length % 64 !== 56) b.push(0); for (let i = 7; i >= 0; i--) b.push(Math.floor(bits / 2 ** (8 * i)) & 255);
  for (let o = 0; o < b.length; o += 64) {
    const w = []; for (let i = 0; i < 64; i++) { if (i < 16) w[i] = b[o + 4 * i] << 24 | b[o + 4 * i + 1] << 16 | b[o + 4 * i + 2] << 8 | b[o + 4 * i + 3]; else { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (rot(x, 7) ^ rot(x, 18) ^ x >>> 3) + w[i - 7] + (rot(y, 17) ^ rot(y, 19) ^ y >>> 10) | 0; } }
    let [A, B, C, D, E, F, G, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = h + (rot(E, 6) ^ rot(E, 11) ^ rot(E, 25)) + (E & F ^ ~E & G) + K[i] + w[i] | 0, t2 = (rot(A, 2) ^ rot(A, 13) ^ rot(A, 22)) + (A & B ^ A & C ^ B & C) | 0; h = G; G = F; F = E; E = D + t1 | 0; D = C; C = B; B = A; A = t1 + t2 | 0; }
    [A, B, C, D, E, F, G, h].forEach((v, i) => H[i] = H[i] + v | 0);
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
function tryKey(k) { if (sha256(String(k).trim().toLowerCase()) !== TEACHER_HASH) return false; IS_TEACHER = true; store('teacher', true); return true; }
function checkTeacher() { const m = (location.search + '&' + location.hash).match(/docent=([a-z0-9]+)/i); if (m) tryKey(m[1]); }
function settingsDefaults() { return Object.assign({secs: 10, lives: 3, finale: 'koth', n: 2}, store('settings') || {}, {weapon: 'bow'}); }
let CUR = null; // huidige modus
const URLP = new URLSearchParams(location.search);
const IS_WEB = /^https?:$/.test(location.protocol);
function gameLink(extra) { const u = location.href.split(/[?#]/)[0] + (extra ? '?' + extra : ''); return u + (/mock|nopeer|relay=/.test(location.hash) ? location.hash : ''); }
function copyText(t, msg) {
  const done = () => toast(msg || 'Gekopieerd'), old = () => { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); if (ok) done(); else prompt('Kopieer deze tekst:', t); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, old); else old();
}
function clearScreen() { document.body.classList.remove('board'); if (CUR && CUR.destroy) CUR.destroy(); CUR = null; app.innerHTML = ''; }
function footer() { return `<div class="foot">Kennistoernooi Steden en burgers 1050–1700 · vwo 6 geschiedenis · Vragen gebaseerd op: College voor Toetsen en Examens (CvTE), <i>Syllabus centraal examen geschiedenis vwo</i>, historische context ‘Steden en burgers in de Lage Landen 1050–1700’. · Verbinding via PeerJS (MIT-licentie). · v${VERSION}</div>`; }
function startScreen() {
  clearScreen(); MUSIC.student = false; MUSIC.start();
  app.innerHTML = (FRAMED ? FRAME_WARN : '') + `<div style="text-align:center;margin-top:10px"><div class="row" style="justify-content:center"><img class="pix" src="${avatarURL('0-3')}" style="height:110px"><img class="pix" src="${weaponURL()}" style="height:110px"><img class="pix" src="${avatarURL('4-1')}" style="height:110px"></div>
    <h1>Kennistoernooi Steden en burgers 1050–1700</h1><p class="sub">De kruisboogschutter richt op jou. Typ snel het goede antwoord, dan draait hij zich naar de volgende ridder. Te laat? Dan schiet hij!</p></div>
    <div class="grid2">
      <div class="panel"><h2>🎓 Leerling</h2><p>Kies je ridder, vul de toernooicode in en daag je klasgenoten uit.</p><button class="btn big" id="bStu">Meedoen</button></div>
      <div class="panel"><h2>⚔️ Zelf een toernooi starten</h2><p>Leer samen: nodig je vrienden uit en speel op jullie eigen laptops. Je hebt geen docent nodig.</p><button class="btn big y" id="bSelf">Toernooi maken</button></div>
      ${IS_TEACHER ? `<div class="panel"><h2>🏰 Docent</h2><p>Jouw laptop leidt het toernooi en toont de finale op het smartboard. Eerste keer? Begin met het stappenplan.</p><div class="row"><button class="btn big y" id="bHost">Toernooi starten</button><button class="btn b" id="bGuide">📖 Stappenplan voor de klas</button><button class="btn b" id="bEdit">✏️ Vragen beheren</button></div><p class="mut" style="margin:8px 0 0;font-size:14px">${activeCount()} van ${QUESTIONS.length} vragen doen mee · <a href="#" id="bHideT" class="mut">docentmodus op dit apparaat uitzetten</a></p></div>`
        : `<div class="panel"><h2>🏰 Docent</h2><p>Vul je docentsleutel in om een toernooi te starten en vragen te beheren.</p><div class="row"><input id="tKey" placeholder="Docentsleutel" autocomplete="off" style="width:200px"><button class="btn g" id="bKey">Openen</button></div></div>`}
      <div class="panel"><h2>🤝 Oefenen op één laptop</h2><p>Twee, drie of vier spelers achter één laptop, zonder netwerk. Handig om te oefenen of als het netwerk niet meewerkt.</p><button class="btn b" id="bLocal">Lokaal steekspel</button></div>
      <div class="panel"><h2>📡 Test verbinding</h2><p>Controleer of deze laptop via het netwerk kan spelen.</p><div class="row"><input id="tCode" placeholder="Toernooicode (optioneel)" maxlength="6" style="width:230px;text-transform:uppercase"><button class="btn g" id="bTest">Test verbinding</button></div><div class="tests" id="tOut" style="margin-top:8px"></div></div>
    </div>${footer()}`;
  document.getElementById('bStu').onclick = studentSetup; document.getElementById('bSelf').onclick = selfSetup;
  if (IS_TEACHER) { document.getElementById('bHost').onclick = hostStart; document.getElementById('bGuide').onclick = () => showGuide(); document.getElementById('bEdit').onclick = () => showQuestions(startScreen); document.getElementById('bHideT').onclick = e => { e.preventDefault(); IS_TEACHER = false; store('teacher', false); startScreen(); }; }
  else { const go = () => { if (tryKey(document.getElementById('tKey').value)) startScreen(); else toast('Deze sleutel klopt niet'); }; document.getElementById('bKey').onclick = go; document.getElementById('tKey').onkeydown = e => { if (e.key === 'Enter') go(); }; }
  document.getElementById('bLocal').onclick = localSetup;
  document.getElementById('bTest').onclick = () => connectionTest(document.getElementById('tOut'), document.getElementById('tCode').value.trim().toUpperCase());
}
function avatarPicker(root, initial, onChange) {
  let [ai, si] = String(initial || '0-0').split('-').map(Number); if (isNaN(si)) si = AVATARS[ai].shirt;
  const render = () => {
    root.innerHTML = `<div class="avgrid">${AVATARS.map((a, i) => `<div class="avopt ${i === ai ? 'on' : ''}" data-i="${i}"><img class="pix" src="${avatarURL(i + '-' + (i === ai ? si : a.shirt))}"><div>${esc(a.n)}</div></div>`).join('')}</div>
      <div style="margin-top:8px"><label>Kleur wapenrok en schild:</label><div class="swatches" style="margin-top:4px">${SHIRTS.map((c, i) => `<div class="sw ${i === si ? 'on' : ''}" data-s="${i}" style="background:${c}"></div>`).join('')}</div></div>`;
    root.querySelectorAll('.avopt').forEach(e => e.onclick = () => { ai = +e.dataset.i; si = AVATARS[ai].shirt; render(); onChange(ai + '-' + si); });
    root.querySelectorAll('.sw').forEach(e => e.onclick = () => { si = +e.dataset.s; render(); onChange(ai + '-' + si); });
  };
  render(); onChange(ai + '-' + si);
}
function choiceHtml(name, opts, val) { return `<div class="choice" data-name="${name}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(v) === String(val) ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
function bindChoices(root, obj, onChange) { root.querySelectorAll('.choice[data-name]').forEach(c => c.querySelectorAll('button').forEach(b => b.onclick = () => { c.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); const n = c.dataset.name; obj[n] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; onChange && onChange(n); })); }
function settingsHtml(s, withFinale) {
  return `<div style="display:grid;gap:10px">
    <div><label>Spelers per steekspel</label>${choiceHtml('n', [[2, '2'], [3, '3'], [4, '4']], s.n)}</div>
    <div><label>Seconden per beurt</label> <span class="mut" style="font-size:14px">(+ automatisch extra tijd bij lange antwoorden, tot 8 s)</span>${choiceHtml('secs', [[5, '5'], [8, '8'], [10, '10'], [12, '12'], [15, '15'], [20, '20'], [30, '30']], s.secs)}</div>
    <div><label>Aantal levens</label>${choiceHtml('lives', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], s.lives)}</div>
    ${withFinale ? `<div><label>Finale</label>${choiceHtml('finale', [['koth', '👑 Koning van de heuvel'], ['ko', '🏆 Knock-out met vrijloting']], s.finale)}</div>` : ''}</div>`;
}

/* =================== Lokaal duel =================== */
function localSetup() {
  clearScreen(); MUSIC.student = false; MUSIC.start();
  const s = settingsDefaults(); const P = [0, 1, 2, 3].map(i => ({name: 'Speler ' + (i + 1), av: ['0-3', '4-1', '12-2', '6-0'][i]}));
  app.innerHTML = `<h1>Lokaal steekspel</h1><p class="sub">Twee, drie of vier spelers, één laptop. Op wie de schutter richt, die typt het antwoord.</p>
    <div class="panel">${settingsHtml(s, false)}</div><div class="grid2">${P.map((p, i) => `<div class="panel" id="lp${i}"><h3>Speler ${i + 1}</h3><input id="n${i}" maxlength="16" value="${esc(p.name)}"><div id="a${i}" style="margin-top:8px"></div></div>`).join('')}</div>
    <div class="row"><button class="btn big" id="go">Start steekspel</button><button class="btn g" id="back">Terug</button></div>${footer()}`;
  P.forEach((p, i) => avatarPicker(document.getElementById('a' + i), p.av, v => p.av = v));
  const show = () => P.forEach((p, i) => document.getElementById('lp' + i).classList.toggle('hidden', i >= s.n));
  bindChoices(app, s, show); show();
  document.getElementById('back').onclick = startScreen;
  document.getElementById('go').onclick = () => { P.forEach((p, i) => p.name = document.getElementById('n' + i).value.trim() || 'Speler ' + (i + 1)); localPlay(P.slice(0, s.n), s); };
}
function localPlay(P, s) {
  clearScreen();
  app.innerHTML = `<div class="row" style="justify-content:space-between"><h2>Lokaal steekspel</h2><div class="row">${soundButtons('snd')}<button class="btn sm g" id="stop">Stoppen</button></div></div><div id="dv"></div><div id="after" class="row" style="margin-top:10px"></div>`;
  let duel;
  const dv = new DuelView(document.getElementById('dv'), {mode: 'local', onAnswer: (t, h) => duel.answer(h, t), onSkip: h => duel.skip(h)});
  duel = new Duel({id: 'local', label: 'Oefensteekspel', players: P, settings: s, onChange: d => { dv.update(d.view()); if (d.phase === 'over') showAfter(); }});
  ACTIVE_DUELS.add(duel);
  CUR = {destroy() { ACTIVE_DUELS.delete(duel); dv.destroy(); }};
  function showAfter() { const a = document.getElementById('after'); a.innerHTML = `<button class="btn" id="again">Nog een keer</button><button class="btn g" id="menu">Menu</button>`; document.getElementById('again').onclick = () => localPlay(P, s); document.getElementById('menu').onclick = startScreen; }
  document.getElementById('stop').onclick = localSetup;
  bindSound('snd');
}

/* =================== Leerling (client) =================== */
function getPid() { if (URLP.get('test')) { let t = null; try { t = sessionStorage.getItem('ktsb_testpid'); if (!t) sessionStorage.setItem('ktsb_testpid', t = 't' + Math.random().toString(36).slice(2, 12)); } catch (e) {} return t || 't' + rnd(1e9); } let p = store('pid'); if (!p) { p = 'p' + Math.random().toString(36).slice(2, 12); store('pid', p); } return p; }
function studentSetup() {
  clearScreen(); MUSIC.student = true; MUSIC.start();
  const me = {name: store('name') || '', av: store('av') || '0-0', code: (URLP.get('code') || store('lastcode') || '').toUpperCase().slice(0, 6)};
  app.innerHTML = `<h1>Meedoen aan het toernooi</h1>
    <div class="grid2"><div class="panel"><label>Je naam</label><br><input id="nm" maxlength="16" value="${esc(me.name)}" placeholder="Voornaam"><br><br>
      <label>Toernooicode (staat op het bord)</label><br><input id="cd" maxlength="6" value="${esc(me.code)}" style="text-transform:uppercase;width:180px" class="code"><br><br>
      <div class="row"><button class="btn big" id="go">Verbinden</button><button class="btn g" id="test">Test verbinding</button><button class="btn g" id="back">Terug</button></div>
      <div class="tests" id="tOut" style="margin-top:8px"></div></div>
    <div class="panel"><h3>Kies je ridder</h3><div id="ap"></div></div></div>${footer()}`;
  avatarPicker(document.getElementById('ap'), me.av, v => me.av = v);
  const code = () => document.getElementById('cd').value.trim().toUpperCase();
  document.getElementById('back').onclick = startScreen;
  document.getElementById('test').onclick = () => connectionTest(document.getElementById('tOut'), code());
  document.getElementById('go').onclick = () => {
    me.name = document.getElementById('nm').value.trim(); me.code = code();
    if (!me.name) { toast('Vul je naam in'); return; } if (me.code.length < 4) { toast('Vul de toernooicode in'); return; }
    store('name', me.name); store('av', me.av); store('lastcode', me.code);
    studentConnect(me);
  };
}
function studentConnect(me, link) { // link: {conn, root} als de starter van een leerlingtoernooi zelf meespeelt
  if (!link) clearScreen();
  const C = {me, pid: link ? me.pid : getPid(), peer: null, relay: null, attempt: 0, conn: null, status: null, inDuel: false, dv: null, spec: null, retries: 0, closed: false};
  const ctl = {destroy() { C.closed = true; if (C.dv) C.dv.destroy(); if (C.spec) C.spec.destroy(); try { C.peer && C.peer.destroy(); } catch (e) {} try { C.relay && C.relay.destroy(); } catch (e) {} }};
  if (link) link.destroy = ctl.destroy; else CUR = ctl;
  (link ? link.root : app).innerHTML = `<div class="row" style="justify-content:space-between"><div class="row"><img class="pix" src="${avatarURL(me.av)}" style="height:56px"><div><b>${esc(me.name)}</b><br><span class="mut">Toernooi <span class="code">${esc(me.code)}</span></span></div></div><div class="row"><span id="net" class="mut">Verbinden…</span>${soundButtons('snd')}<button class="btn sm g ${link ? 'hidden' : ''}" id="leave">Verlaten</button></div></div><div id="main" style="margin-top:10px"></div>`;
  const main = document.getElementById('main'), net = document.getElementById('net');
  bindSound('snd');
  document.getElementById('leave').onclick = () => { if (confirm('Toernooi verlaten?')) studentSetup(); };
  const send = d => { if (C.conn && C.conn.open) C.conn.send(d); };
  main.innerHTML = `<div class="panel"><h2>Verbinden met het toernooi…</h2><p class="mut">Lukt dit niet? Controleer de code of gebruik "Test verbinding".</p></div>`;
  function openConn() {
    if (C.closed) return;
    const attempt = ++C.attempt; let won = false, unavailable = 0;
    const tryVia = (peer, label) => {
      if (!peer) return;
      const go = () => {
        if (won || attempt !== C.attempt || C.closed) return;
        const c = peer.connect(APP_PREFIX + me.code, {reliable: true});
        c.on('open', () => { if (won || attempt !== C.attempt || C.closed) { try { c.close(); } catch (e) {} return; } won = true; bind(c, label); });
        c.on('error', () => { if (++unavailable >= C.routes && !won && attempt === C.attempt) fail('Geen toernooi gevonden met code ' + me.code + '. Klopt de code en staat het toernooi nog open?'); });
      };
      if (peer.open) go(); else peer.on('open', go);
    };
    tryVia(C.peer, 'route 1'); tryVia(C.relay, 'route 2');
    setTimeout(() => { if (!won && attempt === C.attempt) fail('Geen antwoord van de laptop die het toernooi leidt.'); }, 25000);
  }
  function bind(c, label) {
    C.conn = c; C.retries = 0; net.innerHTML = '<span class="ok">● verbonden (' + label + ')</span>';
    c.on('data', onData);
    c.on('close', () => { if (C.closed || C.conn !== c) return; net.innerHTML = '<span class="bad">● verbinding verbroken, opnieuw…</span>'; setTimeout(retry, 2000); });
    send({t: 'hello', pid: C.pid, name: me.name, av: me.av, v: VERSION});
  }
  function retry() { if (C.closed) return; C.retries++; if (C.peer && C.peer.disconnected) try { C.peer.reconnect(); } catch (e) {} openConn(); }
  function fail(msg) {
    if (C.closed) return;
    if (C.status) { net.innerHTML = '<span class="bad">● ' + esc(msg) + ' Opnieuw proberen…</span>'; setTimeout(retry, 3000); return; }
    C.attempt++;
    main.innerHTML = (FRAMED ? FRAME_WARN : '') + `<div class="panel"><h2 class="bad">Verbinden mislukt</h2><p>${esc(msg)}</p><div class="row"><button class="btn" id="again">Opnieuw</button><button class="btn g" id="test">Test verbinding</button><button class="btn g" id="back">Terug</button></div><div class="tests" id="tOut"></div></div>`;
    document.getElementById('again').onclick = () => studentConnect(me);
    document.getElementById('back').onclick = studentSetup;
    document.getElementById('test').onclick = () => connectionTest(document.getElementById('tOut'), me.code);
  }
  if (link) { bind(link.conn, 'jouw laptop leidt het toernooi'); return; }
  C.routes = 0;
  if (!NO_PEERJS && typeof Peer !== 'undefined') { try { C.peer = makePeer(); C.routes++; } catch (e) { C.peer = null; } }
  if (C.peer) { C.peer.on('error', () => {}); C.peer.on('disconnected', () => { if (!C.closed) setTimeout(() => { try { C.peer.reconnect(); } catch (e) {} }, 1500); }); }
  if (RELAY_BROKERS.length) { C.relay = new RelayPeer(); C.routes++; C.relay.on('error', () => {}); }
  if (!C.routes) { fail('Geen verbindingsroute beschikbaar in deze browser.'); return; }
  openConn();

  function onData(d) {
    if (!d || !d.t) return;
    if (d.t === 'ping') { send({t: 'pong', ts: d.ts}); return; }
    if (d.t === 'err') { toast(d.msg, 3500); return; }
    if (d.t === 'me') { C.status = d; if (!d.inDuel) { C.inDuel = false; if (C.dv) { C.dv.destroy(); C.dv = null; } } renderLobby(); return; }
    if (d.t === 'duel') {
      if (!C.dv || C.dv.v && C.dv.v.id !== d.v.id) { if (C.dv) C.dv.destroy(); main.innerHTML = ''; if (C.spec) C.spec.destroy(); C.spec = null; C.dv = new DuelView(main, {mode: 'player', onAnswer: t => send({t: 'ans', text: t}), onSkip: () => send({t: 'skip'})}); }
      C.inDuel = true; d.v.you = d.you; C.dv.update(d.v); return;
    }
    if (d.t === 'spec') { C.specV = d.v; if (!C.inDuel) { const box = document.getElementById('specbox'); if (box) { if (!C.spec || C.spec.v && C.spec.v.id !== d.v.id) { if (C.spec) C.spec.destroy(); box.innerHTML = '<h3>📺 Live: ' + esc(d.v.label || 'steekspel') + '</h3>'; C.spec = new DuelView(box, {mode: 'spec', sound: false}); } d.v.you = -1; C.spec.update(d.v); } } return; }
    if (d.t === 'nospec') { C.specV = null; if (C.spec) { C.spec.destroy(); C.spec = null; } const box = document.getElementById('specbox'); if (box) box.innerHTML = ''; return; }
    if (d.t === 'review') { C.review = d.list; renderLobby(); return; }
    if (d.t === 'champion') { celebrate(d.name, d.av); return; }
  }
  function renderLobby() {
    if (C.inDuel) return;
    const s = C.status; if (C.spec) { C.spec.destroy(); C.spec = null; }
    let body = '';
    const sets = s.settings ? `<p class="mut">Instellingen: ${s.settings.n > 2 ? '2 tot ' + s.settings.n : 2} spelers per steekspel · ${s.settings.secs} s per beurt · ${s.settings.lives} ${s.settings.lives === 1 ? 'leven' : 'levens'}</p>` : '';
    if (s.self) body = selfLobbyHtml(s, C.review);
    else if (s.status === 'active' && (s.round === 1 || s.round === 2)) {
      const hint = (s.round === 1 ? 'Speel tegen je <b>buren</b>.' : 'Speel tegen leerlingen <b>voor of achter je</b>.') + (s.settings.n > 2 ? ' Jullie kunnen met 2 tot ' + s.settings.n + ' spelers tegelijk spelen.' : '');
      const max = s.settings.n;
      if (s.group) { const g = s.group; body = `<div class="panel" style="text-align:center"><h2>${g.owner ? 'Jouw steekspelcode' : 'Je doet mee met code'}</h2><div class="code bigcode">${esc(g.code)}</div><p>${g.owner ? 'Laat je ' + (max > 2 ? 'tegenstanders' : 'tegenstander') + ' deze code invullen bij “Doe mee met een code”.' : 'Wacht tot het steekspel begint.'}</p>
        <div class="row" style="justify-content:center">${Array.from({length: max}, (_, i) => g.members[i] ? `<div class="seat"><img class="pix" src="${avatarURL(g.members[i].av)}"><div><b>${esc(g.members[i].name)}</b></div></div>` : '<div class="seat empty">vrije plaats</div>').join('')}</div>
        <p class="mut">${g.members.length} van ${max} spelers. Bij ${max} spelers begint het vanzelf.</p><div class="row" style="justify-content:center">${g.owner && g.members.length > 1 ? `<button class="btn big" id="begin">Start met ${g.members.length} spelers</button>` : ''}<button class="btn g" id="cancel">${g.owner ? 'Annuleren' : 'Verlaten'}</button></div></div>`; }
      else body = `<div class="panel"><p>${hint}</p><div class="grid2"><div><h3>Maak een steekspel</h3><button class="btn big" id="create">Maak steekspel</button></div><div><h3>Doe mee met een code</h3><div class="row"><input id="jc" maxlength="3" inputmode="numeric" class="code" style="width:120px;font-size:28px" placeholder="123"><button class="btn b" id="join">Doe mee</button></div></div></div></div>`;
    } else if (s.status === 'won' || s.status === 'bye') body = `<div class="panel" style="text-align:center"><h2 class="ok">${s.status === 'bye' ? 'Je gaat door (vrijloting)!' : 'Gewonnen! Je gaat door.'}</h2><p>Wacht tot de docent de volgende ronde start.</p></div>`;
    else if (s.status === 'final') body = `<div class="panel" style="text-align:center"><h2 style="color:var(--acc)">👑 Je staat in de finale!</h2><p>Houd deze laptop open. Je steekspel begint automatisch als je aan de beurt bent. Volg het smartboard.</p></div>`;
    else if (s.status === 'out') body = `<div class="panel" style="text-align:center"><h2>Je bent uitgeschakeld</h2><p>Goed gespeeld! Volg de rest van het toernooi op het smartboard of hieronder.</p></div>`;
    else body = `<div class="panel"><h2>Wachten…</h2><p>Wacht op de docent.</p></div>`;
    main.innerHTML = `<div class="panel"><h2>${esc(s.roundName || '')}</h2>${sets}${s.msg ? '<p class="warn">' + esc(s.msg) + '</p>' : ''}</div>${body}<div id="specbox"></div>`;
    const q = id => document.getElementById(id);
    if (q('create')) q('create').onclick = () => send({t: 'create'});
    if (q('begin')) q('begin').onclick = () => send({t: 'begin'});
    if (q('cancel')) q('cancel').onclick = () => send({t: 'cancel'});
    if (q('join')) { const go = () => { const v = q('jc').value.trim(); if (v) send({t: 'join', code: v}); }; q('join').onclick = go; q('jc').onkeydown = e => { if (e.key === 'Enter') go(); }; }
    if (C.specV) onData({t: 'spec', v: C.specV});
  }
}
function celebrate(name, av) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="panel champ"><img class="pix" src="${avatarURL(av)}"><h1>🏆 ${esc(name)} is de kampioen!</h1><p>Kennistoernooi Steden en burgers 1050–1700</p><button class="btn">Sluiten</button></div>`;
  m.querySelector('button').onclick = () => m.remove(); document.body.appendChild(m); SND.win();
  const cols = ['#f2c230', '#e04545', '#5fbf4a', '#3d7bd9', '#e46aa8', '#fff'];
  for (let i = 0; i < 90; i++) { const c = document.createElement('div'); c.className = 'confetti'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[rnd(cols.length)]; document.body.appendChild(c); c.animate([{transform: 'translateY(0) rotate(0)'}, {transform: `translateY(${window.innerHeight + 40}px) rotate(${rnd(720)}deg)`}], {duration: 2500 + rnd(2500), delay: rnd(1500), easing: 'linear'}).onfinish = () => c.remove(); }
}

/* =================== Docent (host) =================== */
const ROUND_NAMES = {1: 'Ronde 1 – steekspel tegen je buren', 2: 'Ronde 2 – steekspel voor/achter je', 3: 'Finale op het smartboard'};
function hostStart(self) { // self: {name, av} bij een leerlingtoernooi
  self = self && self.name ? Object.assign({}, self, {pid: 's' + Math.random().toString(36).slice(2, 12)}) : null; clearScreen(); MUSIC.student = !!self; QUESTIONS = self ? cloneQs(DEFAULT_QUESTIONS) : loadQuestions();
  QLOG.stat.clear(); QLOG.wrong = [];
  const H = {peer: null, code: '', players: new Map(), duels: new Map(), codes: new Map(), round: 1, settings: settingsDefaults(), featured: null, F: null, results: [], tab: 'over', closed: false, boardDV: null, self, run: null};
  window.__H = H;
  CUR = {destroy() { H.closed = true; if (H.run) H.run.close(); if (self) QUESTIONS = loadQuestions(); window.onbeforeunload = null; clearInterval(H.pingT); try { H.peer && H.peer.destroy(); } catch (e) {} try { H.relay && H.relay.destroy(); } catch (e) {} if (H.boardDV) H.boardDV.destroy(); }};
  const genCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[rnd(A.length)]; return s; };
  app.innerHTML = `<div class="panel"><h2>Toernooi starten…</h2><p class="mut">Verbinden via route 1 (PeerJS) en route 2 (relay). Dit kan tot 20 seconden duren.</p><p id="netst" class="mut"></p></div>`;
  const onConn = conn => {
    conn.on('data', d => hostData(conn, d));
    conn.on('close', () => { const pl = conn._pid && H.players.get(conn._pid); if (pl && pl.conn === conn) { pl.online = false; refresh(); } });
    conn.on('error', () => {});
  };
  function openPeer(tries) {
    const saved = self ? null : store('hostcode'); H.code = saved && tries === 0 ? saved : genCode();
    H.net = {pj: 'wait', relay: 'wait'};
    const myTry = H.try = tries;
    const ready = () => { if (H.try !== myTry || H.closed) return; if (!self) store('hostcode', H.code); if (!H.ui) hostUI(); else netStatus(); };
    const check = () => { netStatus(); if (!H.ui && H.try === myTry && ['fail', 'slow', 'off'].includes(H.net.pj) && ['fail', 'off'].includes(H.net.relay)) hostFail('Geen van beide verbindingsroutes werkt op dit netwerk: de PeerJS-server reageert niet en de relay-servers zijn niet bereikbaar.'); };
    // Route 1: PeerJS
    if (!NO_PEERJS && typeof Peer !== 'undefined') {
      let p = null; try { p = makePeer(APP_PREFIX + H.code); } catch (e) { H.net.pj = 'fail'; }
      if (p) {
        H.peer = p;
        p.on('open', () => { H.net.pj = 'ok'; ready(); });
        p.on('error', e => {
          if (e.type === 'unavailable-id') {
            if (!H.ui && tries < 5) { try { p.destroy(); } catch (x) {} try { H.relay && H.relay.destroy(); } catch (x) {} openPeer(tries + 1); }
            else { H.net.pj = 'fail'; check(); }
          } else if (['network', 'server-error', 'socket-error', 'browser-incompatible', 'ssl-unavailable'].includes(e.type)) { if (H.net.pj !== 'ok') { H.net.pj = 'fail'; check(); } }
        });
        p.on('disconnected', () => { if (!H.closed) setTimeout(() => { try { p.reconnect(); } catch (x) {} }, 1500); });
        p.on('connection', onConn);
        setTimeout(() => { if (H.net.pj === 'wait' && H.try === myTry) { H.net.pj = 'slow'; check(); } }, 20000);
      }
    } else H.net.pj = 'off';
    // Route 2: relay
    if (RELAY_BROKERS.length) {
      const r = H.relay = new RelayPeer(APP_PREFIX + H.code);
      r.on('open', () => { H.net.relay = 'ok'; ready(); });
      r.on('connection', onConn);
      r.ready.then(n => { if (H.try !== myTry) return; if (!n) H.net.relay = 'fail'; check(); });
    } else H.net.relay = 'off';
    check();
  }
  function netStatus() {
    const el = document.getElementById('netst'); if (!el || !H.net) return;
    const pj = {ok: '✅', wait: '⏳', slow: '⏳ traag', fail: '❌', off: '—'}[H.net.pj];
    const rn = H.relay ? H.relay.brokers.length : 0;
    el.innerHTML = 'Route 1 (PeerJS): ' + pj + ' · Route 2 (relay): ' + (H.net.relay === 'ok' ? '✅ ' + rn + '/' + RELAY_BROKERS.length : ({wait: '⏳', fail: '❌', off: '—'}[H.net.relay] || '❌'));
    const hb = document.getElementById('hNet'); if (hb) hb.innerHTML = el.innerHTML;
  }
  function hostFail(msg) {
    app.innerHTML = (FRAMED ? FRAME_WARN : '') + `<div class="panel"><h2 class="bad">Toernooi starten mislukt</h2><p>${esc(msg)}</p><p>Je kunt nog wel <b>lokaal oefenen</b> op één laptop.</p><div class="row"><button class="btn" id="again">Opnieuw</button><button class="btn g" id="test">Test verbinding</button><button class="btn g" id="back">Terug</button></div><div class="tests" id="tOut"></div></div>`;
    document.getElementById('again').onclick = () => hostStart(self); document.getElementById('back').onclick = startScreen;
    document.getElementById('test').onclick = () => connectionTest(document.getElementById('tOut'));
  }
  openPeer(0);
  const send = (p, d) => { if (p && p.conn && p.conn.open) try { p.conn.send(d); } catch (e) {} };
  const online = () => [...H.players.values()].filter(p => p.online);
  function sendMe(p, msg) {
    send(p, {t: 'me', status: p.status, round: H.round, roundName: self ? 'Leerlingtoernooi van ' + self.name : ROUND_NAMES[H.round], self: H.run ? H.run.info() : null, code: p.code || null, group: groupView(p), inDuel: !!p.duelId, settings: H.settings, msg: msg || ''});
  }
  // Groepen die op spelers wachten: code -> {code, members:[pid]}; members[0] is de maker
  function groupView(p) { const g = p.code && H.codes.get(p.code); return g ? {code: g.code, owner: g.members[0] === p.pid, members: g.members.map(id => H.players.get(id)).filter(Boolean).map(x => ({name: x.name, av: x.av}))} : null; }
  function leaveGroup(p) { // maker weg = groep opgeheven, anders alleen deze speler eruit
    const g = p.code && H.codes.get(p.code); p.code = null; if (!g) return;
    if (g.members[0] === p.pid) { H.codes.delete(g.code); g.members.forEach(id => { const x = H.players.get(id); if (x && x !== p) { x.code = null; sendMe(x, 'Het steekspel is geannuleerd.'); } }); }
    else { g.members = g.members.filter(id => id !== p.pid); g.members.forEach(id => { const x = H.players.get(id); if (x) sendMe(x); }); }
  }
  function beginGroup(g) { const ps = g.members.map(id => H.players.get(id)).filter(x => x && !x.duelId && x.status === 'active'); if (ps.length < 2) return; H.codes.delete(g.code); startDuel(ps, 'Ronde ' + H.round, false); }
  function hostData(conn, d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'ping') { try { conn.send({t: 'pong', ts: d.ts}); } catch (e) {} return; }
    if (d.t === 'hello') {
      const pid = String(d.pid || '').slice(0, 40) || 'x' + rnd(1e9); let name = String(d.name || 'Speler').trim().slice(0, 16) || 'Speler';
      let p = H.players.get(pid);
      if (!p) {
        let base = name, n = 2; while ([...H.players.values()].some(o => o.name.toLowerCase() === name.toLowerCase())) name = base.slice(0, 13) + ' ' + n++;
        p = {pid, name, av: String(d.av || '0-0').slice(0, 8), status: H.round === 3 || (H.run && H.run.T.phase === 'play') ? 'out' : 'active', duelId: null, code: null, seen: new Set(), ping: null, joined: Date.now()};
        H.players.set(pid, p);
      } else { p.av = String(d.av || p.av).slice(0, 8); }
      if (p.conn && p.conn !== conn) try { p.conn.close(); } catch (e) {}
      p.conn = conn; conn._pid = pid; p.online = true;
      sendMe(p);
      if (p.duelId && H.duels.get(p.duelId)) { const du = H.duels.get(p.duelId); send(p, {t: 'duel', v: du.view(), you: du.players.findIndex(x => x.pid === pid)}); }
      else if (H.featured && H.duels.get(H.featured)) send(p, {t: 'spec', v: H.duels.get(H.featured).view()});
      if (H.F && H.F.champion) { const c = H.players.get(H.F.champion); if (c) send(p, {t: 'champion', name: c.name, av: c.av}); }
      refresh(); return;
    }
    const p = conn._pid && H.players.get(conn._pid); if (!p || p.kicked) return;
    if (d.t === 'pong') { p.ping = Math.round(now() - d.ts); return; }
    if (self && ['create', 'join', 'begin', 'cancel'].includes(d.t)) return; // groepen gaan hier vanzelf
    if (d.t === 'create') {
      if (H.round > 2) return send(p, {t: 'err', msg: 'De finale wordt door de docent gestart.'});
      if (p.status !== 'active') return send(p, {t: 'err', msg: 'Je speelt deze ronde niet (meer).'});
      if (p.duelId) return;
      if (!p.code) { let c; do { c = String(100 + rnd(900)); } while (H.codes.has(c)); p.code = c; H.codes.set(c, {code: c, members: [p.pid]}); }
      sendMe(p); refresh(); return;
    }
    if (d.t === 'cancel') { leaveGroup(p); sendMe(p); refresh(); return; }
    if (d.t === 'begin') { const g = p.code && H.codes.get(p.code); if (g && g.members[0] === p.pid) beginGroup(g); return; }
    if (d.t === 'join') {
      const c = String(d.code || '').trim(); const g = H.codes.get(c);
      if (H.round > 2) return send(p, {t: 'err', msg: 'De finale wordt door de docent gestart.'});
      if (p.status !== 'active' || p.duelId) return send(p, {t: 'err', msg: 'Je speelt deze ronde niet (meer).'});
      if (!g) return send(p, {t: 'err', msg: 'Code ' + c + ' bestaat niet (meer).'});
      if (g.members.includes(p.pid)) return send(p, {t: 'err', msg: 'Dat is je eigen code. Geef hem aan je tegenstander.'});
      if (g.members.length >= H.settings.n) return send(p, {t: 'err', msg: 'Dit steekspel zit al vol.'});
      leaveGroup(p); g.members.push(p.pid); p.code = c;
      if (g.members.length >= H.settings.n) beginGroup(g); else g.members.forEach(id => { const x = H.players.get(id); if (x) sendMe(x); });
      refresh(); return;
    }
    if (d.t === 'ans' || d.t === 'skip') {
      const du = p.duelId && H.duels.get(p.duelId); if (!du) return; const idx = du.players.findIndex(x => x.pid === p.pid);
      if (d.t === 'ans') du.answer(idx, d.text); else du.skip(idx); return;
    }
  }
  let dSeq = 0;
  function startDuel(ps, label, final) {
    const id = 'd' + (++dSeq);
    const du = new Duel({id, label, players: ps.map(p => ({pid: p.pid, name: p.name, av: p.av})), settings: H.settings, seen: ps.map(p => p.seen), final, onChange: duelChanged});
    ps.forEach(p => { p.duelId = id; p.code = null; });
    H.duels.set(id, du); ACTIVE_DUELS.add(du);
    if (final) H.featured = id;
    du.players.forEach((x, i) => { const p = H.players.get(x.pid); sendMe(p); send(p, {t: 'duel', v: du.view(), you: i}); });
    duelChanged(du, 'start'); refresh(); return du;
  }
  function duelChanged(du, ev) {
    if (!H.duels.has(du.id)) return;
    const v = du.view();
    du.players.forEach((x, i) => send(H.players.get(x.pid), {t: 'duel', v, you: i}));
    if (H.featured === du.id) {
      const inDuel = new Set(du.players.map(x => x.pid));
      online().forEach(p => { if (!inDuel.has(p.pid) && !p.duelId) send(p, {t: 'spec', v}); });
      if (H.boardDV) { v.you = -1; H.boardDV.update(v); }
    }
    if (ev === 'over') setTimeout(() => duelOver(du), 4500);
    if (ev === 'start' || ev === 'over' || ev === 'boom') refresh();
    else refreshSoon();
  }
  function duelOver(du) {
    if (!H.duels.has(du.id)) return;
    const all = du.players.map(x => H.players.get(x.pid)), w = all[du.winner], ls = all.filter((p, i) => p && i !== du.winner);
    H.results.push({label: du.label, w: du.players[du.winner].name, l: du.players.filter((_, i) => i !== du.winner).map(x => x.name).join(', ')});
    H.duels.delete(du.id);
    all.forEach(p => { if (p) p.duelId = null; });
    if (du.final) finalResult(du.players[du.winner].pid);
    else { if (w && w.status === 'active') w.status = 'won'; ls.forEach(l => { if (l.status === 'active') l.status = 'out'; }); }
    all.forEach(p => p && sendMe(p));
    if (H.run) { if (H.featured === du.id) { H.featured = null; online().forEach(p => !p.duelId && send(p, {t: 'nospec'})); } H.run.over(du); return; }
    if (H.featured === du.id && !du.final) { H.featured = null; online().forEach(p => !p.duelId && send(p, {t: 'nospec'})); if (H.tab === 'board') { render(); return; } }
    refresh();
  }
  function stopDuel(id) {
    const du = H.duels.get(id); if (!du) return; ACTIVE_DUELS.delete(du); H.duels.delete(id);
    du.players.forEach(x => { const p = H.players.get(x.pid); if (p) { p.duelId = null; sendMe(p, 'Het steekspel is door de docent gestopt.'); } });
    if (du.final && H.F) { H.F.current = null; }
    if (H.featured === id) { H.featured = null; online().forEach(p => !p.duelId && send(p, {t: 'nospec'})); }
    refresh();
  }
  function feature(id) {
    H.featured = id; const du = H.duels.get(id); if (!du) return;
    const v = du.view(); const inDuel = new Set(du.players.map(x => x.pid));
    online().forEach(p => { if (!inDuel.has(p.pid) && !p.duelId) send(p, {t: 'spec', v}); });
    H.tab = 'board'; render();
  }
  // ---- rondes ----
  function setRound(r) {
    const live = [...H.duels.values()].filter(d => !d.final);
    if (live.length) { alert('Er lopen nog ' + live.length + ' steekspel(en). Wacht tot ze klaar zijn of stop ze eerst.'); return false; }
    if (r === 2) { const notPlayed = [...H.players.values()].filter(p => p.status === 'active').length; if (notPlayed && !confirm(notPlayed + ' speler(s) hebben nog geen steekspel gewonnen of verloren. Zij gaan ook door naar ronde 2. Doorgaan?')) return false; H.players.forEach(p => { if (p.status === 'won' || p.status === 'bye') p.status = 'active'; }); }
    H.codes.clear(); H.players.forEach(p => p.code = null);
    H.round = r; H.players.forEach(p => sendMe(p)); refresh(); return true;
  }
  function startFinal() {
    const live = [...H.duels.values()]; if (live.length) { alert('Er lopen nog steekspelen. Wacht tot ze klaar zijn of stop ze.'); return; }
    const q = [...H.players.values()].filter(p => ['active', 'won', 'bye', 'final'].includes(p.status));
    if (q.length < 2) { alert('Er zijn minstens 2 finalisten nodig. Markeer spelers met “Door”.'); return; }
    if (!confirm('Finale starten met ' + q.length + ' spelers (' + (H.settings.finale === 'ko' ? 'knock-out met vrijloting' : 'koning van de heuvel') + ')?')) return;
    H.codes.clear(); H.players.forEach(p => { p.code = null; if (!q.includes(p)) p.status = 'out'; });
    q.forEach(p => p.status = 'final');
    const order = shuffle(q.map(p => p.pid));
    H.F = {mode: H.settings.finale, players: order, current: null, next: null, champion: null, rounds: [], king: null, queue: [], history: []};
    if (H.F.mode === 'koth') { H.F.king = order[0]; H.F.queue = order.slice(1); } else H.F.rounds.push(koRound(order, []));
    H.round = 3; planNext(); H.players.forEach(p => sendMe(p)); H.tab = 'board'; render();
  }
  // knock-out: groepen van hoogstens n spelers, zo gelijk mogelijk verdeeld; een groep van 1 heeft vrijloting
  function koRound(pids, prevByes) {
    const k = Math.ceil(pids.length / H.settings.n), sizes = Array.from({length: k}, (_, i) => Math.floor(pids.length / k) + (i < pids.length % k ? 1 : 0)); let list = pids.slice(); const ms = [];
    if (pids.length > 1 && sizes[k - 1] === 1) { sizes.pop(); const cand = list.filter(p => !prevByes.includes(p)), from = cand.length ? cand : list, b = from[rnd(from.length)]; list = list.filter(p => p !== b); ms.push({ps: [b], bye: true, winner: b}); }
    sizes.forEach(z => ms.push({ps: list.splice(0, z), winner: null}));
    return ms;
  }
  function planNext() {
    const F = H.F; F.next = null;
    if (F.mode === 'koth') { if (!F.queue.length) F.champion = F.king; else F.next = {ps: [F.king, ...F.queue.slice(0, H.settings.n - 1)]}; }
    else {
      const R = F.rounds[F.rounds.length - 1]; const open = R.find(m => !m.winner);
      if (open) F.next = open;
      else { const ws = R.map(m => m.winner); if (ws.length === 1) F.champion = ws[0]; else { const byes = F.rounds.flat().filter(m => m.bye).map(m => m.ps[0]); F.rounds.push(koRound(ws, byes)); return planNext(); } }
    }
    if (F.champion) { const c = H.players.get(F.champion); if (c) { H.players.forEach(p => send(p, {t: 'champion', name: c.name, av: c.av})); setTimeout(() => celebrate(c.name, c.av), 300); } }
  }
  function startMatch() {
    const F = H.F; if (!F || !F.next || F.current) return;
    const m = F.next = F.mode === 'koth' ? {ps: [F.king, ...F.queue.slice(0, H.settings.n - 1)]} : F.next, ps = m.ps.map(id => H.players.get(id));
    if (ps.some(p => !p)) { alert('Een speler van dit steekspel is verwijderd. Ken de winst toe aan een andere speler.'); return; }
    let label;
    if (F.mode === 'koth') label = '👑 Koning van de heuvel – nog ' + F.queue.length + (F.queue.length === 1 ? ' uitdager' : ' uitdagers');
    else { const n = F.rounds.length; label = '🏆 Knock-out ' + (F.rounds[n - 1].length === 1 ? '– FINALE' : 'ronde ' + n); }
    F.current = m; m.duelId = startDuel(ps, label, true).id; render();
  }
  function finalResult(wpid) {
    const F = H.F; if (!F) return; const m = F.current; F.current = null; if (!m) return;
    m.winner = wpid;
    if (F.mode === 'koth') { F.history.push({ps: m.ps, w: wpid}); F.queue = F.queue.filter(p => !m.ps.includes(p)); F.king = wpid; }
    m.ps.forEach(id => { const l = H.players.get(id); if (l && id !== wpid) l.status = 'out'; }); planNext(); render();
  }
  function forceWin(pid) { // docent kent winst toe (bijv. speler offline)
    const F = H.F; if (!F || !F.next || F.current) return; const m = F.next;
    F.current = m; H.results.push({label: 'Finale (toegekend)', w: nameOf(pid), l: m.ps.filter(x => x !== pid).map(nameOf).join(', ')}); finalResult(pid); m.ps.forEach(id => { const l = H.players.get(id); if (l) sendMe(l); });
  }
  // ---- UI ----
  let rT = null; function refreshSoon() { if (!rT) rT = setTimeout(() => { rT = null; refresh(); }, 300); }
  function refresh() { if (H.closed || !H.ui) return; if (H.run) { H.run.draw(); if (H.run.T.phase === 'lobby' && H.run.n !== online().length) { H.run.n = online().length; H.players.forEach(p => sendMe(p)); } return; } if (H.tab === 'over') renderOverview(); else renderBoardSide(); updateCounts(); }
  function hostUI() {
    keepAwake(H); H.ui = true; window.onbeforeunload = () => 'Het toernooi stopt als je deze pagina sluit.';
    H.pingT = setInterval(() => { online().forEach(p => send(p, {t: 'ping', ts: now()})); netStatus(); }, 4000);
    if (self) { H.run = selfTournament(H, {send, sendMe, startDuel, online, netStatus, onConn}); H.run.open(); return; }
    render();
  }
  function render() {
    if (H.closed) return;
    if (H.boardDV) { H.boardDV.destroy(); H.boardDV = null; }
    document.body.classList.toggle('board', H.tab === 'board');
    app.innerHTML = `<div class="row" style="justify-content:space-between"><div><h1 style="margin:0">Kennistoernooi Steden en burgers 1050–1700</h1><div class="mut">${esc(ROUND_NAMES[H.round])} · <span id="cnt"></span></div><div class="mut" style="font-size:13px" id="netst"></div></div>
      <div style="text-align:right"><div class="mut">Toernooicode</div><div class="code bigcode" style="font-size:52px;line-height:1">${esc(H.code)}</div></div></div>
      <div class="tabs" style="margin-top:8px"><button class="btn ${H.tab === 'over' ? 'y' : 'g'}" id="tOver">Overzicht</button><button class="btn ${H.tab === 'board' ? 'y' : 'g'}" id="tBoard">Smartboard</button>
      <button class="btn b" id="tGuide">📖 Stappenplan</button><button class="btn g" id="tTest">Test verbinding</button><button class="btn g" id="tQ">✏️ Vragen beheren</button>${soundButtons('tSnd')}<button class="btn g" id="tFull">⛶ Volledig scherm</button><button class="btn r" id="tEnd">Stoppen</button></div>
      <div id="hb"></div>${footer()}`;
    const q = id => document.getElementById(id);
    q('tOver').onclick = () => { H.tab = 'over'; render(); };
    q('tBoard').onclick = () => { H.tab = 'board'; render(); };
    q('tTest').onclick = hostTest; q('tQ').onclick = () => showQuestions(render); q('tGuide').onclick = () => showGuide(H);
    bindSound('tSnd');
    q('tFull').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); };
    q('tEnd').onclick = () => { if (confirm('Toernooi echt stoppen? Alle spelers raken de verbinding kwijt.')) startScreen(); };
    if (H.tab === 'over') renderOverviewShell(); else renderBoard();
    updateCounts(); netStatus();
  }
  function updateCounts() { const c = document.getElementById('cnt'); if (!c) return; const ps = [...H.players.values()]; c.textContent = ps.filter(p => p.online).length + ' verbonden · ' + ps.filter(p => p.status !== 'out').length + ' nog in het toernooi · ' + H.duels.size + ' steekspel(en) bezig'; }
  function renderOverviewShell() {
    const hb = document.getElementById('hb');
    hb.innerHTML = `<div class="grid2"><div class="panel"><h2>⚙️ Instellingen</h2>${settingsHtml(H.settings, true)}<p class="mut" style="font-size:14px">Wijzigingen gelden voor nieuwe steekspelen.</p></div>
      <div class="panel"><h2>🏁 Rondes</h2><p><b>Nu:</b> ${esc(ROUND_NAMES[H.round])}</p>
      <ol class="mut" style="padding-left:20px;margin:6px 0 10px"><li>Leerlingen openen het spel, kiezen <b>Meedoen</b> en vullen code <b class="code" style="letter-spacing:2px">${esc(H.code)}</b> in.</li><li>Eén leerling klikt <b>Maak steekspel</b>, de anderen vullen de code in. Is de groep niet vol, dan kan de maker eerder starten.</li><li>Winnaars gaan door; verliezers kijken mee.</li></ol>
      <div class="row"><button class="btn b" id="r1" ${H.round === 1 ? 'disabled' : ''}>Ronde 1</button><button class="btn b" id="r2" ${H.round === 2 ? 'disabled' : ''}>Start ronde 2</button><button class="btn y" id="rF">Start finale</button></div>
      <div class="row"><button class="btn g sm" id="cInv">📋 Kopieer uitnodiging voor Teams</button><button class="btn g sm" id="oTest">🧪 Open een testleerling</button></div><p class="mut" style="font-size:14px">Oneven aantal of iemand afwezig? Geef een speler “Door” (vrijloting) of zet hem “Uit”.</p></div></div>
      <div class="panel"><h2>📚 Vragen in dit toernooi: <span id="qcnt"></span></h2><div id="qpick"></div></div>
      <div class="panel"><h2>⚔️ Steekspelen</h2><div id="duels"></div></div>
      <div class="panel"><h2>👥 Spelers</h2><div id="players" class="plist"></div></div>
      <div class="grid2"><div class="panel"><h2>📜 Uitslagen</h2><div id="res"></div></div>
      <div class="panel"><h2>🎯 Moeilijkste vragen</h2><div id="hard"></div></div></div>
      <div class="panel"><h2>✗ Fout gerekende antwoorden</h2><p class="mut" style="margin-top:0">Vind je een antwoord toch goed? Klik op Voortaan goed. De gespeelde beurt zelf verandert niet meer.</p><div id="wrongs"></div></div>`;
    renderPick(document.getElementById('qpick'), document.getElementById('qcnt'));
    document.getElementById('cInv').onclick = () => copyText(inviteText(H.code), 'Uitnodiging gekopieerd. Plak hem in Teams.');
    document.getElementById('oTest').onclick = () => openTester(H.code);
    bindChoices(hb, H.settings, () => { store('settings', H.settings); [...H.codes.values()].forEach(g => { if (g.members.length >= H.settings.n) beginGroup(g); }); H.players.forEach(p => !p.duelId && sendMe(p)); });
    document.getElementById('r1').onclick = () => { if (confirm('Terug naar ronde 1?')) setRound(1) && render(); };
    document.getElementById('r2').onclick = () => { setRound(2) && render(); };
    document.getElementById('rF').onclick = startFinal;
    renderOverview();
  }
  const ST = {active: ['t-active', 'speelt'], won: ['t-won', 'door ✔'], bye: ['t-bye', 'door (vrijloting)'], out: ['t-out', 'uit'], final: ['t-final', 'finalist']};
  function renderOverview() {
    const dEl = document.getElementById('duels'), pEl = document.getElementById('players'), rEl = document.getElementById('res'); if (!dEl) return;
    const ds = [...H.duels.values()];
    dEl.innerHTML = ds.length ? ds.map(d => `<div class="duelrow"><b>${esc(d.label)}</b> ${d.players.map((p, i) => `<span style="${d.lives[i] > 0 ? '' : 'opacity:.45'}"><img class="pix" src="${avatarURL(p.av)}" style="height:34px;vertical-align:middle"> ${esc(p.name)} <span class="hearts">${heartsHtml(d.lives[i], d.maxLives)}</span></span>`).join(' <b>vs</b> ')}
      <span class="mut">${d.phase === 'over' ? 'klaar' : ''}</span><span style="flex:1"></span><button class="btn sm b" data-f="${d.id}">Toon op bord</button><button class="btn sm r" data-s="${d.id}">Stop</button></div>`).join('') : '<p class="mut">Nog geen steekspelen bezig.</p>';
    dEl.querySelectorAll('[data-f]').forEach(b => b.onclick = () => feature(b.dataset.f));
    dEl.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { if (confirm('Dit steekspel stoppen (geen winnaar)?')) stopDuel(b.dataset.s); });
    const order = {final: 0, active: 1, won: 2, bye: 3, out: 4};
    const ps = [...H.players.values()].sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
    pEl.innerHTML = ps.length ? ps.map(p => `<div class="pcard ${p.status === 'out' ? 'out' : ''} ${p.online ? '' : 'off'}"><img class="pix" src="${avatarURL(p.av)}"><div style="flex:1"><div class="nm">${esc(p.name)}</div>
      <div class="st"><span class="tag ${ST[p.status][0]}">${p.duelId ? 'speelt nu' : (p.code ? 'code ' + p.code : ST[p.status][1])}</span> <span class="mut">${p.online && p.ping != null ? p.ping + ' ms' : ''}</span></div>
      <div class="row" style="gap:4px;margin-top:4px">${H.round < 3 && !p.duelId ? `<button class="btn sm" data-b="${p.pid}">Door</button><button class="btn sm g" data-o="${p.pid}">Uit</button>` : ''}<button class="btn sm r" data-k="${p.pid}" title="Verwijderen">✕</button></div></div></div>`).join('') : '<p class="mut">Nog niemand verbonden. Laat leerlingen code <b>' + esc(H.code) + '</b> invullen.</p>';
    pEl.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const p = H.players.get(b.dataset.b); p.status = p.status === 'out' ? 'active' : 'bye'; leaveGroup(p); sendMe(p); refresh(); });
    pEl.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const p = H.players.get(b.dataset.o); p.status = 'out'; leaveGroup(p); sendMe(p); refresh(); });
    pEl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const p = H.players.get(b.dataset.k); if (!confirm(p.name + ' verwijderen?')) return; if (p.duelId) stopDuel(p.duelId); leaveGroup(p); p.kicked = true; send(p, {t: 'err', msg: 'Je bent door de docent verwijderd.'}); setTimeout(() => { try { p.conn && p.conn.close(); } catch (e) {} }, 300); H.players.delete(p.pid); refresh(); });
    rEl.innerHTML = H.results.length ? '<table>' + H.results.slice().reverse().map(r => `<tr><td>${esc(r.label)}</td><td class="ok">🏆 ${esc(r.w)}</td><td class="mut">versloeg ${esc(r.l)}</td></tr>`).join('') + '</table>' : '<p class="mut">Nog geen uitslagen.</p>';
    const hard = [...QLOG.stat.values()].filter(x => x.bad).sort((a, b) => b.bad / (b.bad + b.ok) - a.bad / (a.bad + a.ok) || b.bad - a.bad).slice(0, 8);
    document.getElementById('hard').innerHTML = hard.length ? '<table>' + hard.map(x => `<tr><td>${esc(x.q)}<br><span class="ok">${esc(x.a)}</span></td><td style="white-space:nowrap"><span class="bad">${x.bad}× mis</span><br><span class="mut">${x.ok}× goed</span></td></tr>`).join('') + '</table>' : '<p class="mut">Verschijnt zodra er gespeeld wordt.</p>';
    const wEl = document.getElementById('wrongs');
    wEl.innerHTML = QLOG.wrong.length ? '<table>' + QLOG.wrong.slice(0, 15).map((w, i) => `<tr><td class="bad"><b>${esc(w.text)}</b></td><td>${esc(w.q)}<br><span class="mut">Goed was: ${esc(w.a)}</span></td><td style="white-space:nowrap"><button class="btn sm" data-okw="${i}">Voortaan goed</button></td></tr>`).join('') + '</table>' : '<p class="mut">Nog geen foute antwoorden.</p>';
    wEl.querySelectorAll('[data-okw]').forEach(b => b.onclick = () => { const w = QLOG.wrong[+b.dataset.okw], qq = QUESTIONS.find(x => x.q === w.q); if (qq) { qq.a.push(w.text); saveQuestions(QUESTIONS); } QLOG.wrong = QLOG.wrong.filter(x => x !== w); toast('“' + w.text + '” telt voortaan als goed'); refresh(); });
  }
  function nameOf(pid) { const p = pid && H.players.get(pid); return p ? p.name : '—'; }
  function renderBoard() {
    if (H.boardDV) { H.boardDV.destroy(); H.boardDV = null; }
    const hb = document.getElementById('hb');
    hb.innerHTML = `<div class="boardgrid"><div id="bmain"></div><div class="panel sched" id="bside"></div></div>`;
    const bm = document.getElementById('bmain');
    const du = H.featured && H.duels.get(H.featured);
    if (du) { H.boardDV = new DuelView(bm, {mode: 'spec', big: true}); const v = du.view(); v.you = -1; H.boardDV.update(v); }
    else if (H.F && H.F.champion) { const c = H.players.get(H.F.champion); bm.innerHTML = `<div class="panel champ"><img class="pix" src="${avatarURL(c.av)}"><h1 style="font-size:46px">🏆 ${esc(c.name)}</h1><h2>Kampioen van het toernooi!</h2></div>`; }
    else bm.innerHTML = `<div class="panel" style="text-align:center;padding:40px"><h1>${H.round === 3 ? 'Finale' : 'Meedoen?'}</h1><p style="font-size:24px">${H.round === 3 ? 'Het volgende steekspel begint zo.' : (IS_WEB ? 'Ga naar <b style="color:var(--acc)">' + esc(gameLink().replace(/^https?:\/\//, '').replace(/#.*/, '')) + '</b><br>kies <b>Meedoen</b> en vul in:' : 'Open het spel, kies <b>Meedoen</b> en vul in:')}</p><div class="code" style="font-size:110px">${esc(H.code)}</div></div>`;
    renderBoardSide();
  }
  function renderBoardSide() {
    const s = document.getElementById('bside'); if (!s) return;
    // bord opnieuw opbouwen als het getoonde duel wisselt
    const du = H.featured && H.duels.get(H.featured);
    if ((du && (!H.boardDV || !H.boardDV.v || H.boardDV.v.id !== du.id)) || (!du && H.boardDV && H.boardDV.v && H.boardDV.v.phase !== 'over')) { renderBoard(); return; }
    const F = H.F; let html = '';
    if (!F) {
      const ds = [...H.duels.values()];
      html = `<h2>Live steekspelen</h2>${ds.length ? ds.map(d => `<div class="m ${d.id === H.featured ? 'cur' : ''}">${d.players.map(p => esc(p.name)).join(' vs ')} <button class="btn sm b" data-f="${d.id}">Toon</button></div>`).join('') : '<p class="mut">Geen steekspelen bezig.</p>'}
        <p class="mut">De finale start je via Overzicht → Start finale.</p>`;
    } else {
      html = `<h2>${F.mode === 'koth' ? '👑 Koning van de heuvel' : '🏆 Knock-out'}</h2>`;
      if (F.mode === 'koth') {
        const k = H.players.get(F.king);
        html += `<div class="m cur" style="text-align:center"><div class="mut">Koning</div><img class="pix" src="${avatarURL(k.av)}" style="height:70px"><div><b>👑 ${esc(k.name)}</b></div></div>`;
        html += `<h3>Uitdagers</h3>` + (F.queue.length ? F.queue.map((p, i) => `<div class="m ${F.current && F.current.ps.includes(p) ? 'cur' : ''}">${i + 1}. ${esc(nameOf(p))}</div>`).join('') : '<p class="mut">Geen uitdagers meer.</p>');
        if (F.history.length) html += `<h3>Gespeeld</h3>` + F.history.map(h => `<div class="m">${h.ps.map(p => esc(nameOf(p))).join(' vs ')} → <span class="w">${esc(nameOf(h.w))}</span></div>`).join('');
      } else {
        F.rounds.forEach((R, ri) => { html += `<h3>Ronde ${ri + 1}</h3>` + R.map(m => m.bye ? `<div class="m">${esc(nameOf(m.ps[0]))} – <i>vrijloting</i></div>` : `<div class="m ${F.current === m ? 'cur' : ''}">${m.ps.map(p => esc(nameOf(p))).join(' vs ')}${m.winner ? ' → <span class="w">' + esc(nameOf(m.winner)) + '</span>' : ''}</div>`).join(''); });
      }
      if (F.champion) html += `<h2 class="ok">🏆 ${esc(nameOf(F.champion))} wint!</h2>`;
      else if (F.current) { const cd = H.duels.get(F.current.duelId); html += `<p class="mut">Steekspel bezig…</p>${cd ? cd.players.map((p, i) => cd.lives[i] > 0 ? `<button class="btn sm r" data-op="${i}">Opgave ${esc(p.name)}</button> ` : '').join('') : ''}`; }
      else if (F.next) {
        const ps = F.next.ps.map(id => H.players.get(id)).filter(Boolean);
        html += `<div class="panel" style="margin-top:10px"><h3>Volgend steekspel</h3><p>${ps.map(p => `<b>${esc(p.name)}</b>${p.online ? '' : ' <span class="bad">(offline)</span>'}`).join(' vs ')}</p><button class="btn big y" id="fGo">▶ Start steekspel</button>
        <p class="mut" style="font-size:13px;margin-bottom:0">Speler afwezig? Ken winst toe: ${ps.map(p => `<button class="btn sm g" data-win="${p.pid}">${esc(p.name)}</button>`).join(' ')}</p></div>`;
      }
    }
    s.innerHTML = html;
    s.querySelectorAll('[data-f]').forEach(b => b.onclick = () => feature(b.dataset.f));
    const q = id => document.getElementById(id);
    if (q('fGo')) q('fGo').onclick = startMatch;
    s.querySelectorAll('[data-win]').forEach(b => b.onclick = () => confirm('Winst toekennen aan ' + nameOf(b.dataset.win) + '?') && forceWin(b.dataset.win));
    s.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { const cd = F && F.current && H.duels.get(F.current.duelId); if (cd && confirm('Opgave registreren?')) cd.forfeit(+b.dataset.op); });
  }
  function hostTest() {
    const m = document.createElement('div'); m.className = 'modal';
    const ps = [...H.players.values()];
    m.innerHTML = `<div class="panel"><h2>📡 Test verbinding</h2><div class="tests" id="hOut"></div><h3 style="margin-top:14px">Leerlingen</h3>${ps.length ? '<table>' + ps.map(p => `<tr><td>${esc(p.name)}</td><td class="${p.online ? 'ok' : 'bad'}">${p.online ? '● online' : '● offline'}</td><td>${p.online && p.ping != null ? p.ping + ' ms' : ''}</td></tr>`).join('') + '</table>' : '<p class="mut">Nog geen leerlingen verbonden.</p>'}<br><button class="btn" id="cl">Sluiten</button></div>`;
    document.body.appendChild(m); m.querySelector('#cl').onclick = () => m.remove();
    const out = m.querySelector('#hOut');
    const up = (H.peer && H.peer.open && !H.peer.disconnected) || (H.relay && H.relay.brokers.length);
    const l = document.createElement('div'); l.className = up ? 'ok' : 'bad'; l.innerHTML = (up ? '✅ Toernooi ' + esc(H.code) + ' is online.' : '❌ Docentlaptop is de verbinding kwijt (wordt opnieuw geprobeerd).') + '<br><span id="hNet"></span>';
    const tOut = document.createElement('div'); out.appendChild(l); out.appendChild(tOut); netStatus(); connectionTest(tOut, H.code);
  }
}
/* =================== Docent: uitnodigen, stappenplan en vragenbeheer =================== */
function keepAwake(H) { // scherm van de docentlaptop niet laten slapen tijdens het toernooi
  const ask = () => { if (H.closed) { document.removeEventListener('visibilitychange', ask); return; } if (document.visibilityState === 'visible' && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => H.closed && l.release(), () => {}); };
  ask(); document.addEventListener('visibilitychange', ask);
}
function inviteText(code) {
  return 'Kennistoernooi Steden en burgers\n' + (IS_WEB ? '1. Open deze link in Chrome of Edge (niet in Teams zelf): ' + gameLink('code=' + code) + '\n2. Vul je voornaam in, kies een ridder en klik op Verbinden.\n'
    : '1. Download het spelbestand uit Teams en open het in Chrome of Edge.\n2. Klik op Meedoen, vul je voornaam en code ' + code + ' in, kies een ridder en klik op Verbinden.\n') + '3. Wacht op de uitleg van je docent.';
}
function openTester(code) { if (!window.open(gameLink('test=1&code=' + code), '_blank')) toast('De browser hield het nieuwe tabblad tegen. Sta pop-ups toe voor deze pagina.', 4000); }
// Snelkeuze: welke deelvragen en soorten doen mee
function renderPick(root, cnt, simple) { // simple: alleen de deelvragen (leerlingtoernooi)
  const draw = () => {
    const n = (k, v) => QUESTIONS.filter(q => !q.off && (k === 'd' ? (+q.d || 0) === v : q.c === v)).length;
    const chip = (k, v, label) => `<button data-pk="${k}" data-pv="${v}" class="${QPICK[k].includes(v) ? 'on' : ''}">${QPICK[k].includes(v) ? '✓' : '✗'} ${esc(label)} <span style="opacity:.75">(${n(k, v)})</span></button>`;
    root.innerHTML = `${simple ? '<label>Waarover gaan de vragen?</label>' : ''}<div class="choice">${Object.keys(PARTS).map(Number).sort((a, b) => (a || 9) - (b || 9)).filter(d => d || n('d', 0)).map(d => chip('d', d, PARTS[d])).join('')}</div>` + (simple ? '' : `<div class="choice" style="margin-top:8px">${Object.entries(CATS).map(([k, v]) => chip('c', k, v)).join('')}</div><p class="mut" style="margin:8px 0 0;font-size:14px">Tik een onderdeel aan of uit. Het geldt meteen, ook voor steekspelen die al bezig zijn. Losse vragen zet je aan of uit bij “Vragen beheren”.</p>`);
    cnt.textContent = activeCount() + ' van ' + QUESTIONS.length;
    root.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => {
      const k = b.dataset.pk, v = k === 'd' ? +b.dataset.pv : b.dataset.pv, next = Object.assign({}, QPICK, {[k]: QPICK[k].includes(v) ? QPICK[k].filter(x => x !== v) : [...QPICK[k], v]});
      if (activeCount(next) < MIN_QS) { toast('Er moeten minstens ' + MIN_QS + ' vragen meedoen'); return; }
      QPICK = next; store('qpick', QPICK); draw();
    });
  };
  draw();
}
function showGuide(H) {
  const m = document.createElement('div'); m.className = 'modal';
  const row = (ok, t) => `<div class="${ok ? 'ok' : 'warn'}">${ok ? '✅' : '⚠️'} ${t}</div>`;
  const access = FRAMED ? row(false, 'Je bekijkt het spel in een voorbeeldvenster. Daarin kun je niet met een klas spelen. Open het in een gewoon tabblad van Chrome of Edge.')
    : IS_WEB ? row(true, 'Het spel staat online. Leerlingen doen mee via: <b>' + esc(gameLink()) + '</b> <button class="btn sm g" id="gLink">Kopieer link</button>')
    : row(false, 'Je hebt het spel als <b>los bestand</b> geopend. Dat werkt, maar elke leerling moet het bestand dan zelf uit Teams downloaden en openen in Chrome of Edge. Op iPads en telefoons lukt dat meestal niet. Met een weblink is dat probleem weg.');
  m.innerHTML = `<div class="panel guide"><div class="row" style="justify-content:space-between"><h2 style="margin:0">📖 Zo speel je met de hele klas</h2><button class="btn g" id="gClose">Sluiten</button></div>
    <h3>Werkt de toegang?</h3><div class="tests">${access}<div id="gNet"></div></div>
    <div class="row" style="margin:8px 0 4px"><button class="btn b" id="gTest">📡 Test dit netwerk</button>${H ? '<button class="btn b" id="gTester">🧪 Open een testleerling</button>' : ''}</div>
    <p class="mut">Test op school, op hetzelfde wifi als de leerlingen. Thuis zegt de test niets over het schoolnetwerk.</p>
    <h3>1. Een dag van tevoren (10 minuten)</h3><ol>
      <li>Klik op <b>Toernooi starten</b>. Je krijgt een toernooicode van vier tekens.</li>
      <li>Klik in het overzicht twee keer op <b>Open een testleerling</b>. Er komen twee tabbladen bij met een testridder. Sleep ze als losse vensters naast elkaar.</li>
      <li>Klik bij de ene op <b>Maak steekspel</b> en vul die code in bij de andere. Begint het steekspel, dan werkt alles op dit netwerk.</li>
      <li>Herhaal dit met één echte leerlinglaptop. Die heeft soms strengere beveiliging dan de jouwe.</li>
      <li>Kies bij <b>Vragen in dit toernooi</b> welke deelvragen en soorten meedoen.</li></ol>
    <h3>2. Aan het begin van de les</h3><ol>
      <li>Zet je laptop op het smartboard en klik op <b>Toernooi starten</b>. Laat dit tabblad de hele les open en zichtbaar, want jouw laptop regelt alle steekspelen.</li>
      <li>Stel het aantal spelers in (2, 3 of 4), de tijd en de levens. Voor een eerste keer: 2 spelers, 15 seconden, 3 levens.</li>
      <li>Klik op <b>Kopieer uitnodiging voor Teams</b> en plak hem in het klassenkanaal. Op het tabblad <b>Smartboard</b> staat de code groot in beeld.</li>
      <li>Leerlingen vullen hun voornaam in, kiezen een ridder en klikken op <b>Verbinden</b>. In het overzicht zie je wie er is.</li></ol>
    <h3>3. Spelen</h3><ol>
      <li><b>Ronde 1:</b> één leerling klikt op <b>Maak steekspel</b> en zegt de code van drie cijfers tegen de buren. Zij vullen die in.</li>
      <li>Wie overblijft, gaat door. Blijft er iemand over zonder tegenstander? Klik bij die leerling op <b>Door</b>.</li>
      <li><b>Ronde 2:</b> klik op <b>Start ronde 2</b>. Nu spelen de winnaars tegen iemand voor of achter zich.</li>
      <li><b>Finale:</b> klik op <b>Start finale</b>. De steekspelen verschijnen één voor één op het smartboard en jij start ze.</li>
      <li><b>Nabespreken:</b> onderaan het overzicht staan de moeilijkste vragen en de foute antwoorden.</li></ol>
    <h3>Als het niet lukt</h3><table>
      <tr><td><b>Leerling: “Geen toernooi gevonden”</b></td><td>Controleer de code en of jouw toernooi nog openstaat. Na opnieuw starten kan de code veranderd zijn.</td></tr>
      <tr><td><b>Leerling krijgt geen verbinding</b></td><td>Open de link in Chrome of Edge en niet in Teams zelf. Werkt het dan nog niet, laat de leerling op <b>Test verbinding</b> klikken.</td></tr>
      <tr><td><b>Niemand krijgt verbinding</b></td><td>Het schoolnetwerk blokkeert het spel. Probeer een hotspot van je telefoon voor alle laptops, of vraag ICT om <b>0.peerjs.com</b> en <b>public.cloud.shiftr.io</b> toe te staan.</td></tr>
      <tr><td><b>Leerling valt weg</b></td><td>Het spel maakt vanzelf opnieuw verbinding. Anders: pagina verversen en dezelfde code invullen. De leerling gaat verder waar hij was.</td></tr>
      <tr><td><b>Helemaal geen netwerk</b></td><td>Kies <b>Lokaal steekspel</b>: groepjes van 2 tot 4 spelen op één laptop en geven de winnaar aan jou door.</td></tr></table></div>`;
  document.body.appendChild(m); const $ = x => m.querySelector(x);
  $('#gClose').onclick = () => m.remove();
  if ($('#gLink')) $('#gLink').onclick = () => copyText(gameLink(), 'Link gekopieerd');
  if ($('#gTester')) $('#gTester').onclick = () => openTester(H.code);
  $('#gTest').onclick = () => { $('#gNet').innerHTML = ''; connectionTest($('#gNet'), H ? H.code : ''); };
}
function showQuestions(onClose) {
  let list = cloneQs(QUESTIONS), dirty = false;
  const m = document.createElement('div'); m.className = 'modal';
  const parts = Object.entries(PARTS).sort((a, b) => (+a[0] || 9) - (+b[0] || 9)), sel = 'font-size:15px;padding:5px';
  m.innerHTML = `<div class="panel" style="max-width:1100px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">✏️ Vragen beheren (<span id="qn"></span>)</h2>
    <div class="row" style="gap:6px"><button class="btn" id="qSave">💾 Opslaan</button><button class="btn g" id="qClose">Sluiten</button></div></div>
    <p class="mut" style="margin:6px 0">Met het vinkje zet je een vraag aan of uit. Het eerste antwoord wordt getoond; extra goede antwoorden scheid je met komma's. Kleine spelfouten rekent het spel goed, jaartallen moeten kloppen. Met <b>____</b> maak je een invulgat. Alles wordt op <b>deze laptop</b> bewaard. Andere laptop? Gebruik Exporteren en Importeren.</p>
    <div class="row" style="gap:6px;margin-bottom:6px"><button class="btn b sm" id="qAdd">＋ Nieuwe vraag</button><input id="qFind" placeholder="Zoeken…" style="font-size:15px;padding:5px 8px;width:170px">
      <select id="qPart" style="${sel}"><option value="">Alle deelvragen</option>${parts.map(([k, v]) => `<option value="${k}">${esc(v.split(':')[0])}</option>`).join('')}</select>
      <select id="qCat" style="${sel}"><option value="">Alle soorten</option>${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <select id="qOn" style="${sel}"><option value="">Aan en uit</option><option value="1">Alleen aan</option><option value="0">Alleen uit</option></select></div>
    <div class="row" style="gap:6px;margin-bottom:8px"><span class="mut" id="qShown"></span><button class="btn sm" id="qAllOn">Zet deze aan</button><button class="btn g sm" id="qAllOff">Zet deze uit</button>
      <span style="flex:1"></span><button class="btn g sm" id="qExp">⬇ Exporteren</button><button class="btn g sm" id="qImp">⬆ Importeren</button><button class="btn r sm" id="qReset">Standaardlijst herstellen</button><input type="file" id="qFile" accept=".json,application/json" class="hidden"></div>
    <div id="qRows"></div></div>`;
  document.body.appendChild(m);
  const $ = s => m.querySelector(s);
  const ed = 'font-size:15px;padding:5px 7px;border-width:3px;width:100%', sm = 'font-size:14px;padding:4px;border-width:3px;max-width:150px';
  const shown = q => { const f = norm($('#qFind').value), c = $('#qCat').value, d = $('#qPart').value, o = $('#qOn').value; return (!c || q.c === c) && (!d || String(+q.d || 0) === d) && (!o || (o === '1') === !q.off) && (!f || norm(q.q + ' ' + q.a.join(' ')).includes(f)); };
  const count = () => { $('#qn').textContent = list.filter(q => !q.off).length + ' van ' + list.length + ' aan'; $('#qShown').textContent = list.filter(shown).length + ' vragen in beeld:'; };
  function rows() {
    count();
    $('#qRows').innerHTML = list.map((q, i) => !shown(q) ? '' : `<div class="duelrow" data-i="${i}" style="align-items:flex-start;gap:6px;${q.off ? 'opacity:.55' : ''}">
        <label class="mut" style="width:52px;padding-top:4px" title="Vraag aan of uit"><input type="checkbox" data-on ${q.off ? '' : 'checked'} style="width:20px;height:20px;vertical-align:middle"> ${i + 1}</label>
        <div style="display:grid;gap:4px"><select data-k="d" style="${sm}">${parts.map(([k, v]) => `<option value="${k}" ${String(+q.d || 0) === k ? 'selected' : ''}>${esc(v.split(':')[0])}</option>`).join('')}</select><select data-k="c" style="${sm}">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${q.c === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div style="flex:3;min-width:220px"><textarea data-k="q" rows="2" style="${ed};font-family:inherit;resize:vertical;background:#21160e;color:#fff;border:3px solid var(--edge)">${esc(q.q)}</textarea></div>
        <div style="flex:2;min-width:180px"><input data-k="a" value="${esc(q.a.join(', '))}" style="${ed}" placeholder="goed antwoord, variant, variant">
          <div class="row" style="gap:6px;margin-top:4px"><label style="font-weight:normal;font-size:13px"><input type="checkbox" data-k="m" ${q.m === 'c' ? 'checked' : ''}> ruim nakijken</label><input data-t placeholder="test een antwoord" style="font-size:13px;padding:3px 6px;border-width:3px;width:140px"><span data-r style="font-size:14px"></span></div></div>
        <button class="btn r sm" data-del title="Verwijderen">🗑</button></div>`).join('') || '<p class="mut">Geen vragen gevonden met dit filter.</p>';
    $('#qRows').querySelectorAll('.duelrow').forEach(row => {
      const q = list[+row.dataset.i];
      row.querySelector('[data-on]').onchange = e => { dirty = true; if (e.target.checked) delete q.off; else q.off = 1; row.style.opacity = q.off ? '.55' : ''; count(); };
      row.querySelectorAll('[data-k]').forEach(el => el.oninput = el.onchange = () => {
        dirty = true; const k = el.dataset.k;
        if (k === 'a') q.a = el.value.split(',').map(s => s.trim()).filter(Boolean);
        else if (k === 'm') { if (el.checked) q.m = 'c'; else delete q.m; }
        else q[k] = k === 'd' ? +el.value : el.value;
      });
      const t = row.querySelector('[data-t]'), r = row.querySelector('[data-r]');
      t.oninput = () => { if (!t.value.trim() || !q.a.length) { r.textContent = ''; return; } const ok = checkAnswer(t.value, q); r.textContent = ok ? '✅ goed' : '❌ fout'; r.className = ok ? 'ok' : 'bad'; };
      row.querySelector('[data-del]').onclick = () => { if (!confirm('Deze vraag verwijderen? Uitzetten kan ook, dan blijft hij bewaard.\n\n' + q.q)) return; list.splice(list.indexOf(q), 1); dirty = true; rows(); };
    });
  }
  rows();
  $('#qFind').oninput = rows; $('#qCat').onchange = $('#qPart').onchange = $('#qOn').onchange = rows;
  const bulk = off => { list.filter(shown).forEach(q => { if (off) q.off = 1; else delete q.off; }); dirty = true; rows(); };
  $('#qAllOn').onclick = () => bulk(false); $('#qAllOff').onclick = () => bulk(true);
  $('#qAdd').onclick = () => { const c = $('#qCat').value || 'G', d = +$('#qPart').value || 0; $('#qFind').value = ''; $('#qOn').value = ''; list.unshift({c, d, q: '', a: []}); dirty = true; rows(); const t = $('#qRows textarea'); t && t.focus(); };
  $('#qSave').onclick = () => {
    const clean = list.map(q => ({c: q.c, d: +q.d || 0, q: String(q.q || '').trim(), a: q.a.map(s => String(s).trim()).filter(Boolean), ...(q.m === 'c' ? {m: 'c'} : {}), ...(q.off ? {off: 1} : {})}));
    const bad = clean.findIndex(q => !q.q || !q.a.length);
    if (bad >= 0) { alert('Vraag ' + (bad + 1) + ' mist een vraagtekst of een goed antwoord.'); return; }
    if (clean.filter(q => qActive(q)).length < MIN_QS) { alert('Er doen dan minder dan ' + MIN_QS + ' vragen mee. Zet er meer aan, hier of bij “Vragen in dit toernooi”.'); return; }
    if (saveQuestions(clean)) toast('Opgeslagen: ' + clean.filter(q => !q.off).length + ' vragen aan'); else toast('Opslaan in deze browser lukt niet; gebruik Exporteren.');
    list = cloneQs(clean); dirty = false; rows();
  };
  $('#qClose').onclick = () => { if (dirty && !confirm('Er zijn niet-opgeslagen wijzigingen. Toch sluiten?')) return; m.remove(); if (onClose) onClose(); };
  $('#qExp').onclick = () => { const b = new Blob([JSON.stringify(list, null, 1)], {type: 'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'vragen-kennistoernooi-steden-en-burgers.json'; document.body.appendChild(a); a.click(); a.remove(); };
  $('#qImp').onclick = () => $('#qFile').click();
  $('#qFile').onchange = () => { const f = $('#qFile').files[0]; if (!f) return; f.text().then(txt => { try { const q = JSON.parse(txt); if (!Array.isArray(q) || !q.every(x => x && typeof x.q === 'string' && Array.isArray(x.a))) throw 0; list = q.map(x => ({c: CATS[x.c] ? x.c : 'G', d: PARTS[x.d] ? +x.d : 0, q: x.q, a: x.a.map(String), ...(x.m === 'c' ? {m: 'c'} : {}), ...(x.off ? {off: 1} : {})})); dirty = true; rows(); toast(list.length + ' vragen geïmporteerd. Klik Opslaan om ze te gebruiken.', 3500); } catch (e) { alert('Dit bestand is geen geldige vragenlijst.'); } }); };
  $('#qReset').onclick = () => { if (!confirm('Alle wijzigingen weggooien en de standaardlijst (' + DEFAULT_QUESTIONS.length + ' vragen) terugzetten?')) return; list = cloneQs(DEFAULT_QUESTIONS); dirty = true; rows(); toast('Standaardlijst teruggezet. Klik Opslaan.'); };
}

checkTeacher();
if (/[#&]host\b/.test(location.hash) && IS_TEACHER) hostStart();
else if (URLP.get('test') && URLP.get('code')) studentConnect({name: 'Test ' + (100 + rnd(900)), av: rnd(AVATARS.length) + '-' + rnd(SHIRTS.length), code: URLP.get('code').toUpperCase()}); // testleerling van de docent
else if (URLP.get('code')) studentSetup();
else startScreen();
