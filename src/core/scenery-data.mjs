// Each footprint is [dx, dy, width, height] from the prop's bottom centre, in map units.
export const sceneryFootprints = {
  pine: [-5, -7, 10, 7],
  oak: [-5, -7, 10, 7],
  shop: [-54, -49, 112, 45],
  crate: [-6, -9, 12, 8],
  barrel: [-5, -8, 10, 7],
  board: [-9, -6, 18, 5],
  sign: [-2, -5, 4, 4],
  stones: [-5, -5, 10, 4],
  bush: [-6, -5, 12, 4]
};

// Fences are centred horizontally and use the width of the selected fence texture.
export const fenceFootprint = {dy: -11, height: 9};
