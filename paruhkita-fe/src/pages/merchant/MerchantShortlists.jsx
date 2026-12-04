import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';
import {
  availabilityLabel,
  educationLabel,
  formatDate,
  initialsOf,
} from '../../components/merchant/talent/candidateUtils';
import resolveStorageUrl from '../../utils/assetUrl';

function ShortlistFormModal({ open, initialData, onClose, onSaved }) {
  const isEditing = Boolean(initialData?.id);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initialData?.name || '');
    setDescription(initialData?.description || '');
    setErrors({});
    setSubmitError('');
    setSubmitting(false);
  }, [open, initialData]);

  if (!open) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Nama daftar shortlist wajib diisi.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
      };
      const response = isEditing
        ? await api.put(`/v1/merchant/shortlists/${initialData.id}`, payload)
        : await api.post('/v1/merchant/shortlists', payload);

      onSaved?.(response.data?.data, response.data?.message || 'Daftar shortlist berhasil disimpan.');
    } catch (requestError) {
      const apiErrors = requestError.response?.data?.errors;
      if (apiErrors) {
        setErrors({ name: apiErrors.name?.[0], description: apiErrors.description?.[0] });
      } else {
        setSubmitError(requestError.response?.data?.message || 'Gagal menyimpan daftar shortlist.');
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
      aria-labelledby="shortlist-form-title"
    >
      <div className="w-full max-w-[520px] rounded-2xl border border-pk-border bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-pk-border/80 px-6 py-5">
          <div>
            <h2 id="shortlist-form-title" className="text-[17px] font-extrabold text-pk-navy">
              {isEditing ? 'Ubah Daftar Shortlist' : 'Buat Daftar Shortlist Baru'}
            </h2>
            <p className="mt-1 text-[12px] text-pk-muted">
              Kelompokkan kandidat sesuai posisi atau kebutuhan rekrutmen.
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
          {submitError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700">
              {submitError}
            </div>
          )}

          <div>
            <label htmlFor="shortlist-name" className="block text-[12px] font-bold text-pk-navy">
              Nama Daftar <span className="text-rose-500">*</span>
            </label>
            <input
              id="shortlist-name"
              type="text"
              maxLength={150}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) setErrors((current) => ({ ...current, name: undefined }));
              }}
              placeholder="Contoh: Barista Akhir Pekan"
              className={`mt-1.5 h-10 w-full rounded-lg border bg-white px-3.5 text-[12.5px] text-pk-body placeholder:text-pk-placeholder outline-none transition ${
                errors.name ? 'border-rose-400 focus:border-rose-500' : 'border-pk-border focus:border-pk-cyan'
              }`}
            />
            {errors.name && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="shortlist-description" className="block text-[12px] font-bold text-pk-navy">
              Deskripsi <span className="font-medium text-pk-muted">(opsional)</span>
            </label>
            <textarea
              id="shortlist-description"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Contoh: Kandidat untuk lowongan kasir shift sore."
              className="mt-1.5 w-full resize-y rounded-lg border border-pk-border bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan"
            />
            {errors.description && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.description}</p>}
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
              className="rounded-lg bg-[#FF6B00] px-4 py-2 text-[12px] font-bold text-white shadow-xs transition hover:brightness-95 disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Shortlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteShortlistModal({ target, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDeleting(false);
    setError('');
  }, [target]);

  if (!target) return null;

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      const response = await api.delete(`/v1/merchant/shortlists/${target.id}`);
      onDeleted?.(response.data?.message || 'Daftar shortlist berhasil dihapus.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Gagal menghapus daftar shortlist.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-shortlist-title"
    >
      <div className="w-full max-w-[440px] rounded-2xl border border-pk-border bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
          <Trash2 className="h-5 w-5" />
        </div>
        <h2 id="delete-shortlist-title" className="mt-4 text-[17px] font-extrabold text-pk-navy">
          Hapus Daftar Shortlist?
        </h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-pk-muted">
          Daftar <span className="font-semibold text-pk-body">&ldquo;{target.name}&rdquo;</span> beserta{' '}
          {target.items_count ?? target.items?.length ?? 0} kandidat di dalamnya akan dihapus permanen.
        </p>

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

function EditNoteModal({ open, item, shortlistId, onClose, onSaved }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNote(item?.note || '');
    setError('');
    setSaving(false);
  }, [open, item]);

  if (!open || !item) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await api.put(`/v1/merchant/shortlists/${shortlistId}/items/${item.id}`, {
        note: note.trim() || null,
      });
      onSaved?.(response.data?.message || 'Catatan kandidat berhasil diperbarui.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Gagal menyimpan catatan kandidat.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-note-title"
    >
      <div className="w-full max-w-[520px] rounded-2xl border border-pk-border bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-pk-border/80 px-6 py-5">
          <div>
            <h2 id="edit-note-title" className="text-[17px] font-extrabold text-pk-navy">
              Catatan Evaluasi Kandidat
            </h2>
            <p className="mt-1 text-[12px] text-pk-muted">{item.candidate?.name || 'Kandidat'}</p>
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
          {error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="candidate-note" className="block text-[12px] font-bold text-pk-navy">
              Catatan
            </label>
            <textarea
              id="candidate-note"
              rows={4}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Tuliskan hasil evaluasi, kelebihan, atau hal yang perlu dikonfirmasi..."
              className="mt-1.5 w-full resize-y rounded-lg border border-pk-border bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan"
            />
            <p className="mt-1 text-right text-[10.5px] text-pk-hint">{note.length} / 1.000 karakter</p>
          </div>
          <div className="flex items-center justify-end gap-2.5 border-t border-pk-border/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-semibold text-pk-body transition hover:bg-pk-soft disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-pk-primary px-4 py-2 text-[12px] font-bold text-white transition hover:bg-pk-navy disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Catatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RemoveItemModal({ target, shortlistId, onClose, onRemoved }) {
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRemoving(false);
    setError('');
  }, [target]);

  if (!target) return null;

  const handleRemove = async () => {
    setRemoving(true);
    setError('');
    try {
      const response = await api.delete(`/v1/merchant/shortlists/${shortlistId}/items/${target.id}`);
      onRemoved?.(response.data?.message || 'Kandidat berhasil dihapus dari shortlist.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Gagal menghapus kandidat dari shortlist.');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remove-item-title"
    >
      <div className="w-full max-w-[440px] rounded-2xl border border-pk-border bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
          <UserRound className="h-5 w-5" />
        </div>
        <h2 id="remove-item-title" className="mt-4 text-[17px] font-extrabold text-pk-navy">
          Hapus Kandidat dari Shortlist?
        </h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-pk-muted">
          <span className="font-semibold text-pk-body">{target.candidate?.name || 'Kandidat'}</span> akan dihapus dari
          daftar ini. Catatan evaluasi pada kandidat juga ikut terhapus.
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={removing}
            className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-semibold text-pk-body transition hover:bg-pk-soft disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleRemove}
            disabled={removing}
            className="rounded-lg bg-rose-600 px-4 py-2 text-[12px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
          >
            {removing ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MerchantShortlists() {
  const [shortlists, setShortlists] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingShortlist, setEditingShortlist] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [noteTarget, setNoteTarget] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? '' : current));
    }, 4000);
  }, []);

  const loadShortlists = useCallback(async (preferredId = null) => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/v1/merchant/shortlists');
      const list = response.data?.data || [];
      setShortlists(list);
      setSelectedId((current) => {
        const target = preferredId ?? current;
        if (target && list.some((shortlist) => shortlist.id === target)) return target;
        return list[0]?.id ?? null;
      });
    } catch (requestError) {
      setShortlists([]);
      setError(requestError.response?.data?.message || 'Gagal memuat daftar shortlist.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (shortlistId) => {
    if (!shortlistId) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    setDetailError('');
    try {
      const response = await api.get(`/v1/merchant/shortlists/${shortlistId}`);
      setDetail(response.data?.data || null);
    } catch (requestError) {
      setDetail(null);
      setDetailError(requestError.response?.data?.message || 'Gagal memuat kandidat pada shortlist ini.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShortlists();
  }, [loadShortlists]);

  useEffect(() => {
    loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleShortlistSaved = (saved, message) => {
    showNotice(message);
    setFormOpen(false);
    setEditingShortlist(null);
    if (saved?.id) {
      setSelectedId(saved.id);
      loadShortlists(saved.id);
      loadDetail(saved.id);
    } else {
      loadShortlists(selectedId);
      loadDetail(selectedId);
    }
  };

  const handleShortlistDeleted = (message) => {
    showNotice(message);
    setDeleteTarget(null);
    setDetail(null);
    setSelectedId(null);
    loadShortlists();
  };

  const handleNoteSaved = (message) => {
    showNotice(message);
    setNoteTarget(null);
    loadDetail(selectedId);
    loadShortlists(selectedId);
  };

  const handleItemRemoved = (message) => {
    showNotice(message);
    setRemoveTarget(null);
    loadDetail(selectedId);
    loadShortlists(selectedId);
  };

  const filteredShortlists = shortlists.filter((shortlist) =>
    shortlist.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <MerchantShell
      active="Cari Talenta"
      activeTopNav="Talenta"
      showTips={false}
      contentClassName="px-6 py-7 lg:px-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-medium text-pk-muted">
            <Link to="/merchant/talent-search" className="inline-flex items-center gap-1 text-pk-muted transition hover:text-pk-primary">
              <ArrowLeft className="h-3 w-3" />
              <span>Cari Talenta</span>
            </Link>
            <span className="text-pk-hint">/</span>
            <span>Shortlist</span>
          </nav>
          <h1 className="mt-1.5 text-[25px] font-extrabold leading-tight tracking-tight text-pk-navy">
            Shortlist Kandidat
          </h1>
          <p className="mt-1 text-[12px] text-pk-muted">
            Kelola daftar kandidat pilihan, catatan evaluasi, dan kandidat yang sudah disimpan.
          </p>
        </div>

        <div className="flex flex-col items-end gap-2.5">
          {notice && (
            <div
              role="status"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-semibold text-emerald-700 shadow-2xs"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{notice}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Link
              to="/merchant/talent-search"
              className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-white px-4 py-2.5 text-[12px] font-bold text-pk-navy shadow-2xs transition hover:bg-pk-soft"
            >
              <Search className="h-4 w-4 text-pk-primary" />
              Cari Kandidat
            </Link>
            <button
              type="button"
              onClick={() => {
                setEditingShortlist(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B00] px-4 py-2.5 text-[12px] font-bold text-white shadow-xs transition hover:brightness-95"
            >
              <Plus className="h-4 w-4" />
              Shortlist Baru
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="h-56 animate-pulse rounded-xl border border-pk-border bg-white/70" />
          <div className="h-72 animate-pulse rounded-xl border border-pk-border bg-white/70" />
        </div>
      ) : shortlists.length === 0 ? (
        <div className="mt-6 rounded-xl border border-pk-border bg-white px-6 py-14 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-pk-soft text-pk-primary">
            <Bookmark className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[14px] font-bold text-pk-navy">Belum ada daftar shortlist</p>
          <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-pk-muted">
            Buat daftar shortlist pertama Anda, lalu tambahkan kandidat dari halaman Cari Talenta.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingShortlist(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B00] px-4 py-2 text-[11.5px] font-bold text-white transition hover:brightness-95"
            >
              <Plus className="h-3.5 w-3.5" /> Buat Shortlist
            </button>
            <Link
              to="/merchant/talent-search"
              className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-white px-4 py-2 text-[11.5px] font-semibold text-pk-navy transition hover:bg-pk-soft"
            >
              Cari Kandidat
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-[300px_1fr] lg:items-start">
          {/* Daftar shortlist */}
          <aside className="rounded-xl border border-pk-border bg-white p-3 shadow-2xs">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-pk-hint" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari daftar shortlist..."
                aria-label="Cari daftar shortlist"
                className="h-9 w-full rounded-lg border border-pk-border bg-pk-canvas/60 pl-9 pr-3 text-[11.5px] text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan focus:bg-white"
              />
            </label>

            <div className="mt-2.5 space-y-1.5">
              {filteredShortlists.length === 0 ? (
                <p className="px-2 py-6 text-center text-[11.5px] text-pk-muted">Tidak ada shortlist yang cocok.</p>
              ) : (
                filteredShortlists.map((shortlist) => {
                  const active = selectedId === shortlist.id;
                  return (
                    <button
                      key={shortlist.id}
                      type="button"
                      onClick={() => setSelectedId(shortlist.id)}
                      className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-pk-primary bg-pk-primary text-white shadow-2xs'
                          : 'border-pk-border bg-white text-pk-body hover:bg-pk-soft'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-bold">{shortlist.name}</span>
                        <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white/80' : 'text-pk-muted'}`} />
                      </div>
                      <div className={`mt-0.5 flex items-center gap-2 text-[10.5px] ${active ? 'text-white/80' : 'text-pk-muted'}`}>
                        <span>{shortlist.items_count ?? shortlist.items?.length ?? 0} kandidat</span>
                        <span>·</span>
                        <span>{formatDate(shortlist.updated_at)}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Detail shortlist */}
          <section className="rounded-xl border border-pk-border bg-white shadow-2xs">
            {detailLoading ? (
              <div className="px-6 py-14 text-center text-[12px] text-pk-muted">Memuat kandidat shortlist...</div>
            ) : detailError ? (
              <div className="px-6 py-10 text-center">
                <p className="text-[12.5px] font-semibold text-rose-700">{detailError}</p>
              </div>
            ) : detail ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-pk-border px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[16px] font-extrabold text-pk-navy">{detail.name}</h2>
                      <span className="rounded-md bg-pk-soft px-2 py-0.5 text-[10.5px] font-bold text-pk-muted">
                        {detail.items_count ?? detail.items?.length ?? 0} kandidat
                      </span>
                    </div>
                    {detail.description ? (
                      <p className="mt-1 max-w-2xl text-[11.5px] leading-relaxed text-pk-muted">{detail.description}</p>
                    ) : (
                      <p className="mt-1 text-[11px] italic text-pk-hint">Belum ada deskripsi.</p>
                    )}
                    <p className="mt-1 text-[10.5px] text-pk-hint">Diperbarui {formatDate(detail.updated_at)}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingShortlist(detail);
                        setFormOpen(true);
                      }}
                      title="Ubah daftar shortlist"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-white px-3 py-2 text-[11.5px] font-semibold text-pk-primary transition hover:bg-pk-soft"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(detail)}
                      title="Hapus daftar shortlist"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-orange-200 bg-orange-50/60 text-orange-500 transition hover:bg-orange-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="px-5 py-4">
                  {(detail.items || []).length === 0 ? (
                    <div className="rounded-lg border border-dashed border-pk-border bg-pk-canvas/40 px-5 py-10 text-center">
                      <UserRound className="mx-auto h-6 w-6 text-pk-hint" />
                      <p className="mt-2 text-[12.5px] font-bold text-pk-navy">Belum ada kandidat di shortlist ini</p>
                      <p className="mt-1 text-[11.5px] text-pk-muted">
                        Tambahkan kandidat dari halaman Cari Talenta atau profil kandidat.
                      </p>
                      <Link
                        to="/merchant/talent-search"
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-pk-primary px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-pk-navy"
                      >
                        <Search className="h-3.5 w-3.5" /> Cari Kandidat
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {detail.items.map((item) => {
                        const candidate = item.candidate;
                        const photoUrl = candidate?.photo_url ? resolveStorageUrl(candidate.photo_url) : '';
                        return (
                          <article
                            key={item.id}
                            className="rounded-xl border border-pk-border bg-white p-4 transition hover:border-pk-cyan/60"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                {photoUrl ? (
                                  <img
                                    src={photoUrl}
                                    alt={`Foto ${candidate?.name}`}
                                    className="h-10 w-10 shrink-0 rounded-full border border-pk-border object-cover"
                                  />
                                ) : (
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pk-primary to-pk-cyan text-[11px] font-bold text-white">
                                    {initialsOf(candidate?.name)}
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <Link
                                    to={`/merchant/talent-search/${item.student_user_id}`}
                                    className="truncate text-[13px] font-extrabold text-pk-navy transition hover:text-pk-primary"
                                  >
                                    {candidate?.name || 'Kandidat'}
                                  </Link>
                                  <p className="truncate text-[11px] text-pk-muted">
                                    {educationLabel(candidate)}
                                    {candidate?.university ? ` · ${candidate.university}` : ''}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-pk-muted">
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="h-3 w-3 text-pk-cyan" />
                                      {availabilityLabel(candidate)}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <FolderOpen className="h-3 w-3 text-pk-cyan" />
                                      {candidate?.portfolio_count || 0} portofolio
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <Link
                                  to={`/merchant/talent-search/${item.student_user_id}`}
                                  className="rounded-lg border border-pk-border bg-white px-3 py-1.5 text-[11px] font-semibold text-pk-navy transition hover:bg-pk-soft"
                                >
                                  Lihat Profil
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setNoteTarget(item)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-pk-border bg-white px-3 py-1.5 text-[11px] font-semibold text-pk-primary transition hover:bg-pk-soft"
                                >
                                  <Pencil className="h-3 w-3" /> Catatan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRemoveTarget(item)}
                                  title="Hapus kandidat dari shortlist"
                                  className="grid h-7 w-7 place-items-center rounded-lg border border-orange-200 bg-orange-50/60 text-orange-500 transition hover:bg-orange-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="mt-3 rounded-lg border border-pk-border/70 bg-pk-canvas/50 px-3 py-2">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-pk-muted">Catatan evaluasi</p>
                              <p className="mt-0.5 whitespace-pre-line text-[11.5px] leading-relaxed text-pk-body">
                                {item.note || <span className="italic text-pk-hint">Belum ada catatan.</span>}
                              </p>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="px-6 py-14 text-center text-[12px] text-pk-muted">
                Pilih salah satu daftar shortlist di sebelah kiri.
              </div>
            )}
          </section>
        </div>
      )}

      <ShortlistFormModal
        open={formOpen}
        initialData={editingShortlist}
        onClose={() => {
          setFormOpen(false);
          setEditingShortlist(null);
        }}
        onSaved={handleShortlistSaved}
      />

      <DeleteShortlistModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleShortlistDeleted}
      />

      <EditNoteModal
        open={Boolean(noteTarget)}
        item={noteTarget}
        shortlistId={selectedId}
        onClose={() => setNoteTarget(null)}
        onSaved={handleNoteSaved}
      />

      <RemoveItemModal
        target={removeTarget}
        shortlistId={selectedId}
        onClose={() => setRemoveTarget(null)}
        onRemoved={handleItemRemoved}
      />
    </MerchantShell>
  );
}
