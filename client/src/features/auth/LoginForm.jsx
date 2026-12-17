import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@uae-vat-invoice/shared';
import { getErrorMessage } from '../../api/client.js';
import { useLogin } from '../../hooks/useAuth.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import PasswordInput from '../../components/ui/PasswordInput.jsx';

export default function LoginForm({ onSuccess }) {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values) => login.mutate(values, { onSuccess });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {login.isError && (
        <Alert tone="danger" role="alert">
          {getErrorMessage(login.error)}
        </Alert>
      )}

      <FormField label="Email" error={errors.email?.message}>
        {(fieldProps) => (
          <Input type="email" autoComplete="username" {...fieldProps} {...register('email')} />
        )}
      </FormField>

      <FormField label="Password" error={errors.password?.message}>
        {(fieldProps) => (
          <PasswordInput
            autoComplete="current-password"
            {...fieldProps}
            {...register('password')}
          />
        )}
      </FormField>

      <Button type="submit" isLoading={login.isPending} className="w-full">
        {login.isPending ? 'Signing in' : 'Sign in'}
      </Button>
    </form>
  );
}
