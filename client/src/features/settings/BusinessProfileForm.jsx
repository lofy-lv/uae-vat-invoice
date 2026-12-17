import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  BUSINESS_DETAILS_FIELDS,
  businessDetailsSchema,
  EMIRATES,
  INVOICE_SETTINGS_FIELDS,
} from '@uae-vat-invoice/shared';
import { getErrorMessage } from '../../api/client.js';
import { useUpdateBusiness } from '../../hooks/useBusinessProfile.js';
import { applyServerErrors } from '../../lib/formErrors.js';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import TrnInput from '../../components/ui/TrnInput.jsx';
import { FormActions } from './SettingsSection.jsx';
import { pick, toDetailsValues } from './profileValues.js';

/** `onValuesChange` receives what is typed so far, for the live invoice header preview. */
export default function BusinessProfileForm({ profile, onValuesChange }) {
  const updateBusiness = useUpdateBusiness();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    // raw: validate with the shared schema but submit what was typed; the server normalises.
    resolver: zodResolver(businessDetailsSchema, undefined, { raw: true }),
    defaultValues: toDetailsValues(profile),
  });

  const values = useWatch({ control });
  useEffect(() => onValuesChange(values), [values, onValuesChange]);

  // PUT replaces the whole profile, so the other section's saved values go along unchanged.
  const onSubmit = (submitted) =>
    updateBusiness.mutate(
      { ...pick(profile, INVOICE_SETTINGS_FIELDS), ...submitted },
      {
        onSuccess: (data) => {
          reset(toDetailsValues(data.profile));
          toast.success('Business profile saved');
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, BUSINESS_DETAILS_FIELDS)) {
            toast.error(getErrorMessage(error));
          }
        },
      },
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Legal name"
          hint="As on your trade licence"
          error={errors.legalName?.message}
        >
          {(p) => <Input autoComplete="organization" {...p} {...register('legalName')} />}
        </FormField>
        <FormField label="Trade name (optional)" error={errors.tradeName?.message}>
          {(p) => <Input {...p} {...register('tradeName')} />}
        </FormField>

        <FormField label="Address line 1" error={errors.address?.line1?.message}>
          {(p) => <Input autoComplete="address-line1" {...p} {...register('address.line1')} />}
        </FormField>
        <FormField label="Address line 2 (optional)" error={errors.address?.line2?.message}>
          {(p) => <Input autoComplete="address-line2" {...p} {...register('address.line2')} />}
        </FormField>
        <FormField label="City" error={errors.address?.city?.message}>
          {(p) => <Input autoComplete="address-level2" {...p} {...register('address.city')} />}
        </FormField>
        <FormField label="Emirate" error={errors.address?.emirate?.message}>
          {(p) => (
            <Select {...p} {...register('address.emirate')}>
              <option value="">Choose an emirate</option>
              {EMIRATES.map((emirate) => (
                <option key={emirate} value={emirate}>
                  {emirate}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        <FormField
          label="TRN (Tax Registration Number)"
          hint="15 digits"
          counter={`${(values.trn ?? '').length}/15`}
          error={errors.trn?.message}
        >
          {(p) => (
            <Controller
              name="trn"
              control={control}
              render={({ field }) => <TrnInput {...p} {...field} />}
            />
          )}
        </FormField>
        <FormField label="Email (optional)" error={errors.email?.message}>
          {(p) => <Input type="email" autoComplete="email" {...p} {...register('email')} />}
        </FormField>
        <FormField
          label="Phone (optional)"
          hint="+971 format, e.g. +971 50 123 4567"
          error={errors.phone?.message}
        >
          {(p) => <Input type="tel" autoComplete="tel" {...p} {...register('phone')} />}
        </FormField>
        <FormField label="Bank name (optional)" error={errors.bankName?.message}>
          {(p) => <Input {...p} {...register('bankName')} />}
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label="IBAN (optional)"
            hint="AE followed by 21 digits"
            error={errors.iban?.message}
          >
            {(p) => <Input autoComplete="off" spellCheck={false} {...p} {...register('iban')} />}
          </FormField>
        </div>
      </div>

      <FormActions>
        <Button type="submit" isLoading={updateBusiness.isPending} disabled={!isDirty}>
          Save business profile
        </Button>
      </FormActions>
    </form>
  );
}
