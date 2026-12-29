// How much there is to draw along a level. Keep it under about 180k triangles and 220 draws (shadows included) at the worst spot.
// node speed.js <level> [gameFolder]
(async () => { const [level = 'river', dir] = process.argv.slice(2), { page, errors, close } = await require('./browser.js')(dir);
  console.log(level, await page.evaluate(([level, len]) => { window.__hold = 1; sendIt.play(level, undefined, undefined, len); R.info.autoReset = false; const C = sendIt.course, out = [], n = C.points.length;
    for (let k = 0; k < 14; k++) { const g = C.points[Math.floor((k + .3) / 14 * n * (C.finish ? .86 : 1))], s = sendIt.state; Object.assign(s, { ground: false, up: true, rise: 1, x: g.x, y: g.y, z: g.z, heading: g.heading, speed: 10.5 }); window.__nodraw = 0; sendIt.world.stage.leg(g.leg); sendIt.world.draw(s, .01, true); R.info.reset(); sendIt.world.draw(s, .01, true); out.push(R.info.render.calls + '/' + Math.round(R.info.render.triangles / 1000) + 'k'); }
    return 'draws/triangles: ' + out.join('  '); }, [level, process.env.LENGTH]), errors.join('\n')); await close(); })();
