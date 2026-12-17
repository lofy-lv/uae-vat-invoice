import { useState } from 'react';
import { useNavigate } from 'react-router';
import SearchInput from '../../components/ui/SearchInput.jsx';

/** Enter opens the invoice list with the text as its search filter. */
export default function InvoiceSearch() {
  const navigate = useNavigate();
  const [text, setText] = useState('');

  const onSubmit = (event) => {
    event.preventDefault();
    const search = text.trim();
    navigate(search ? `/invoices?${new URLSearchParams({ search })}` : '/invoices');
  };

  return (
    <form role="search" onSubmit={onSubmit} className="hidden w-64 sm:block split:w-70">
      <SearchInput
        aria-label="Search invoices"
        placeholder="Search invoices or customers"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </form>
  );
}
