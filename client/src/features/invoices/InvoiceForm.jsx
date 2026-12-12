import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AlertTriangle } from 'lucide-react';
import { invoiceDraftSchema, isLateIssue, todayInUae } from '@uae-vat-invoice/shared';
import { getErrorMessage } from '../../api/client.js';
import { createInvoice, deleteInvoice, issueInvoice, updateInvoice } from '../../api/invoices.js';
import { invoiceKeys } from '../../api/queryKeys.js';
import { applyServerErrors } from '../../lib/formErrors.js';
import Button from '../../components/ui/Button.jsx';
import Checkbox from '../../components/ui/Checkbox.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import Textarea from '../../components/ui/Textarea.jsx';
import CustomerPicker from './CustomerPicker.jsx';
import LineItemsTable from './LineItemsTable.jsx';
import TotalsPanel from './TotalsPanel.jsx';
import { calculateLiveTotals, invoiceToValues } from './invoiceValues.js';

const FIELDS = [
  'customerId',
  'issueDate',
  'supplyDate',
  'dueDate',
  'lineItems',
  'reverseCharge',
  'notes',
];

function Card({ title, children }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <h2 className="mb-4 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Create and edit form for drafts. `invoice` is the saved draft when editing, null when new.
 * Totals are shown live with the shared engine; the server recalculates them on every save.
 */
export default function InvoiceForm({ invoice = null, defaultValues, profileComplete }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    // raw: check with the shared schema, but send the decimal strings the API expects.
    resolver: zodResolver(invoiceDraftSchema, undefined, { raw: true }),
    defaultValues,
  });

  const [lineItems, reverseCharge, issueDate, supplyDate] = useWatch({
    control,
    name: ['lineItems', 'reverseCharge', 'issueDate', 'supplyDate'],
  });
  const live = calculateLiveTotals(lineItems, reverseCharge);

  const save = useMutation({
    mutationFn: (body) =>
      invoice ? updateInvoice({ id: invoice._id, body }) : createInvoice(body),
  });
  const issue = useMutation({ mutationFn: issueInvoice });
  const remove = useMutation({ mutationFn: deleteInvoice });

  const remember = (saved) => {
    queryClient.setQueryData(invoiceKeys.detail(saved._id), saved);
    queryClient.invalidateQueries({ queryKey: invoiceKeys.all, exact: false });
  };

  // After saving a new draft, carry on editing it at its own URL.
  const showSavedDraft = (saved) => {
    if (invoice) reset(invoiceToValues(saved));
    else navigate(`/invoices/${saved._id}/edit`, { replace: true });
  };

  const submit = (mode) =>
    handleSubmit(async (values) => {
      setPending(mode);
      try {
        let saved;
        try {
          saved = await save.mutateAsync(values);
        } catch (error) {
          if (!applyServerErrors(error, setError, FIELDS)) toast.error(getErrorMessage(error));
          return;
        }
        remember(saved);

        if (mode === 'draft') {
          toast.success('Draft saved');
          showSavedDraft(saved);
          return;
        }

        try {
          const issued = await issue.mutateAsync(saved._id);
          remember(issued);
          toast.success(`Invoice ${issued.invoiceNumber} issued`);
          navigate(`/invoices/${issued._id}`, { replace: !invoice });
        } catch (error) {
          toast.error(`Draft saved, but not issued: ${getErrorMessage(error)}`);
          showSavedDraft(saved);
        }
      } finally {
        setPending(null);
      }
    });

  const onDelete = () =>
    remove.mutate(invoice._id, {
      onSuccess: () => {
        queryClient.removeQueries({ queryKey: invoiceKeys.detail(invoice._id) });
        queryClient.invalidateQueries({ queryKey: invoiceKeys.all });
        toast.success('Draft deleted');
        navigate('/invoices', { replace: true });
      },
      onError: (error) => {
        setConfirmDelete(false);
        toast.error(getErrorMessage(error));
      },
    });

  const busy = pending !== null || remove.isPending;

  return (
    // Saving only happens through the buttons below, so pressing Enter in a field never issues.
    <form onSubmit={(event) => event.preventDefault()} noValidate className="space-y-6">
      <Card title="Dates">
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField label="Issue date" error={errors.issueDate?.message}>
            {(p) => <Input type="date" max={todayInUae()} {...p} {...register('issueDate')} />}
          </FormField>
          <FormField label="Date of supply" error={errors.supplyDate?.message}>
            {(p) => <Input type="date" {...p} {...register('supplyDate')} />}
          </FormField>
          <FormField label="Due date (optional)" error={errors.dueDate?.message}>
            {(p) => <Input type="date" min={issueDate} {...p} {...register('dueDate')} />}
          </FormField>
        </div>
        {isLateIssue(issueDate, supplyDate) && (
          <p
            role="status"
            className="mt-4 flex gap-2 rounded-md border border-amber-700/60 bg-amber-950/40 px-3 py-2 text-sm text-amber-200"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            The issue date is more than 14 days after the date of supply. UAE VAT rules expect a tax
            invoice within 14 days of supply.
          </p>
        )}
      </Card>

      <Card title="Customer">
        <FormField label="Customer" error={errors.customerId?.message}>
          {(p) => (
            <Controller
              name="customerId"
              control={control}
              render={({ field }) => (
                <CustomerPicker
                  {...p}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          )}
        </FormField>
      </Card>

      <Card title="Line items">
        <LineItemsTable
          control={control}
          register={register}
          errors={errors.lineItems}
          perLine={live.perLine}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card title="Notes and VAT">
          <div className="space-y-5">
            <FormField label="Notes (optional)" error={errors.notes?.message}>
              {(p) => <Textarea rows={4} {...p} {...register('notes')} />}
            </FormField>
            <Checkbox
              label="Reverse charge"
              hint="The customer accounts for the VAT. VAT is set to 0 and the invoice states that VAT is payable under the reverse charge mechanism."
              {...register('reverseCharge')}
            />
          </div>
        </Card>
        <TotalsPanel
          totals={live.totals}
          vatBreakdown={live.vatBreakdown}
          reverseCharge={reverseCharge}
          skipped={live.skipped}
        />
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <Link
            to={invoice ? `/invoices/${invoice._id}` : '/invoices'}
            className="inline-flex items-center rounded-md px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-slate-400"
          >
            Cancel
          </Link>
          {invoice && (
            <Button
              variant="ghost"
              className="text-red-300"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete draft
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {!profileComplete && (
            <p className="text-xs text-amber-300 sm:max-w-56 sm:text-right">
              Complete your business profile in{' '}
              <Link to="/settings" className="underline">
                Settings
              </Link>{' '}
              to issue.
            </p>
          )}
          <Button
            variant="secondary"
            onClick={submit('draft')}
            isLoading={pending === 'draft'}
            disabled={busy}
          >
            {invoice ? 'Save draft' : 'Save as draft'}
          </Button>
          <Button
            onClick={submit('issue')}
            isLoading={pending === 'issue'}
            disabled={busy || !profileComplete}
          >
            Save and issue
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this draft?"
        description="The draft will be removed for good. Drafts have no invoice number, so no number is lost."
        confirmLabel="Delete draft"
        isLoading={remove.isPending}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  );
}
