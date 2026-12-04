import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock3, FileText, Info, UploadCloud, X } from 'lucide-react';
import api from '../../../api/axios';
import { resolveStorageUrl } from '../../../utils/assetUrl';
import { formatFileSize, logbookErrorText } from '../../../utils/logbookFormat';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

function initialForm(initialData) {
  return {
    work_date: initialData?.work_date || '',
    start_time: initialData?.start_time || '16:00',
    end_time: initialData?.end_time || '20:00',
    activity_description: initialData?.activity_description || '',
  };
}

export default function LogbookFormModal({ open, initialData, activeJob, onClose, onSaved }) {
  const isEditing = Boolean(initialData?.id);
  const [form, setForm] = useState(() => initialForm(initialData));
  const [evidence, setEvidence] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initialForm(initialData));
    setEvidence(null);
    setErrors({});
    setSubmitError('');
  }, [open, initialData]);

  if (!open) return null;

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.work_date) nextErrors.work_date = 'Tanggal kerja wajib diisi.';
    if (!form.start_time) nextErrors.start_time = 'Jam mulai shift wajib diisi.';
    if (!form.end_time) nextErrors.end_time = 'Jam selesai shift wajib diisi.';
    if (form.start_time && form.end_time && form.end_time <= form.start_time) {
      nextErrors.end_time = 'Jam selesai harus lebih besar dari jam mulai.';
    }
    if (form.activity_description.trim().length < 10) {
      nextErrors.activity_description = 'Uraian aktivitas minimal 10 karakter.';
    }

    if (evidence) {
      if (!ACCEPTED_TYPES.includes(evidence.type)) {
        nextErrors.evidence = 'Bukti kegiatan harus berupa PDF, JPG, JPEG, atau PNG.';
      } else if (evidence.size > MAX_FILE_SIZE) {
        nextErrors.evidence = 'Ukuran bukti kegiatan maksimal 5MB.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('work_date', form.work_date);
      payload.append('start_time', form.start_time);
      payload.append('end_time', form.end_time);
      payload.append('activity_description', form.activity_description.trim());
      if (evidence) payload.append('evidence', evidence);
      if (isEditing) payload.append('_method', 'PUT');

      const endpoint = isEditing
        ? `/v1/student/logbooks/${initialData.id}`
        : '/v1/student/logbooks';
      const { data } = await api.post(endpoint, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      onSaved(data.data, data.message || 'Logbook berhasil disimpan.');
    } catch (error) {
      const apiErrors = error.response?.data?.errors;
      if (apiErrors) {
        setErrors({
          work_date: apiErrors.work_date?.[0],
          start_time: apiErrors.start_time?.[0],
          end_time: apiErrors.end_time?.[0],
          activity_description: apiErrors.activity_description?.[0],
          evidence: apiErrors.evidence?.[0],
          active_job: apiErrors.active_job?.[0],
        });
      }
      setSubmitError(logbookErrorText(error));
    } finally {
      setSubmitting(false);
    }
  };

  const existingEvidenceUrl = initialData?.evidence_name
    ? resolveStorageUrl(initialData.evidence_url || initialData.evidence_path)
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logbook-form-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-pk-border bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-pk-border px-6 py-5">
          <div>
            <h2 id="logbook-form-title" className="text-[18px] font-extrabold text-pk-navy">
              {isEditing ? 'Ubah Logbook Harian' : 'Tambah Logbook Harian'}
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-pk-muted">
              Catat aktivitas kerja dan lampirkan bukti bila diperlukan.
            </p>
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

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {activeJob && (
            <div className="rounded-xl border border-pk-border bg-pk-canvas/70 px-3.5 py-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-pk-muted">Pekerjaan aktif</p>
              <p className="mt-0.5 text-[12.5px] font-bold text-pk-navy">
                {activeJob.job_title} · {activeJob.merchant_name}
              </p>
            </div>
          )}

          {(submitError || errors.active_job) && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700">
              {errors.active_job || submitError}
            </div>
          )}

          <div>
            <label htmlFor="logbook-date" className="block text-[12px] font-bold text-pk-navy">
              Tanggal Kerja <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pk-muted" />
              <input
                id="logbook-date"
                type="date"
                value={form.work_date}
                onChange={(event) => setField('work_date', event.target.value)}
                className={`h-10 w-full rounded-lg border bg-white pl-9 pr-3 text-[12.5px] text-pk-body outline-none transition ${
                  errors.work_date ? 'border-rose-400 focus:border-rose-500' : 'border-pk-border focus:border-pk-cyan'
                }`}
              />
            </div>
            {errors.work_date && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.work_date}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="logbook-start" className="block text-[12px] font-bold text-pk-navy">
                Jam Mulai Shift <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <Clock3 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pk-muted" />
                <input
                  id="logbook-start"
                  type="time"
                  value={form.start_time}
                  onChange={(event) => setField('start_time', event.target.value)}
                  className={`h-10 w-full rounded-lg border bg-white pl-9 pr-3 text-[12.5px] text-pk-body outline-none transition ${
                    errors.start_time ? 'border-rose-400 focus:border-rose-500' : 'border-pk-border focus:border-pk-cyan'
                  }`}
                />
              </div>
              {errors.start_time && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.start_time}</p>}
            </div>

            <div>
              <label htmlFor="logbook-end" className="block text-[12px] font-bold text-pk-navy">
                Jam Selesai Shift <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <Clock3 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pk-muted" />
                <input
                  id="logbook-end"
                  type="time"
                  value={form.end_time}
                  onChange={(event) => setField('end_time', event.target.value)}
                  className={`h-10 w-full rounded-lg border bg-white pl-9 pr-3 text-[12.5px] text-pk-body outline-none transition ${
                    errors.end_time ? 'border-rose-400 focus:border-rose-500' : 'border-pk-border focus:border-pk-cyan'
                  }`}
                />
              </div>
              {errors.end_time && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.end_time}</p>}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="logbook-description" className="block text-[12px] font-bold text-pk-navy">
                Uraian Aktivitas <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10.5px] text-pk-hint">{form.activity_description.length}/5000</span>
            </div>
            <textarea
              id="logbook-description"
              rows={4}
              maxLength={5000}
              value={form.activity_description}
              onChange={(event) => setField('activity_description', event.target.value)}
              placeholder="Contoh: Membuka shift sore, menyiapkan bahan bar, dan melayani pesanan pelanggan."
              className={`mt-1.5 w-full resize-y rounded-lg border bg-white px-3.5 py-3 text-[12.5px] leading-relaxed text-pk-body placeholder:text-pk-placeholder outline-none transition ${
                errors.activity_description ? 'border-rose-400 focus:border-rose-500' : 'border-pk-border focus:border-pk-cyan'
              }`}
            />
            {errors.activity_description && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.activity_description}</p>
            )}
          </div>

          <div>
            <span className="block text-[12px] font-bold text-pk-navy">Bukti Kegiatan (Opsional)</span>
            <p className="mt-0.5 text-[11px] text-pk-muted">PDF, JPG, JPEG, atau PNG maks. 5MB.</p>

            {existingEvidenceUrl && (
              <a
                href={existingEvidenceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-pk-canvas/60 px-2.5 py-1.5 text-[11px] font-semibold text-pk-primary transition hover:border-pk-cyan"
              >
                <FileText className="h-3.5 w-3.5" />
                <span className="max-w-[260px] truncate">{initialData.evidence_name}</span>
              </a>
            )}

            <label
              htmlFor="logbook-evidence"
              className={`mt-2 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-3 transition ${
                errors.evidence ? 'border-rose-300 bg-rose-50/40' : 'border-pk-border bg-pk-canvas/40 hover:border-pk-cyan hover:bg-pk-pastel/20'
              }`}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-pk-pastel text-pk-primary">
                <UploadCloud className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold text-pk-navy">
                  {evidence ? evidence.name : 'Pilih file bukti kegiatan'}
                </span>
                <span className="mt-0.5 block text-[10.5px] text-pk-muted">
                  {evidence ? formatFileSize(evidence.size) : 'Tidak wajib diunggah'}
                </span>
              </span>
              <span className="rounded-md bg-white px-2.5 py-1 text-[10.5px] font-bold text-pk-primary shadow-2xs">
                Pilih
              </span>
            </label>
            <input
              id="logbook-evidence"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(event) => {
                setEvidence(event.target.files?.[0] || null);
                if (errors.evidence) setErrors((current) => ({ ...current, evidence: undefined }));
              }}
              className="sr-only"
            />
            {errors.evidence && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.evidence}</p>}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50/70 px-3.5 py-3 text-[11.5px] leading-relaxed text-pk-primary">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Logbook akan dikirim ke merchant dengan status Menunggu Verifikasi.</span>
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
              className="rounded-lg bg-pk-primary px-4 py-2 text-[12px] font-bold text-white shadow-xs transition hover:bg-pk-navy disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Logbook'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
