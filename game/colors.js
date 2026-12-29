// Colors for levels. Each set is small and belongs together; look.js turns it into a comic book. A level can use one of
// these or carry its own set with the same keys.
// haze: what distance fades to, and what it fades to around the sun. sky: low, middle, high. mist: how far you see clearly (m).
// shade: what a color is multiplied by out of the sun (r, g, b), so shadows are tinted instead of just darker.
// land: low grass, hill grass, hilltops, sand, mud, rock. water: shallow, deep, and the light line on it.
// trees: round, pine, poplar, bush. props: main, pale, post, trim. gem: yellow, pink.
globalThis.COLORS = {
  meadow: {
    ink: 0x22304a, haze: [0xf3ead2, 0xffe9b0], sky: [0xcfe6dc, 0x86c8d6, 0x4a9cc0], cloud: [0xfffaec, 0xd6e4e4], sun: 0xfff3c2, mist: 1050, shade: [0.4, 0.5, 0.66],
    ridges: [0xc3d8cf, 0x9dc3bf, 0x7dacaa], land: [0xb2c661, 0x86ad5b, 0xc9b87c, 0xeedaa8, 0xc9b083, 0xb9a994], patch: [0.9, 0.95, 0.9],
    water: [0x93d6c8, 0x3a9bb0, 0xf4fbf0], bark: 0x7a5b4c, trees: [[0x6aa35a, 0x86b358, 0x55935e, 0x79ab57, 0xe9a64c], [0x3b7f6c, 0x478a70], [0x9dbb58, 0xc2bf5a], [0x75a85a, 0x5e9a5f]],
    grass: [0x9fb954, 0xc6d374], reeds: [0xb5b465, 0xd0c67c], flowers: [0xfffaec, 0xf2b632, 0xe8705a], props: [0xd9573f, 0xfbf0d9, 0xcdbb9d, 0xf2b632], gem: [0xffc83a, 0xf0508a]
  }
};
