// Besucher-Statistik (HeyCatch) nur nach Einwilligung.
// Einbau nach heycatch.ai/agents.md: fester Import, init einmal auf Modulebene, Einwilligung über
// optOutCapturingByDefault / optInCapturing. Vor dem „Ja“ wird nichts gesendet.
// @heycatch/sdk 0.8.5 (npm-Tag „latest“ am 3.12.2026), unverändert aus dem npm-Paket (dist/index.js).
// Liegt bei uns statt bei esm.sh, damit kein weiterer Anbieter die IP der Besucher bekommt.
// Neue Version: npm pack @heycatch/sdk, dist/index.js nach vendor/ kopieren, Dateinamen hier anpassen.
import { analytics } from '/vendor/heycatch-sdk-0.8.5.js';

const KEY = 'buffdStats'; // '1' = Ja, '0' = Nein
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const save = v => { try { localStorage.setItem(KEY, v); } catch {} };

analytics.init({
  projectKey: 'hck_pk_ZHXrZmc70RO7kX1VKAs7C_JaArgdvhUv',
  site: 'landing',
  requestBatching: false,
  optOutCapturingByDefault: read() !== '1',
  install: { framework: 'web', agent: 'claude-code' },
});

(() => {
  const de = document.documentElement.lang === 'de';

  // Widerruf: Zählen stoppen und alles löschen, was das SDK im Browser abgelegt hat
  const forget = () => {
    try { analytics.optOutCapturing(); } catch {}
    try {
      Object.keys(localStorage).filter(k => /^((__)?ph_|heycatch_)/.test(k)).forEach(k => localStorage.removeItem(k));
      Object.keys(sessionStorage).filter(k => /^((__)?ph_|heycatch_)/.test(k)).forEach(k => sessionStorage.removeItem(k));
    } catch {}
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^((__)?ph_|heycatch_)/.test(n)).forEach(n => {
      const host = location.hostname.split('.').slice(-2).join('.');
      document.cookie = `${n}=; Max-Age=0; path=/`;
      document.cookie = `${n}=; Max-Age=0; path=/; domain=.${host}`;
    });
  };

  const ask = () => {
    if (document.getElementById('stats-ask')) return;
    const css = document.createElement('style');
    css.textContent = `#stats-ask{position:fixed;z-index:60;left:max(14px,env(safe-area-inset-left));right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));margin:0 auto;max-width:460px;box-sizing:border-box;background:#fff;color:#1c1c1e;border-radius:22px;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.16),0 0 0 1px rgba(0,0,0,.06);font:500 16px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif}
#stats-ask p{margin:0 0 14px}
#stats-ask a{color:inherit}
#stats-ask div{display:flex;gap:10px}
#stats-ask button{flex:1;min-height:48px;border:0;border-radius:14px;font:600 16px/1 inherit;font-family:inherit;cursor:pointer;background:#1c1c1e;color:#fff}
#stats-ask button:active{transform:scale(.98)}
#stats-ask button:focus-visible{outline:3px solid #1c1c1e;outline-offset:3px}`;
    const box = document.createElement('div');
    box.id = 'stats-ask';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', de ? 'Besucher-Statistik' : 'Visitor statistics');
    box.innerHTML = de
      ? '<p>Dürfen wir deinen Besuch zählen? So machen wir Buffd besser. <a href="/datenschutz/#website">Datenschutz</a></p><div><button type="button" data-a="0">Nein</button><button type="button" data-a="1">Ja</button></div>'
      : '<p>Can we count your visit? It helps us improve Buffd. <a href="/privacy/#website">Privacy</a></p><div><button type="button" data-a="0">No</button><button type="button" data-a="1">Yes</button></div>';
    box.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a;
      if (!a) return;
      save(a);
      box.remove(); css.remove();
      if (a === '1') analytics.optInCapturing();
    });
    document.head.appendChild(css);
    document.body.appendChild(box);
  };

  const start = () => {
    const a = read();
    if (a !== '1' && a !== '0') ask();
    // Auf den Datenschutzseiten: Antwort ändern
    document.querySelectorAll('[data-stats-reset]').forEach(el => el.addEventListener('click', e => {
      e.preventDefault();
      try { localStorage.removeItem(KEY); } catch {}
      forget();
      ask();
    }));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
