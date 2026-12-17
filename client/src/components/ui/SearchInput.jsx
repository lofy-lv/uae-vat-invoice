import { Search } from 'lucide-react';
import Input from './Input.jsx';

export default function SearchInput({ className = '', ...props }) {
  return (
    <div className={`relative ${className}`}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted"
      />
      <Input type="search" className="pl-10 pr-4" {...props} />
    </div>
  );
}
