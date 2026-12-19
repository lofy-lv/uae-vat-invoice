import { useEffect, useId, useRef, useState } from 'react';
import { ImageUp, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../api/client.js';
import { useRemoveLogo, useUploadLogo } from '../../hooks/useBusinessProfile.js';
import { LogoImageError, prepareLogo } from '../../lib/logoImage.js';
import BusinessLogo from '../../components/layout/BusinessLogo.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';

/**
 * Upload, replace or remove the business logo. It saves on its own as soon as a file is
 * chosen, separate from the profile form's Save button, because the image is not form text.
 */
export default function LogoField({ logo }) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef(null);
  const upload = useUploadLogo();
  const remove = useRemoveLogo();
  const [preview, setPreview] = useState(null);
  const [hints, setHints] = useState([]);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  // The local preview is shown only while uploading; its object URL is freed afterwards.
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const isBusy = isPreparing || upload.isPending;

  const handleFile = async (file) => {
    if (!file) return;
    setIsPreparing(true);
    let prepared;
    try {
      prepared = await prepareLogo(file);
    } catch (error) {
      toast.error(error instanceof LogoImageError ? error.message : 'Could not read this image.');
      return;
    } finally {
      setIsPreparing(false);
    }

    setPreview(URL.createObjectURL(prepared.blob));
    upload.mutate(prepared.blob, {
      onSuccess: () => {
        setHints(prepared.hints);
        toast.success(logo ? 'Logo replaced' : 'Logo added');
      },
      onError: (error) => toast.error(getErrorMessage(error)),
      onSettled: () => setPreview(null),
    });
  };

  const onRemove = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        setConfirmRemove(false);
        setHints([]);
        toast.success('Logo removed');
      },
      onError: (error) => {
        setConfirmRemove(false);
        toast.error(getErrorMessage(error));
      },
    });

  const onDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (!isBusy) handleFile(event.dataTransfer.files?.[0]);
  };

  const hasLogo = Boolean(logo || preview);

  return (
    <div className="mb-6 flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-center">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`flex h-24 w-full shrink-0 items-center justify-center paper rounded-md border bg-surface p-3 sm:w-48 ${
          hasLogo ? '' : 'border-dashed'
        } ${isDragging ? 'border-primary ring-2 ring-primary/30' : ''}`}
      >
        {hasLogo ? (
          <BusinessLogo src={preview ?? undefined} logoId={logo?.id} size="large" />
        ) : (
          <p className="text-center text-xs text-muted">
            No logo. Invoices show your business name only.
          </p>
        )}
      </div>

      <div className="min-w-0 space-y-2">
        <div>
          <label htmlFor={inputId} className="text-label-sm">
            Logo (optional)
          </label>
          <p id={hintId} className="text-xs text-muted">
            PNG or JPEG. Shown at the top of new invoices. Drop a file on the box or choose one.
          </p>
        </div>
        {hints.length > 0 && (
          <ul className="space-y-1">
            {hints.map((hint) => (
              <li key={hint} className="flex items-start gap-1 text-body-sm text-on-warning-soft">
                <TriangleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
                {hint}
              </li>
            ))}
          </ul>
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/png,image/jpeg"
          aria-describedby={hintId}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            isLoading={isBusy}
            onClick={() => inputRef.current?.click()}
          >
            {!isBusy && <ImageUp aria-hidden="true" className="size-4" />}
            {logo ? 'Replace logo' : 'Choose image'}
          </Button>
          {logo && (
            <Button
              variant="dangerGhost"
              size="sm"
              disabled={isBusy}
              onClick={() => setConfirmRemove(true)}
            >
              Remove
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmRemove}
        title="Remove the logo?"
        description="New invoices and drafts won't show a logo. Issued invoices keep theirs."
        confirmLabel="Remove logo"
        isLoading={remove.isPending}
        onConfirm={onRemove}
        onCancel={() => setConfirmRemove(false)}
      />
    </div>
  );
}
