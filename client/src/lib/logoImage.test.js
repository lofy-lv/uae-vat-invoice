import { findTrimBox, fitWithin, hasTransparency, logoHints } from './logoImage.js';

const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];
const INK = [20, 30, 120, 255];

/** RGBA pixels for a width x height image of `background`, with `ink` drawn in one box. */
function image(width, height, background, box = null) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const inBox =
        box && x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;
      data.set(inBox ? INK : background, (y * width + x) * 4);
    }
  }
  return data;
}

describe('findTrimBox', () => {
  const logo = { x: 3, y: 2, width: 4, height: 2 };

  it('trims a white border from an opaque image', () => {
    expect(findTrimBox(image(10, 8, WHITE, logo), 10, 8)).toEqual(logo);
  });

  it('trims a transparent border, even where the border is not white', () => {
    expect(findTrimBox(image(10, 8, CLEAR, logo), 10, 8)).toEqual(logo);
  });

  it('keeps white parts of a logo that has transparency', () => {
    const data = image(6, 6, CLEAR, { x: 1, y: 1, width: 4, height: 4 });
    data.set(WHITE, (2 * 6 + 2) * 4);
    expect(findTrimBox(data, 6, 6)).toEqual({ x: 1, y: 1, width: 4, height: 4 });
  });

  it('treats near-white as border but light colours as logo', () => {
    const data = image(5, 5, [248, 250, 246, 255], { x: 2, y: 2, width: 1, height: 1 });
    expect(findTrimBox(data, 5, 5)).toEqual({ x: 2, y: 2, width: 1, height: 1 });
    data.set([230, 240, 255, 255], 0);
    expect(findTrimBox(data, 5, 5)).toEqual({ x: 0, y: 0, width: 3, height: 3 });
  });

  it('returns null for an empty image, so nothing is trimmed away', () => {
    expect(findTrimBox(image(4, 4, WHITE), 4, 4)).toBeNull();
    expect(findTrimBox(image(4, 4, CLEAR), 4, 4)).toBeNull();
  });
});

describe('hasTransparency', () => {
  it('spots any see-through pixel', () => {
    expect(hasTransparency(image(3, 3, WHITE))).toBe(false);
    const data = image(3, 3, WHITE);
    data[7] = 200;
    expect(hasTransparency(data)).toBe(true);
  });
});

describe('fitWithin', () => {
  it('shrinks the longest side to the limit, keeping the shape', () => {
    expect(fitWithin(2400, 600, 600)).toEqual({ width: 600, height: 150 });
    expect(fitWithin(800, 1200, 600)).toEqual({ width: 400, height: 600 });
  });

  it('never enlarges a small image', () => {
    expect(fitWithin(64, 64, 600)).toEqual({ width: 64, height: 64 });
  });

  it('never rounds a side down to zero', () => {
    expect(fitWithin(5000, 1, 600)).toEqual({ width: 600, height: 1 });
  });
});

describe('logoHints', () => {
  it('has nothing to say about a well-sized logo', () => {
    expect(logoHints({ width: 600, height: 200 })).toEqual([]);
  });

  it('warns about small and very wide or tall logos', () => {
    expect(logoHints({ width: 120, height: 60 })).toEqual(['Looks small, it may print blurry.']);
    expect(logoHints({ width: 1400, height: 200 })).toEqual([
      'Very wide or tall logos print small.',
    ]);
    expect(logoHints({ width: 300, height: 1000 })).toEqual([
      'Very wide or tall logos print small.',
    ]);
  });
});
