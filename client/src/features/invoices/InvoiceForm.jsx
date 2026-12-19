import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { formatAED, invoiceDraftSchema, isLateIssue, todayInUae } from '@uae-vat-invoice/shared';
import { getErrorMessage } from '../../api/client.js';
import { createInvoice, deleteInvoice, issueInvoice, updateInvoice } from '../../api/invoices.js';
import { invoiceKeys } from '../../api/queryKeys.js';
import { applyServerErrors } from '../../lib/formErrors.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Checkbox from '../../components/ui/Checkbox.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import LinkButton from '../../components/ui/LinkButton.jsx';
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

const staleMessage = (outcome) =>
  `This invoice was issued or changed in another tab or window, so ${outcome}. Showing its latest version.`;

/** A 409 on saving or deleting a saved draft means it is no longer a draft (issued meanwhile). */
const isStaleDraftError = (error) =>
  error?.response?.status === 409 && error.response.data?.error?.code === 'INVALID_STATE';

function FormCard({ title, children }) {
  return (
    <Card className="p-4 md:p-6">
      <h2 className="mb-4 text-title-md">{title}</h2>
      {children}
    </Card>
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

  // Reloading the invoice makes the edit page move to its detail page, which shows its real state.
  const showLatestVersion = (outcome) => {
    toast.error(staleMessage(outcome));
    queryClient.invalidateQueries({ queryKey: invoiceKeys.detail(invoice._id) });
    queryClient.invalidateQueries({ queryKey: invoiceKeys.all, exact: false });
  };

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
          if (invoice && isStaleDraftError(error)) showLatestVersion('your changes were not saved');
          else if (!applyServerErrors(error, setError, FIELDS)) toast.error(getErrorMessage(error));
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
        if (isStaleDraftError(error)) showLatestVersion('it was not deleted');
        else toast.error(getErrorMessage(error));
      },
    });

  const busy = pending !== null || remove.isPending;

  const issueHint = profileComplete ? undefined : 'Complete your business profile to issue';

  return (
    // Saving only happens through the buttons below, so pressing Enter in a field never issues.
    <form
      onSubmit={(event) => event.preventDefault()}
      noValidate
      className="grid items-start gap-4 lg:gap-6 split:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      <div className="min-w-0 space-y-4 lg:space-y-6">
        <FormCard title="Customer">
          <FormField label="Customer" hideLabel error={errors.customerId?.message}>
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
        </FormCard>

        <FormCard title="Dates">
          <div className="grid gap-4 sm:grid-cols-3">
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
            <Alert tone="warning" role="status" className="mt-4">
              The issue date is more than 14 days after the date of supply. UAE VAT rules expect a
              tax invoice within 14 days of supply.
            </Alert>
          )}
        </FormCard>

        <FormCard title="Line items">
          <LineItemsTable
            control={control}
            register={register}
            errors={errors.lineItems}
            perLine={live.perLine}
          />
        </FormCard>

        <FormCard title="Notes and VAT">
          <div className="space-y-4">
            <FormField label="Notes (optional)" error={errors.notes?.message}>
              {(p) => <Textarea rows={4} {...p} {...register('notes')} />}
            </FormField>
            <Checkbox
              label="Reverse charge"
              hint="The customer accounts for the VAT. VAT is set to 0 and the invoice states that VAT is payable under the reverse charge mechanism."
              {...register('reverseCharge')}
            />
          </div>
        </FormCard>
      </div>

      <TotalsPanel
        totals={live.totals}
        vatBreakdown={live.vatBreakdown}
        reverseCharge={reverseCharge}
        skipped={live.skipped}
      >
        {!profileComplete && (
          <p className="text-body-sm text-on-warning-soft">
            Complete your business profile in{' '}
            <Link to="/settings" className="font-semibold underline underline-offset-2">
              Settings
            </Link>{' '}
            to issue.
          </p>
        )}
        <div className="hidden gap-2 lg:grid">
          <Button
            onClick={submit('issue')}
            isLoading={pending === 'issue'}
            disabled={busy || !profileComplete}
            title={issueHint}
          >
            Save and issue
          </Button>
          <Button
            variant="secondary"
            onClick={submit('draft')}
            isLoading={pending === 'draft'}
            disabled={busy}
          >
            {invoice ? 'Save draft' : 'Save as draft'}
          </Button>
        </div>
        <p className="text-center text-xs text-muted">
          Totals are recalculated securely when you issue.
        </p>
        <div className="flex justify-between gap-2">
          <LinkButton
            variant="ghost"
            size="sm"
            to={invoice ? `/invoices/${invoice._id}` : '/invoices'}
          >
            Cancel
          </LinkButton>
          {invoice && (
            <Button
              variant="dangerGhost"
              size="sm"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete draft
            </Button>
          )}
        </div>
      </TotalsPanel>

      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-2 border-t bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-bar lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">Grand total</p>
          <p className="truncate text-title-lg tabular-nums text-link">
            {formatAED(live.totals.grandTotalFils)}
          </p>
        </div>
        <Button
          variant="ghost"
          className="px-3 text-on-surface"
          onClick={submit('draft')}
          isLoading={pending === 'draft'}
          disabled={busy}
        >
          Save draft
        </Button>
        <Button
          onClick={submit('issue')}
          isLoading={pending === 'issue'}
          disabled={busy || !profileComplete}
          title={issueHint}
          aria-label="Issue: save and issue"
        >
          Issue
        </Button>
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
