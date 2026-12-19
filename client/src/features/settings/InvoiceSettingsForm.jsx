import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  BUSINESS_DETAILS_FIELDS,
  INVOICE_SETTINGS_FIELDS,
  invoiceSettingsSchema,
} from '@uae-vat-invoice/shared';
import { getErrorMessage } from '../../api/client.js';
import { useUpdateBusiness } from '../../hooks/useBusinessProfile.js';
import { applyServerErrors } from '../../lib/formErrors.js';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Textarea from '../../components/ui/Textarea.jsx';
import { FormActions } from './SettingsSection.jsx';
import { pick, toInvoiceSettingsValues } from './profileValues.js';

export default function InvoiceSettingsForm({ profile }) {
  const updateBusiness = useUpdateBusiness();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(invoiceSettingsSchema, undefined, { raw: true }),
    defaultValues: toInvoiceSettingsValues(profile),
  });

  const onSubmit = (values) =>
    updateBusiness.mutate(
      { ...pick(profile, BUSINESS_DETAILS_FIELDS), ...values },
      {
        onSuccess: (data) => {
          reset(toInvoiceSettingsValues(data.profile));
          toast.success('Invoice settings saved');
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, INVOICE_SETTINGS_FIELDS)) {
            toast.error(getErrorMessage(error));
          }
        },
      },
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Invoice number prefix"
          hint="2 to 6 letters. INV gives numbers like INV-2026-0001."
          error={errors.invoicePrefix?.message}
        >
          {(p) => (
            <Input
              placeholder="INV"
              autoComplete="off"
              className="uppercase"
              {...p}
              {...register('invoicePrefix')}
            />
          )}
        </FormField>
        <FormField
          label="Payment terms (optional)"
          hint="e.g. Payment within 30 days"
          error={errors.paymentTerms?.message}
        >
          {(p) => <Input {...p} {...register('paymentTerms')} />}
        </FormField>
        <FormField
          label="Logo size"
          hint="How big your logo prints at the top of invoices."
          error={errors.logoSize?.message}
        >
          {(p) => (
            <Select {...p} {...register('logoSize')}>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </Select>
          )}
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label="Default notes (optional)"
            hint="Added to new invoices; you can change them on each one."
            error={errors.defaultNotes?.message}
          >
            {(p) => <Textarea rows={3} {...p} {...register('defaultNotes')} />}
          </FormField>
        </div>
      </div>

      <FormActions>
        <Button type="submit" isLoading={updateBusiness.isPending} disabled={!isDirty}>
          Save invoice settings
        </Button>
      </FormActions>
    </form>
  );
}
