// On an iPhone's browser, the home screen offers the App Store version. Never in a flight, and never inside the app itself.
// Apple's own banner (the apple-itunes-app tag) only shows in Safari and would sit over flights too, so this one bar does it for every browser.
globalThis.GetApp = (() => {
  const LIVE = false;   // true once the app can be downloaded from the App Store. Before that the link leads nowhere.
  const STORE = 'https://apps.apple.com/app/id6853373948', KEY = 'sendit-app-asked', DAYS = 30;
  const phone = /iPhone|iPod/.test(navigator.userAgent), installed = navigator.standalone === true;   // standalone: opened from an icon on the phone's home screen
  const load = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } };
  let bar = null;
  const done = () => { try { localStorage.setItem(KEY, Date.now()); } catch {} bar?.remove(); bar = null; };
  const words = () => { bar.querySelector('span').textContent = !globalThis.Online?.user && Object.keys(Progress.get().finished).length ? 'Sign in first to keep your progress' : 'Free on the App Store'; };   // a guest's progress stays in this browser
  const draw = (on = LIVE) => {
    if (!on || !phone || installed || globalThis.APP || Date.now() - load() < DAYS * 864e5) return;
    if (bar) return words();
    bar = document.createElement('div'); bar.id = 'getApp'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'iPhone app');
    bar.innerHTML = `<img src="links/icon.png" alt=""><p><b>Send It for iPhone</b><span></span></p><a href="${STORE}">Get</a><button aria-label="Not now"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3L3 17"/></svg></button>`;
    bar.querySelector('a').addEventListener('click', () => setTimeout(done, 500)); bar.querySelector('button').onclick = done;
    words(); document.querySelector('#start main').prepend(bar);
  };
  News.on('menu', () => draw()); News.on('player', () => bar && words());
  return { draw, STORE };   // GetApp.draw(true) shows it while it's still off, for testing on an iPhone
})();
