import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, UserPlus, X } from 'lucide-react';
import api from '../../../api/axios';

export default function AddToShortlistModal({
  open,
  student,
  shortlists = [],
  onClose,
  onAdded,
  onShortlistsChanged,
}) {
  const [mode, setMode] = useState('existing');
  const [selectedId, setSelectedId] = useState('');
  const [newName, setNewName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const existingShortlistIds = useMemo(
    () => new Set((student?.shortlists || []).map((shortlist) => shortlist.id)),
    [student],
  );

  useEffect(() => {
    if (!open) return;

    const available = shortlists.filter((shortlist) => !existingShortlistIds.has(shortlist.id));
    setMode(available.length > 0 ? 'existing' : 'new');
    setSelectedId(available[0] ? String(available[0].id) : '');
    setNewName('');
    setNote('');
    setError('');
    setFieldError('');
    setSubmitting(false);
  }, [open, student?.id, shortlists, existingShortlistIds]);

  if (!open || !student) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldError('');

    if (mode === 'new' && !newName.trim()) {
      setFieldError('Nama daftar shortlist wajib diisi.');
      return;
    }

    if (mode === 'existing' && !selectedId) {
      setFieldError('Pilih salah satu daftar shortlist terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      let shortlistId = selectedId;
      let createdShortlist = null;

      if (mode === 'new') {
        const shortlistResponse = await api.post('/v1/merchant/shortlists', {
          name: newName.trim(),
        });
        createdShortlist = shortlistResponse.data?.data;
        shortlistId = createdShortlist?.id;
        if (!shortlistId) {
          throw new Error('Daftar shortlist gagal dibuat.');
        }
      }

      const response = await api.post(`/v1/merchant/shortlists/${shortlistId}/items`, {
        student_user_id: student.id,
        note: note.trim() || null,
      });

      if (createdShortlist) {
        onShortlistsChanged?.(createdShortlist);
      }
      onAdded?.(response.data?.message || 'Kandidat berhasil ditambahkan ke shortlist.');
      onClose?.();
    } catch (requestError) {
      const apiErrors = requestError.response?.data?.errors;
      if (apiErrors?.name?.[0]) setFieldError(apiErrors.name[0]);
      else if (apiErrors?.student_user_id?.[0]) setError(apiErrors.student_user_id[0]);
      else setError(requestError.response?.data?.message || 'Gagal menambahkan kandidat ke shortlist.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-to-shortlist-title"
    >
      <div className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-2xl border border-pk-border bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-pk-border/80 px-6 py-5">
          <div>
            <h2 id="add-to-shortlist-title" className="text-[17px] font-extrabold text-pk-navy">
              Tambahkan ke Shortlist
            </h2>
            <p className="mt-1 text-[12px] text-pk-muted">
              Simpan <span className="font-semibold text-pk-body">{student.name}</span> ke daftar kandidat pilihan Anda.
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

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {(student.shortlists || []).length > 0 && (
            <div className="rounded-lg border border-[#DCEBFA] bg-[#EEF5FC] px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-pk-primary">Sudah tersimpan di:</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {student.shortlists.map((shortlist) => (
                  <span
                    key={`${shortlist.id}-${shortlist.item_id}`}
                    className="rounded-md border border-[#BFDBFE] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-pk-primary"
                  >
                    {shortlist.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-pk-canvas p-1">
            <button
              type="button"
              onClick={() => {
                setMode('existing');
                setFieldError('');
              }}
              className={`rounded-md px-3 py-2 text-[11.5px] font-bold transition ${
                mode === 'existing' ? 'bg-white text-pk-navy shadow-2xs' : 'text-pk-muted hover:text-pk-body'
              }`}
            >
              Shortlist yang ada
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('new');
                setFieldError('');
              }}
              className={`rounded-md px-3 py-2 text-[11.5px] font-bold transition ${
                mode === 'new' ? 'bg-white text-pk-navy shadow-2xs' : 'text-pk-muted hover:text-pk-body'
              }`}
            >
              Buat shortlist baru
            </button>
          </div>

          {mode === 'existing' ? (
            <div>
              <label htmlFor="shortlist-existing" className="block text-[12px] font-bold text-pk-navy">
                Pilih Daftar Shortlist <span className="text-rose-500">*</span>
              </label>
              <select
                id="shortlist-existing"
                value={selectedId}
                onChange={(event) => {
                  setSelectedId(event.target.value);
                  setFieldError('');
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-pk-border bg-white px-3 text-[12.5px] text-pk-body outline-none transition focus:border-pk-cyan"
              >
                <option value="">— Pilih shortlist —</option>
                {shortlists.map((shortlist) => {
                  const alreadyAdded = existingShortlistIds.has(shortlist.id);
                  return (
                    <option key={shortlist.id} value={shortlist.id} disabled={alreadyAdded}>
                      {shortlist.name} ({shortlist.items_count ?? shortlist.items?.length ?? 0} kandidat)
                      {alreadyAdded ? ' — sudah ada' : ''}
                    </option>
                  );
                })}
              </select>
              {shortlists.length === 0 && (
                <p className="mt-1.5 text-[11px] text-pk-muted">
                  Belum ada shortlist. Buat shortlist baru terlebih dahulu.
                </p>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="shortlist-new-name" className="block text-[12px] font-bold text-pk-navy">
                Nama Daftar Shortlist <span className="text-rose-500">*</span>
              </label>
              <input
                id="shortlist-new-name"
                type="text"
                maxLength={150}
                value={newName}
                onChange={(event) => {
                  setNewName(event.target.value);
                  setFieldError('');
                }}
                placeholder="Contoh: Barista Akhir Pekan"
                className={`mt-1.5 h-10 w-full rounded-lg border bg-white px-3.5 text-[12.5px] text-pk-body placeholder:text-pk-placeholder outline-none transition ${
                  fieldError ? 'border-rose-400 focus:border-rose-500' : 'border-pk-border focus:border-pk-cyan'
                }`}
              />
            </div>
          )}

          {fieldError && <p className="text-[11px] font-medium text-rose-600">{fieldError}</p>}

          <div>
            <label htmlFor="shortlist-note" className="block text-[12px] font-bold text-pk-navy">
              Catatan Evaluasi <span className="font-medium text-pk-muted">(opsional)</span>
            </label>
            <textarea
              id="shortlist-note"
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Contoh: Komunikatif, teliti, dan bersedia bekerja pada akhir pekan."
              className="mt-1.5 w-full resize-y rounded-lg border border-pk-border bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan"
            />
            <p className="mt-1 text-right text-[10.5px] text-pk-hint">{note.length} / 1.000 karakter</p>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-pk-border/80 pt-4">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B00] px-4 py-2 text-[12px] font-bold text-white shadow-xs transition hover:brightness-95 disabled:opacity-50"
            >
              {submitting ? (
                'Menyimpan...'
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  Simpan ke Shortlist
                </>
              )}
            </button>
          </div>

          <p className="flex items-center gap-1.5 text-[10.5px] text-pk-hint">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            Catatan dapat diubah kapan saja dari halaman Shortlist.
          </p>
        </form>
      </div>
    </div>
  );
}
