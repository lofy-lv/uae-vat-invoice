import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import IconButton from './IconButton.jsx';
import Input from './Input.jsx';

export default function PasswordInput(props) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <div className="relative">
      <Input type={isVisible ? 'text' : 'password'} className="pl-4 pr-11" {...props} />
      <IconButton
        icon={isVisible ? EyeOff : Eye}
        label={isVisible ? 'Hide password' : 'Show password'}
        onClick={() => setIsVisible((visible) => !visible)}
        className="absolute right-0 top-0"
      />
    </div>
  );
}
