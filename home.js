// Startseite, Abschnitte mit dem Handy (Umbau 3.12.2026). Gehört zu website-src/show.html und website/home.css.
// Wie auf Apples Produktseiten: jeder Abschnitt ist eine volle Seite mit eigenem Handy, man scrollt normal durch.
// Nichts hängt am Scroll-Stand (das hat geruckelt). Ein Abschnitt bekommt einmal die Klasse „live“, wenn er ins Bild kommt,
// dann läuft seine kleine Vorführung nach der Uhr. Alle Handys haben denselben Maßstab (--ps), er hängt nur an der Fensterbreite.
// Achtung: Abschnitte nie .show nennen. Die Klasse „show“ setzt das Seiten-Skript auf den schwebenden Knopf.
(() => {
  const root = document.querySelector('.scenes');
  if (!root) return;
  const $ = (s, el = root) => el.querySelector(s), $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const de = document.documentElement.lang === 'de';
  const num = (v, digits = 0) => v.toFixed(digits).replace('.', de ? ',' : '.');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = q => q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
  const scenes = $$('.scene'), nav = document.querySelector('.nav');
  const sceneOf = name => $(`[data-scene="${name}"]`);

  // ---------- Handys einsetzen: Rahmen aus der Vorlage, je ein Bildschirm ----------
  const tpl = $('#phone-tpl');
  $$('.ph').forEach(ph => {
    const copy = tpl.content.cloneNode(true);
    $$('.scr', copy).forEach(s => { if (s.dataset.scr !== ph.dataset.ph) s.remove(); });
    if (ph.dataset.ph === 'camera') $('.screen', copy).classList.add('on-photo');
    ph.append(copy);
  });

  // ---------- Größe: ein Maßstab für alle Handys ----------
  // Auf dem Handy zählt nur die Breite, damit sich nichts ändert, wenn Safaris Leiste ein- oder ausfährt.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  let sizedW = 0, sizedH = 0;
  function size() {
    const W = document.documentElement.clientWidth, mobile = W < 900, H = mobile ? 0 : (probe.offsetHeight || innerHeight);
    if (W === sizedW && H === sizedH) return;
    sizedW = W; sizedH = H;
    const navH = nav ? nav.offsetHeight : 64;
    const pw = mobile ? Math.min(W * .72, 300) : Math.min(340, (H - navH - 110) * .478);
    root.style.setProperty('--ps', (Math.max(pw, 190) / 421).toFixed(4));
  }
  size();
  addEventListener('resize', size); addEventListener('orientationchange', size);

  // Antippen, das auch auf dem iPhone sicher ankommt (kein „click“, der beim Scrollen verschluckt wird)
  function onTap(el, fn) {
    let sx = 0, sy = 0, down = false;
    el.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - sx, e.clientY - sy) < 12) fn(e); down = false; });
    el.addEventListener('pointercancel', () => { down = false; });
  }

  // ---------- Diagramm (vier Handys zeigen es: Start, „Sechs Dinge“, Kacheln, Schluss) ----------
  const AX = 6, DEF = [83, 100, 65, 100, 86, 100], COST = [.5, .3, .59, .5, .35, .4];
  const IDLE = [DEF, [62, 78, 92, 70, 48, 85], [96, 92, 88, 100, 90, 100], [74, 52, 100, 86, 94, 60]];
  const FINALE = [[96, 100, 90, 100, 92, 100], [83, 100, 65, 100, 86, 100], [100, 92, 96, 100, 88, 100], [78, 70, 100, 90, 95, 72]];   // Schluss beginnt in der Zone
  const C = [172.5, 166], R = 104;
  const dir = i => { const a = (-90 + 60 * i) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
  const at = (i, r) => { const d = dir(i); return [C[0] + d[0] * r, C[1] + d[1] * r]; };
  const hex = r => Array.from({ length: AX }, (_, i) => at(i, r).map(v => v.toFixed(1)).join(',')).join(' ');
  const GLYPH = ['dumbbell', 'chart', 'protein', 'flame', 'moon', 'calendar'], ORDER = [0, 3, 2, 4, 1, 5], RING = 2 * Math.PI * 28;
  const total = v => Math.round(v.reduce((p, x, i) => p * (1 - COST[i] * (1 - x / 100)), 1) * 100);

  // cycle: Wertesätze, die von selbst wechseln. follow: anderes Diagramm, dessen Werte gespiegelt werden. drag: Ecken lassen sich ziehen.
  function makeChart(scene, { cycle = null, follow = null, drag = false, zone = true } = {}) {
    const radar = $('.radar', scene), names = radar.dataset.axes.split('|');
    radar.innerHTML =
      [1, 2 / 3, 1 / 3].map(f => `<polygon class="grid" points="${hex(R * f)}"/>`).join('') +
      Array.from({ length: AX }, (_, i) => `<line class="grid" x1="${C[0]}" y1="${C[1]}" x2="${at(i, R)[0]}" y2="${at(i, R)[1]}"/>`).join('') +
      '<polygon class="shape"/>' +
      names.map((n, i) => { const p = at(i, R + 32), dy = i === 0 ? -6 : i === 3 ? 4 : 0; p[0] += i % 3 ? (i < 3 ? 20 : -20) : 0; return `<text class="num" x="${p[0]}" y="${p[1] + dy}"></text><text class="lab" x="${p[0]}" y="${p[1] + dy + 16}">${n}</text>`; }).join('') +
      names.map(() => '<circle class="dot" r="7"/>').join('') + names.map((_, i) => `<circle class="hit" r="26" data-i="${i}"/>`).join('');
    const shape = $('.shape', radar), nums = $$('.num', radar), dots = $$('.dot', radar), hits = $$('.hit', radar);
    const scoreEls = $$('[data-out="score"]', scene), knob = $('[data-out="knob"]', scene), chips = $('[data-out="chips"]', scene);
    if (chips) chips.innerHTML = names.map(n => `<li><b></b>${n}</li>`).join('');
    const chipEls = chips ? [...chips.children] : [];
    // Kacheln unter dem Diagramm wie in der App: Ring mit Symbol, Zahl, Name. Feste Reihenfolge.
    const tiles = $('.tiles', scene);
    tiles.innerHTML = ORDER.map(i => `<div class="tile"><div class="ring"><svg viewBox="0 0 64 64"><circle class="trk" cx="32" cy="32" r="28"/><circle class="arc" cx="32" cy="32" r="28" stroke-dasharray="${RING}"/></svg><i style="--g:url(/img/show/g-${GLYPH[i]}.svg)"></i></div><b></b><span>${names[i]}</span></div>`).join('');
    const tileEls = Object.fromEntries(ORDER.map((i, k) => [i, tiles.children[k]]));

    const ch = { last: 0, scene, cur: DEF.map(() => 0), target: (cycle ? cycle[0] : DEF).slice(), grab: -1, on: false, idx: 1, next: 0, key: '' };
    ch.draw = () => {
      const pts = ch.cur.map((v, i) => at(i, R * v / 100));
      shape.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
      const r = ch.cur.map(Math.round), score = total(ch.cur), low = r.indexOf(Math.min(...r));
      pts.forEach((p, i) => { for (const el of [dots[i], hits[i]]) { el.setAttribute('cx', p[0]); el.setAttribute('cy', p[1]); } });
      const key = r.join();
      if (key === ch.key) return;
      ch.key = key;
      r.forEach((v, i) => {
        nums[i].textContent = v;
        const el = tileEls[i];
        el.className = 'tile ' + (v >= 80 ? 'in' : v >= 50 ? 'way' : 'out');
        $('.arc', el).style.strokeDashoffset = RING * (1 - Math.max(v, 5) / 100);
        $('b', el).textContent = v;
      });
      scoreEls.forEach(el => el.textContent = score);
      knob.textContent = score; knob.style.left = clamp(score, 4, 96) + '%';
      if (zone) scene.classList.toggle('zone-on', score >= 80);
      chipEls.forEach((li, i) => { li.firstChild.textContent = r[i]; li.classList.toggle('low', i === low && r[i] < 100); });
    };
    ch.step = now => {
      if (!ch.on) return;
      if (follow) ch.target = follow.target;
      else if (cycle && !reduce && now > ch.next) { if (ch.next) ch.target = cycle[ch.idx++ % cycle.length].slice(); ch.next = now + 3200; }
      const f = 1 - Math.exp(-Math.min(now - (ch.last || now), 100) / 240);   // nach der Uhr, damit es bei wenigen Bildern pro Sekunde nicht langsamer wird
      ch.last = now;
      let moved = false;
      for (let k = 0; k < AX; k++) { const d = ch.target[k] - ch.cur[k]; if (Math.abs(d) > .05) { ch.cur[k] += d * (ch.grab === k || reduce ? 1 : f); moved = true; } }
      if (moved) ch.draw();
    };
    if (drag) {
      radar.classList.add('drag');
      const toAxis = e => {
        const b = radar.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 345 - C[0], y = (e.clientY - b.top) / b.height * 330 - C[1], d = dir(ch.grab);
        return clamp((x * d[0] + y * d[1]) / R * 100, 12, 100);
      };
      hits.forEach(h => {
        h.addEventListener('pointerdown', e => { ch.grab = +h.dataset.i; dots[ch.grab].classList.add('grabbed'); e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch {} });
        h.addEventListener('pointermove', e => { if (ch.grab >= 0) ch.target[ch.grab] = toAxis(e); });
        const end = () => { if (ch.grab >= 0) dots[ch.grab].classList.remove('grabbed'); ch.grab = -1; };
        h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
      });
    }
    ch.draw();
    return ch;
  }
  const dragChart = makeChart(sceneOf('chart'), { drag: true });
  const charts = [makeChart($('.scene.hero'), { cycle: IDLE, zone: false }), dragChart, makeChart(sceneOf('tiles'), { follow: dragChart }), makeChart(sceneOf('finale'), { cycle: FINALE })];

  // ---------- Einstieg: das Handy ragt unten aus dem Bild, der Schnitt darf aber nie durch eine Kachel mit Ring gehen (Timur 5.12.) ----------
  // Fällt die Unterkante in einen geschützten Streifen, läuft das Handy schon knapp darüber weich ins Weiß aus (home.css, --cut).
  const hero = $('.scene.hero'), heroPh = $('.ph', hero);
  function fitHero() {
    hero.style.removeProperty('--cut');
    const ps = parseFloat(getComputedStyle(root).getPropertyValue('--ps')) || .7;
    let cut = hero.offsetHeight;
    // Geschützte Streifen im Bildschirm (Bildschirm-Pixel): unterste Achse und Zonen-Leiste mit rundem Regler samt Beschriftung, dann jede Kachelreihe
    const tabs = $('.m-tabs', hero), bandL = $('.band-l', hero), tiles = $$('.tile', hero), radarTop = tabs.offsetTop + tabs.offsetHeight + 4;   // SVG hat kein offsetTop
    const zones = [[radarTop + 280, bandL.offsetTop + bandL.offsetHeight]];   // unterste Achse (Kalorien) bis Zonen-Beschriftung
    for (let k = 0; k < tiles.length; k += 2) zones.push([tiles[k].offsetTop, tiles[k].offsetTop + tiles[k].offsetHeight]);
    const y = v => heroPh.offsetTop + (14 + v) * ps;
    for (const [a, b] of zones) if (cut > y(a) - 10 * ps && cut < y(b) + 12 * ps) { cut = Math.round(y(a) - 12 * ps); break; }
    if (cut !== hero.offsetHeight) hero.style.setProperty('--cut', cut + 'px');
  }
  fitHero(); document.fonts?.ready.then(fitHero); addEventListener('load', fitHero);   // Schrift verschiebt die Überschrift, danach neu messen
  let fitW = innerWidth, fitH = probe.offsetHeight;
  addEventListener('resize', () => { if (innerWidth !== fitW || probe.offsetHeight !== fitH) { fitW = innerWidth; fitH = probe.offsetHeight; fitHero(); } });

  // Kurze Vorführung nach der Uhr: fn bekommt 0 bis 1
  function play(ms, fn, delay = 0) {
    if (reduce) return fn(1);
    const t0 = performance.now() + delay;
    const tick = now => { const p = clamp((now - t0) / ms); fn(p); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  // ---------- Training: Sätze haken sich nacheinander ab. Sobald der Besucher einen antippt, gehören sie ihm. ----------
  const train = sceneOf('training'), sets = $$('.set', train), timerEl = $('[data-out="timer"]', train);
  let setDone = [false, false, false], setsMine = false, timer = 180;
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function drawSets() {
    const next = setDone.indexOf(false);
    sets.forEach((el, i) => {
      if (setDone[i] && !el.classList.contains('done')) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
      el.classList.toggle('done', setDone[i]); el.classList.toggle('next', i === next);
    });
  }
  function restTimer() { timer = 180; timerEl.textContent = fmt(timer); const p = timerEl.parentNode, first = !p.classList.contains('on'); p.classList.add('on'); if (first) return; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  sets.forEach((el, i) => onTap(el, () => { setsMine = true; setDone[i] = !setDone[i]; drawSets(); if (setDone[i]) restTimer(); }));
  setInterval(() => { if (train.vis && timerEl.parentNode.classList.contains('on') && timer > 0) timerEl.textContent = fmt(--timer); }, 1000);
  drawSets();

  // ---------- Fortschritt: Linie zeichnet sich, Gewicht zählt hoch ----------
  const prog = sceneOf('progress'), line = $('.p-line', prog), dot = $('.p-dot', prog);
  { let x = -4, y = 300, d = `M${x} ${y}`;
    for (let k = 0; k < 9; k++) { x += k ? 26 : 12; d += ` H${x}`; x += 19; y -= 26; d += ` L${x} ${y}`; }
    line.setAttribute('d', d + ` H${x + 14} L${x + 22} ${y - 26}`); }
  const lineLen = line.getTotalLength(), kgEls = $$('[data-out="kg"]', prog), dkgEls = $$('[data-out="dkg"]', prog);
  line.style.strokeDasharray = 1;
  function drawProgress(q) {
    const p = ease(q), pt = line.getPointAtLength(lineLen * p), kg = Math.round((40 + 22.5 * p) * 2) / 2;
    line.style.strokeDashoffset = 1 - p;
    dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
    kgEls.forEach(el => el.textContent = num(kg, 1)); dkgEls.forEach(el => el.textContent = num(kg - 40, 1));
  }
  drawProgress(0);

  // ---------- Kamera: löst von selbst aus, Auslöser und „Eintragen“ gehen auch von Hand ----------
  const cam = $('.s-cam', sceneOf('camera'));
  let camMine = false;
  onTap($('[data-act="shoot"]', cam), () => { camMine = true; cam.classList.add('shot'); });
  onTap($('[data-act="add"]', cam), () => { camMine = true; cam.classList.remove('shot'); });

  // ---------- Freunde: du kletterst in der Liga nach oben ----------
  const friends = sceneOf('friends'), league = $('.league', friends), rankEls = $$('[data-out="rank"]', friends);
  const people = [['you', league.dataset.you, 'T', '#ffe0e6', '#ff3b5c'], ['garik', 'Garik', 'G', '#d9ecff', '#0a84ff'], ['ben', 'Ben', 'B', '#d8f6e0', '#1f9d4c'], ['anna', 'Anna', 'A', '#ffe9d4', '#ff8a1f'], ['lea', 'Lea', 'L', '#e3e3e6', '#1c1c1e']];
  const base = { garik: 61, ben: 52, anna: 34, lea: 8 };
  league.innerHTML = people.map(p => `<div class="lg ${p[0] === 'you' ? 'you' : ''}" data-id="${p[0]}"><b></b><i style="background:${p[3]};color:${p[4]}">${p[2]}</i><div><b>${p[1]}</b><span></span></div>${p[0] === 'garik' ? `<u data-act="nudge">${league.dataset.nudge}</u>` : ''}</div>`).join('');
  const rows = Object.fromEntries($$('.lg', league).map(el => [el.dataset.id, el]));
  const nudge = $('[data-act="nudge"]', friends), thanks = $('[data-act="thanks"]', friends);
  onTap(nudge, () => { nudge.textContent = league.dataset.nudged; nudge.classList.add('sent'); });
  onTap(thanks, () => thanks.parentNode.classList.add('gone'));
  let leagueKey = -1;
  function drawLeague(q) {
    const you = Math.round(41 + 35 * ease(q));
    if (you === leagueKey) return;
    leagueKey = you;
    Object.entries({ you, ...base }).sort((a, b) => b[1] - a[1]).forEach(([id, pts], rank) => {
      const el = rows[id];
      el.style.transform = `translateY(${rank * 56}px)`;
      el.firstChild.textContent = rank + 1; $('span', el).textContent = pts + ' ' + league.dataset.pts;
      if (id === 'you') rankEls.forEach(o => o.textContent = rank + 1);
    });
  }
  drawLeague(0);

  // ---------- Abschnitt kommt ins Bild: einblenden und Vorführung starten (einmal) ----------
  const START = {
    // Nur der erste Satz hakt sich von selbst ab (nach einer Weile), dann läuft der Pause-Timer. Die anderen tippt der Besucher (Timur 5.12.).
    training: () => setTimeout(() => { if (!setsMine) { setDone[0] = true; drawSets(); restTimer(); } }, reduce ? 0 : 2200),
    progress: () => play(2800, drawProgress, 500),
    camera: () => setTimeout(() => { if (!camMine) cam.classList.add('shot'); }, reduce ? 0 : 1700),
    friends: () => play(2600, drawLeague, 800),
  };
  function goLive(scene) {
    if (scene.classList.contains('live')) return;
    scene.classList.add('live');
    charts.forEach(ch => { if (ch.scene === scene) setTimeout(() => { ch.on = true; }, reduce ? 0 : 450); });
    START[scene.dataset.scene]?.();
  }
  const liveIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { goLive(e.target); liveIO.unobserve(e.target); } }), { rootMargin: '0px 0px -28% 0px' });
  scenes.forEach(s => liveIO.observe(s));
  goLive(scenes[0]);

  // Sichtbarkeit: Diagramme rechnen nur, solange ihr Abschnitt zu sehen ist
  let running = false;
  function loop(now) {
    let any = false;
    for (const ch of charts) if (ch.scene.vis) { any = true; ch.step(now); }
    if (any) requestAnimationFrame(loop); else running = false;
  }
  const visIO = new IntersectionObserver(es => {
    es.forEach(e => { e.target.vis = e.isIntersecting; });
    if (!running && charts.some(ch => ch.scene.vis)) { running = true; requestAnimationFrame(loop); }
  });
  scenes.forEach(s => visIO.observe(s));

  // Kopfzeile dunkel, solange ein schwarzer Abschnitt direkt unter ihr liegt
  const under = new Set();
  const navIO = new IntersectionObserver(es => {
    es.forEach(e => under[e.isIntersecting ? 'add' : 'delete'](e.target));
    const top = [...under].sort((a, b) => a.offsetTop - b.offsetTop)[0];
    document.body.classList.toggle('on-dark', !!top && top.dataset.theme === 'dark');
  }, { rootMargin: '-40px 0px -92% 0px' });
  scenes.forEach(s => navIO.observe(s));

  // Fragen weich auf- und zuklappen wie auf /creators: Hoehe laeuft mit, der Pfeil dreht sofort, immer nur eine Frage offen
  const faqs = [...document.querySelectorAll('.faq-list details')], run = new Map();
  const fold = (d, opening) => {
    const sm = d.querySelector('summary'), from = d.offsetHeight;
    if (run.has(d)) run.get(d).cancel();
    d.open = true; d.classList.toggle('on', opening);
    const to = opening ? d.scrollHeight + 1 : sm.offsetHeight + 1;
    if (reduce) { d.open = opening; return; }
    const an = d.animate({ height: [from + 'px', to + 'px'] }, { duration: 320, easing: 'cubic-bezier(.3,.7,.2,1)' });
    run.set(d, an);
    an.onfinish = () => { run.delete(d); if (!opening) d.open = false; };
  };
  for (const d of faqs) d.querySelector('summary').addEventListener('click', e => {
    e.preventDefault();
    const opening = !d.classList.contains('on');
    if (opening) for (const o of faqs) if (o !== d && o.classList.contains('on')) fold(o, false);
    fold(d, opening);
  });

  // Laufband: Inhalt verdoppeln, damit es ohne Sprung durchläuft
  document.querySelectorAll('.marquee').forEach(m => { const c = m.firstElementChild.cloneNode(true); c.setAttribute('aria-hidden', 'true'); m.append(c); });
})();
