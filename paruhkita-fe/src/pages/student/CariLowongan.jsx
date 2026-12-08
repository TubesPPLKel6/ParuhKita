import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getShared } from '../../api/axios';
import { 
  Calendar, 
  Clock, 
  Bookmark, 
  CheckCircle2, 
  ChevronDown, 
  ArrowUpRight,
  Star
} from 'lucide-react';

export default function CariLowongan() {
  const readCachedJobs = () => {
    try {
      const cached = JSON.parse(sessionStorage.getItem('pk_active_jobs_cache') || 'null');
      if (!cached || Date.now() - cached.savedAt > 30000) return null;
      return Array.isArray(cached.jobs) ? cached.jobs : null;
    } catch {
      return null;
    }
  };

  const initialCachedJobs = readCachedJobs();
  const [bookmarked, setBookmarked] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pk_bookmarked_jobs') || '[]').map(Number);
    } catch {
      return [];
    }
  });
  const [filterJadwal, setFilterJadwal] = useState(true);
  const [jobs, setJobs] = useState(initialCachedJobs || []);
  const [surveySummaries, setSurveySummaries] = useState({});
  const [surveySummaryError, setSurveySummaryError] = useState('');
  const [loading, setLoading] = useState(!initialCachedJobs);
  const [errorMessage, setErrorMessage] = useState('');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    getShared('/v1/jobs')
      .then(({ data }) => {
        if (!active) return;
        const nextJobs = data.data || [];
        setJobs(nextJobs);
        sessionStorage.setItem('pk_active_jobs_cache', JSON.stringify({
          savedAt: Date.now(),
          jobs: nextJobs,
        }));
      })
      .catch((error) => {
        if (active) setErrorMessage(error.response?.data?.message || (error.request ? 'Tidak dapat memuat lowongan. Coba lagi.' : error.message));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const merchantIds = [...new Set(jobs.map((job) => job.merchant_profile?.id).filter(Boolean))];
    if (merchantIds.length === 0) return undefined;

    let active = true;
    getShared('/v1/student/workplace-survey-reviews', { params: { merchant_ids: merchantIds } })
      .then(({ data }) => {
        if (active) {
          setSurveySummaries(Object.fromEntries((data.data || []).map((summary) => [String(summary.id), summary])));
        }
      })
      .catch((error) => {
        if (active) setSurveySummaryError(error.response?.data?.message || 'Ringkasan survei belum dapat dimuat.');
      });

    return () => { active = false; };
  }, [jobs]);

  const toggleBookmark = (id) => {
    const next = bookmarked.includes(id)
      ? bookmarked.filter((bookmarkId) => bookmarkId !== id)
      : [...bookmarked, id];
    setBookmarked(next);
    localStorage.setItem('pk_bookmarked_jobs', JSON.stringify(next));
    window.dispatchEvent(new Event('pk-bookmarks-changed'));
  };

  const query = searchParams.get('q')?.trim().toLowerCase() || '';
  const visibleJobs = useMemo(() => jobs.filter((job) => {
    if (!query) return true;
    const merchant = job.merchant_profile || {};
    return `${job.title || ''} ${job.category || ''} ${job.subcategory || ''} ${job.location || ''} ${merchant.merchant_name || ''} ${merchant.address || ''}`
      .toLowerCase()
      .includes(query);
  }), [jobs, query]);

  return (
    <div className="min-h-screen bg-[#F6F9FC] pb-16">
      
      {/* ==================================================== */}
      {/* 1. HERO HEADER                                       */}
      {/* ==================================================== */}
      <section className="bg-[#03045E] text-white py-12 px-4 sm:px-6 lg:px-8 border-b border-white/10 relative overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-8">
          
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold text-[#00B4D8] uppercase tracking-wider block mb-2">
              DARI KAMPUS, UNTUK MASA DEPANMU
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Kuliah tetap jalan.<br />Pengalaman terus bertambah.
            </h1>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Temukan kerja paruh waktu di sekitar kampus yang benar-benar cocok dengan jadwal kuliahmu.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-full text-xs font-semibold text-slate-200">
              <span className="px-2 py-0.5 bg-[#00B4D8] text-white text-[10px] font-bold rounded-full">
                KTM terverifikasi
              </span>
              <span>Nadia Aulia &middot; Universitas Gadjah Mada</span>
            </div>
          </div>

          {/* Hero Decorative Card */}
          <div className="w-full lg:w-96 rounded-2xl overflow-hidden border border-white/20 shadow-xl relative bg-gradient-to-tr from-[#023E8A] to-[#00B4D8] p-1">
            <div className="bg-[#03045E] rounded-xl p-6 text-white text-center">
              <p className="text-xs font-bold text-[#00B4D8] uppercase">Peluang Lokal</p>
              <h3 className="text-lg font-bold mt-1">Selangkah dari Kampus</h3>
              <p className="text-xs text-slate-300 mt-2">
                Ribuan UMKM dan merchant terkurasi siap menerima mahasiswa part-time di berbagai kota di Indonesia.
              </p>
              <Link 
                to="/kesiapan-karier"
                className="mt-4 inline-block px-4 py-2 bg-[#F59E0B] text-white font-bold text-xs rounded-xl shadow-xs hover:bg-[#D97706] transition"
              >
                Cek Profil Kesiapan
              </Link>
            </div>
          </div>

        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        
        {/* ==================================================== */}
        {/* 2. SYNCHRONIZED SCHEDULE BANNER                     */}
        {/* ==================================================== */}
        <div className="bg-[#CAF0F8]/50 border border-[#00B4D8]/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 bg-white text-[#00B4D8] rounded-xl shadow-xs shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#03045E]">
                Jadwalmu sudah tersinkron. Cari kerja tanpa bentrok.
              </h2>
              <p className="text-xs text-[#536B82] mt-0.5">
                Sen, Rab, Jum: bebas setelah 15.00 &middot; Sel, Kam: setelah 14.00 &middot; Akhir pekan: bebas
              </p>
            </div>
          </div>

          <Link
            to="/profil"
            className="px-4 py-2 bg-white hover:bg-[#F6F9FC] text-[#023E8A] border border-[#D8E5EE] font-bold text-xs rounded-xl transition shadow-xs inline-flex items-center gap-1.5 shrink-0"
          >
            <Calendar className="w-3.5 h-3.5 text-[#00B4D8]" />
            <span>Atur jadwal kuliah</span>
          </Link>
        </div>

        {/* ==================================================== */}
        {/* 3. MAIN CONTENT: SIDEBAR FILTER + JOB CARDS GRID    */}
        {/* ==================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* SIDEBAR FILTER (3 Cols) */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-[#D8E5EE] p-5 shadow-xs space-y-5 text-xs text-[#102C4D]">
            
            <div className="flex items-center justify-between border-b border-[#D8E5EE] pb-3">
              <span className="font-bold text-sm text-[#03045E]">Filter</span>
              <button className="text-[11px] font-semibold text-[#00B4D8] hover:underline">
                Reset
              </button>
            </div>

            {/* Jadwal kuliah toggle */}
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#102C4D]">Jadwal kuliah</span>
                <input 
                  type="checkbox" 
                  checked={filterJadwal} 
                  onChange={() => setFilterJadwal(!filterJadwal)}
                  className="rounded text-[#00B4D8] focus:ring-[#00B4D8]" 
                />
              </div>
              <p className="text-[11px] text-[#536B82] mt-1">
                Hanya yang cocok. Otomatis mengikuti jam kosong di jadwal kuliahmu.
              </p>
            </div>

            {/* Lokasi */}
            <div className="pt-3 border-t border-[#D8E5EE] space-y-2">
              <span className="font-bold block text-[#102C4D]">Lokasi</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded text-[#00B4D8]" />
                <span>Sekitar Kampus (3 km)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded text-[#00B4D8]" />
                <span>Satu Kota / Wilayah (5 km)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded text-[#00B4D8]" />
                <span>Kerja Jarak Jauh (Remote)</span>
              </label>
            </div>

            {/* Durasi Shift */}
            <div className="pt-3 border-t border-[#D8E5EE] space-y-2">
              <span className="font-bold block text-[#102C4D]">Durasi shift</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded text-[#00B4D8]" />
                <span>Maksimal 4 jam</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded text-[#00B4D8]" />
                <span>4–6 jam</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded text-[#00B4D8]" />
                <span>Lebih dari 8 jam</span>
              </label>
            </div>

            {/* Upah per Jam */}
            <div className="pt-3 border-t border-[#D8E5EE] space-y-2">
              <span className="font-bold block text-[#102C4D]">Upah per jam</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded text-[#00B4D8]" />
                <span>Rp20.000 ke atas</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded text-[#00B4D8]" />
                <span>Rp25.000 ke atas</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded text-[#00B4D8]" />
                <span>Rp30.000 ke atas</span>
              </label>
            </div>

            <p className="pt-3 border-t border-[#D8E5EE] text-[10px] text-slate-400 leading-relaxed">
              Semua usaha telah ditinjau. Tidak ada biaya untuk melamar.
            </p>

          </div>

          {/* JOBS GRID (9 Cols) */}
          <div className="lg:col-span-9 space-y-5">
            
            {/* Header list */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#03045E]">Peluang yang pas untukmu</h2>
                <p className="text-xs text-[#536B82]">{visibleJobs.length} lowongan aktif dari merchant terverifikasi{query ? ` untuk "${searchParams.get('q')}"` : ''}</p>
              </div>

              <div className="flex items-center gap-2">
                <button className="px-3 py-1.5 bg-white border border-[#D8E5EE] rounded-xl text-xs font-semibold text-[#102C4D] flex items-center gap-1.5 shadow-xs">
                  <span>Paling relevan</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#536B82]" />
                </button>
              </div>
            </div>

            {errorMessage && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{errorMessage}</p>}
            {surveySummaryError && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">{surveySummaryError} Daftar lowongan tetap tersedia.</p>}
            {loading && <div className="rounded-2xl border border-[#D8E5EE] bg-white p-8 text-center text-sm text-[#536B82]">Memuat lowongan...</div>}
            {!loading && visibleJobs.length === 0 && !errorMessage && <div className="rounded-2xl border border-[#D8E5EE] bg-white p-8 text-center text-sm text-[#536B82]">{query ? 'Tidak ada lowongan yang sesuai dengan pencarian.' : 'Belum ada lowongan aktif saat ini.'}</div>}

            {/* Active filter pills */}
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 bg-[#03045E] text-white font-bold rounded-full">
                Jadwal cocok
              </span>
              <span className="px-3 py-1 bg-[#03045E] text-white font-bold rounded-full">
                &le; 3 km
              </span>
              <span className="px-3 py-1 bg-[#03045E] text-white font-bold rounded-full">
                &le; 4 jam
              </span>
            </div>

            {/* Cards 3x2 Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleJobs.map((job) => (
                <div 
                  key={job.id} 
                  className="bg-[#CAF0F8]/40 border border-[#00B4D8]/30 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition"
                  onClick={() => navigate(`/lowongan/${job.id}`)}
                  onKeyDown={(event) => { if (event.key === 'Enter') navigate(`/lowongan/${job.id}`); }}
                  role="link"
                  tabIndex={0}
                >
                  <div>
                    {/* Top row: Company & Bookmark */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <Link
                          to={job.merchant_profile?.id ? `/perusahaan/${job.merchant_profile.id}` : '/lowongan'}
                          onClick={(event) => event.stopPropagation()}
                          onKeyDown={(event) => event.stopPropagation()}
                          className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#00B4D8]"
                          aria-label={`Lihat profil ${job.merchant_profile?.merchant_name || 'merchant'}`}
                        >
                          <div className="w-8 h-8 rounded-xl bg-white border border-[#D8E5EE] flex items-center justify-center font-bold text-xs text-[#023E8A] shadow-2xs">
                            {(job.merchant_profile?.merchant_name || 'PK').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <span className="text-xs font-bold text-[#102C4D] hover:text-[#023E8A]">{job.merchant_profile?.merchant_name || 'Merchant'}</span>
                        </Link>
                      </div>

                      <button 
                        onClick={(event) => { event.stopPropagation(); toggleBookmark(job.id); }}
                        className="text-[#536B82] hover:text-[#023E8A] transition p-1"
                        title="Simpan Lowongan"
                      >
                        <Bookmark className={`w-4 h-4 ${bookmarked.includes(job.id) ? 'fill-[#00B4D8] text-[#00B4D8]' : ''}`} />
                      </button>
                    </div>

                    {/* Job Title */}
                    <h3 className="text-sm font-extrabold text-[#03045E] mt-3">{job.title}</h3>
                    <p className="text-[11px] text-[#536B82] mt-0.5">{job.location || job.merchant_profile?.address || 'Lokasi tidak dicantumkan'}</p>
                    <p className="text-[10px] text-[#536B82] mt-1">{[job.category, job.subcategory].filter(Boolean).join(' · ')}</p>

                    {/* Wage & Positions Pill */}
                    <div className="flex items-center justify-between mt-3">
                      <span className="px-2.5 py-1 bg-[#03045E] text-white text-xs font-bold rounded-lg">
                        {job.wage}
                      </span>
                      <span className="text-[11px] text-[#536B82] font-semibold">{job.remaining_quota ?? job.quota} posisi tersedia</span>
                    </div>

                    {/* Schedule Details */}
                    <div className="mt-3.5 space-y-1 text-[11px] text-[#536B82]">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#023E8A]" />
                        <span>{job.schedule}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#023E8A]" />
                        <span>{job.application_deadline ? `Daftar sampai ${new Date(job.application_deadline).toLocaleDateString('id-ID')}` : (job.description || 'Informasi pekerjaan dari merchant')}</span>
                      </p>
                    </div>

                    {/* Match Badge */}
                    <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#023E8A]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00B4D8]" />
                      <span>{job.is_applied ? 'Kamu sudah melamar' : job.remaining_quota === 0 ? 'Kuota sudah penuh' : 'Dari merchant terverifikasi'}</span>
                    </div>

                    {(() => {
                      const review = surveySummaries[String(job.merchant_profile?.id)];
                      if (!review) return null;
                      if (review.survey_count === 0) return <p className="mt-3 rounded-md border border-[#D8E5EE] bg-white/70 px-2.5 py-2 text-[10px] text-[#536B82]">Belum ada survei tempat kerja</p>;
                      return <div className="mt-3 rounded-md border border-[#D8E5EE] bg-white/80 p-2.5">
                        <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold text-[#102C4D]">Hasil survei mahasiswa</span><span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#03458C]"><Star size={11} className="fill-[#FBB02D] text-[#FBB02D]" />{Number(review.averages?.overall).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}/5</span></div>
                        <p className="mt-1 text-[9px] text-[#536B82]">{review.survey_count} tanggapan · Upah {review.averages?.wage ?? '—'} · Jam kerja {review.averages?.hours ?? '—'} · Keamanan {review.averages?.safety ?? '—'} · Kejelasan tugas {review.averages?.tasks ?? '—'}</p>
                      </div>;
                    })()}
                  </div>

                  {/* Lamar Sekarang Button (Orange) */}
                  <button 
                    onClick={(event) => { event.stopPropagation(); navigate(`/lowongan/${job.id}`); }}
                    className="mt-4 w-full py-2.5 bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold text-xs rounded-xl shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {job.is_applied ? 'Lihat Lamaran' : job.remaining_quota === 0 ? 'Kuota Penuh' : 'Lamar Sekarang'}
                  </button>
                </div>
              ))}
            </div>

          </div>

        </div>

        {/* ==================================================== */}
        {/* 4. BOTTOM BANNER                                     */}
        {/* ==================================================== */}
        <div className="bg-white rounded-2xl border border-[#D8E5EE] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[#03045E]">Bikin lamaranmu lebih meyakinkan.</h3>
            <p className="text-xs text-[#536B82] mt-0.5">
              Lengkapi CV dan sertifikatmu. Profil terverifikasi lebih mudah dipercaya merchant.
            </p>
          </div>

          <Link
            to="/kesiapan-karier"
            className="px-5 py-2.5 bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5 transition shrink-0"
          >
            <span>Cek kesiapan karier</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

      </div>

    </div>
  );
}
