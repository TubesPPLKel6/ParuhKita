import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';
import CandidateCard from '../../components/merchant/talent/CandidateCard';
import AddToShortlistModal from '../../components/merchant/talent/AddToShortlistModal';
import { AVAILABILITY_DAYS } from '../../components/merchant/talent/candidateUtils';

const PER_PAGE = 9;

const INITIAL_FILTERS = {
  search: '',
  skill: '',
  day: '',
  minHours: '',
  hasPortfolio: false,
  hasExperience: false,
  sort: 'recent',
};

export default function MerchantTalentSearch() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [candidates, setCandidates] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: PER_PAGE, total: 0, from: 0, to: 0 });
  const [days, setDays] = useState(AVAILABILITY_DAYS);
  const [skillSuggestions, setSkillSuggestions] = useState([]);
  const [shortlists, setShortlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [shortlistTarget, setShortlistTarget] = useState(null);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? '' : current));
    }, 4000);
  }, []);

  const loadShortlists = useCallback(async () => {
    try {
      const response = await api.get('/v1/merchant/shortlists');
      setShortlists(response.data?.data || []);
    } catch {
      // Shortlist tetap dapat dibuat dari modal; kegagalan muat tidak memblokir pencarian.
      setShortlists([]);
    }
  }, []);

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, per_page: PER_PAGE, sort: filters.sort };
      if (filters.search.trim()) params.q = filters.search.trim();
      if (filters.skill.trim()) params.skills = filters.skill.trim();
      if (filters.day) params.day = filters.day;
      if (filters.minHours) params.min_hours = filters.minHours;
      if (filters.hasPortfolio) params.has_portfolio = 1;
      if (filters.hasExperience) params.has_experience = 1;

      const response = await api.get('/v1/merchant/talent-search', { params });
      setCandidates(response.data?.data || []);
      setMeta(response.data?.meta || { current_page: 1, last_page: 1, per_page: PER_PAGE, total: 0, from: 0, to: 0 });
      if (response.data?.filters?.available_days?.length) setDays(response.data.filters.available_days);
      setSkillSuggestions(response.data?.filters?.skill_suggestions || []);
    } catch (requestError) {
      setCandidates([]);
      setError(requestError.response?.data?.message || 'Gagal memuat daftar talenta. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadShortlists();
  }, [loadShortlists]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadCandidates();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadCandidates]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search.trim()) count += 1;
    if (filters.skill.trim()) count += 1;
    if (filters.day) count += 1;
    if (filters.minHours) count += 1;
    if (filters.hasPortfolio) count += 1;
    if (filters.hasExperience) count += 1;
    return count;
  }, [filters]);

  const handleAddedToShortlist = (message) => {
    showNotice(message);
    loadCandidates();
    loadShortlists();
  };

  const handleShortlistsChanged = (createdShortlist) => {
    if (createdShortlist) {
      setShortlists((current) => [createdShortlist, ...current.filter((item) => item.id !== createdShortlist.id)]);
    }
  };

  const pageNumbers = Array.from({ length: Math.max(1, meta.last_page) }, (_, index) => index + 1).filter(
    (pageNumber) => {
      if (meta.last_page <= 5) return true;
      return Math.abs(pageNumber - meta.current_page) <= 1 || pageNumber === 1 || pageNumber === meta.last_page;
    },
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
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-pk-navy">Cari Talenta</h1>
          <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-pk-muted">
            Temukan mahasiswa paruh waktu berdasarkan keterampilan, pengalaman, portofolio, dan ketersediaan waktu.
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
          <Link
            to="/merchant/shortlists"
            className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-white px-4 py-2.5 text-[12px] font-bold text-pk-navy shadow-2xs transition hover:bg-pk-soft"
          >
            <Bookmark className="h-4 w-4 text-pk-primary" />
            <span>Shortlist Saya</span>
            <span className="rounded-full bg-pk-soft px-1.5 py-0.5 text-[10px] font-bold text-pk-muted">
              {shortlists.length}
            </span>
          </Link>
        </div>
      </div>

      {/* Panel filter */}
      <section className="mt-6 rounded-xl border border-pk-border bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-pk-soft text-pk-primary">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-bold text-pk-navy">Filter Pencarian</p>
              <p className="text-[10.5px] text-pk-muted">
                {activeFilterCount > 0 ? `${activeFilterCount} filter aktif` : 'Semua kandidat ditampilkan'}
              </p>
            </div>
          </div>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-pk-primary transition hover:underline"
            >
              <X className="h-3 w-3" /> Reset filter
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-12">
          <label className="relative lg:col-span-4">
            <span className="mb-1 block text-[11px] font-bold text-pk-body">Kata kunci</span>
            <Search className="pointer-events-none absolute left-3.5 top-[34px] h-4 w-4 text-pk-hint" />
            <input
              type="text"
              value={filters.search}
              onChange={(event) => updateFilter('search', event.target.value)}
              placeholder="Nama, kampus, jurusan, atau pengalaman..."
              className="h-10 w-full rounded-lg border border-pk-border bg-pk-canvas/60 pl-10 pr-3.5 text-[12px] text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan focus:bg-white"
            />
          </label>

          <label className="relative lg:col-span-3">
            <span className="mb-1 block text-[11px] font-bold text-pk-body">Keterampilan</span>
            <input
              type="text"
              list="talent-skill-options"
              value={filters.skill}
              onChange={(event) => updateFilter('skill', event.target.value)}
              placeholder="Contoh: Desain Grafis"
              className="h-10 w-full rounded-lg border border-pk-border bg-pk-canvas/60 px-3.5 text-[12px] text-pk-body placeholder:text-pk-placeholder outline-none transition focus:border-pk-cyan focus:bg-white"
            />
            <datalist id="talent-skill-options">
              {skillSuggestions.map((skill) => (
                <option key={skill} value={skill} />
              ))}
            </datalist>
          </label>

          <label className="relative lg:col-span-2">
            <span className="mb-1 block text-[11px] font-bold text-pk-body">Hari tersedia</span>
            <select
              value={filters.day}
              onChange={(event) => updateFilter('day', event.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-pk-border bg-white pl-3.5 pr-9 text-[12px] text-pk-body outline-none transition focus:border-pk-cyan"
            >
              <option value="">Semua hari</option>
              {days.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-[34px] h-4 w-4 text-pk-muted" />
          </label>

          <label className="relative lg:col-span-2">
            <span className="mb-1 block text-[11px] font-bold text-pk-body">Min. jam / hari</span>
            <select
              value={filters.minHours}
              onChange={(event) => updateFilter('minHours', event.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-pk-border bg-white pl-3.5 pr-9 text-[12px] text-pk-body outline-none transition focus:border-pk-cyan"
            >
              <option value="">Tidak dibatasi</option>
              {[1, 2, 3, 4, 5, 6, 8].map((hour) => (
                <option key={hour} value={hour}>
                  ≥ {hour} jam
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-[34px] h-4 w-4 text-pk-muted" />
          </label>

          <div className="lg:col-span-1">
            <span className="mb-1 block text-[11px] font-bold text-pk-body">Urutkan</span>
            <select
              value={filters.sort}
              onChange={(event) => updateFilter('sort', event.target.value)}
              aria-label="Urutkan kandidat"
              className="h-10 w-full rounded-lg border border-pk-border bg-white px-2 text-[12px] text-pk-body outline-none transition focus:border-pk-cyan"
            >
              <option value="recent">Terbaru</option>
              <option value="name">Nama A-Z</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-semibold transition ${
              filters.hasExperience
                ? 'border-pk-cyan bg-pk-pastel/60 text-pk-navy'
                : 'border-pk-border bg-white text-pk-muted hover:bg-pk-soft'
            }`}
          >
            <input
              type="checkbox"
              checked={filters.hasExperience}
              onChange={(event) => updateFilter('hasExperience', event.target.checked)}
              className="h-3.5 w-3.5 accent-pk-primary"
            />
            Punya pengalaman kerja
          </label>
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-semibold transition ${
              filters.hasPortfolio
                ? 'border-pk-cyan bg-pk-pastel/60 text-pk-navy'
                : 'border-pk-border bg-white text-pk-muted hover:bg-pk-soft'
            }`}
          >
            <input
              type="checkbox"
              checked={filters.hasPortfolio}
              onChange={(event) => updateFilter('hasPortfolio', event.target.checked)}
              className="h-3.5 w-3.5 accent-pk-primary"
            />
            Punya portofolio
          </label>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-pk-muted">
            <Sparkles className="h-3.5 w-3.5 text-pk-gold" />
            {meta.total} kandidat ditemukan
          </span>
        </div>
      </section>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-[280px] animate-pulse rounded-xl border border-pk-border bg-white/70" />
          ))}
        </div>
      ) : candidates.length === 0 ? (
        <div className="mt-5 rounded-xl border border-pk-border bg-white px-6 py-14 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-pk-soft text-pk-muted">
            <Search className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[14px] font-bold text-pk-navy">Tidak ada kandidat yang sesuai</p>
          <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-pk-muted">
            Coba longgarkan filter keterampilan, ketersediaan waktu, atau kata kunci pencarian Anda.
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg bg-pk-primary px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-pk-navy"
            >
              Reset filter
            </button>
          )}
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {candidates.map((candidate) => (
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              onAddToShortlist={setShortlistTarget}
            />
          ))}
        </div>
      )}

      {!loading && candidates.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-pk-border bg-white px-5 py-3.5">
          <p className="text-[11.5px] text-pk-muted">
            Menampilkan {meta.from}–{meta.to} dari {meta.total} kandidat
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={meta.current_page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              aria-label="Halaman sebelumnya"
              className="grid h-8 w-8 place-items-center rounded-lg border border-pk-border bg-white text-pk-muted transition hover:bg-pk-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setPage(pageNumber)}
                className={`grid h-8 min-w-8 place-items-center rounded-lg px-2 text-[12px] font-bold transition ${
                  pageNumber === meta.current_page
                    ? 'bg-pk-primary text-white shadow-2xs'
                    : 'border border-pk-border bg-white text-pk-body hover:bg-pk-soft'
                }`}
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
              aria-label="Halaman berikutnya"
              className="grid h-8 w-8 place-items-center rounded-lg border border-pk-border bg-white text-pk-muted transition hover:bg-pk-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <AddToShortlistModal
        open={Boolean(shortlistTarget)}
        student={shortlistTarget}
        shortlists={shortlists}
        onClose={() => setShortlistTarget(null)}
        onAdded={handleAddedToShortlist}
        onShortlistsChanged={handleShortlistsChanged}
      />
    </MerchantShell>
  );
}
