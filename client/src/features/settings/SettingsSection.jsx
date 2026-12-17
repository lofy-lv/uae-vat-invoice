export default function SettingsSection({ title, description, children }) {
  return (
    <>
      <div className="mb-6">
        <h2 className="text-title-md">{title}</h2>
        {description && <p className="mt-0.5 text-body-sm text-muted">{description}</p>}
      </div>
      {children}
    </>
  );
}

export function FormActions({ children }) {
  return <div className="mt-6 flex justify-end border-t pt-4 max-sm:*:w-full">{children}</div>;
}
