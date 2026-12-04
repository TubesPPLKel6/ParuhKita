import React, { useState } from 'react';
import { AlertCircle, Trash2, X } from 'lucide-react';
import BadgeVisual from '../../badges/BadgeVisual';

export default function CancelAchievementModal({
  record,
  busy = false,
  errorMessage = '',
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState('');
  const trimmedReason = reason.trim();
  const isValid = trimmedReason.length > 0;

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="cancel-achievement-title" className="admin-modal admin-badge-confirm-modal">
        <div className="admin-modal-heading">
          <div className="admin-badge-confirm-title">
            <span className="admin-badge-confirm-icon"><Trash2 size={22} /></span>
            <div>
              <h2 id="cancel-achievement-title">Batalkan Pencapaian?</h2>
            </div>
          </div>
          <button type="button" className="admin-icon-button" aria-label="Tutup" onClick={onClose}><X size={18} /></button>
        </div>

        {errorMessage && <div role="alert" className="admin-alert admin-alert-error">{errorMessage}</div>}

        <div className="admin-badge-cancel-summary">
          <BadgeVisual color={record.badge?.color} iconName={record.badge?.icon_name} iconPath={record.badge?.icon_path} size="md" />
          <div>
            <p className="admin-badge-cancel-student">{record.user?.name || '-'}</p>
            <p className="admin-badge-cancel-detail">
              {record.badge?.name || '-'} · diperoleh {record.awarded_at_label || '-'}
            </p>
          </div>
        </div>

        <label className="admin-field admin-badge-field-full">
          <span>Alasan Pembatalan (Wajib) *</span>
          <textarea
            required
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Jelaskan alasan pencapaian ini dibatalkan."
          />
        </label>
        {!isValid && reason.length > 0 && (
          <p className="admin-badge-helper admin-badge-reason-error">Alasan pembatalan wajib diisi.</p>
        )}

        <p className="admin-badge-confirm-note">
          <AlertCircle size={14} /> Mahasiswa akan menerima notifikasi pembatalan beserta alasan yang kamu tulis.
        </p>

        <div className="admin-modal-actions">
          <button type="button" className="admin-button admin-button-outline" onClick={onClose}>Batal</button>
          <button
            type="button"
            className="admin-button admin-badge-danger-button"
            disabled={busy || !isValid}
            onClick={() => onConfirm(trimmedReason)}
          >
            {busy ? 'Membatalkan...' : 'Konfirmasi Pembatalan'}
          </button>
        </div>
      </section>
    </div>
  );
}
