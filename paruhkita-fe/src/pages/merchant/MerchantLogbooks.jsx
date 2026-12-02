import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Inbox,
  MessageSquareWarning,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';
import LogbookStatusPill from '../../components/logbook/LogbookStatusPill';
import VerifyLogbookModal from '../../components/merchant/logbook/VerifyLogbookModal';
import RevisionLogbookModal from '../../components/merchant/logbook/RevisionLogbookModal';
import { resolveStorageUrl } from '../../utils/assetUrl';
import { formatDateLabel, formatDayLabel, logbookErrorText } from '../../utils/logbookFormat';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Verifikasi' },
  { value: 'revision_requested', label: 'Perlu Revisi' },
  { value: 'verified', label: 'Terverifikasi' },
];

function initialsOf(name) {
  if (!name) return 'MH';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export default function MerchantLogbooks() {
  const [logbooks, setLogbooks] = useState([]);
  const [students, setStudents] = useState([]);
  const [summary, setSummary] = useState({ pending: 0, revision_requested: 0, verified: 0 });
  const [studentFilter, setStudentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [revisionTarget, setRevisionTarget] = useState(null);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? '' : current));
    }, 4000);
  }, []);

  const fetchLogbooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (studentFilter !== 'all') params.student_id = studentFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const { data } = await api.get('/v1/merchant/logbooks', { params });
      setLogbooks(data.data?.logbooks || []);
      setStudents(data.data?.students || []);
      setSummary(data.data?.summary || { pending: 0, revision_requested: 0, verified: 0 });
    } catch (requestError) {
      setError(logbookErrorText(requestError));
    } finally {
      setLoading(false);
    }
  }, [studentFilter, statusFilter]);

  useEffect(() => {
    fetchLogbooks();
  }, [fetchLogbooks]);

  const handleVerified = (_logbook, message) => {
    setVerifyTarget(null);
    showNotice(message);
    fetchLogbooks();
  };

  const handleRevised = (_logbook, message) => {
    setRevisionTarget(null);
    showNotice(message);
    fetchLogbooks();
  };

  const hasFilter = studentFilter !== 'all' || statusFilter !== 'all';

  return (
    <MerchantShell active="Logbook kerja" contentClassName="px-6 py-7 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-pk-border bg-white px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-pk-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verifikasi Aktivitas
          </div>
          <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight text-pk-navy">
            Tinjau &amp; Verifikasi Logbook
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-pk-muted">
            Periksa aktivitas kerja mahasiswa, setujui logbook yang sesuai, atau minta revisi bila perlu.
          </p>
          <p className="mt-2 inline-flex items-center gap-2 rounded-lg bg-pk-pastel/50 px-3 py-1.5 text-[11.5px] font-semibold text-pk-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {summary.pending} menunggu · {summary.verified} terverifikasi
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className="inline-flex max-w-full items-center gap-2 self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-semibold text-emerald-700 shadow-2xs lg:self-end"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-amber-100 bg-amber-50/50 px-4 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700">Menunggu Verifikasi</p>
          <p className="mt-1 text-[22px] font-extrabold leading-none text-amber-800">{summary.pending}</p>
        </div>
        <div className="rounded-xl border border-orange-100 bg-orange-50/50 px-4 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-orange-700">Perlu Revisi</p>
          <p className="mt-1 text-[22px] font-extrabold leading-none text-orange-800">{summary.revision_requested}</p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-700">Terverifikasi</p>
          <p className="mt-1 text-[22px] font-extrabold leading-none text-emerald-800">{summary.verified}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-pk-border bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11.5px] font-semibold text-pk-muted">Filter logbook mahasiswa</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <select
              value={studentFilter}
              onChange={(event) => setStudentFilter(event.target.value)}
              aria-label="Filter mahasiswa"
              className="h-9 w-full appearance-none rounded-lg border border-pk-border bg-white pl-3.5 pr-9 text-[12px] font-medium text-pk-body outline-none transition focus:border-pk-cyan sm:w-52"
            >
              <option value="all">Semua Mahasiswa</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pk-muted" />
          </div>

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

      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="rounded-xl border border-pk-border bg-white px-5 py-12 text-center text-[12px] text-pk-muted">
            Memuat logbook mahasiswa...
          </div>
        ) : logbooks.length === 0 ? (
          <div className="rounded-xl border border-pk-border bg-white px-5 py-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-pk-soft text-pk-muted">
              <Inbox className="h-6 w-6" />
            </span>
            <p className="mt-3 text-[13px] font-bold text-pk-navy">
              {hasFilter ? 'Tidak ada logbook yang sesuai filter' : 'Belum ada logbook masuk'}
            </p>
            <p className="mx-auto mt-1 max-w-md text-[11.5px] leading-relaxed text-pk-muted">
              {hasFilter
                ? 'Coba ubah filter mahasiswa atau status untuk melihat logbook lainnya.'
                : 'Logbook yang dikirim mahasiswa akan tampil di sini untuk ditinjau.'}
            </p>
          </div>
        ) : (
          logbooks.map((logbook) => {
            const evidenceUrl = logbook.evidence_name
              ? resolveStorageUrl(logbook.evidence_url || logbook.evidence_path)
              : '';

            return (
              <article key={logbook.id} className="rounded-xl border border-pk-border bg-white p-5 shadow-2xs">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-pk-pastel text-[11px] font-bold text-pk-primary">
                      {initialsOf(logbook.student_name)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[14px] font-extrabold text-pk-navy">{logbook.student_name}</h2>
                        <LogbookStatusPill status={logbook.status} label={logbook.status_label} />
                      </div>
                      <p className="mt-0.5 text-[11.5px] font-semibold text-pk-primary">{logbook.job_title}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-pk-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatDateLabel(logbook.work_date)} · {formatDayLabel(logbook.work_date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="h-3.5 w-3.5" />
                          {logbook.time_range_label} · {logbook.duration_label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {logbook.status !== 'verified' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setRevisionTarget(logbook)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-3 py-2 text-[11.5px] font-bold text-orange-700 transition hover:bg-orange-50"
                        >
                          <MessageSquareWarning className="h-3.5 w-3.5" />
                          Minta Revisi
                        </button>
                        <button
                          type="button"
                          onClick={() => setVerifyTarget(logbook)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11.5px] font-bold text-white transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Setujui / Verifikasi
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Terverifikasi oleh {logbook.verified_by_name || logbook.merchant_name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-pk-border bg-pk-canvas/50 px-3.5 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.07em] text-pk-muted">Aktivitas</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-pk-body">{logbook.activity_description}</p>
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
                </div>

                {logbook.merchant_note && (
                  <div
                    className={`mt-3 rounded-lg border px-3.5 py-2.5 ${
                      logbook.status === 'revision_requested'
                        ? 'border-orange-100 bg-orange-50/70'
                        : 'border-emerald-100 bg-emerald-50/60'
                    }`}
                  >
                    <p className={`text-[10px] font-bold uppercase tracking-[0.07em] ${
                      logbook.status === 'revision_requested' ? 'text-orange-700' : 'text-emerald-700'
                    }`}>
                      {logbook.status === 'revision_requested' ? 'Catatan revisi' : 'Catatan verifikasi'}
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-pk-body">{logbook.merchant_note}</p>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#DCEBFA] bg-[#EEF5FC] px-5 py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-pk-primary">
          <Users className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[12.5px] font-bold text-pk-navy">Verifikasi membantu pencapaian mahasiswa</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-pk-muted">
            Logbook terverifikasi akan otomatis dihitung untuk badge shift dan jam kerja mahasiswa.
          </p>
        </div>
      </div>

      <VerifyLogbookModal
        logbook={verifyTarget}
        onClose={() => setVerifyTarget(null)}
        onVerified={handleVerified}
      />

      <RevisionLogbookModal
        logbook={revisionTarget}
        onClose={() => setRevisionTarget(null)}
        onRevised={handleRevised}
      />
    </MerchantShell>
  );
}
