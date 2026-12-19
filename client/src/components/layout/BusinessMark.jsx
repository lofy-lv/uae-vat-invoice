import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { logoUrl } from '../../api/business.js';
import { businessInitial } from '../../lib/format.js';

/**
 * A small square for the business: its logo on a light tile, so dark logos stay visible on the
 * sidebar; otherwise its first letter, or a building when it has no name yet. Decorative,
 * because the business name is always written next to it.
 */
export default function BusinessMark({ profile, logo }) {
  const url = logo?.id ? logoUrl(logo.id) : null;
  const [failedUrl, setFailedUrl] = useState(null);
  const initial = businessInitial(profile);

  if (url && failedUrl !== url) {
    return (
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-white p-1">
        <img
          src={url}
          alt=""
          onError={() => setFailedUrl(url)}
          className="max-h-full max-w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-label-lg text-on-primary-soft"
    >
      {initial ?? <Building2 className="size-4" />}
    </span>
  );
}
