import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { changePasswordFormSchema, PASSWORD_MIN_LENGTH } from '@uae-vat-invoice/shared';
import { changePasswordRequest } from '../../api/auth.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../hooks/useAuth.js';
import { applyServerErrors } from '../../lib/formErrors.js';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import { FormActions } from './SettingsSection.jsx';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function ChangePasswordForm() {
  const { user } = useAuth();
  const changePassword = useMutation({ mutationFn: changePasswordRequest });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(changePasswordFormSchema), defaultValues: EMPTY });

  const onSubmit = ({ currentPassword, newPassword }) =>
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          reset(EMPTY);
          toast.success('Password changed');
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['currentPassword', 'newPassword'])) {
            toast.error(getErrorMessage(error));
          }
        },
      },
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-md">
      <input type="email" autoComplete="username" value={user?.email ?? ''} hidden readOnly />
      <div className="space-y-5">
        <FormField label="Current password" error={errors.currentPassword?.message}>
          {(p) => (
            <Input
              type="password"
              autoComplete="current-password"
              {...p}
              {...register('currentPassword')}
            />
          )}
        </FormField>
        <FormField
          label="New password"
          hint={`At least ${PASSWORD_MIN_LENGTH} characters`}
          error={errors.newPassword?.message}
        >
          {(p) => (
            <Input
              type="password"
              autoComplete="new-password"
              {...p}
              {...register('newPassword')}
            />
          )}
        </FormField>
        <FormField label="Confirm new password" error={errors.confirmPassword?.message}>
          {(p) => (
            <Input
              type="password"
              autoComplete="new-password"
              {...p}
              {...register('confirmPassword')}
            />
          )}
        </FormField>
      </div>

      <FormActions>
        <Button type="submit" isLoading={changePassword.isPending}>
          Change password
        </Button>
      </FormActions>
    </form>
  );
}
