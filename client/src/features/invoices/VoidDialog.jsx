import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert } from 'lucide-react';
import { VOID_REASON_MAX, voidInvoiceSchema } from '@uae-vat-invoice/shared';
import Button from '../../components/ui/Button.jsx';
import Dialog from '../../components/ui/Dialog.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Textarea from '../../components/ui/Textarea.jsx';

/** Asks for the reason (5 to 300 characters) before voiding an issued invoice. */
export default function VoidDialog({ open, invoiceNumber, isLoading, onConfirm, onCancel }) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(voidInvoiceSchema), defaultValues: { reason: '' } });
  const reason = useWatch({ control, name: 'reason' }) ?? '';

  const cancel = () => {
    reset();
    onCancel();
  };

  return (
    <Dialog
      as="form"
      noValidate
      onSubmit={handleSubmit(({ reason: text }) => onConfirm(text))}
      open={open}
      icon={CircleAlert}
      tone="danger"
      title={`Void ${invoiceNumber}?`}
      isLoading={isLoading}
      onClose={cancel}
      onEscape={onCancel}
    >
      <div className="space-y-4">
        <p className="text-muted">
          The invoice stays in your records marked VOID, and its number is never reused. This cannot
          be undone. To bill again, duplicate it afterwards.
        </p>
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
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={cancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" isLoading={isLoading}>
            Void invoice
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
