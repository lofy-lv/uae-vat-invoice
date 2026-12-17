import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { customerSchema, EMIRATES } from '@uae-vat-invoice/shared';
import { createCustomer, updateCustomer } from '../../api/customers.js';
import { getErrorMessage } from '../../api/client.js';
import { customerKeys } from '../../api/queryKeys.js';
import { applyServerErrors } from '../../lib/formErrors.js';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Switch from '../../components/ui/Switch.jsx';
import TrnInput from '../../components/ui/TrnInput.jsx';

const FIELDS = ['name', 'address', 'isVatRegistered', 'trn', 'email', 'phone'];

const toFormValues = (customer) => ({
  name: customer?.name ?? '',
  address: {
    line1: customer?.address?.line1 ?? '',
    line2: customer?.address?.line2 ?? '',
    city: customer?.address?.city ?? '',
    emirate: customer?.address?.emirate ?? '',
  },
  isVatRegistered: customer?.isVatRegistered ?? false,
  trn: customer?.trn ?? '',
  email: customer?.email ?? '',
  phone: customer?.phone ?? '',
});

export default function CustomerForm({ customer, defaultName = '', onSaved, onCancel }) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(customer);

  const save = useMutation({
    mutationFn: (values) =>
      isEdit ? updateCustomer({ id: customer._id, customer: values }) : createCustomer(values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerKeys.all }),
  });

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerSchema, undefined, { raw: true }),
    defaultValues: toFormValues(customer ?? { name: defaultName }),
  });
  const [isVatRegistered, trn] = useWatch({ control, name: ['isVatRegistered', 'trn'] });

  const onSubmit = (values) =>
    save.mutate(values, {
      onSuccess: (saved) => onSaved(saved, isEdit),
      onError: (error) => {
        if (!applyServerErrors(error, setError, FIELDS)) toast.error(getErrorMessage(error));
      },
    });

  return (
    <form
      onSubmit={(event) => {
        // React events bubble through portals: without this, saving a customer from the
        // invoice form's side panel would also reach the invoice form's own submit handler.
        event.stopPropagation();
        handleSubmit(onSubmit)(event);
      }}
      noValidate
      className="flex h-full flex-col"
    >
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        <FormField label="Name" error={errors.name?.message}>
          {(p) => <Input autoComplete="organization" autoFocus {...p} {...register('name')} />}
        </FormField>

        <FormField label="Address line 1" error={errors.address?.line1?.message}>
          {(p) => <Input {...p} {...register('address.line1')} />}
        </FormField>
        <FormField label="Address line 2 (optional)" error={errors.address?.line2?.message}>
          {(p) => <Input {...p} {...register('address.line2')} />}
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="City" error={errors.address?.city?.message}>
            {(p) => <Input {...p} {...register('address.city')} />}
          </FormField>
          <FormField label="Emirate (optional)" error={errors.address?.emirate?.message}>
            {(p) => (
              <Select {...p} {...register('address.emirate')}>
                <option value="">Not specified</option>
                {EMIRATES.map((emirate) => (
                  <option key={emirate} value={emirate}>
                    {emirate}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        </div>

        <Switch
          label="VAT registered"
          hint="Turn on if the customer has a UAE Tax Registration Number."
          className="rounded-md border bg-surface-raised px-4 py-2"
          {...register('isVatRegistered')}
        />

        {isVatRegistered && (
          <FormField
            label="TRN"
            hint="15 digits"
            counter={`${(trn ?? '').length}/15`}
            error={errors.trn?.message}
          >
            {(p) => (
              <Controller
                name="trn"
                control={control}
                // Switching VAT registered off drops the TRN, so a half-typed one cannot block saving.
                shouldUnregister
                render={({ field }) => <TrnInput {...p} {...field} />}
              />
            )}
          </FormField>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Email (optional)" error={errors.email?.message}>
            {(p) => <Input type="email" autoComplete="off" {...p} {...register('email')} />}
          </FormField>
          <FormField label="Phone (optional)" hint="+971 format" error={errors.phone?.message}>
            {(p) => <Input type="tel" autoComplete="off" {...p} {...register('phone')} />}
          </FormField>
        </div>
      </div>

      <div className="flex shrink-0 justify-end gap-2 border-t px-6 py-4">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={save.isPending}>
          {isEdit ? 'Save changes' : 'Add customer'}
        </Button>
      </div>
    </form>
  );
}
