import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Lock,
  MapPin,
  MessageSquare,
  Star,
  Store,
} from 'lucide-react';
import api from '../../api/axios';
import StudentShell from '../../components/student/StudentShell';
import RatingStars from '../../components/merchant/performance/RatingStars';
import { formatDate } from '../../components/merchant/talent/candidateUtils';
import resolveStorageUrl from '../../utils/assetUrl';

function ratingLabel(value) {
  const score = Number(value) || 0;
  return { 1: 'Sangat Kurang', 2: 'Kurang', 3: 'Cukup', 4: 'Baik', 5: 'Sangat Baik' }[score] || 'Belum dinilai';
}

export default function RiwayatKinerja() {
  const [evaluations, setEvaluations] = useState([]);
  const [meta, setMeta] = useState({ total: 0, average_rating: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/v1/student/performance-history');
      setEvaluations(response.data?.data || []);
      setMeta(response.data?.meta || { total: 0, average_rating: null });
    } catch (requestError) {
      setEvaluations([]);
      setError(requestError.response?.data?.message || 'Gagal memuat riwayat kinerja.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <StudentShell active="Riwayat kinerja">
      <div className="mx-auto w-full max-w-[1100px] px-4 py-7 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight text-pk-navy">Riwayat Kinerja</h1>
          <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-pk-muted">
            Rating dan catatan kinerja yang telah dipublikasikan oleh merchant setelah masa kerja selesai. Data ini
            bersifat permanen dan hanya dapat dibaca.
          </p>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-pk-border bg-white px-5 py-4 shadow-2xs sm:col-span-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-pk-muted">Rata-rata rating kinerja</p>
              <Award className="h-5 w-5 text-pk-gold" />
            </div>
            <div className="mt-1.5 flex flex-wrap items-end gap-3">
              <p className="text-[30px] font-extrabold leading-none text-pk-navy">
                {meta.average_rating == null ? '—' : meta.average_rating}
                <span className="ml-1 text-[13px] font-semibold text-pk-muted">/ 5</span>
              </p>
              <RatingStars value={meta.average_rating || 0} size="h-5 w-5" />
              <span className="pb-0.5 text-[11px] font-semibold text-pk-body">
                {meta.average_rating == null ? 'Belum ada penilaian' : ratingLabel(Math.round(meta.average_rating))}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-pk-border bg-white px-5 py-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-pk-muted">Total penilaian</p>
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            </div>
            <p className="mt-1.5 text-[30px] font-extrabold leading-none text-pk-navy">{meta.total || 0}</p>
            <p className="mt-1 text-[10.5px] text-pk-muted">Dari pekerjaan yang telah selesai</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-4 space-y-3">
            {[1, 2].map((item) => (
              <div key={item} className="h-40 animate-pulse rounded-xl border border-pk-border bg-white/70" />
            ))}
          </div>
        ) : evaluations.length === 0 ? (
          <div className="mt-4 rounded-xl border border-pk-border bg-white px-6 py-14 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-pk-soft text-pk-muted">
              <Star className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[14px] font-bold text-pk-navy">Belum ada riwayat kinerja</p>
            <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-pk-muted">
              Rating dan catatan akan muncul di sini setelah merchant mempublikasikan penilaian atas pekerjaan yang telah
              selesai.
            </p>
            <Link
              to="/lowongan"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-pk-primary px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-pk-navy"
            >
              <BriefcaseBusiness className="h-3.5 w-3.5" /> Cari Lowongan
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {evaluations.map((evaluation) => {
              const merchant = evaluation.merchant;
              const logoUrl = merchant?.logo_path ? resolveStorageUrl(merchant.logo_path) : '';

              return (
                <article key={evaluation.id} className="rounded-xl border border-pk-border bg-white p-5 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt={`Logo ${merchant?.merchant_name}`}
                          className="h-11 w-11 shrink-0 rounded-xl border border-pk-border object-cover"
                        />
                      ) : (
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pk-soft text-pk-primary">
                          <Store className="h-5 w-5" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-extrabold text-pk-navy">
                          {merchant?.merchant_name || 'Merchant ParuhKita'}
                        </p>
                        <p className="truncate text-[11px] text-pk-muted">
                          {[merchant?.category, merchant?.address].filter(Boolean).join(' · ') || 'Mitra ParuhKita'}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-pk-muted">
                          <span className="inline-flex items-center gap-1">
                            <BriefcaseBusiness className="h-3 w-3 text-pk-primary" />
                            {evaluation.job?.title || 'Pekerjaan'}
                          </span>
                          {evaluation.job?.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-pk-cyan" />
                              {evaluation.job.location}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3 w-3 text-pk-cyan" />
                            Dipublikasikan {formatDate(evaluation.published_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-pk-muted">
                        <Lock className="h-3 w-3" /> Hanya baca
                      </span>
                      <div className="flex items-center gap-2">
                        <RatingStars value={evaluation.rating} size="h-4 w-4" />
                        <span className="text-[12px] font-extrabold text-pk-navy">{evaluation.rating}/5</span>
                      </div>
                      <span className="text-[10px] font-semibold text-pk-body">{ratingLabel(evaluation.rating)}</span>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-pk-border/70 bg-pk-canvas/50 px-3.5 py-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-pk-muted">
                      <MessageSquare className="h-3 w-3" /> Catatan kinerja dari merchant
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-pk-body">{evaluation.note}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </StudentShell>
  );
}
