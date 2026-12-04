import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Inbox,
  LockKeyhole,
  MapPin,
  NotebookPen,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { resolveStorageUrl } from '../../utils/assetUrl';
import RankPill from '../../components/student/RankPill';
import LogbookStatusPill from '../../components/logbook/LogbookStatusPill';
import LogbookFormModal from '../../components/student/logbook/LogbookFormModal';
import DeleteLogbookModal from '../../components/student/logbook/DeleteLogbookModal';
import {
  formatDateLabel,
  formatDayLabel,
  formatMonthLabel,
  logbookErrorText,
} from '../../utils/logbookFormat';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Verifikasi' },
  { value: 'revision_requested', label: 'Perlu Revisi' },
  { value: 'verified', label: 'Terverifikasi' },
];

export default function LogbookKerja() {
  const { user } = useAuth();
  const [activeJob, setActiveJob] = useState(null);
  const [logbooks, setLogbooks] = useState([]);
  const [meta, setMeta] = useState({ total: 0, available_months: [] });
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingLogbook, setEditingLogbook] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? '' : current));
    }, 3500);
  }, []);

  const fetchLogbooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (monthFilter !== 'all') params.month = monthFilter;

      const { data } = await api.get('/v1/student/logbooks', { params });
      setActiveJob(data.data?.active_job || null);
      setLogbooks(data.data?.logbooks || []);
      setMeta({
        total: data.meta?.total || 0,
        available_months: data.meta?.available_months || [],
      });
    } catch (requestError) {
      setError(logbookErrorText(requestError));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, monthFilter]);

  useEffect(() => {
    fetchLogbooks();
  }, [fetchLogbooks]);

  const openAddModal = () => {
    setEditingLogbook(null);
    setFormOpen(true);
  };

  const openEditModal = (logbook) => {
    setEditingLogbook(logbook);
    setFormOpen(true);
  };

  const handleSaved = (_saved, message) => {
    setFormOpen(false);
    setEditingLogbook(null);
    showNotice(message);
    fetchLogbooks();
  };

  const handleDeleted = (_deletedId, message) => {
    setDeleteTarget(null);
    showNotice(message);
    fetchLogbooks();
  };

  const hasFilter = statusFilter !== 'all' || monthFilter !== 'all';
  const footerText = meta.total > 0
    ? `Menampilkan 1–${meta.total} dari ${meta.total} catatan`
    : 'Menampilkan 0 dari 0 catatan';

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-pk-border bg-white px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-pk-primary">
            <NotebookPen className="h-3.5 w-3.5" />
            Aktivitas Kerja
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-pk-navy">
              Logbook Kerja
            </h1>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {user?.name && <span className="text-[12px] font-semibold text-pk-navy">{user.name}</span>}
            <RankPill rank={user?.current_rank} size="xs" showName={false} solid />
          </div>
          <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-pk-muted">
            Catat aktivitas harian dan pantau verifikasi dari merchant.
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          {notice && (
            <div
              role="status"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-semibold text-emerald-700 shadow-2xs"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{notice}</span>
            </div>
          )}
          <button
            type="button"
            onClick={openAddModal}
            disabled={!activeJob}
            title={!activeJob ? 'Tambahkan logbook setelah lamaranmu diterima merchant.' : undefined}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-pk-primary px-4 py-2.5 text-[12px] font-bold text-white shadow-xs transition hover:bg-pk-navy disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Logbook Harian</span>
          </button>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-pk-border bg-white p-5 shadow-2xs">
        {activeJob ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pk-pastel text-pk-primary">
                <NotebookPen className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-pk-muted">
                  Pekerjaan Aktif
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 className="text-[15px] font-extrabold text-pk-navy">{activeJob.job_title}</h2>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-pk-muted">
                  {activeJob.student_name && <span className="font-semibold text-pk-navy">{activeJob.student_name}</span>}
                  <span className="font-semibold text-pk-primary">{activeJob.merchant_name}</span>
                  {activeJob.merchant_location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {activeJob.merchant_location}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10.5px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {activeJob.status || 'Aktif'}
            </span>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pk-soft text-pk-muted">
              <NotebookPen className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-pk-muted">
                Pekerjaan Aktif
              </p>
              <p className="mt-1 text-[13px] font-bold text-pk-navy">Belum ada pekerjaan aktif</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-pk-muted">
                Logbook dapat ditambahkan setelah lamaranmu diterima merchant.
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="mt-5 flex flex-col gap-3 rounded-xl border border-pk-border bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11.5px] font-semibold text-pk-muted">Filter riwayat logbook</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter status logbook"
              className="h-9 w-full appearance-none rounded-lg border border-pk-border bg-white pl-3.5 pr-9 text-[12px] font-medium text-pk-body outline-none transition focus:border-pk-cyan sm:w-48"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pk-muted" />
          </div>

          <div className="relative">
            <select
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
              aria-label="Filter bulan logbook"
              className="h-9 w-full appearance-none rounded-lg border border-pk-border bg-white pl-3.5 pr-9 text-[12px] font-medium text-pk-body outline-none transition focus:border-pk-cyan sm:w-48"
            >
              <option value="all">Semua Bulan</option>
              {meta.available_months.map((month) => (
                <option key={month} value={month}>
                  {formatMonthLabel(month)}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pk-muted" />
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={fetchLogbooks}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba lagi
          </button>
        </div>
      )}

      <section className="mt-5 overflow-hidden rounded-xl border border-pk-border bg-white shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-pk-border px-5 py-4">
          <h2 className="text-[14px] font-bold text-pk-navy">Riwayat Logbook</h2>
          <span className="rounded-md bg-pk-soft px-2 py-0.5 text-[11px] font-semibold text-pk-muted">
            {meta.total} catatan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-pk-border/80 bg-pk-canvas/40 text-[11px] font-semibold text-pk-muted">
                <th className="px-5 py-3 font-semibold">Tanggal</th>
                <th className="px-4 py-3 font-semibold">Shift</th>
                <th className="px-4 py-3 font-semibold">Aktivitas</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pk-border/70">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-[12px] text-pk-muted">
                    Memuat riwayat logbook...
                  </td>
                </tr>
              ) : logbooks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-pk-soft text-pk-muted">
                      <Inbox className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-[13px] font-bold text-pk-navy">
                      {hasFilter ? 'Tidak ada logbook yang sesuai filter' : 'Belum ada logbook'}
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-[11.5px] leading-relaxed text-pk-muted">
                      {hasFilter
                        ? 'Coba ubah status atau bulan untuk melihat catatan lainnya.'
                        : activeJob
                          ? 'Klik tombol Tambah Logbook Harian untuk mencatat aktivitas kerja pertamamu.'
                          : 'Logbook dapat ditambahkan setelah lamaranmu diterima merchant.'}
                    </p>
                  </td>
                </tr>
              ) : (
                logbooks.map((logbook) => {
                  const evidenceUrl = logbook.evidence_name
                    ? resolveStorageUrl(logbook.evidence_url || logbook.evidence_path)
                    : '';

                  return (
                    <tr key={logbook.id} className="align-top transition hover:bg-pk-canvas/40">
                      <td className="px-5 py-4">
                        <p className="text-[12.5px] font-bold text-pk-navy">
                          {formatDateLabel(logbook.work_date)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-pk-muted">{formatDayLabel(logbook.work_date)}</p>
                        <p className="mt-1.5 text-[11px] font-semibold text-pk-primary">{logbook.job_title}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-pk-navy">
                          <Clock3 className="h-3.5 w-3.5 text-pk-muted" />
                          {logbook.time_range_label}
                        </p>
                        <p className="mt-1 text-[11px] text-pk-muted">{logbook.duration_label}</p>
                      </td>
                      <td className="max-w-[340px] px-4 py-4">
                        <p className="line-clamp-2 text-[11.5px] leading-relaxed text-pk-body">
                          {logbook.activity_description}
                        </p>
                        {evidenceUrl && (
                          <a
                            href={evidenceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex max-w-full items-center gap-1.5 text-[11px] font-semibold text-pk-primary transition hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{logbook.evidence_name}</span>
                          </a>
                        )}
                        {logbook.merchant_note && logbook.status !== 'pending' && (
                          <div className="mt-2 rounded-lg border border-pk-border bg-pk-canvas/70 px-2.5 py-2">
                            <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-pk-muted">
                              {logbook.status === 'revision_requested' ? 'Catatan merchant' : 'Catatan verifikasi'}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-pk-body">
                              {logbook.merchant_note}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <LogbookStatusPill status={logbook.status} label={logbook.status_label} />
                        {logbook.status === 'verified' && (
                          <p className="mt-1.5 text-[10.5px] text-pk-muted">
                            Oleh {logbook.verified_by_name || logbook.merchant_name}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {logbook.can_edit ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(logbook)}
                              title="Ubah logbook"
                              aria-label={`Ubah logbook ${formatDateLabel(logbook.work_date)}`}
                              className="grid h-8 w-8 place-items-center rounded-lg border border-pk-border bg-white text-pk-primary transition hover:bg-pk-soft"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(logbook)}
                              title="Hapus logbook"
                              aria-label={`Hapus logbook ${formatDateLabel(logbook.work_date)}`}
                              className="grid h-8 w-8 place-items-center rounded-lg border border-orange-200 bg-orange-50/60 text-orange-500 transition hover:bg-orange-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span
                            title="Logbook terverifikasi terkunci"
                            className="inline-grid h-8 w-8 place-items-center rounded-lg border border-pk-border bg-pk-soft text-pk-hint"
                          >
                            <LockKeyhole className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-pk-border px-5 py-3.5">
          <p className="text-[11.5px] text-pk-muted">{footerText}</p>
        </div>
      </section>

      <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#DCEBFA] bg-[#EEF5FC] px-5 py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-pk-primary">
          <LockKeyhole className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[12.5px] font-bold text-pk-navy">Logbook terverifikasi terkunci</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-pk-muted">
            Logbook yang sudah diverifikasi merchant tidak dapat diubah atau dihapus. Pastikan catatan dan bukti aktivitas sudah benar sebelum dikirim.
          </p>
        </div>
      </div>

      <LogbookFormModal
        open={formOpen}
        initialData={editingLogbook}
        activeJob={activeJob}
        onClose={() => {
          setFormOpen(false);
          setEditingLogbook(null);
        }}
        onSaved={handleSaved}
      />

      <DeleteLogbookModal
        logbook={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
