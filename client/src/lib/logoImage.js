import { LOGO_MAX_BYTES, LOGO_TYPES } from '@uae-vat-invoice/shared';

/** The longest side of a stored logo, in pixels: sharp at the largest print size, still small. */
export const LOGO_OUTPUT_SIDE = 600;
// Big photos are shrunk to this first, so trimming never reads tens of millions of pixels.
const WORKING_SIDE = 1200;
const SMALL_WIDTH = 200;

const TRANSPARENT_BELOW = 16;
const WHITE_FROM = 243;

/** Whether any pixel of RGBA data is see-through. */
export function hasTransparency(data) {
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/**
 * The smallest box holding everything that is not empty border, or null when the whole image
 * is empty. Empty means transparent on an image with transparency, and near-white otherwise.
 */
export function findTrimBox(data, width, height) {
  const transparent = hasTransparency(data);
  const isEmpty = (i) =>
    transparent
      ? data[i + 3] < TRANSPARENT_BELOW
      : data[i] >= WHITE_FROM && data[i + 1] >= WHITE_FROM && data[i + 2] >= WHITE_FROM;

  let top = height;
  let left = width;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isEmpty((y * width + x) * 4)) continue;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  if (right < 0) return null;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** A size that fits within `maxSide` on both sides, keeping the shape and never enlarging. */
export function fitWithin(width, height, maxSide) {
  const scale = Math.min(maxSide / width, maxSide / height, 1);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Warnings about a logo that will work but may not look its best. */
export function logoHints({ width, height }) {
  const hints = [];
  if (width < SMALL_WIDTH) hints.push('Looks small, it may print blurry.');
  const ratio = width / height;
  if (ratio > 6 || ratio < 1 / 3) hints.push('Very wide or tall logos print small.');
  return hints;
}

const canvasOf = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const toBlob = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

export class LogoImageError extends Error {}

/**
 * Turns a chosen file into the image to upload: trimmed of empty border, at most
 * LOGO_OUTPUT_SIDE pixels, PNG when it has transparency and JPEG otherwise.
 * Returns { blob, width, height, hints }.
 */
export async function prepareLogo(file) {
  if (!LOGO_TYPES.includes(file.type)) throw new LogoImageError('Use a PNG or JPEG image.');

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new LogoImageError("This file isn't an image we can use.");
  }

  // A closed bitmap reports 0 x 0, so the original size is kept first.
  const original = { width: bitmap.width, height: bitmap.height };
  const working = fitWithin(original.width, original.height, WORKING_SIDE);
  const source = canvasOf(working.width, working.height);
  const sourceContext = source.getContext('2d', { willReadFrequently: true });
  sourceContext.drawImage(bitmap, 0, 0, working.width, working.height);
  bitmap.close();

  const { data } = sourceContext.getImageData(0, 0, working.width, working.height);
  const transparent = hasTransparency(data);
  const box = findTrimBox(data, working.width, working.height) ?? {
    x: 0,
    y: 0,
    ...working,
  };

  const output = fitWithin(box.width, box.height, LOGO_OUTPUT_SIDE);
  const canvas = canvasOf(output.width, output.height);
  const context = canvas.getContext('2d');
  if (!transparent) {
    // JPEG has no transparency; paint white so nothing turns black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, output.width, output.height);
  }
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, output.width, output.height);

  let blob = transparent
    ? await toBlob(canvas, 'image/png')
    : await toBlob(canvas, 'image/jpeg', 0.9);
  if (!transparent && blob && blob.size > LOGO_MAX_BYTES) {
    blob = await toBlob(canvas, 'image/jpeg', 0.8);
  }
  if (!blob || blob.size > LOGO_MAX_BYTES) {
    throw new LogoImageError('This image is too detailed to use. Try a simpler version.');
  }

  // Hints use the trimmed size at the file's own resolution, before shrinking for storage.
  const scale = original.width / working.width;
  const hints = logoHints({ width: box.width * scale, height: box.height * scale });
  return { blob, ...output, hints };
}
