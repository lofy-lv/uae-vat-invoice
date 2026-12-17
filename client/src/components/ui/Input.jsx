import { fieldClass } from './fieldStyles.js';

export default function Input({ className = 'px-4', ...props }) {
  return <input className={`${fieldClass} h-10 ${className}`} {...props} />;
}
