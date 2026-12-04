import React from 'react';
import { AlertCircle, Trash2, X } from 'lucide-react';

export default function ConfirmDeleteModal({
  title,
  message,
  note,
  busy = false,
  errorMessage = '',
  onClose,
  onConfirm,
}) {
  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title" className="admin-modal admin-badge-confirm-modal">
        <div className="admin-modal-heading">
          <div className="admin-badge-confirm-title">
            <span className="admin-badge-confirm-icon"><Trash2 size={22} /></span>
            <div>
              <h2 id="confirm-delete-title">{title}</h2>
            </div>
          </div>
          <button type="button" className="admin-icon-button" aria-label="Tutup" onClick={onClose}><X size={18} /></button>
        </div>

        {errorMessage && <div role="alert" className="admin-alert admin-alert-error">{errorMessage}</div>}

        <p className="admin-badge-confirm-message">{message}</p>
        {note && <p className="admin-badge-confirm-note"><AlertCircle size={14} /> {note}</p>}

        <div className="admin-modal-actions">
          <button type="button" className="admin-button admin-button-outline" onClick={onClose}>Batal</button>
          <button type="button" className="admin-button admin-badge-danger-button" disabled={busy} onClick={onConfirm}>{busy ? 'Menghapus...' : 'Hapus'}</button>
        </div>
      </section>
    </div>
  );
}
