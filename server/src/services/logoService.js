import { createHash } from 'node:crypto';
import { LOGO_MAX_PIXELS } from '@uae-vat-invoice/shared';
import { AppError } from '../middleware/errorHandler.js';
import { Logo } from '../models/index.js';
import { canEmbedImage } from './pdfService.js';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Start-of-frame markers carry the size. C4 (Huffman), C8 (reserved) and CC (arithmetic
// coding) share the range but are not frames.
const isJpegFrame = (marker) =>
  marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
// Markers with no length field after them.
const isStandalone = (marker) => marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8);

function pngInfo(buffer) {
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
  if (buffer.toString('latin1', 12, 16) !== 'IHDR') return null;
  return {
    contentType: 'image/png',
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function jpegInfo(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let i = 2;
  while (i + 4 <= buffer.length) {
    if (buffer[i] !== 0xff) return null;
    const marker = buffer[i + 1];
    if (marker === 0xff) {
      i += 1; // fill byte
    } else if (isStandalone(marker)) {
      i += 2;
    } else if (isJpegFrame(marker)) {
      if (i + 9 > buffer.length) return null;
      return {
        contentType: 'image/jpeg',
        height: buffer.readUInt16BE(i + 5),
        width: buffer.readUInt16BE(i + 7),
      };
    } else {
      i += 2 + buffer.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** The real type and pixel size of a PNG or JPEG, read from its bytes; null for anything else. */
export const readImageInfo = (buffer) => pngInfo(buffer) ?? jpegInfo(buffer);

const unusable = () =>
  new AppError(
    400,
    'VALIDATION_ERROR',
    "This image can't be used. Save it as a standard PNG or JPEG and try again.",
  );

/** Checks an uploaded image and stores it once; returns the stored logo's id. */
export async function saveLogo(buffer) {
  const info = Buffer.isBuffer(buffer) ? readImageInfo(buffer) : null;
  if (!info) {
    throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Use a PNG or JPEG image');
  }
  if (!info.width || !info.height) throw unusable();
  if (info.width > LOGO_MAX_PIXELS || info.height > LOGO_MAX_PIXELS) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `The image must be at most ${LOGO_MAX_PIXELS} pixels on each side`,
    );
  }
  // A file PDFKit cannot draw would break every later PDF, so it is refused now.
  if (!canEmbedImage(buffer)) throw unusable();

  const id = createHash('sha256').update(buffer).digest('hex');
  await Logo.updateOne({ _id: id }, { $setOnInsert: { ...info, data: buffer } }, { upsert: true });
  return id;
}

export const LOGO_ID_REGEX = /^[a-f\d]{64}$/;

/** The stored image for an id, or null when the id is unknown. */
export const findLogo = (id) => (LOGO_ID_REGEX.test(id ?? '') ? Logo.findById(id) : null);
