export default function PagePlaceholder({ title, description, children }) {
  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-slate-400">{description}</p>
      {children}
    </section>
  );
}
