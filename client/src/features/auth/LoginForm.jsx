import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@uae-vat-invoice/shared';
import { getErrorMessage } from '../../api/client.js';
import { useLogin } from '../../hooks/useAuth.js';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';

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
        <p
          role="alert"
          className="rounded-md border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-300"
        >
          {getErrorMessage(login.error)}
        </p>
      )}

      <FormField label="Email" error={errors.email?.message}>
        {(fieldProps) => (
          <Input type="email" autoComplete="username" {...fieldProps} {...register('email')} />
        )}
      </FormField>

      <FormField label="Password" error={errors.password?.message}>
        {(fieldProps) => (
          <Input
            type="password"
            autoComplete="current-password"
            {...fieldProps}
            {...register('password')}
          />
        )}
      </FormField>

      <Button type="submit" isLoading={login.isPending} className="w-full">
        {login.isPending ? 'Logging in' : 'Log in'}
      </Button>
    </form>
  );
}
