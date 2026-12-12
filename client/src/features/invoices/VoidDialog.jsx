import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { VOID_REASON_MAX, voidInvoiceSchema } from '@uae-vat-invoice/shared';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Textarea from '../../components/ui/Textarea.jsx';

/** Asks for the reason (5 to 300 characters) before voiding an issued invoice. */
export default function VoidDialog({ open, invoiceNumber, isLoading, onConfirm, onCancel }) {
  const titleId = useId();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(voidInvoiceSchema), defaultValues: { reason: '' } });
  const reason = useWatch({ control, name: 'reason' }) ?? '';

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isLoading, onCancel]);

  if (!open) return null;

  const cancel = () => {
    reset();
    onCancel();
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div aria-hidden="true" className="absolute inset-0 bg-black/60" />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        noValidate
        onSubmit={handleSubmit(({ reason: text }) => onConfirm(text))}
        className="relative w-full max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-6 shadow-2xl"
      >
        <div>
          <h2 id={titleId} className="text-lg font-semibold">
            Void {invoiceNumber}?
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            The invoice stays in your records marked VOID, and its number is never reused. This
            cannot be undone. To bill again, duplicate it afterwards.
          </p>
        </div>
        <FormField
          label="Reason"
          hint={`${reason.trim().length} of ${VOID_REASON_MAX} characters, at least 5`}
          error={errors.reason?.message}
        >
          {(p) => (
            <Textarea
              rows={3}
              autoFocus
              maxLength={VOID_REASON_MAX}
              placeholder="e.g. Wrong customer selected"
              {...p}
              {...register('reason')}
            />
          )}
        </FormField>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={cancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" isLoading={isLoading}>
            Void invoice
          </Button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
