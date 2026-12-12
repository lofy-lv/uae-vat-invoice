export default function Input({ className = '', ...props }) {
  return (
    <input
      className={`block w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 aria-invalid:border-red-500 aria-invalid:focus:ring-red-500 ${className}`}
      {...props}
    />
  );
}
