import { FileCheck2 } from 'lucide-react';

export default function Logo({ className = 'bg-logo' }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-9 shrink-0 items-center justify-center rounded-md text-white ${className}`}
    >
      <FileCheck2 className="size-5" />
    </span>
  );
}
