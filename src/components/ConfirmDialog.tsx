import { useEffect, useRef, type ReactNode } from 'react'
import '@/components/ConfirmDialog.css'

interface ConfirmDialogProps {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  busyLabel: string
  /** Red confirm button, for actions such as Delete. */
  danger?: boolean
  busy?: boolean
  /** Shown inside the dialog, e.g. when the request failed. */
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

/**
 * "Are you sure?" box shown before a change is saved or something is deleted (COD-119). A modal <dialog>:
 * the page behind cannot be used, Escape cancels, and focus starts on Cancel so Enter never confirms by accident.
 */
function ConfirmDialog({
  open, title, children, confirmLabel, busyLabel, danger, busy, error, onConfirm, onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-text"
      onCancel={(e) => {
        e.preventDefault() // Escape: let React state close it
        if (!busy) onCancel()
      }}
    >
      <h2 id="confirm-dialog-title" className="confirm-dialog-title">{title}</h2>
      <div id="confirm-dialog-text" className="confirm-dialog-text">{children}</div>
      {error && <p className="form-alert" role="alert">{error}</p>}
      <div className="confirm-dialog-actions">
        <button type="button" className="button" onClick={onCancel} disabled={busy} autoFocus>
          Cancel
        </button>
        <button type="button" className={`button ${danger ? 'danger solid' : 'primary'}`} onClick={onConfirm} disabled={busy}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
