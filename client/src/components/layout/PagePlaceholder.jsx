import { NavLink } from 'react-router';

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/invoices', label: 'Invoices' },
  { to: '/customers', label: 'Customers' },
  { to: '/settings', label: 'Settings' },
  { to: '/login', label: 'Login' },
];

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm transition-colors ${
    isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
  }`;

export default function PagePlaceholder({ title, description, children }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3"
        >
          <span className="mr-4 font-semibold text-emerald-400">UAE VAT Invoice</span>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-slate-400">{description}</p>
        {children}
      </main>
    </div>
  );
}
