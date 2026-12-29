// Runs before the game loads. The app fills in APP first: { version, saved }.
// The game page is open at the website's own address, so location, links and sign-in are the same as on the website.
(() => {
  const { saved } = APP; delete APP.saved;
  // iOS may clear a web page's storage when the phone is full. The app keeps its own copy, and puts it back only when nothing is left.
  try { if (saved && !Object.keys(localStorage).some(k => k.startsWith('sendit-'))) for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v); } catch (err) { console.warn('Could not restore', err); }
  // Apple wants a yes before an app sends notes about how it's used, even nameless ones. The game's notes.js sends none while this says '1'.
  Object.defineProperty(navigator, 'doNotTrack', { configurable: true, get: () => { try { return localStorage.getItem('sendit-notes') === 'yes' ? '0' : '1'; } catch { return '1'; } } });
  APP.tell = (what, more = {}) => webkit.messageHandlers.app.postMessage({ what, ...more });
  const css = document.createElement('style'); css.textContent = '*{-webkit-touch-callout:none}img{-webkit-touch-callout:default}:root{-webkit-text-size-adjust:100%}#ask{width:min(420px,calc(100vw - 36px));margin:auto;padding:18px;color:var(--ink);background:var(--paper);border:4px solid var(--ink);border-radius:14px}#ask::backdrop{background:#22304a99}#ask h2{outline:0}#ask a{color:inherit}#ask p{margin:10px 0 16px;line-height:1.4}#ask .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}#signin .apple{display:flex;align-items:center;justify-content:center;gap:8px;background:#000;color:#fff}';
  document.documentElement.append(css);
})();
