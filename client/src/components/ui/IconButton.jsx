/** Square icon-only button. `label` is required: it is the accessible name. */
export default function IconButton({
  icon: Icon,
  label,
  bordered = false,
  className = '',
  ...props
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40 ${
        bordered ? 'border bg-surface hover:bg-surface-raised' : 'hover:bg-surface-raised'
      } ${className}`}
      {...props}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
