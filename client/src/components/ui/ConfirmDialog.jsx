import { useId } from 'react';
import { CircleAlert, FileCheck2 } from 'lucide-react';
import Button from './Button.jsx';
import Dialog from './Dialog.jsx';

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}) {
  const descriptionId = useId();
  const isDanger = confirmVariant === 'danger';

  return (
    <Dialog
      role="alertdialog"
      aria-describedby={descriptionId}
      open={open}
      icon={isDanger ? CircleAlert : FileCheck2}
      tone={isDanger ? 'danger' : 'primary'}
      title={title}
      isLoading={isLoading}
      onClose={onCancel}
    >
      <p id={descriptionId} className="text-muted">
        {description}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={isLoading} autoFocus>
          Cancel
        </Button>
        <Button variant={confirmVariant} onClick={onConfirm} isLoading={isLoading}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
