// Packs video and sound that the phone has already compressed (H.264 and AAC) into one MP4 file that starts playing at once.
// Mp4.pack({ width, height, rate, video: [{ data, key, time }], avcC, sound: [data, ...], hz }) gives a Blob. Nothing here is about the game.
// Times are in frames. Frames may arrive in a different order than they're shown.
globalThis.Mp4 = (() => {
  const u8 = (...n) => Uint8Array.from(n), u16 = n => u8(n >> 8 & 255, n & 255), u32 = n => u8(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255), text = s => Uint8Array.from(s, c => c.charCodeAt(0)), zero = n => new Uint8Array(n);
  const join = parts => { const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all; };
  const box = (name, ...parts) => { const body = join(parts); return join([u32(body.length + 8), text(name), body]); }, full = (name, flags, ...parts) => box(name, u32(flags), ...parts), list = (n, f) => join(Array.from({ length: n }, (_, i) => f(i)));
  const MATRIX = join([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32)), CLOCK = 600;
  // One track: how long each piece lasts, how big it is, and where it sits in the file
  const track = ({ id, scale, each, sizes, at, head, media, entry, width = 0, height = 0, keys, shift = 0, late }) => {
    const n = sizes.length, long = n * each, whole = Math.round(long / scale * CLOCK);
    return box('trak', full('tkhd', 3, zero(8), u32(id), zero(4), u32(whole), zero(8), zero(4), u16(head === 'soun' ? 256 : 0), zero(2), MATRIX, u32(width * 65536), u32(height * 65536)),
      ...(late ? [box('edts', full('elst', 0, u32(1), u32(whole), u32(shift * each), u32(0x10000)))] : []),
      box('mdia', full('mdhd', 0, zero(8), u32(scale), u32(long), u16(0x55c4), zero(2)), full('hdlr', 0, zero(4), text(head), zero(12), text(head === 'soun' ? 'Sound' : 'Video'), zero(1)),
        box('minf', media, box('dinf', full('dref', 0, u32(1), full('url ', 1))), box('stbl', full('stsd', 0, u32(1), entry), full('stts', 0, u32(1), u32(n), u32(each)),
          ...(late ? [full('ctts', 0, u32(n), list(n, i => join([u32(1), u32(late[i] * each)])))] : []), ...(keys ? [full('stss', 0, u32(keys.length), list(keys.length, i => u32(keys[i])))] : []),
          full('stsc', 0, u32(1), u32(1), u32(n), u32(1)), full('stsz', 0, u32(0), u32(n), list(n, i => u32(sizes[i]))), full('stco', 0, u32(1), u32(at))))));
  };
  const HZ = [96000, 88200, 64000, 48000, 44100, 32000, 24000];
  const pack = ({ width, height, rate, video, avcC, color, sound = [], hz = 48000 }) => {
    // Frames stored in one order and shown in another: say how much later each is shown than it's stored
    const shift = Math.max(0, ...video.map((f, i) => i - f.time)), late = video.some((f, i) => f.time !== i) ? video.map((f, i) => f.time - i + shift) : null;
    const visual = box('avc1', zero(6), u16(1), zero(16), u16(width), u16(height), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xffff), box('avcC', avcC), box('colr', text('nclx'), u16(color?.primaries === 'smpte170m' ? 6 : 1), u16(color?.transfer === 'iec61966-2-1' ? 13 : 1), u16(color?.matrix === 'smpte170m' ? 6 : 1), u8(color?.fullRange ? 128 : 0)));
    const kind = HZ.indexOf(hz), config = u8(2 << 3 | kind >> 1, (kind & 1) << 7 | 1 << 3), tag = (id, ...parts) => { const b = join(parts); return join([u8(id, b.length), b]); };   // AAC, one channel
    const heard = box('mp4a', zero(6), u16(1), zero(8), u16(1), u16(16), zero(4), u32(hz * 65536), full('esds', 0, tag(3, u16(1), u8(0), tag(4, u8(0x40, 0x15), zero(3), u32(128000), u32(96000), tag(5, config)), tag(6, u8(2)))));
    const sizes = video.map(f => f.data.length), total = sizes.reduce((a, b) => a + b, 0), type = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'));
    const moov = start => box('moov', full('mvhd', 0, zero(8), u32(CLOCK), u32(Math.round(video.length / rate * CLOCK)), u32(0x10000), u16(256), zero(10), MATRIX, zero(24), u32(3)),
      track({ id: 1, scale: rate * 512, each: 512, sizes, at: start, head: 'vide', media: full('vmhd', 1, zero(8)), entry: visual, width, height, keys: video.flatMap((f, i) => f.key ? [i + 1] : []), shift, late }),
      ...(sound.length ? [track({ id: 2, scale: hz, each: 1024, sizes: sound.map(d => d.length), at: start + total, head: 'soun', media: full('smhd', 0, zero(4)), entry: heard })] : []));
    const start = type.length + moov(0).length + 8, all = total + sound.reduce((n, d) => n + d.length, 0);
    return new Blob([type, moov(start), u32(all + 8), text('mdat'), ...video.map(f => f.data), ...sound], { type: 'video/mp4' });
  };
  return { pack };
})();
