import { CircleAlert, Info, TriangleAlert } from 'lucide-react';

const TONES = {
  info: { icon: Info, className: 'border-primary/30 bg-primary-soft text-on-primary-soft' },
  warning: {
    icon: TriangleAlert,
    className: 'border-warning/40 bg-warning-soft text-on-warning-soft',
  },
  danger: { icon: CircleAlert, className: 'border-danger/40 bg-danger-soft text-on-danger-soft' },
};

export default function Alert({ tone = 'info', className = '', children, ...props }) {
  const { icon: Icon, className: toneClass } = TONES[tone];
  return (
    <div
      className={`flex gap-2 rounded-md border px-4 py-2 text-body-sm ${toneClass} ${className}`}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-px size-4 shrink-0" />
      <div className="min-w-0 wrap-break-word">{children}</div>
    </div>
  );
}
