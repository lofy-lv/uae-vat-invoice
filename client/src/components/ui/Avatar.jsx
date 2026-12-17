const TINTS = [
  'bg-primary-soft text-on-primary-soft',
  'bg-orange-soft text-on-orange-soft',
  'bg-violet-soft text-on-violet-soft',
  'bg-warning-soft text-on-warning-soft',
  'bg-success-soft text-on-success-soft',
];

const SIZES = {
  sm: 'size-8 text-label-sm',
  md: 'size-9 text-label-sm',
  lg: 'size-10 text-label-lg',
};

const initials = (name) => {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
};

const tintFor = (name) => {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) % 100003;
  return TINTS[hash % TINTS.length];
};

/** Initials in a circle; decorative, because the name is always written next to it. */
export default function Avatar({ name, size = 'sm', tint }) {
  const text = name ?? '';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${SIZES[size]} ${tint ?? tintFor(text)}`}
    >
      {initials(text)}
    </span>
  );
}
