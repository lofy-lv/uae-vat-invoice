import Card from './Card.jsx';

const Bar = ({ className }) => (
  <span className={`block h-4 rounded-full bg-surface-raised ${className}`} />
);

/** Grey placeholder rows while a list loads, so the page does not jump when data arrives. */
export default function TableSkeleton({ label = 'Loading', rows = 5 }) {
  return (
    <Card as="div" role="status" className="p-4 md:p-6">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="animate-pulse divide-y">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 py-4">
            <Bar className="hidden w-28 md:block" />
            <span className="size-8 shrink-0 rounded-full bg-surface-raised" />
            <div className="flex-1 space-y-2">
              <Bar className="w-40 max-w-full" />
              <Bar className="h-3 w-28 max-w-full" />
            </div>
            <Bar className="hidden w-24 md:block" />
            <Bar className="w-20" />
          </div>
        ))}
      </div>
    </Card>
  );
}
