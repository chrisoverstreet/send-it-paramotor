// Comic book lettering in the world: jagged bursts (BONK!) and speech bubbles. Usable from anywhere, on any level:
// Comic.burst('HONK!', at, { size, color }) and Comic.bubble('Nice legs.', at, secs).
// at: { x, y, z }, or a function that gives one, to stay with something that moves. A bubble with no place belongs to the pilot.
globalThis.Comic = (() => {
  let stage = null, live = [], made = {};
  const FONT = '"Bowlby One",Figtree,sans-serif';
  const draw = (text, kind, color) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), size = kind === 'burst' ? 92 : 46, ink = stage.INK_CSS;
    g.font = kind === 'burst' ? `400 ${size}px ${FONT}` : `700 ${size}px Figtree,sans-serif`;
    const lines = kind === 'burst' ? [text] : text.split(' ').reduce((a, w) => { if (a.length && (a.at(-1) + ' ' + w).length <= 19) a[a.length - 1] += ' ' + w; else a.push(w); return a; }, []);
    const wide = Math.max(...lines.map(l => g.measureText(l).width)), W = c.width = Math.ceil(wide + (kind === 'burst' ? 190 : 76)), H = c.height = kind === 'burst' ? 250 : lines.length * 56 + 90, font = kind === 'burst' ? `400 ${size}px ${FONT}` : `700 ${size}px Figtree,sans-serif`;
    g.font = font; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = ink; g.lineWidth = 9; g.beginPath();
    if (kind === 'burst') {
      const n = 15; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, k = i % 2 ? 0.74 : 0.96 - (i % 4) * 0.03; g.lineTo(W / 2 + Math.cos(a) * W / 2 * k, H / 2 + Math.sin(a) * H / 2 * k); }
      g.closePath(); g.fillStyle = color; g.fill(); g.stroke(); g.translate(W / 2, H / 2 + 4); g.rotate(-0.06); g.lineWidth = 20; g.strokeText(text, 0, 0); g.fillStyle = '#fffaec'; g.fillText(text, 0, 0);
    } else {
      g.roundRect(8, 8, W - 16, H - 46, 30); g.fillStyle = '#fffaec'; g.stroke(); g.fill();
      g.beginPath(); g.moveTo(W * 0.4, H - 42); g.lineTo(W * 0.46, H - 7); g.lineTo(W * 0.56, H - 42); g.fill(); g.stroke(); g.fillRect(W * 0.4 - 1, H - 52, W * 0.16 + 2, 12);
      g.fillStyle = ink; lines.forEach((l, i) => g.fillText(l, W / 2, 50 + i * 56));
    }
    const t = new stage.T.CanvasTexture(c); t.colorSpace = stage.T.SRGBColorSpace; t.shape = W / H; t.high = H / 250; return t;
  };
  const show = (text, at, o) => {
    if (!stage || typeof document === 'undefined') return;
    const key = o.kind + text + o.color, map = made[key] ||= draw(text, o.kind, o.color), sprite = new stage.T.Sprite(new stage.T.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false }));
    sprite.renderOrder = 9; if (o.kind === 'bubble') sprite.center.set(0.46, 0); sprite.scale.setScalar(0.001); stage.scene.add(sprite); if (live.length > 6) drop(live.shift());
    live.push({ sprite, map, at: typeof at === 'function' ? at : () => at, age: 0, ...o });
  };
  const drop = b => { b.sprite.removeFromParent(); b.sprite.material.dispose(); };
  return {
    attach: s => { stage = s; live = []; made = {}; },
    clear: () => { live.forEach(drop); live = []; },
    burst: (text, at, { size = 1, color = '#f2b632', secs = 0.9 } = {}) => show(text, at, { kind: 'burst', size, color, secs }),
    bubble: (text, at, secs = 2.4) => show(text, at || (() => { const p = stage.pilot(); return { x: p.x, y: p.y + 1.6, z: p.z }; }), { kind: 'bubble', size: 1, secs }),
    animate: (dt, camera) => {
      live = live.filter(b => {
        b.age += dt; if (b.age > b.secs) { drop(b); return false; }
        const p = b.at(), far = Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z), t = b.age, grow = t < 0.12 ? 0.3 + t / 0.12 * 0.95 : 1 + 0.25 * Math.exp(-(t - 0.12) * 14), end = Math.min(1, (b.secs - t) / 0.15);
        // Things far off get bigger letters, so you can still read them on a phone
        const high = b.map.high * (b.kind === 'burst' ? 4 : 5) * b.size * grow * end * Math.max(0.55, Math.min(4, far / 24)); b.sprite.position.set(p.x, p.y + (b.kind === 'burst' ? t * 0.8 : 0), p.z); b.sprite.scale.set(high * b.map.shape, high, 1);
        // Bubbles duck under the message at the top of the screen
        if (b.kind === 'bubble' && camera.isCamera) { const top = b.sprite.position.clone(); top.y += high; top.project(camera); const over = Math.min(0.5, top.y - 0.22); if (over > 0 && document.getElementById('msg')?.classList.contains('on')) b.sprite.position.y -= over * far * Math.tan(camera.fov * Math.PI / 360); }
        return true;
      });
    }
  };
})();
