/* =================== Leerlingtoernooi: een leerling start zelf, speelt mee en de rondes gaan vanzelf ===================
   Zonder docentsleutel en zonder toegang tot de vragenlijst. De starter is host én speler: zijn speelscherm is via een
   gekoppeld paar verbindingen (loopPair) in dezelfde pagina aan de host gekoppeld, zonder netwerk. */
const SELF_GAP = 5000; // pauze tussen twee rondes
function loopPair() {
  const pair = [new Em(), new Em()];
  pair.forEach((c, i) => {
    const other = pair[1 - i]; c.open = true;
    c.send = d => { const m = JSON.parse(JSON.stringify(d)); setTimeout(() => { if (other.open) other.fire('data', m); }, 0); };
    c.close = () => { if (!c.open) return; c.open = false; setTimeout(() => other.close(), 0); c.fire('close'); };
  });
  return pair;
}
function selfSetup() {
  clearScreen(); MUSIC.student = true; MUSIC.start();
  const me = {name: store('name') || '', av: store('av') || '0-0'};
  app.innerHTML = `<h1>Zelf een toernooi starten</h1><p class="sub">Speel met je vrienden, thuis of op school. Jij start het toernooi en speelt zelf mee.</p>
    <div class="grid2"><div class="panel"><label>Je naam</label><br><input id="nm" maxlength="16" value="${esc(me.name)}" placeholder="Voornaam of bijnaam"><br><br>
      <ol class="mut" style="padding-left:20px;margin:0 0 14px"><li>Kies je ridder en maak het toernooi aan.</li><li>Stuur de uitnodiging naar je vrienden. Iedereen speelt op een eigen laptop.</li><li>Is iedereen er? Klik op <b>Start toernooi</b>. De rondes gaan daarna vanzelf.</li></ol>
      <div class="row"><button class="btn big y" id="go">Toernooi aanmaken</button><button class="btn g" id="back">Terug</button></div></div>
    <div class="panel"><h3>Kies je ridder</h3><div id="ap"></div></div></div>${footer()}`;
  avatarPicker(document.getElementById('ap'), me.av, v => me.av = v);
  document.getElementById('back').onclick = startScreen;
  document.getElementById('go').onclick = () => { me.name = document.getElementById('nm').value.trim(); if (!me.name) { toast('Vul je naam in'); return; } store('name', me.name); store('av', me.av); hostStart(me); };
}
// api = functies van de host: send, sendMe, startDuel, online, netStatus, onConn
function selfTournament(H, api) {
  const T = {phase: 'lobby', rounds: [], champion: null, timer: null, drawn: ''}; // phase: lobby, play, done
  const root = document.createElement('div'); root.className = 'selfroot hidden'; app.before(root);
  const name = pid => { const p = H.players.get(pid); return p ? p.name : '—'; };
  const sendAll = d => H.players.forEach(p => api.send(p, d));
  function open() { // de starter zelf aanmelden als speler
    const [host, mine] = loopPair(); api.onConn(host); T.link = {conn: mine, root}; studentConnect(Object.assign({code: H.code}, H.self), T.link); draw(true);
  }
  // zo gelijk mogelijke groepen van hoogstens n; een groep van 1 heeft vrijloting (liefst iemand die dat nog niet had)
  function groups(pids, n) {
    let list = shuffle(pids); const k = Math.ceil(list.length / n), out = [], had = T.rounds.flat().filter(m => m.ps.length === 1).map(m => m.ps[0]);
    if (list.length > 1 && Math.floor(list.length / k) === 1) { const b = list.find(p => !had.includes(p)) || list[0]; list = list.filter(p => p !== b); out.push({ps: [b], winner: b}); }
    const g = k - out.length; for (let i = 0; i < g; i++) out.push({ps: list.splice(0, Math.ceil(list.length / (g - i))), winner: null});
    return out;
  }
  function start() {
    const ps = api.online(); if (ps.length < 2) { toast('Er zijn minstens 2 spelers nodig'); return; }
    QLOG.stat.clear(); QLOG.wrong = []; T.phase = 'play'; T.rounds = []; T.champion = null;
    H.players.forEach(p => p.status = p.online ? 'won' : 'out'); nextRound();
  }
  function nextRound() {
    if (H.closed || T.phase !== 'play') return;
    H.players.forEach(p => { if (['won', 'bye', 'active'].includes(p.status) && !p.online) p.status = 'out'; });
    const alive = [...H.players.values()].filter(p => ['won', 'bye', 'active'].includes(p.status)).map(p => p.pid);
    if (alive.length < 2) { finish(alive[0]); return; }
    const R = groups(alive, H.settings.n || 2); T.rounds.push(R); const final = R.length === 1, label = final ? '🏆 Finale' : 'Ronde ' + T.rounds.length;
    R.forEach(m => { if (m.winner) { const p = H.players.get(m.winner); p.status = 'bye'; api.sendMe(p); return; } const ps = m.ps.map(id => H.players.get(id)); ps.forEach(p => p.status = 'active'); m.duelId = api.startDuel(ps, label, false).id; });
    watch(); H.players.forEach(p => !p.duelId && api.sendMe(p)); draw(true);
  }
  function watch() { // wie niet speelt, kijkt live mee met een lopend steekspel
    const du = [...H.duels.values()].find(d => d.phase !== 'over'); if (!du) return;
    H.featured = du.id; const v = du.view(); api.online().forEach(p => { if (!p.duelId) api.send(p, {t: 'spec', v}); });
  }
  function over(du) { // aangeroepen na afloop van elk steekspel
    const R = T.rounds[T.rounds.length - 1], m = R && R.find(x => x.duelId === du.id); if (!m || T.phase !== 'play') return;
    m.winner = du.players[du.winner].pid;
    if (R.every(x => x.winner)) { if (R.length === 1) finish(m.winner); else { clearTimeout(T.timer); T.timer = setTimeout(nextRound, SELF_GAP); } }
    else if (!H.featured) watch();
    draw(true);
  }
  function finish(pid) {
    T.phase = 'done'; T.champion = pid || null; H.featured = null; const c = pid && H.players.get(pid);
    const hard = [...QLOG.stat.values()].filter(x => x.bad).sort((a, b) => b.bad - a.bad || a.ok - b.ok).slice(0, 10).map(x => ({q: x.q, a: x.a, bad: x.bad}));
    H.players.forEach(p => api.sendMe(p)); sendAll({t: 'review', list: hard}); if (c) sendAll({t: 'champion', name: c.name, av: c.av}); draw(true);
  }
  function kick(p) {
    const du = p.duelId && H.duels.get(p.duelId); if (du) { du.forfeit(du.players.findIndex(x => x.pid === p.pid)); p.status = 'out'; return; }
    p.kicked = true; api.send(p, {t: 'err', msg: 'Je bent uit het toernooi verwijderd.'}); setTimeout(() => { try { p.conn && p.conn.close(); } catch (e) {} }, 300); H.players.delete(p.pid); draw();
  }
  function status(p) { return p.duelId ? 'speelt nu' : T.phase === 'lobby' ? 'klaar' : T.phase === 'done' ? (p.pid === T.champion ? '🏆 kampioen' : 'klaar') : ({out: 'kijkt mee', bye: 'vrijloting', won: 'door ✔'}[p.status] || 'wacht'); }
  function draw(force) {
    if (H.closed) return;
    const ps = [...H.players.values()], n = ps.filter(p => p.online).length, play = T.phase === 'play', key = JSON.stringify([T.phase, T.rounds, ps.map(p => [p.name, p.av, p.online, p.status, p.duelId]), H.settings]);
    if (!force && key === T.drawn) return; T.drawn = key; root.classList.toggle('hidden', T.phase === 'lobby');
    app.innerHTML = `${T.phase === 'lobby' ? `<div class="row" style="justify-content:space-between"><div><h1 style="margin:0">Leerlingtoernooi</h1><div class="mut" id="netst" style="font-size:13px"></div></div><div style="text-align:right"><div class="mut">Toernooicode</div><div class="code bigcode" style="font-size:52px;line-height:1">${esc(H.code)}</div></div></div>` : ''}
      <div class="grid2" style="margin-top:10px"><div class="panel"><h2>👥 Spelers (${n})</h2><div class="plist">${ps.map(p => `<div class="pcard ${p.status === 'out' && play ? 'out' : ''} ${p.online ? '' : 'off'}"><img class="pix" src="${avatarURL(p.av)}"><div style="flex:1"><div class="nm">${esc(p.name)}</div><div class="st mut">${status(p)}</div></div>${p.pid === H.self.pid ? '' : `<button class="btn sm r" data-k="${p.pid}" title="Verwijderen">✕</button>`}</div>`).join('')}</div>
        ${play ? '' : `<p>${n < 2 ? 'Stuur je vrienden de uitnodiging. Je hebt minstens 2 spelers nodig.' : 'Is iedereen er? Dan kun je beginnen.'}</p><div class="row"><button class="btn big y" id="sGo" ${n < 2 ? 'disabled' : ''}>▶ ${T.phase === 'done' ? 'Nog een toernooi' : 'Start toernooi'}</button><button class="btn b" id="sInv">📋 Kopieer uitnodiging</button></div>`}</div>
      <div class="panel">${play ? `<h2>⚔️ Toernooi</h2>${T.rounds.map((R, i) => `<h3>${R.length === 1 ? 'Finale' : 'Ronde ' + (i + 1)}</h3><div class="sched">${R.map(m => `<div class="m">${m.ps.map(x => esc(name(x))).join(' vs ')}${m.ps.length === 1 ? ' – <i>vrijloting</i>' : m.winner ? ' → <span class="w">' + esc(name(m.winner)) + '</span>' : ''}</div>`).join('')}</div>`).join('')}<p class="mut">De volgende ronde begint vanzelf.</p>`
        : `<h2>⚙️ Instellingen</h2>${settingsHtml(H.settings, false)}<div id="qpick" style="margin-top:12px"></div><p class="mut hidden" id="qcnt"></p>`}</div></div>
      <div class="row"><button class="btn r" id="sEnd">Toernooi stoppen</button><span class="mut">Laat dit tabblad open en in beeld. Jouw laptop regelt het toernooi voor iedereen.</span></div>${footer()}`;
    const q = id => document.getElementById(id);
    q('sEnd').onclick = () => { if (confirm('Toernooi stoppen? Alle spelers raken de verbinding kwijt.')) startScreen(); };
    app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const p = H.players.get(b.dataset.k); if (p && confirm(p.name + ' uit het toernooi halen?')) kick(p); });
    if (!play) {
      q('sGo').onclick = start; q('sInv').onclick = () => copyText(inviteText(H.code).replace('\n3. Wacht op de uitleg van je docent.', '\n3. Wacht tot ' + H.self.name + ' het toernooi start.'), 'Uitnodiging gekopieerd. Stuur hem naar je vrienden.');
      bindChoices(app, H.settings, () => { store('settings', H.settings); H.players.forEach(p => api.sendMe(p)); }); renderPick(q('qpick'), q('qcnt'), true);
    }
    api.netStatus();
  }
  return {T, open, draw, over, info: () => ({host: H.self.name, phase: T.phase, players: api.online().length}), close() { clearTimeout(T.timer); if (T.link && T.link.destroy) T.link.destroy(); root.remove(); }};
}
// Wachtscherm van een speler in een leerlingtoernooi
function selfLobbyHtml(s, review) {
  const t = s.self, box = (h, p) => `<div class="panel" style="text-align:center"><h2>${h}</h2><p>${p}</p></div>`;
  const list = review && t.phase === 'done' ? `<div class="panel"><h2>📖 Hier kun je nog van leren</h2>${review.length ? '<p class="mut">Deze vragen gingen vandaag het vaakst mis.</p><table>' + review.map(x => `<tr><td>${esc(x.q)}</td><td class="ok"><b>${esc(x.a)}</b></td></tr>`).join('') + '</table>' : '<p>Alles goed beantwoord. Knap!</p>'}</div>` : '';
  if (t.phase === 'lobby') return box('Je doet mee!', 'Wacht tot ' + esc(t.host) + ' het toernooi start. Er ' + (t.players === 1 ? 'is nu 1 speler.' : 'zijn nu ' + t.players + ' spelers.'));
  if (t.phase === 'done') return box('Het toernooi is klaar', 'Wil je nog een keer? Blijf hier, dan kan ' + esc(t.host) + ' een nieuw toernooi starten.') + list;
  if (s.status === 'won') return box('<span class="ok">Gewonnen! Je gaat door.</span>', 'De volgende ronde begint vanzelf.');
  if (s.status === 'bye') return box('<span class="ok">Vrijloting: je gaat door.</span>', 'De volgende ronde begint vanzelf.');
  if (s.status === 'out') return box('Je kijkt mee', 'Volg hieronder de rest van het toernooi. Aan het eind zie je welke vragen lastig waren.');
  return box('Je steekspel begint zo', '');
}
