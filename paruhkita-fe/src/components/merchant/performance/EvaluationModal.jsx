import React, { useEffect, useState } from 'react';
import { CalendarClock, Lock, ShieldCheck, Star, X } from 'lucide-react';
import api from '../../../api/axios';
import RatingStars from './RatingStars';
import { formatDate } from '../talent/candidateUtils';

const RATING_LABELS = {
  1: 'Sangat Kurang',
  2: 'Kurang',
  3: 'Cukup',
  4: 'Baik',
  5: 'Sangat Baik',
};

export default function EvaluationModal({ open, worker, onClose, onSaved }) {
  const evaluation = worker?.evaluation;
  const isPublished = evaluation?.status === 'published';
  const isLocked = Boolean(evaluation?.is_locked);
  const isEditing = Boolean(evaluation?.id);

  const [rating, setRating] = useState(0);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRating(evaluation?.rating || 0);
    setNote(evaluation?.note || '');
    setErrors({});
    setSubmitError('');
    setSubmitting(false);
  }, [open, worker?.id, evaluation]);

  if (!open || !worker) return null;

  const submit = async (action) => {
    const nextErrors = {};
    if (!rating) nextErrors.rating = 'Rating wajib dipilih.';
    if (!note.trim()) nextErrors.note = 'Catatan evaluasi wajib diisi.';
    else if (note.trim().length < 10) nextErrors.note = 'Catatan evaluasi minimal 10 karakter.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = { rating: Number(rating), note: note.trim(), action };
      const response = isEditing
        ? await api.put(`/v1/merchant/performance-evaluations/${evaluation.id}`, payload)
        : await api.post(`/v1/merchant/work-history/${worker.id}/evaluation`, payload);

      onSaved?.(response.data?.message || 'Penilaian kinerja berhasil disimpan.');
      onClose?.();
    } catch (requestError) {
      const apiErrors = requestError.response?.data?.errors;
      if (apiErrors) {
        setErrors({
          rating: apiErrors.rating?.[0],
          note: apiErrors.note?.[0],
          action: apiErrors.action?.[0],
        });
      } else {
        setSubmitError(requestError.response?.data?.message || 'Gagal menyimpan penilaian kinerja.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evaluation-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-pk-border bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-pk-border/80 px-6 py-5">
          <div>
            <h2 id="evaluation-modal-title" className="text-[17px] font-extrabold text-pk-navy">
              {isLocked ? 'Detail Penilaian Kinerja' : isEditing ? 'Ubah Penilaian Kinerja' : 'Formulir Evaluasi Kinerja'}
            </h2>
            <p className="mt-1 text-[12px] text-pk-muted">
              {worker.student?.name || 'Mahasiswa'} · {worker.job?.title || 'Pekerjaan'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-pk-muted transition hover:bg-pk-soft hover:text-pk-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {isLocked && (
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11.5px] text-pk-body">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-pk-muted" />
              <span>
                Penilaian sudah dipublikasikan dan telah melewati batas waktu perubahan. Data bersifat permanen dan hanya
                dapat dibaca.
              </span>
            </div>
          )}

          {!isLocked && isPublished && evaluation?.edit_deadline && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11.5px] text-amber-800">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Penilaian dapat diubah hingga <strong>{formatDate(evaluation.edit_deadline)}</strong>. Setelah tanggal
                tersebut, penilaian terkunci permanen.
              </span>
            </div>
          )}

          {submitError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700">
              {submitError}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-bold text-pk-navy">
              Rating Kinerja <span className="text-rose-500">*</span>
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-pk-border bg-pk-canvas/50 px-3.5 py-3">
              <RatingStars value={rating} onChange={isLocked ? undefined : setRating} size="h-6 w-6" />
              <span className="text-[12px] font-bold text-pk-navy">{rating ? `${rating}/5` : 'Belum dipilih'}</span>
              <span className="text-[11px] text-pk-muted">{rating ? RATING_LABELS[rating] : ''}</span>
            </div>
            {errors.rating && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.rating}</p>}
          </div>

          <div>
            <label htmlFor="evaluation-note" className="block text-[12px] font-bold text-pk-navy">
              Catatan Evaluasi Kinerja <span className="text-rose-500">*</span>
            </label>
            <p className="mt-0.5 text-[11px] text-pk-muted">
              Uraikan performa kerja, sikap, kedisiplinan, dan hal yang perlu ditingkatkan.
            </p>
            <textarea
              id="evaluation-note"
              rows={5}
              maxLength={5000}
              disabled={isLocked}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                if (errors.note) setErrors((current) => ({ ...current, note: undefined }));
              }}
              placeholder="Contoh: Disiplin waktu, komunikatif dengan pelanggan, dan cepat beradaptasi. Perlu peningkatan ketelitian pada pencatatan pesanan."
              className={`mt-1.5 w-full resize-y rounded-lg border bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-pk-body placeholder:text-pk-placeholder outline-none transition disabled:bg-pk-canvas disabled:text-pk-muted ${
                errors.note ? 'border-rose-400 focus:border-rose-500' : 'border-pk-border focus:border-pk-cyan'
              }`}
            />
            <div className="mt-1 flex items-center justify-between">
              {errors.note ? (
                <p className="text-[11px] font-medium text-rose-600">{errors.note}</p>
              ) : (
                <span className="text-[10.5px] text-pk-hint">* Wajib diisi, minimal 10 karakter</span>
              )}
              <span className="text-[10.5px] text-pk-hint">{note.length} / 5.000</span>
            </div>
          </div>

          {!isLocked && (
            <div className="flex items-start gap-2 rounded-lg border border-[#DCEBFA] bg-[#EEF5FC] px-3.5 py-2.5 text-[11px] leading-relaxed text-pk-body">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pk-primary" />
              <span>
                Data yang dipublikasikan tidak dapat dihapus dan hanya dapat diubah dalam batas waktu yang berlaku. Simpan
                sebagai draf jika masih ingin meninjau ulang.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-pk-border/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-semibold text-pk-body transition hover:bg-pk-soft disabled:opacity-50"
            >
              {isLocked ? 'Tutup' : 'Batal'}
            </button>

            {!isLocked && !isPublished && (
              <button
                type="button"
                onClick={() => submit('draft')}
                disabled={submitting}
                className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-bold text-pk-primary transition hover:bg-pk-soft disabled:opacity-50"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Draft'}
              </button>
            )}

            {!isLocked && (
              <button
                type="button"
                onClick={() => submit('publish')}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B00] px-4 py-2 text-[12px] font-bold text-white shadow-xs transition hover:brightness-95 disabled:opacity-50"
              >
                <Star className="h-3.5 w-3.5" />
                {submitting ? 'Menyimpan...' : isPublished ? 'Simpan Perubahan' : 'Publikasikan'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
