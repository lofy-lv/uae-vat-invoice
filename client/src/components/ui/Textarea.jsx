import { fieldClass } from './fieldStyles.js';

export default function Textarea({ className = '', rows = 3, ...props }) {
  return <textarea rows={rows} className={`${fieldClass} px-4 py-2.5 ${className}`} {...props} />;
}
