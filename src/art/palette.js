// One shared palette keeps the world, characters and HUD in the same key.
// Light comes from the upper left; shadows lean toward purple rather than black.
export const C = {
  ink: '#2b2535', ink2: '#463d52', ink3: '#6b5f73',
  paper: '#f4e6c2', paper2: '#e3cf9f', paper3: '#c7aa76', white: '#fffaea',

  g0: '#1f3a33', g1: '#2c5a3e', g2: '#3e7c47', g3: '#5b9b4c', g4: '#86bb58', g5: '#bcd875',
  gm: '#52914a', gl: '#67a651',
  d0: '#4f3530', d1: '#77503b', d2: '#a07448', d3: '#c59d68', d4: '#dfc18a', d5: '#efdcab',
  dm: '#cfa874',
  w0: '#3a2629', w1: '#64402f', w2: '#93603d', w3: '#c08550', w4: '#dfae72',
  s0: '#38394a', s1: '#585c6f', s2: '#80869a', s3: '#adb2b9', s4: '#d8d7cc',
  b0: '#1d3553', b1: '#2a5b80', b2: '#3c86a8', b3: '#6bb7c8', b4: '#b9e4df',
  r0: '#5a2332', r1: '#8b3a3c', r2: '#bd5843', r3: '#e2855a', r4: '#f3b985',
  t0: '#1d4a4a', t1: '#2c7069', t2: '#47a090', t3: '#86cdb1',
  y0: '#c9862f', y1: '#eebb4d', y2: '#fbe08c',
  p0: '#9b3f68', p1: '#d4688f', p2: '#f2a8bd',
  v0: '#4a3d6b', v1: '#77649c',
  k0: '#8a4c3c', k1: '#cf8a63', k2: '#f1c197', k3: '#fbdcb6'
};

// Pixel art is built from these keys so a sprite can be recoloured as a whole.
export function hex(color) {
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
