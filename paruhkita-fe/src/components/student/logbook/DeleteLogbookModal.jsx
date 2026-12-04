import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import api from '../../../api/axios';
import { formatDateLabel, logbookErrorText } from '../../../utils/logbookFormat';

export default function DeleteLogbookModal({ logbook, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!logbook) return null;

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      const { data } = await api.delete(`/v1/student/logbooks/${logbook.id}`);
      onDeleted(logbook.id, data.message || 'Logbook berhasil dihapus.');
    } catch (requestError) {
      setError(logbookErrorText(requestError));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logbook-delete-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <div className="w-full max-w-[440px] rounded-2xl border border-pk-border bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-600">
            <Trash2 className="h-5 w-5" />
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-pk-muted transition hover:bg-pk-soft hover:text-pk-navy disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 id="logbook-delete-title" className="mt-4 text-[17px] font-extrabold text-pk-navy">
          Hapus Logbook?
        </h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-pk-muted">
          Logbook tanggal <span className="font-semibold text-pk-body">{formatDateLabel(logbook.work_date)}</span>{' '}
          shift <span className="font-semibold text-pk-body">{logbook.time_range_label}</span> di{' '}
          <span className="font-semibold text-pk-body">{logbook.merchant_name}</span> akan dihapus permanen.
        </p>

        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2.5 text-[11.5px] text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Hanya logbook yang belum terverifikasi dapat dihapus.</span>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-semibold text-pk-body transition hover:bg-pk-soft disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-lg bg-rose-600 px-4 py-2 text-[12px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
          >
            {deleting ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </div>
    </div>
  );
}
