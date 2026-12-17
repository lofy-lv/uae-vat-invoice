/**
 * White surface used by every page. `plainOnMobile` drops the frame below `md`, where lists
 * show one card per row instead of one card around a table.
 */
export default function Card({
  as: Tag = 'section',
  plainOnMobile = false,
  className = '',
  ...props
}) {
  const frame = plainOnMobile
    ? 'md:rounded-lg md:border md:bg-surface md:p-6 md:shadow-card'
    : 'rounded-lg border bg-surface shadow-card';
  return <Tag className={`${frame} ${className}`} {...props} />;
}
