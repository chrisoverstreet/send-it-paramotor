// Checks what README.md promises to new levels and obstacles, with a throwaway level: own colors, no plants, no water,
// painted ground, extra scenery, a moving obstacle, and a soft one you bump into. node kit.js [gameFolder] [picture.jpg]
(async () => {
  const { page, errors, close } = await require('./browser.js')(process.argv[2]);
  const out = await page.evaluate(() => {
    window.__hold = 1; window.__nodraw = 1; let bumps = 0, moved = 0; const heard = [];
    OBSTACLES.goose = { size: { h: 3, r: 5 }, crash: ['Honk', 'x'], build: ({ T, mat }, o, at) => at.add(new T.Mesh(new T.SphereGeometry(2), mat(0xffffff))), move: (o, t) => { o.x = o.home.x + Math.sin(t); moved++; }, bump: (o, { say, add }) => { bumps++; o.gone = true; add(5); say('Honk!'); } };
    addLevel('test', { name: 'Test', order: 50, plants: false, colors: { ...COLORS.meadow, sky: COLORS.meadow.sky.map(() => 0xe08a50), land: COLORS.meadow.land.map(() => 0xe0b060) }, paint: (c, x, h, z) => { if (Math.sin(z * .1) > .8) c.set(0xc08040); },
      dress: ({ T, mat, group, show }) => { const o = new T.Mesh(new T.ConeGeometry(12, 30, 4), mat(0xd09050)); o.position.set(25, 12, -200); group.add(o); show(o, 0, 500); },
      course: () => { const fine = []; for (let z = 40; z > -900; z -= 1) fine.push([0, 20, z]); return { loop: false, bend: () => 0, fine, height: () => 0, water: false, start: { x: 0, z: 0 }, finish: -600, firstGem: -40, par: 60, gates: [], rings: [], wingRows: [], obstacles: [{ type: 'goose', x: 0, z: -150, up: 18 }, { type: 'pylon', z: -300, side: 8 }] }; } });
    for (const n of ['start', 'finish', 'result', 'gem', 'pause', 'resume', 'crash', 'menu']) News.on(n, () => heard.includes(n) || heard.push(n));
    const key = c => document.body.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true }));
    sendIt.play('test'); for (let i = 0; i < 150; i++) sendIt.advance(1 / 30); window.__nodraw = 0; sendIt.advance(.001); const pic = document.getElementById('view').toDataURL('image/jpeg'); window.__nodraw = 1;
    const x = sendIt.state.z; key('KeyP'); const during = sendIt.mode; sendIt.advance(1); const still = x === sendIt.state.z; key('KeyP');
    for (let i = 0; i < 3000 && sendIt.mode === 'fly'; i++) { sendIt.input.left = sendIt.input.right = 0; sendIt.advance(1 / 30); }
    const end = document.getElementById('crashT').textContent + ' / ' + document.getElementById('crashP').textContent; document.getElementById('change').click();
    return { pic, text: JSON.stringify({ bumps, moved: moved > 100, during, still, end, heard, menuAfter: sendIt.mode, course: sendIt.course.id }) };
  });
  console.log(out.text, errors.length ? errors.join('\n') : 'no page errors'); if (process.argv[3]) require('fs').writeFileSync(process.argv[3], Buffer.from(out.pic.split(',')[1], 'base64')); await close();
})();
