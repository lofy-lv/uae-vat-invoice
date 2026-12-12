import { ChevronDown } from 'lucide-react';

export default function Select({ className = '', children, ...props }) {
  return (
    <div className="relative">
      <select
        className={`block w-full appearance-none rounded-md border border-slate-700 bg-slate-900 py-2 pl-3 pr-9 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 aria-invalid:border-red-500 ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}
