import { AlertTriangle, X } from 'lucide-react';

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  busy = false,
  onConfirm,
  onCancel,
  children,
}) {
  if (!open) return null;

  const confirmClasses =
    variant === 'danger'
      ? 'bg-red-700 text-white hover:bg-red-800'
      : 'bg-[#1D4E4E] text-white hover:bg-[#163D3D]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <div
        className="w-full max-w-md rounded-xl border border-[#E2DFD7] bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {variant === 'danger' && (
              <div className="rounded-lg bg-red-50 p-2 text-red-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
            )}
            <div>
              <h3 className="text-base font-semibold text-[#16202A]">{title}</h3>
              {message && <p className="mt-1 text-sm text-[#5A6572]">{message}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded p-1 text-[#5A6572] hover:bg-[#F3F1EC]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {children && <div className="mt-4">{children}</div>}

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg border border-[#D8D4CA] bg-white px-4 py-2 text-sm font-medium text-[#16202A] hover:bg-[#F6F5F1] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${confirmClasses}`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
