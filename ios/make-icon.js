// Draws the app icon from the same pilot as the website's.   node make-icon.js
(async () => {
  const path = require('path'), { page, close } = await require('../game-tests/browser.js')(path.join(__dirname, '../game'), { width: 1024, height: 1024 });
  await page.evaluate(() => { window.__hold = window.__nodraw = 1; document.body.innerHTML = `<div style="position:fixed;inset:0;background:#86c8d6"></div><img src="${Avatar.picture({ name: '', avatar: Object.keys(Avatar.CAST)[0], helmet: Player.HELMETS[0], suit: Player.SUITS[0] }, 1024)}" style="position:fixed;inset:0;width:1024px;height:1024px">`; });
  await page.waitForTimeout(500); await page.screenshot({ path: path.join(__dirname, 'SendIt/Assets.xcassets/AppIcon.appiconset/icon.png') }); await close();
})();
