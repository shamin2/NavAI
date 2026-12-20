import { useEffect, useRef, useId } from "react";
import { Trash2, AlertTriangle, CheckCircle2, X, LoaderCircle } from "lucide-react";
import styles from "./ConfirmationModal.module.scss";

interface ConfirmationModalProps {
  open: boolean;
  title: string;
  description: string;
  itemName?: string;
  variant?: "danger" | "primary";
  confirmLabel?: string;
  loadingLabel?: string;
  loading?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmationModal({
  open,
  title,
  description,
  itemName,
  variant = "danger",
  confirmLabel = "Confirm",
  loadingLabel = "Processing...",
  loading = false,
  error,
  onConfirm,
  onCancel
}: ConfirmationModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const ConfirmationIcon = variant === "primary"
    ? CheckCircle2
    : confirmLabel.toLowerCase().includes("delete")
      ? Trash2
      : AlertTriangle;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.modal} ${styles[variant]}`}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={loading}
      onCancel={event => {
        event.preventDefault();

        if (!loading) onCancel();
      }}
      onClick={event => {
        if (event.target === event.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <div className={styles.icon}>
            <ConfirmationIcon size={24} />
          </div>

          <button
            className={styles.close}
            aria-label="Close confirmation"
            disabled={loading}
            onClick={onCancel}
          >
            <X size={20} />
          </button>
        </div>

        <div className={styles.heading}>
          <h2 id={titleId}>{title}</h2>
          <p id={descriptionId}>{description}</p>
        </div>

        {itemName && (
          <div className={styles.item}>
            <strong>{itemName}</strong>
          </div>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          <button
            className={styles.cancel}
            disabled={loading}
            onClick={onCancel}
            autoFocus
          >
            Cancel
          </button>

          <button
            className={styles.confirm}
            disabled={loading}
            onClick={onConfirm}
          >
            {loading && (
              <LoaderCircle size={16} className={styles.spinner} />
            )}

            {loading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default ConfirmationModal;