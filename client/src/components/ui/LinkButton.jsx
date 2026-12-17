import { Link } from 'react-router';
import { buttonClass } from './buttonStyles.js';

export default function LinkButton({ variant, size, className, ...props }) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}
