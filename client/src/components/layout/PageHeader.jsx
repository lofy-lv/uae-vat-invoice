import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle.jsx';
import UserAvatar from './UserAvatar.jsx';

/**
 * Title row of every page. `parent` ({ to, label }) adds a breadcrumb, shown as a back button
 * on small screens, where the theme toggle and avatar live in the mobile top bar instead.
 */
export default function PageHeader({
  title,
  titleClassName = '',
  badge,
  subtitle,
  count,
  parent,
  crumb = title,
  actions,
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mb-6">
      <div className="flex min-w-0 items-center gap-3">
        {parent && (
          <Link
            to={parent.to}
            aria-label={`Back to ${parent.label}`}
            className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-surface lg:hidden"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Link>
        )}
        <div className="min-w-0">
          {parent && (
            <nav aria-label="Breadcrumb" className="hidden text-body-sm text-muted lg:block">
              <Link to={parent.to} className="text-link hover:underline">
                {parent.label}
              </Link>
              <span aria-hidden="true"> / </span>
              <span aria-current="page">{crumb}</span>
            </nav>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1
              tabIndex={-1}
              className={`min-w-0 wrap-break-word outline-none ${parent ? 'text-title-lg lg:text-headline' : 'text-headline'} ${titleClassName}`}
            >
              {title}
            </h1>
            {badge}
            {count && <p className="text-body-sm text-muted">{count}</p>}
          </div>
          {subtitle && <p className="mt-0.5 text-body-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      <div
        className={`items-center gap-2 max-sm:grow lg:ml-auto lg:flex lg:gap-4 ${actions ? 'flex' : 'hidden'}`}
      >
        {actions}
        <div className="hidden items-center gap-4 lg:flex">
          <ThemeToggle />
          <UserAvatar />
        </div>
      </div>
    </div>
  );
}
