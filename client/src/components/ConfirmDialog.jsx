export default function ConfirmDialog({ title, message, onConfirm, onCancel, busy = false }) {
  return (
    <div className="dialog-backdrop" role="presentation" onClick={onCancel}>
      <section
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="dialog-actions">
          <button className="button button-muted" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button className="button button-danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Deleting…" : "Delete incident"}
          </button>
        </div>
      </section>
    </div>
  );
}
