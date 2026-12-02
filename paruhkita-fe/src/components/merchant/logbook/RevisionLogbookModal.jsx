import React, { useEffect, useState } from 'react';
import { MessageSquareWarning, X } from 'lucide-react';
import api from '../../../api/axios';
import { formatDateLabel, logbookErrorText } from '../../../utils/logbookFormat';

export default function RevisionLogbookModal({ logbook, onClose, onRevised }) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!logbook) return;
    setNote('');
    setError('');
    setSubmitting(false);
  }, [logbook]);

  if (!logbook) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (note.trim().length < 5) {
      setError('Catatan revisi wajib diisi minimal 5 karakter.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post(`/v1/merchant/logbooks/${logbook.id}/request-revision`, {
        merchant_note: note.trim(),
      });
      onRevised(data.data, data.message || 'Permintaan revisi berhasil dikirim.');
    } catch (requestError) {
      setError(logbookErrorText(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="revision-logbook-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-pk-border bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-pk-border px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600">
              <MessageSquareWarning className="h-5 w-5" />
            </span>
            <div>
              <h2 id="revision-logbook-title" className="text-[17px] font-extrabold text-pk-navy">
                Minta Revisi Logbook
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-pk-muted">
                Jelaskan bagian yang perlu diperbaiki agar mahasiswa dapat mengirim ulang.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-pk-muted transition hover:bg-pk-soft hover:text-pk-navy disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-pk-border bg-pk-canvas/60 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[12.5px] font-bold text-pk-navy">{logbook.student_name}</p>
                <p className="mt-0.5 text-[11px] text-pk-muted">{logbook.job_title}</p>
              </div>
              <span className="rounded-md bg-white px-2 py-1 text-[10.5px] font-bold text-pk-primary">
                {logbook.duration_label}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-1.5 text-[11.5px] text-pk-muted sm:grid-cols-2">
              <p><span className="font-semibold text-pk-body">Tanggal:</span> {formatDateLabel(logbook.work_date)}</p>
              <p><span className="font-semibold text-pk-body">Shift:</span> {logbook.time_range_label}</p>
            </div>
            <p className="mt-3 border-t border-pk-border pt-3 text-[11.5px] leading-relaxed text-pk-body">
              {logbook.activity_description}
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700">
              {error}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="revision-note" className="block text-[12px] font-bold text-pk-navy">
                Catatan Revisi <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10.5px] text-pk-hint">{note.length}/2000</span>
            </div>
            <textarea
              id="revision-note"
              rows={4}
              maxLength={2000}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                if (error) setError('');
              }}
              placeholder="Contoh: Mohon lengkapi uraian aktivitas shift dan unggah bukti kegiatan."
              className="mt-1.5 w-full resize-y rounded-lg border border-pk-border bg-white px-3.5 py-3 text-[12.5px] leading-relaxed text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan"
            />
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-orange-100 bg-orange-50/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-orange-800">
            <MessageSquareWarning className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Mahasiswa akan menerima catatan ini dan dapat memperbaiki logbook sebelum diverifikasi.</span>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-pk-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-semibold text-pk-body transition hover:bg-pk-soft disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-pk-primary px-4 py-2 text-[12px] font-bold text-white transition hover:bg-pk-navy disabled:opacity-50"
            >
              {submitting ? 'Mengirim...' : 'Kirim Permintaan Revisi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
