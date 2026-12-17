const TONES = {
  neutral: 'bg-neutral-soft text-on-neutral-soft',
  success: 'bg-success-soft text-on-success-soft',
  danger: 'bg-danger-soft text-on-danger-soft',
};

export default function Badge({ tone = 'neutral', children }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-1 text-label-sm ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
