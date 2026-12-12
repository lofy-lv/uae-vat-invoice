import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Ban, Copy, Download, Pencil, Send, Trash2 } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import {
  deleteInvoice,
  downloadInvoicePdf,
  duplicateInvoice,
  issueInvoice,
  voidInvoice,
} from '../../api/invoices.js';
import { invoiceKeys } from '../../api/queryKeys.js';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import VoidDialog from './VoidDialog.jsx';

const secondaryLink =
  'inline-flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400';

/**
 * What can be done depends on the status, mirroring the server's rules:
 * draft: edit, issue, delete; issued: PDF, duplicate, void; void: PDF, duplicate.
 */
export default function InvoiceActions({ invoice, profileComplete }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  const refresh = (updated) => {
    queryClient.setQueryData(invoiceKeys.detail(updated._id), updated);
    queryClient.invalidateQueries({ queryKey: invoiceKeys.all });
  };
  const onError = (error) => toast.error(getErrorMessage(error));

  const download = useMutation({
    mutationFn: () => downloadInvoicePdf(invoice._id),
    onError: () => toast.error('Could not download the PDF. Please try again.'),
  });
  const duplicate = useMutation({
    mutationFn: () => duplicateInvoice(invoice._id),
    onSuccess: (copy) => {
      refresh(copy);
      toast.success('Copy created as a new draft');
      navigate(`/invoices/${copy._id}/edit`);
    },
    onError,
  });
  const issue = useMutation({
    mutationFn: () => issueInvoice(invoice._id),
    onSuccess: (issued) => {
      refresh(issued);
      close();
      toast.success(`Invoice ${issued.invoiceNumber} issued`);
    },
    onError: (error) => {
      close();
      onError(error);
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteInvoice(invoice._id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: invoiceKeys.detail(invoice._id) });
      queryClient.invalidateQueries({ queryKey: invoiceKeys.all });
      toast.success('Draft deleted');
      navigate('/invoices', { replace: true });
    },
    onError: (error) => {
      close();
      onError(error);
    },
  });
  const voidIt = useMutation({
    mutationFn: (reason) => voidInvoice({ id: invoice._id, reason }),
    onSuccess: (voided) => {
      refresh(voided);
      close();
      toast.success(`Invoice ${voided.invoiceNumber} voided`);
    },
    onError,
  });

  const downloadButton = (
    <Button variant="secondary" onClick={() => download.mutate()} isLoading={download.isPending}>
      {!download.isPending && <Download aria-hidden="true" className="size-4" />}
      {invoice.status === 'draft' ? 'Draft PDF' : 'Download PDF'}
    </Button>
  );
  const duplicateButton = (
    <Button variant="secondary" onClick={() => duplicate.mutate()} isLoading={duplicate.isPending}>
      {!duplicate.isPending && <Copy aria-hidden="true" className="size-4" />}
      Duplicate
    </Button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {invoice.status === 'draft' && (
        <>
          <Button variant="ghost" className="text-red-300" onClick={() => setDialog('delete')}>
            <Trash2 aria-hidden="true" className="size-4" />
            Delete
          </Button>
          {downloadButton}
          <Link to={`/invoices/${invoice._id}/edit`} className={secondaryLink}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
          <Button
            onClick={() => setDialog('issue')}
            disabled={!profileComplete}
            title={profileComplete ? undefined : 'Complete your business profile to issue'}
          >
            <Send aria-hidden="true" className="size-4" />
            Issue
          </Button>
        </>
      )}

      {invoice.status === 'issued' && (
        <>
          <Button variant="ghost" className="text-red-300" onClick={() => setDialog('void')}>
            <Ban aria-hidden="true" className="size-4" />
            Void
          </Button>
          {duplicateButton}
          {downloadButton}
        </>
      )}

      {invoice.status === 'void' && (
        <>
          {duplicateButton}
          {downloadButton}
        </>
      )}

      <ConfirmDialog
        open={dialog === 'issue'}
        title="Issue this invoice?"
        description="It gets the next invoice number and can no longer be edited or deleted. If there is a mistake later, you can void it."
        confirmLabel="Issue invoice"
        confirmVariant="primary"
        isLoading={issue.isPending}
        onConfirm={() => issue.mutate()}
        onCancel={close}
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        title="Delete this draft?"
        description="The draft will be removed for good. Drafts have no invoice number, so no number is lost."
        confirmLabel="Delete draft"
        isLoading={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={close}
      />
      <VoidDialog
        open={dialog === 'void'}
        invoiceNumber={invoice.invoiceNumber}
        isLoading={voidIt.isPending}
        onConfirm={(reason) => voidIt.mutate(reason)}
        onCancel={close}
      />
    </div>
  );
}
