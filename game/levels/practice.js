// Practice field: rings up high, a glide down, pylons, a bridge, a power line, an optional landing and a climb back
addLevel('practice', {
  name: 'Practice field', order: 99, free: true, blurb: 'No score, no pressure, no witnesses.', colors: COLORS.meadow,
  course: ({ clamp, smooth }) => {
    const LANE = -265, HIGH = 85, LOW = 10, R = 210, way = [], fine = [];
    const ringY = a => HIGH + 12 * Math.sin(a * 2) * clamp((4.2 - a) / 0.8, 0, 1);
    for (let a = 0; a < 4.6; a += Math.PI / 10) way.push([R - Math.cos(a) * R, a > 3.6 ? HIGH - (a - 3.6) * 14 : ringY(a), -40 - Math.sin(a) * R]);
    way.push([125, 58, 205], [40, 47, 240], [-60, 36, 262], [-160, 25, 255], [-235, 17, 205], [LANE, LOW + 1, 130]);
    for (let z = 80; z >= -330; z -= 50) way.push([LANE, LOW, z]);
    way.push([-262, 14, -385], [-225, 24, -440], [-165, 37, -450], [-128, 49, -400], [-125, 66, -280], [-128, 80, -140], [-130, HIGH, 0], [-125, HIGH, 90], [-65, HIGH, 150], [-8, HIGH, 100], [0, HIGH, 30]);
    const n = way.length;
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map(k => way[(i + k + n) % n]);
      for (let k = 0; k < 20; k++) { const t = k / 20; fine.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
    }
    return {
      loop: true, fine, start: { x: 190, z: 172 }, target: { x: LANE, z: -330, r: 45 },
      gates: [{ type: 'hopCloud', name: 'cloud1', x: 55, z: 235 }, { type: 'diveCloud', name: 'cloud2', x: -115, z: 260 }, { type: 'bridge', name: 'bridge', x: LANE, z: -165 }, { type: 'wire', name: 'wire', x: LANE, z: -250 }],
      rings: Array.from({ length: 7 }, (_, i) => ({ x: R - Math.cos(i * 0.68) * R, z: -40 - Math.sin(i * 0.68) * R })),
      wingRows: [{ x: 130, z: 200, side: 0 }, { x: -30, z: 255, side: 6.5 }, { x: -200, z: 235, side: -6.5 }, { x: LANE, z: -205, side: 6.5 }],
      obstacles: Array.from({ length: 4 }, (_, i) => ({ type: 'pylon', x: LANE, z: 70 - i * 50, side: i % 2 ? 14 : -14 })),
      height: (x, z) => smooth(420, 1300, Math.hypot(x, z)) * (95 + 70 * Math.sin(x * 0.0051 + 1) * Math.cos(z * 0.0043) + 38 * Math.sin(x * 0.013 + z * 0.009))
    };
  }
});
