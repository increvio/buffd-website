// Rezensionen (3.12.): Sterne einsetzen, Endlos-Wischen in beide Richtungen, Pfeile am PC. Gehört zu reviews.css.
(() => {
  const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z"/></svg>';
  document.querySelectorAll('.rv').forEach(rv => {
    const track = rv.querySelector('.rv-track');
    track.querySelectorAll('.rv-card').forEach(c => c.insertAdjacentHTML('afterbegin', `<div class="rv-stars" role="img" aria-label="5 out of 5 stars">${STAR.repeat(5)}</div>`));
    const orig = [...track.children], n = orig.length;
    const copy = () => orig.map(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.inert = true; return k; });
    track.prepend(...copy()); track.append(...copy());
    // Breite eines Satzes = Abstand zwischen der ersten Karte der Mitte und der ersten Karte der Kopie davor
    const setW = () => track.children[n].offsetLeft - track.children[0].offsetLeft;
    const center = () => { track.style.scrollSnapType = 'none'; track.scrollLeft = track.children[n].offsetLeft - track.children[0].offsetLeft; requestAnimationFrame(() => { track.style.scrollSnapType = ''; }); };
    center();
    let t;
    const settle = () => {
      const w = setW(), x = track.scrollLeft;
      if (x < w * .5 || x > w * 1.5) { track.style.scrollSnapType = 'none'; track.scrollLeft = x + (x < w * .5 ? w : -w); requestAnimationFrame(() => { track.style.scrollSnapType = ''; }); }
    };
    track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(settle, 140); }, { passive: true });
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(center, 200); });
    const nav = rv.querySelector('.rv-nav');
    if (nav) nav.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      track.scrollBy({ left: (b.dataset.dir === 'prev' ? -1 : 1) * step, behavior: 'smooth' });
    });
  });
})();
