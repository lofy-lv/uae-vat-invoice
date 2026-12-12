import { useId } from 'react';

export default function SettingsSection({ title, description, children }) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 sm:p-6"
    >
      <div className="mb-5">
        <h2 id={headingId} className="text-lg font-semibold">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function FormActions({ children }) {
  return <div className="mt-6 flex justify-end border-t border-slate-800 pt-5">{children}</div>;
}
