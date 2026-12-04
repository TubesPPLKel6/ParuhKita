import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  Eye,
  FileText,
  GraduationCap,
  ListChecks,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import {
  CATEGORY_STYLES,
  EDUCATION_CATEGORIES,
  FORMAT_LABELS,
  LEVEL_LABELS,
  PROGRESS_BADGES,
} from '../../components/student/education/educationConstants';
import EducationFormModal from '../../components/student/education/EducationFormModal';

const EMPTY_STATS = {
  total_materials: 0,
  completed_count: 0,
  in_progress_count: 0,
  bookmarked_count: 0,
  custom_count: 0,
  completion_percentage: 0,
  by_category: {},
};

export default function MateriEdukasi() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';

  const [materials, setMaterials] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Filters
  const [category, setCategory] = useState(initialCategory);
  const [statusFilter, setStatusFilter] = useState('all');
  const [scope, setScope] = useState('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [search, setSearch] = useState('');

  // Modals & notifications
  const [formOpen, setFormOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!toast.text) return undefined;
    const timer = setTimeout(() => setToast({ text: '', type: '' }), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/v1/education-materials', {
        params: {
          category,
          status: statusFilter,
          scope,
          bookmarked: bookmarkedOnly ? 'true' : undefined,
          search: search.trim() || undefined,
        },
      });
      if (response.data.status) {
        setMaterials(response.data.data || []);
        setStats(response.data.meta?.stats || EMPTY_STATS);
      }
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal memuat daftar materi edukasi.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [category, statusFilter, scope, bookmarkedOnly, search]);

  useEffect(() => {
    const timer = setTimeout(loadMaterials, 200);
    return () => clearTimeout(timer);
  }, [loadMaterials]);

  const handleSelectCategory = (key) => {
    setCategory(key);
    if (key === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', key);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleUpdateProgress = async (materialId, payload) => {
    setBusy(true);
    try {
      const response = await api.patch(`/v1/education-materials/${materialId}/progress`, payload);
      if (response.data.status) {
        const updated = response.data.data;
        setMaterials((prev) =>
          prev.map((item) => (item.id === materialId ? updated : item))
        );
        if (response.data.meta?.stats) {
          setStats(response.data.meta.stats);
        }
        setToast({ text: response.data.message || 'Progres belajar diperbarui.', type: 'success' });
      }
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal memperbarui progres belajar.',
        type: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingMaterial(null);
    setFormError('');
    setFormOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingMaterial(item);
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveMaterial = async (payload) => {
    setBusy(true);
    setFormError('');
    try {
      if (editingMaterial?.id) {
        const res = await api.put(`/v1/education-materials/${editingMaterial.id}`, payload);
        setToast({ text: res.data.message || 'Materi berhasil diperbarui.', type: 'success' });
      } else {
        const res = await api.post('/v1/education-materials', payload);
        setToast({ text: res.data.message || 'Materi berhasil ditambahkan.', type: 'success' });
      }
      setFormOpen(false);
      setEditingMaterial(null);
      await loadMaterials();
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstErr = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;
      setFormError(firstErr || err.response?.data?.message || 'Gagal menyimpan materi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMaterial = async (item) => {
    const confirmed = window.confirm(`Hapus materi pribadi "${item.title}" dari daftar belajarmu?`);
    if (!confirmed) return;

    setBusy(true);
    try {
      const res = await api.delete(`/v1/education-materials/${item.id}`);
      setToast({ text: res.data.message || 'Materi berhasil dihapus.', type: 'success' });
      await loadMaterials();
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal menghapus materi.',
        type: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Toast Notification */}
      {toast.text && (
        <div
          role="status"
          className="fixed top-6 right-6 z-50 max-w-md bg-white border rounded-2xl shadow-xl p-4 flex items-start gap-3"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#102C4D]">
              {toast.type === 'error' ? 'Perhatian' : 'Berhasil'}
            </p>
            <p className="text-xs text-[#536B82] mt-0.5">{toast.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast({ text: '', type: '' })}
            className="text-slate-400 hover:text-slate-600 p-1"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Banner */}
      <section className="bg-gradient-to-r from-[#03045E] via-[#023E8A] to-[#102C4D] rounded-2xl p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <Link
              to="/kesiapan-karier"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#CAF0F8] hover:text-white transition"
            >
              <span>&larr; Kembali ke Kesiapan Karier</span>
            </Link>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00B4D8]/20 border border-[#00B4D8]/40 text-[#CAF0F8] text-[11px] font-bold ml-3">
              <Sparkles className="w-3.5 h-3.5 text-[#00B4D8]" />
              <span>ParuhKita Academy · Kesiapan Kerja</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Pusat Materi Edukasi &amp; Daftar Belajar
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Pelajari panduan pembuatan CV, pengembangan portofolio, teknik wawancara, komunikasi profesional, dan hak pekerja — lalu kelola daftar belajar serta catatan pribadimu.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="px-5 py-3 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white font-bold text-xs shadow-md transition inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Materi Pribadi</span>
            </button>

            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 min-w-[240px]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-200 font-medium">Progres Belajar</span>
                <span className="font-extrabold text-[#CAF0F8]">
                  {stats.completed_count}/{stats.total_materials} ({stats.completion_percentage}%)
                </span>
              </div>
              <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00B4D8] rounded-full transition-all duration-300"
                  style={{ width: `${stats.completion_percentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stat Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#536B82]">Total Materi</p>
            <p className="text-2xl font-black text-[#03045E] mt-1">{stats.total_materials}</p>
            <p className="text-[10px] text-slate-400">Resmi &amp; pribadi</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#CAF0F8] text-[#023E8A]">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#536B82]">Materi Selesai</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{stats.completed_count}</p>
            <p className="text-[10px] text-emerald-600">{stats.in_progress_count} sedang dipelajari</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#536B82]">Materi Tersimpan</p>
            <p className="text-2xl font-black text-amber-700 mt-1">{stats.bookmarked_count}</p>
            <p className="text-[10px] text-amber-600">Daftar favorit</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Bookmark className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#536B82]">Daftar Pribadi</p>
            <p className="text-2xl font-black text-[#023E8A] mt-1">{stats.custom_count}</p>
            <p className="text-[10px] text-[#536B82]">Dikelola sendiri</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-[#00B4D8]">
            <GraduationCap className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Filter Panel */}
      <section className="bg-white rounded-2xl border border-[#D8E5EE] p-4 sm:p-5 shadow-xs space-y-4">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {EDUCATION_CATEGORIES.map((cat) => {
            const active = category === cat.key;
            const catStat = cat.key !== 'all' ? stats.by_category?.[cat.key] : null;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleSelectCategory(cat.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 border ${
                  active
                    ? 'bg-[#023E8A] text-white border-[#023E8A] shadow-xs'
                    : 'bg-[#F6F9FC] text-[#536B82] border-[#D8E5EE] hover:border-[#00B4D8] hover:text-[#023E8A]'
                }`}
              >
                <span>{cat.label}</span>
                {catStat && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-[#536B82]'
                    }`}
                  >
                    {catStat.completed}/{catStat.total}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search & Secondary Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul materi, tips wawancara, hak pekerja..."
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white transition"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter status belajar"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            >
              <option value="all">Semua Status Belajar</option>
              <option value="not_started">Belum Dipelajari</option>
              <option value="in_progress">Sedang Dipelajari</option>
              <option value="completed">Selesai</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter sumber materi"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            >
              <option value="all">Semua Sumber</option>
              <option value="official">ParuhKita Academy</option>
              <option value="mine">Daftar Pribadi</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setBookmarkedOnly((prev) => !prev)}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold border transition inline-flex items-center justify-center gap-1.5 ${
                bookmarkedOnly
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-[#F6F9FC] border-[#D8E5EE] text-[#536B82] hover:border-[#00B4D8]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-current' : ''}`} />
              <span>Tersimpan</span>
            </button>
          </div>
        </div>
      </section>

      {/* Materials Grid */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center">
          <div className="w-9 h-9 border-4 border-[#00B4D8] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[#536B82] font-medium mt-3">Memuat daftar materi edukasi...</p>
        </div>
      ) : materials.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#D8E5EE] p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-[#102C4D]">Belum ada materi pada filter ini</h3>
          <p className="text-xs text-[#536B82] max-w-md mx-auto">
            Coba ubah filter kategori/pencarian, atau tambahkan materi edukasi pribadimu sendiri.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Materi Pribadi</span>
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {materials.map((item) => {
            const progStatus = item.progress?.status || 'not_started';
            const badge = PROGRESS_BADGES[progStatus] || PROGRESS_BADGES.not_started;
            const catClass = CATEGORY_STYLES[item.category] || CATEGORY_STYLES.pembuatan_cv;
            const isBookmarked = Boolean(item.progress?.is_bookmarked);
            const FormatIcon =
              item.format === 'video'
                ? PlayCircle
                : item.format === 'checklist'
                ? ListChecks
                : FileText;

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#D8E5EE] hover:border-[#00B4D8] p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${catClass}`}>
                        {item.category_label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.is_official
                            ? 'bg-[#03045E] text-white'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {item.is_official ? 'Resmi' : 'Pribadi'}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleUpdateProgress(item.id, { is_bookmarked: !isBookmarked })}
                      aria-label={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan materi'}
                      className={`p-1.5 rounded-lg transition ${
                        isBookmarked
                          ? 'text-amber-600 bg-amber-50'
                          : 'text-slate-400 hover:text-amber-600 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[#03045E] leading-snug line-clamp-2">
                      <Link
                        to={`/materi-edukasi/${item.id}`}
                        className="hover:text-[#023E8A] transition"
                      >
                        {item.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-[#536B82] mt-1.5 leading-relaxed line-clamp-3">
                      {item.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#536B82]">
                    <span className="inline-flex items-center gap-1 bg-[#F6F9FC] px-2 py-0.5 rounded-md border border-[#D8E5EE]">
                      <FormatIcon className="w-3 h-3 text-[#023E8A]" />
                      {FORMAT_LABELS[item.format] || item.format}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-[#F6F9FC] px-2 py-0.5 rounded-md border border-[#D8E5EE]">
                      <Clock className="w-3 h-3 text-[#00B4D8]" />
                      {item.estimated_minutes} mnt
                    </span>
                    <span className="bg-[#F6F9FC] px-2 py-0.5 rounded-md border border-[#D8E5EE]">
                      {LEVEL_LABELS[item.level] || item.level}
                    </span>
                    {item.has_quiz && (
                      <span className="inline-flex items-center gap-1 bg-sky-50 text-[#023E8A] px-2 py-0.5 rounded-md border border-sky-200 font-semibold">
                        <Award className="w-3 h-3" />
                        {item.progress?.quiz_score !== null && item.progress?.quiz_score !== undefined
                          ? `Nilai ${item.progress.quiz_score}/100`
                          : `Kuis > ${item.passing_score ?? 70}`}
                      </span>
                    )}
                    {item.practice_task && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold ${
                          item.progress?.practice_completed
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        <ClipboardCheck className="w-3 h-3" />
                        {item.progress?.practice_completed ? 'Praktik Selesai' : 'Ada Tugas Praktik'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#D8E5EE] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}>
                      {badge.label}
                    </span>
                    {item.progress?.personal_note && (
                      <span className="text-[10px] font-semibold text-amber-700">Ada catatan</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/materi-edukasi/${item.id}`}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Pelajari</span>
                    </Link>

                    {item.is_owner && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-2 rounded-xl border border-[#D8E5EE] text-[#023E8A] hover:border-[#00B4D8] hover:bg-[#F6F9FC] transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(item)}
                          aria-label={`Hapus ${item.title}`}
                          className="p-2 rounded-xl border border-[#D8E5EE] text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Create / Edit Personal Material Modal */}
      <EducationFormModal
        open={formOpen}
        initialData={editingMaterial}
        busy={busy}
        error={formError}
        onClose={() => {
          setFormOpen(false);
          setEditingMaterial(null);
        }}
        onSubmit={handleSaveMaterial}
      />
    </div>
  );
}
