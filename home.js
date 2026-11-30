// Scroll-Präsentation der Startseite (30.11.2026). Gehört zu website-src/show.html und website/home.css.
// Der Scroll-Stand wird zu einer Zahl t (0 bis 7,5): die Stelle vor dem Komma ist die Szene, der Rest der Fortschritt darin.
// Jede Szene steht erst still (HOLD), dann fährt das Handy zur nächsten Stelle und der Bildschirm schiebt sich weiter.
// Achtung: Der Abschnitt heißt .reel, nicht .show. Die Klasse „show“ setzt das Seiten-Skript auf den schwebenden Knopf.
(() => {
  const reel = document.querySelector('.reel');
  if (!reel) return;
  const $ = (s, el = reel) => el.querySelector(s), $$ = (s, el = reel) => [...el.querySelectorAll(s)];
  const stage = $('.stage'), rig = $('.rig'), phone = $('.phone'), screen = $('.screen'), nav = document.querySelector('.nav');
  const caps = $$('.cap'), fan = $$('.fan img'), fanBox = $('.fan');
  const scr = Object.fromEntries($$('.scr').map(el => [el.dataset.scr, el]));
  const out = name => $$(`[data-out="${name}"]`);
  const de = document.documentElement.lang === 'de';
  const num = (v, digits = 0) => v.toFixed(digits).replace('.', de ? ',' : '.');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, q) => a + (b - a) * q;
  const ease = q => q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;

  const N = 8, TMAX = 7.5;
  const LEN = [.5, .6, .65, 1, 1, .85, 1, .8];       // Scroll-Strecke je Szene, in Bildschirmhöhen mal 0,85 (die letzte läuft nur bis t = 7,5)
  const HOLD = [.12, .6, .7, .7, .7, .7, .7, 1];     // Anteil der Szene, in dem das Handy stillsteht
  const THEMES = ['light', 'dark', 'dark', 'soft', 'dark', 'light', 'soft', 'light'];
  const SCREENS = ['muscle', 'muscle', 'muscle', 'training', 'progress', 'camera', 'friends', 'muscle'];
  const SIDE = [0, 1, 1, -1, 1, -1, 1, 0];           // Handy rechts (1) oder links (-1) vom Text, nur auf breiten Bildschirmen
  const UNIT = .85, SPAN = LEN.map((l, i) => l * (i === N - 1 ? TMAX - (N - 1) : 1));

  // ---------- Maße ----------
  let W, H, navH, s0, mobile, keys = [], range = 1;
  function measure() {
    W = stage.clientWidth; navH = nav ? nav.offsetHeight : 0; mobile = W < 900;
    H = Math.min(stage.clientHeight, innerHeight);   // sichtbare Höhe: in Safari ist die Bühne höher als das Fenster, solange die Leiste zu sehen ist
    stage.style.setProperty('--nav', navH + 'px');
    range = SPAN.reduce((a, b) => a + b, 0) * UNIT * stage.clientHeight;   // feste Höhe, sonst springt der Stand, wenn Safaris Leiste einfährt
    reel.style.height = range + stage.clientHeight + 'px';
    const avail = H - navH, mid = navH + avail / 2;
    const pw = mobile ? Math.min(W * .74, 310) : Math.min(340, (avail - 56) * .478);
    s0 = Math.max(pw, 150) / 421;
    rig.style.top = fanBox.style.top = mid + 'px';
    const X = mobile ? 0 : Math.min(W * .2, 290);
    keys = caps.map((cap, i) => {
      const top = mobile || i === 0 || i === N - 1, bottom = cap.offsetTop + cap.offsetHeight;
      let s = i === N - 1 ? s0 * .88 : i === 0 ? s0 * 1.12 : s0;
      // Auf dem Handy passt das ganze Gerät unter den Text, nichts wird unten abgeschnitten (Start und Schluss dürfen überstehen).
      if (mobile && i > 0 && i < N - 1) s = Math.min(s, (H - bottom - 30) / 880);
      const gap = i === 0 ? 6 : mobile ? 14 : 30;
      return { x: SIDE[i] * X, y: top ? Math.max(bottom + gap + 880 * s / 2 - mid, mobile ? -9999 : 10) : 0, s, rx: i === 0 ? 14 : 0, rz: i === 0 ? -4 : 0 };
    });
  }
  // Scroll-Stand in t umrechnen (jede Szene hat ihre eigene Strecke)
  function readT() {
    let u = clamp(-reel.getBoundingClientRect().top / range) * SPAN.reduce((a, b) => a + b, 0);
    for (let i = 0; i < N; i++) { if (u <= SPAN[i] || i === N - 1) return Math.min(TMAX, i + u / LEN[i]); u -= SPAN[i]; }
  }

  // Antippen, das auch auf dem iPhone sicher ankommt (kein „click“, der beim Scrollen verschluckt wird)
  function onTap(el, fn) {
    let sx = 0, sy = 0, down = false;
    el.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - sx, e.clientY - sy) < 12) fn(e); down = false; });
    el.addEventListener('pointercancel', () => { down = false; });
  }

  // ---------- Diagramm ----------
  const AX = 6, DEF = [83, 100, 65, 100, 86, 100], COST = [.5, .3, .59, .5, .35, .4];
  const IDLE = [DEF, [62, 78, 92, 70, 48, 85], [96, 92, 88, 100, 90, 100], [74, 52, 100, 86, 94, 60]];
  const FINALE = [[96, 100, 90, 100, 92, 100], [83, 100, 65, 100, 86, 100], [100, 92, 96, 100, 88, 100], [78, 70, 100, 90, 95, 72]];   // Schluss beginnt in der Zone
  const radar = $('.radar'), names = radar.dataset.axes.split('|'), C = [172.5, 166], R = 104;
  const dir = i => { const a = (-90 + 60 * i) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
  const at = (i, r) => { const d = dir(i); return [C[0] + d[0] * r, C[1] + d[1] * r]; };
  const hex = r => Array.from({ length: AX }, (_, i) => at(i, r).map(v => v.toFixed(1)).join(',')).join(' ');
  radar.innerHTML =
    [1, 2 / 3, 1 / 3].map(f => `<polygon class="grid" points="${hex(R * f)}"/>`).join('') +
    Array.from({ length: AX }, (_, i) => `<line class="grid" x1="${C[0]}" y1="${C[1]}" x2="${at(i, R)[0]}" y2="${at(i, R)[1]}"/>`).join('') +
    '<polygon class="shape"/>' +
    names.map((n, i) => { const p = at(i, R + 32), dy = i === 0 ? -6 : i === 3 ? 4 : 0; p[0] += i % 3 ? (i < 3 ? 20 : -20) : 0; return `<text class="num" x="${p[0]}" y="${p[1] + dy}"></text><text class="lab" x="${p[0]}" y="${p[1] + dy + 16}">${n}</text>`; }).join('') +
    names.map(() => '<circle class="dot" r="7"/>').join('') + names.map((_, i) => `<circle class="hit" r="26" data-i="${i}"/>`).join('');
  const shape = $('.shape', radar), nums = $$('.num', radar), dots = $$('.dot', radar), hits = $$('.hit', radar);
  const chips = out('chips')[0];
  chips.innerHTML = names.map(n => `<li><b></b>${n}</li>`).join('');
  const chipEls = [...chips.children], knob = out('knob')[0];
  // Kacheln unter dem Diagramm wie in der App: Ring mit Symbol, Zahl, Name. Feste Reihenfolge.
  const GLYPH = ['dumbbell', 'chart', 'protein', 'flame', 'moon', 'calendar'], ORDER = [0, 3, 2, 4, 1, 5], RING = 2 * Math.PI * 28;
  const tiles = $('.tiles');
  tiles.innerHTML = ORDER.map(i => `<div class="tile"><div class="ring"><svg viewBox="0 0 64 64"><circle class="trk" cx="32" cy="32" r="28"/><circle class="arc" cx="32" cy="32" r="28" stroke-dasharray="${RING}"/></svg><i style="--g:url(/img/show/g-${GLYPH[i]}.svg)"></i></div><b></b><span>${names[i]}</span></div>`).join('');
  const tileEls = Object.fromEntries(ORDER.map((i, k) => [i, tiles.children[k]]));
  const total = v => Math.round(v.reduce((p, x, i) => p * (1 - COST[i] * (1 - x / 100)), 1) * 100);

  let cur = DEF.map(() => 0), target = DEF.slice(), dragged = false, grab = -1, idleAt = 0, idleIdx = 0, wasEnd = false, tileKey = '';
  function drawChart() {
    const pts = cur.map((v, i) => at(i, R * v / 100));
    shape.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
    const r = cur.map(Math.round), score = total(cur), low = r.indexOf(Math.min(...r));
    pts.forEach((p, i) => { for (const el of [dots[i], hits[i]]) { el.setAttribute('cx', p[0]); el.setAttribute('cy', p[1]); } nums[i].textContent = r[i]; });
    out('score').forEach(el => el.textContent = score);
    knob.textContent = score; knob.style.left = clamp(score, 4, 96) + '%';
    stage.classList.toggle('zone-on', score >= 80 && (sceneNow === 1 || sceneNow === 2 || sceneNow === 7));
    chipEls.forEach((li, i) => { li.firstChild.textContent = r[i]; li.classList.toggle('low', i === low && r[i] < 100); });
    const key = r.join();
    if (key === tileKey) return;
    tileKey = key;
    r.forEach((v, i) => {
      const el = tileEls[i];
      el.className = 'tile ' + (v >= 80 ? 'in' : v >= 50 ? 'way' : 'out');
      $('.arc', el).style.strokeDashoffset = RING * (1 - Math.max(v, 5) / 100);
      $('b', el).textContent = v;
    });
  }
  // Ecken ziehen
  const toAxis = e => {
    const b = radar.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 345 - C[0], y = (e.clientY - b.top) / b.height * 330 - C[1], d = dir(grab);
    return clamp((x * d[0] + y * d[1]) / R * 100, 12, 100);
  };
  hits.forEach(h => {
    h.addEventListener('pointerdown', e => { grab = +h.dataset.i; dragged = true; dots[grab].classList.add('grabbed'); e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch {} });
    h.addEventListener('pointermove', e => { if (grab < 0) return; target[grab] = toAxis(e); });
    const end = () => { if (grab >= 0) dots[grab].classList.remove('grabbed'); grab = -1; };
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
  });

  // ---------- Training ----------
  // Beim Scrollen haken sich die Sätze von selbst ab. Sobald der Besucher einen antippt, gehören sie ihm, bis er die Szene verlässt.
  const sets = $$('.set'), timerEl = out('timer')[0];
  let setDone = [false, false, false], setsMine = false, setKey = '', timer = 169, timerOn = false;
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  sets.forEach((el, i) => onTap(el, () => {
    setsMine = true; setDone[i] = !setDone[i]; drawSets(0);
    if (setDone[i]) { timer = 180; timerEl.textContent = fmt(timer); const p = timerEl.parentNode; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  }));
  setInterval(() => { if (timerOn && timer > 0) timerEl.textContent = fmt(--timer); }, 1000);
  function drawSets(lp) {
    if (!setsMine) setDone = [.3, .55, .8].map(x => lp > x);
    const key = setDone.join();
    if (key === setKey) return;
    setKey = key;
    const next = setDone.indexOf(false);
    sets.forEach((el, i) => {
      if (setDone[i] && !el.classList.contains('done')) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
      el.classList.toggle('done', setDone[i]); el.classList.toggle('next', i === next);
    });
  }

  // ---------- Fortschritt ----------
  const line = $('.p-line'), dot = $('.p-dot');
  { let x = -4, y = 300, d = `M${x} ${y}`;
    for (let k = 0; k < 9; k++) { x += k ? 26 : 12; d += ` H${x}`; x += 19; y -= 26; d += ` L${x} ${y}`; }
    line.setAttribute('d', d + ` H${x + 14} L${x + 22} ${y - 26}`); }
  const lineLen = line.getTotalLength();
  line.style.strokeDasharray = 1;
  function drawProgress(lp) {
    const p = ease(clamp(lp / .9)), pt = line.getPointAtLength(lineLen * p);
    line.style.strokeDashoffset = 1 - p;
    dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
    const kg = Math.round((40 + 22.5 * p) * 2) / 2;
    out('kg').forEach(el => el.textContent = num(kg, 1)); out('dkg').forEach(el => el.textContent = num(kg - 40, 1));
  }

  // ---------- Kamera ----------
  let shotUser = null;
  onTap($('[data-act="shoot"]'), () => { shotUser = true; lastT = -1; });
  onTap($('[data-act="add"]'), () => { shotUser = false; lastT = -1; });

  // ---------- Freunde ----------
  const league = $('.league');
  const people = [['you', league.dataset.you, 'T', '#ffe0e6', '#ff3b5c'], ['garik', 'Garik', 'G', '#d9ecff', '#0a84ff'], ['ben', 'Ben', 'B', '#d8f6e0', '#1f9d4c'], ['anna', 'Anna', 'A', '#ffe9d4', '#ff8a1f'], ['lea', 'Lea', 'L', '#e3e3e6', '#1c1c1e']];
  const base = { garik: 61, ben: 52, anna: 34, lea: 8 };
  league.innerHTML = people.map(p => `<div class="lg ${p[0] === 'you' ? 'you' : ''}" data-id="${p[0]}"><b></b><i style="background:${p[3]};color:${p[4]}">${p[2]}</i><div><b>${p[1]}</b><span></span></div>${p[0] === 'garik' ? `<u data-act="nudge">${league.dataset.nudge}</u>` : ''}</div>`).join('');
  const rows = Object.fromEntries($$('.lg', league).map(el => [el.dataset.id, el]));
  const nudge = $('[data-act="nudge"]'), thanks = $('[data-act="thanks"]');
  onTap(nudge, () => { nudge.textContent = league.dataset.nudged; nudge.classList.add('sent'); });
  onTap(thanks, () => thanks.parentNode.classList.add('gone'));
  let leagueKey = '';
  function drawLeague(lp) {
    const you = Math.round(41 + 35 * ease(clamp(lp / .8)));
    if (you === leagueKey) return;
    leagueKey = you;
    const order = Object.entries({ you, ...base }).sort((a, b) => b[1] - a[1]);
    order.forEach(([id, pts], rank) => {
      const el = rows[id];
      el.style.transform = `translateY(${rank * 56}px)`;
      el.firstChild.textContent = rank + 1; $('span', el).textContent = pts + ' ' + league.dataset.pts;
      if (id === 'you') out('rank').forEach(o => o.textContent = rank + 1);
    });
  }
  const resetTouches = () => { setsMine = false; shotUser = null; nudge.textContent = league.dataset.nudge; nudge.classList.remove('sent'); thanks.parentNode.classList.remove('gone'); };

  // ---------- Bild für Bild ----------
  let sceneNow = 0, lastT = -1, born = performance.now(), visible = true, lastTouchScene = -1, drawnT = -1;
  function frame(now) {
    if (visible) {
      const t = readT(), i = Math.min(N - 1, Math.floor(t)), f = t - i, j = Math.min(N - 1, i + 1), hold = HOLD[i];
      const q = i < N - 1 ? ease(clamp((f - hold) / (1 - hold))) : 0;
      sceneNow = q > .5 ? j : i;
      const lp = k => clamp((t - k) / HOLD[k]);

      if (t !== lastT) {
        lastT = t;
        // Handy
        const a = keys[i], b = keys[j];
        const ry = reduce ? 0 : Math.sin(q * Math.PI) * 16 * Math.sign(b.x - a.x);
        phone.style.transform = `translate3d(${lerp(a.x, b.x, q)}px,${lerp(a.y, b.y, q)}px,0) scale(${lerp(a.s, b.s, q)}) rotateX(${lerp(a.rx, b.rx, q)}deg) rotateY(${ry}deg) rotateZ(${lerp(a.rz, b.rz, q)}deg)`;
        // Texte: kommen am Ende der Fahrt, gehen, sobald das Handy losfährt
        caps.forEach((cap, k) => {
          const inn = k === 0 ? 1 : clamp((t - (k - .2)) / .18), away = k === N - 1 ? 0 : clamp((t - (k + HOLD[k] - .03)) / (k === 0 ? .3 : .15)), o = Math.min(inn, 1 - away);
          cap.style.setProperty('--o', o.toFixed(3)); cap.style.setProperty('--ty', ((1 - ease(inn)) * 46 - ease(away) * 46).toFixed(1) + 'px');
          cap.classList.toggle('on', o > .6);
        });
        // Farbe der Bühne und der Kopfzeile
        const theme = THEMES[sceneNow];
        if (stage.dataset.theme !== theme) stage.dataset.theme = theme;
        document.body.classList.toggle('on-dark', theme === 'dark' && t < TMAX - .01);
        // Bildschirme schieben sich weiter
        const q2 = ease(clamp((f - hold - .02) / .24)), from = SCREENS[i], to = SCREENS[j];
        for (const [name, el] of Object.entries(scr)) {
          let x = null;
          if (name === from && name === to) x = 0; else if (name === from) x = -q2 * 100; else if (name === to && q2 > 0) x = (1 - q2) * 100;
          if (from !== to && q2 >= 1) x = name === to ? 0 : null;
          el.style.visibility = x === null ? 'hidden' : 'visible';
          if (x !== null) el.style.transform = `translate3d(${x}%,0,0)`;
        }
        screen.classList.toggle('on-photo', (q2 > .5 ? to : from) === 'camera');
        // Szenen
        const down = t > 5 ? 0 : ease(clamp((t - (1 + HOLD[1] + .02)) / .32));
        $('.mscroll').style.transform = `translate3d(0,${-down * 404}px,0)`;
        radar.classList.toggle('live', t > .9 && t < 1 + HOLD[1]);
        drawSets(lp(3)); drawProgress(lp(4)); drawLeague(lp(6));
        scr.camera.classList.toggle('shot', shotUser ?? lp(5) > .45);
        timerOn = t > 2.85 && t < 3.8;
        if (sceneNow !== lastTouchScene) { if (![3, 5, 6].includes(sceneNow)) resetTouches(); lastTouchScene = sceneNow; }
        // Fächer am Ende
        const fo = ease(clamp((t - 6.82) / .5)), fs = keys[N - 1].s, fy = lerp(a.y, b.y, q);
        fan.forEach(img => {
          const k = +img.dataset.k, ak = Math.abs(k);
          img.style.opacity = fo;
          img.style.transform = `translate3d(${k * 421 * fs * .8 * fo}px,${fy + ak * 14 * fo}px,0) scale(${fs * (1 - ak * .09)}) rotate(${k * 3 * fo}deg)`;
          img.style.zIndex = 3 - ak;
        });
      }

      // Diagramm lebt: am Anfang und am Ende wechseln die Werte von selbst, dazwischen gehören sie dem Besucher.
      // Am Ende steht es zuerst in der Zone und fällt erst danach auch mal ab.
      const start = t < .45, end = t > 6.6;
      if (end && !wasEnd) { idleIdx = 1; idleAt = now + 1400; target = FINALE[0].slice(); cur = target.slice(); tileKey = ''; }
      wasEnd = end;
      if (start || end) {
        dragged = false;
        if (!reduce && now - idleAt > 2600) { idleAt = now; const set = end ? FINALE : IDLE; target = set[idleIdx++ % set.length].slice(); }
      } else if (!dragged) { target = DEF.slice(); idleIdx = 1; idleAt = now; }
      const grow = reduce ? 1 : ease(clamp((now - born - 350) / 1300));
      let moved = false;
      for (let k = 0; k < AX; k++) { const goal = target[k] * grow, d = goal - cur[k]; if (Math.abs(d) > .05) { cur[k] += d * (grab === k ? 1 : .11); moved = true; } }
      if (moved || t !== drawnT) drawChart();
      drawnT = t;
    }
    requestAnimationFrame(frame);
  }

  const again = () => { measure(); lastT = -1; };
  measure();
  addEventListener('resize', again); addEventListener('load', again); addEventListener('orientationchange', again);
  if (window.visualViewport) visualViewport.addEventListener('resize', again);
  if (document.fonts?.ready) document.fonts.ready.then(again);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) document.body.classList.remove('on-dark'); }).observe(reel);
  requestAnimationFrame(frame);

  // Laufband: Inhalt verdoppeln, damit es ohne Sprung durchläuft
  document.querySelectorAll('.marquee').forEach(m => { const c = m.firstElementChild.cloneNode(true); c.setAttribute('aria-hidden', 'true'); m.append(c); });
})();
