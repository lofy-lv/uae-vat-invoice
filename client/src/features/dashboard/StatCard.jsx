import Card from '../../components/ui/Card.jsx';

const TONES = {
  primary: 'bg-primary-soft text-link',
  success: 'bg-success-soft text-on-success-soft',
};

/** One label and number. Render inside a <dl>. */
export default function StatCard({ label, value, change, hint, icon: Icon, tone = 'primary' }) {
  return (
    <Card as="div" className="flex flex-col p-4 lg:p-6">
      <dt className="flex min-h-8 items-start justify-between gap-2 text-body-sm text-muted">
        {label}
        <span
          aria-hidden="true"
          className={`flex size-8 shrink-0 items-center justify-center rounded-md lg:size-12 ${TONES[tone]}`}
        >
          <Icon className="size-4 lg:size-5" />
        </span>
      </dt>
      <dd className="mt-2 break-words text-title-lg font-bold tabular-nums lg:-mt-5 lg:pr-14 lg:text-headline lg:font-bold split:text-[1.75rem] split:leading-9">
        {value} {change}
      </dd>
      <dd className="mt-auto pt-2 text-body-sm text-muted lg:pt-3">{hint}</dd>
    </Card>
  );
}
