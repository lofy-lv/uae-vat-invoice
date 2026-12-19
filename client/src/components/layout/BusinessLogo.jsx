import { useState } from 'react';
import { logoSizeOf } from '@uae-vat-invoice/shared';
import { logoUrl } from '../../api/business.js';

// The same boxes as the PDF (there in points, here in CSS pixels). The image keeps its shape
// inside the box and is never enlarged past its own size.
const BOXES = {
  small: 'max-h-9 max-w-22.5',
  medium: 'max-h-12 max-w-30',
  large: 'max-h-16 max-w-40',
};

/**
 * The business logo as printed at the top of an invoice, or nothing when there is no logo or
 * it fails to load, so a broken image never shows. `src` overrides the stored image.
 */
export default function BusinessLogo({ logoId, src, size, alt = 'Business logo' }) {
  const url = src ?? (logoId ? logoUrl(logoId) : null);
  const [failedUrl, setFailedUrl] = useState(null);
  if (!url || failedUrl === url) return null;

  return (
    <img
      src={url}
      alt={alt}
      onError={() => setFailedUrl(url)}
      className={`block h-auto w-auto object-contain ${BOXES[logoSizeOf(size)]}`}
    />
  );
}
