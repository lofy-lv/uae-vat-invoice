import { useState } from 'react';
import { useNavigate } from 'react-router';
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
import LinkButton from '../../components/ui/LinkButton.jsx';
import VoidDialog from './VoidDialog.jsx';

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
    <Button
      variant={invoice.status === 'draft' ? 'secondary' : 'primary'}
      onClick={() => download.mutate()}
      isLoading={download.isPending}
    >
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
    <div className="grid w-full grid-cols-2 gap-2 max-sm:*:last:odd:col-span-2 sm:flex sm:w-auto sm:flex-wrap">
      {invoice.status === 'draft' && (
        <>
          <Button variant="dangerOutline" onClick={() => setDialog('delete')}>
            <Trash2 aria-hidden="true" className="size-4" />
            Delete
          </Button>
          {downloadButton}
          <LinkButton variant="secondary" to={`/invoices/${invoice._id}/edit`}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </LinkButton>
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
          {duplicateButton}
          <Button variant="dangerOutline" onClick={() => setDialog('void')}>
            <Ban aria-hidden="true" className="size-4" />
            Void
          </Button>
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
