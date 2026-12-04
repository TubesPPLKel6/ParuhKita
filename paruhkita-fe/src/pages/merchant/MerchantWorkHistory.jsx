import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  MapPin,
  Pencil,
  Search,
  Star,
  Trash2,
  UserRound,
} from 'lucide-react';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';
import EvaluationModal from '../../components/merchant/performance/EvaluationModal';
import RatingStars from '../../components/merchant/performance/RatingStars';
import { formatDate, initialsOf } from '../../components/merchant/talent/candidateUtils';
import resolveStorageUrl from '../../utils/assetUrl';

const TABS = [
  { key: 'completed', label: 'Riwayat Selesai' },
  { key: 'active', label: 'Sedang Bekerja' },
];

const EVALUATION_FILTERS = [
  { value: 'all', label: 'Semua status penilaian' },
  { value: 'none', label: 'Belum dinilai' },
  { value: 'draft', label: 'Draf' },
  { value: 'published', label: 'Terpublikasi' },
];

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StudentIdentity({ worker, size = 'h-11 w-11' }) {
  const photoUrl = worker.student?.photo_url ? resolveStorageUrl(worker.student.photo_url) : '';
  const education = [worker.student?.degree_level, worker.student?.major].filter(Boolean).join(' ');

  return (
    <div className="flex min-w-0 items-start gap-3">
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={`Foto ${worker.student?.name}`}
          className={`${size} shrink-0 rounded-full border border-pk-border object-cover`}
        />
      ) : (
        <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pk-primary to-pk-cyan text-[11px] font-bold text-white`}>
          {initialsOf(worker.student?.name)}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-[13px] font-extrabold text-pk-navy">{worker.student?.name}</p>
        <p className="truncate text-[11px] text-pk-muted">
          {education || 'Program studi belum diisi'}
          {worker.student?.university ? ` · ${worker.student.university}` : ''}
        </p>
      </div>
    </div>
  );
}

function CompleteModal({ target, onClose, onCompleted }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSubmitting(false);
    setError('');
  }, [target]);

  if (!target) return null;

  const handleComplete = async () => {
    setSubmitting(true);
    setError('');
    try {
      const response = await api.post(`/v1/merchant/work-history/${target.id}/complete`);
      onCompleted?.(response.data?.message || 'Pekerjaan berhasil ditandai selesai.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Gagal menandai pekerjaan selesai.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/40 p-4 backdrop-blur-[1px]" role="dialog" aria-modal="true">
      <div className="w-full max-w-[460px] rounded-2xl border border-pk-border bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <ClipboardCheck className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-[17px] font-extrabold text-pk-navy">Tandai Pekerjaan Selesai?</h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-pk-muted">
          Masa kerja <span className="font-semibold text-pk-body">{target.student?.name}</span> pada posisi{' '}
          <span className="font-semibold text-pk-body">{target.job?.title}</span> akan dinyatakan selesai. Setelah itu,
          formulir penilaian kinerja dapat diisi.
        </p>
        {error && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={submitting} className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-semibold text-pk-body transition hover:bg-pk-soft disabled:opacity-50">
            Batal
          </button>
          <button type="button" onClick={handleComplete} disabled={submitting} className="rounded-lg bg-pk-primary px-4 py-2 text-[12px] font-bold text-white transition hover:bg-pk-navy disabled:opacity-50">
            {submitting ? 'Memproses...' : 'Ya, Tandai Selesai'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteEvaluationModal({ target, onClose, onDeleted }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSubmitting(false);
    setError('');
  }, [target]);

  if (!target) return null;

  const handleDelete = async () => {
    setSubmitting(true);
    setError('');
    try {
      const response = await api.delete(`/v1/merchant/performance-evaluations/${target.evaluation.id}`);
      onDeleted?.(response.data?.message || 'Draf penilaian berhasil dihapus.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Gagal menghapus draf penilaian.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#03045E]/40 p-4 backdrop-blur-[1px]" role="dialog" aria-modal="true">
      <div className="w-full max-w-[440px] rounded-2xl border border-pk-border bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
          <Trash2 className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-[17px] font-extrabold text-pk-navy">Hapus Draf Penilaian?</h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-pk-muted">
          Draf penilaian untuk <span className="font-semibold text-pk-body">{target.worker.student?.name}</span> akan
          dihapus permanen. Penilaian yang sudah dipublikasikan tidak dapat dihapus.
        </p>
        {error && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={submitting} className="rounded-lg border border-pk-border bg-white px-4 py-2 text-[12px] font-semibold text-pk-body transition hover:bg-pk-soft disabled:opacity-50">
            Batal
          </button>
          <button type="button" onClick={handleDelete} disabled={submitting} className="rounded-lg bg-rose-600 px-4 py-2 text-[12px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-50">
            {submitting ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EvaluationSummary({ worker, onEdit, onDelete, onRead }) {
  const evaluation = worker.evaluation;

  if (!evaluation) {
    return (
      <div className="flex h-full flex-col justify-between rounded-lg border border-dashed border-pk-border bg-pk-canvas/40 px-3.5 py-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
            <Clock className="h-3 w-3" /> Belum dinilai
          </span>
          <p className="mt-2 text-[11px] leading-relaxed text-pk-muted">
            Berikan rating dan catatan kinerja setelah masa kerja dinyatakan selesai.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEdit(worker)}
          className="mt-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF6B00] px-3 py-2 text-[11px] font-bold text-white transition hover:brightness-95"
        >
          <Star className="h-3.5 w-3.5" /> Beri Penilaian
        </button>
      </div>
    );
  }

  const published = evaluation.status === 'published';
  const locked = evaluation.is_locked;

  return (
    <div className="flex h-full flex-col justify-between rounded-lg border border-pk-border bg-pk-canvas/40 px-3.5 py-3">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
              published
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            {published ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
            {published ? (locked ? 'Terpublikasi · Terkunci' : 'Terpublikasi') : 'Draf'}
          </span>
          <RatingStars value={evaluation.rating} size="h-3.5 w-3.5" />
        </div>
        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-pk-body">{evaluation.note}</p>
        <p className="mt-1 text-[10px] text-pk-hint">
          {published ? `Dipublikasikan ${formatDate(evaluation.published_at)}` : `Diperbarui ${formatDate(evaluation.updated_at)}`}
        </p>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        {published ? (
          <button
            type="button"
            onClick={() => (locked ? onRead(worker) : onEdit(worker))}
            className="inline-flex items-center gap-1 rounded-lg border border-pk-border bg-white px-3 py-1.5 text-[11px] font-semibold text-pk-primary transition hover:bg-pk-soft"
          >
            {locked ? <Lock className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
            {locked ? 'Lihat Penilaian' : 'Ubah Penilaian'}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onEdit(worker)}
              className="inline-flex items-center gap-1 rounded-lg border border-pk-border bg-white px-3 py-1.5 text-[11px] font-semibold text-pk-primary transition hover:bg-pk-soft"
            >
              <Pencil className="h-3 w-3" /> Lanjutkan Draf
            </button>
            <button
              type="button"
              onClick={() => onDelete({ worker, evaluation })}
              title="Hapus draf penilaian"
              className="grid h-7 w-7 place-items-center rounded-lg border border-orange-200 bg-orange-50/60 text-orange-500 transition hover:bg-orange-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function MerchantWorkHistory() {
  const [workers, setWorkers] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState('completed');
  const [search, setSearch] = useState('');
  const [evaluationFilter, setEvaluationFilter] = useState('all');
  const [evaluationTarget, setEvaluationTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? '' : current));
    }, 4000);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/v1/merchant/work-history');
      setWorkers(response.data?.data?.workers || []);
      setSummary(response.data?.data?.summary || {});
    } catch (requestError) {
      setWorkers([]);
      setError(requestError.response?.data?.message || 'Gagal memuat riwayat pekerja.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visibleWorkers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return workers.filter((worker) => {
      const matchesTab = tab === 'completed' ? worker.work_status === 'completed' : worker.work_status === 'active';
      if (!matchesTab) return false;

      if (query && !`${worker.student?.name || ''} ${worker.job?.title || ''}`.toLowerCase().includes(query)) {
        return false;
      }

      if (tab === 'completed' && evaluationFilter !== 'all') {
        const status = worker.evaluation?.status || 'none';
        if (status !== evaluationFilter) return false;
      }

      return true;
    });
  }, [workers, tab, search, evaluationFilter]);

  const counts = {
    completed: summary.completed || 0,
    active: summary.active || 0,
  };

  const handleSaved = (message) => {
    showNotice(message);
    setEvaluationTarget(null);
    load();
  };

  const handleDeleted = (message) => {
    showNotice(message);
    setDeleteTarget(null);
    load();
  };

  const handleCompleted = (message) => {
    showNotice(message);
    setCompleteTarget(null);
    setTab('completed');
    load();
  };

  return (
    <MerchantShell active="Riwayat Pekerja" activeTopNav="" showTips={false} contentClassName="px-6 py-7 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-pk-navy">Riwayat Pekerja</h1>
          <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-pk-muted">
            Kelola mahasiswa yang telah menyelesaikan masa kerja, berikan rating, dan dokumentasikan catatan kinerjanya.
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-semibold text-emerald-700 shadow-2xs"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-pk-border bg-white px-4 py-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-semibold text-pk-muted">Pekerja selesai</p>
            <ClipboardCheck className="h-4 w-4 text-pk-primary" />
          </div>
          <p className="mt-1 text-[20px] font-extrabold text-pk-navy">{summary.completed || 0}</p>
        </div>
        <div className="rounded-xl border border-pk-border bg-white px-4 py-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-semibold text-pk-muted">Sudah dinilai</p>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-1 text-[20px] font-extrabold text-pk-navy">{summary.evaluated || 0}</p>
        </div>
        <div className="rounded-xl border border-pk-border bg-white px-4 py-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-semibold text-pk-muted">Draf penilaian</p>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-1 text-[20px] font-extrabold text-pk-navy">{summary.draft || 0}</p>
        </div>
        <div className="rounded-xl border border-pk-border bg-white px-4 py-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-semibold text-pk-muted">Rata-rata rating</p>
            <Star className="h-4 w-4 fill-pk-gold text-pk-gold" />
          </div>
          <p className="mt-1 text-[20px] font-extrabold text-pk-navy">
            {summary.average_rating == null ? '—' : summary.average_rating}
            <span className="ml-1 text-[11px] font-semibold text-pk-muted">/ 5</span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
                  active ? 'bg-pk-cyan text-white shadow-xs' : 'border border-pk-border bg-white text-pk-muted hover:bg-pk-soft'
                }`}
              >
                {item.label} ({counts[item.key] || 0})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-pk-hint" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari mahasiswa atau posisi..."
              className="h-9 w-[230px] rounded-lg border border-pk-border bg-white pl-9 pr-3 text-[11.5px] text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan"
            />
          </label>
          {tab === 'completed' && (
            <select
              value={evaluationFilter}
              onChange={(event) => setEvaluationFilter(event.target.value)}
              aria-label="Filter status penilaian"
              className="h-9 rounded-lg border border-pk-border bg-white px-3 text-[11.5px] text-pk-body outline-none transition focus:border-pk-cyan"
            >
              {EVALUATION_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>{filter.label}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-4 space-y-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-xl border border-pk-border bg-white/70" />
          ))}
        </div>
      ) : visibleWorkers.length === 0 ? (
        <div className="mt-4 rounded-xl border border-pk-border bg-white px-6 py-14 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-pk-soft text-pk-muted">
            <UserRound className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[14px] font-bold text-pk-navy">
            {tab === 'completed' ? 'Belum ada pekerja yang selesai' : 'Belum ada pekerja aktif'}
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-pk-muted">
            {tab === 'completed'
              ? 'Tandai masa kerja mahasiswa sebagai selesai dari tab Sedang Bekerja untuk mulai memberikan penilaian.'
              : 'Mahasiswa akan muncul di sini setelah lamarannya diterima pada salah satu lowongan Anda.'}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {visibleWorkers.map((worker) => (
            <article key={worker.id} className="rounded-xl border border-pk-border bg-white p-4 shadow-2xs">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <StudentIdentity worker={worker} />
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        worker.work_status === 'completed'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-cyan-200 bg-cyan-50 text-cyan-700'
                      }`}
                    >
                      {worker.work_status === 'completed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {worker.work_status === 'completed' ? 'Masa kerja selesai' : 'Sedang bekerja'}
                    </span>
                  </div>

                  <div className="grid gap-1.5 text-[11px] text-pk-muted sm:grid-cols-2">
                    <span className="inline-flex items-center gap-1.5">
                      <BriefcaseBusiness className="h-3.5 w-3.5 text-pk-primary" />
                      {worker.job?.title || 'Posisi tidak diketahui'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-pk-cyan" />
                      {worker.job?.location || 'Lokasi tidak diisi'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-pk-cyan" />
                      {worker.work_status === 'completed'
                        ? `Selesai ${formatDateTime(worker.completed_at)}`
                        : `Mulai ${formatDate(worker.applied_at)}`}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-pk-cyan" />
                      {worker.job?.schedule || 'Jadwal tidak diisi'}
                    </span>
                  </div>

                  {worker.work_status === 'active' && (
                    <button
                      type="button"
                      onClick={() => setCompleteTarget(worker)}
                      className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-pk-primary px-3.5 py-2 text-[11px] font-bold text-white transition hover:bg-pk-navy"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" /> Tandai Pekerjaan Selesai
                    </button>
                  )}
                </div>

                <div className="lg:w-[340px]">
                  {worker.work_status === 'completed' ? (
                    <EvaluationSummary
                      worker={worker}
                      onEdit={(target) => setEvaluationTarget(target)}
                      onRead={(target) => setEvaluationTarget({ ...target, readOnlyRequested: true })}
                      onDelete={(target) => setDeleteTarget(target)}
                    />
                  ) : (
                    <div className="flex h-full flex-col justify-center rounded-lg border border-dashed border-pk-border bg-pk-canvas/40 px-3.5 py-3">
                      <p className="text-[11px] font-semibold text-pk-body">Penilaian belum tersedia</p>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-pk-muted">
                        Tandai pekerjaan selesai terlebih dahulu untuk membuka formulir evaluasi kinerja.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <EvaluationModal
        open={Boolean(evaluationTarget)}
        worker={evaluationTarget}
        onClose={() => setEvaluationTarget(null)}
        onSaved={handleSaved}
      />

      <DeleteEvaluationModal target={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={handleDeleted} />
      <CompleteModal target={completeTarget} onClose={() => setCompleteTarget(null)} onCompleted={handleCompleted} />
    </MerchantShell>
  );
}
