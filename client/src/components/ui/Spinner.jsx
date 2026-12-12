import { LoaderCircle } from 'lucide-react';

export default function Spinner({ label = 'Loading', className = 'size-5' }) {
  return (
    <span role="status" className="inline-flex items-center">
      <LoaderCircle aria-hidden="true" className={`animate-spin text-emerald-400 ${className}`} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function FullPageSpinner({ label }) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner label={label} className="size-8" />
    </div>
  );
}
