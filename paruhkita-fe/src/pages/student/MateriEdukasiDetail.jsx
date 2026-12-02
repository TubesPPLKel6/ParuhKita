import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  HelpCircle,
  ListChecks,
  PlayCircle,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import {
  CATEGORY_STYLES,
  FORMAT_LABELS,
  LEVEL_LABELS,
  PROGRESS_BADGES,
} from '../../components/student/education/educationConstants';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function MateriEdukasiDetail() {
  const { materialId } = useParams();

  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Active tab: 'materi' | 'latihan' | 'praktik'
  const [activeTab, setActiveTab] = useState('materi');

  // Personal note
  const [note, setNote] = useState('');

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  // Practice state
  const [practiceNote, setPracticeNote] = useState('');

  // Toast
  const [toast, setToast] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!toast.text) return undefined;
    const timer = setTimeout(() => setToast({ text: '', type: '' }), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/v1/education-materials/${materialId}`);
      if (res.data?.status && res.data?.data) {
        const data = res.data.data;
        setMaterial(data);
        setNote(data.progress?.personal_note || '');
        setPracticeNote(data.progress?.practice_submission || '');

        // Pre-fill previous quiz answers if any
        if (Array.isArray(data.progress?.quiz_answers) && data.progress.quiz_answers.length > 0) {
          const mapped = {};
          data.progress.quiz_answers.forEach((ans, idx) => {
            mapped[idx] = ans;
          });
          setSelectedAnswers(mapped);
        }

        // Mark as in_progress automatically on first open if not_started
        if ((data.progress?.status || 'not_started') === 'not_started') {
          api
            .patch(`/v1/education-materials/${materialId}/progress`, { status: 'in_progress' })
            .then((progRes) => {
              if (progRes.data?.status && progRes.data?.data) {
                setMaterial(progRes.data.data);
              }
            })
            .catch(() => {});
        }
      } else {
        setError('Materi edukasi tidak ditemukan.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat detail materi edukasi.');
    } finally {
      setLoading(false);
    }
  }, [materialId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleUpdateProgress = async (payload) => {
    if (!material) return;
    setBusy(true);
    try {
      const res = await api.patch(`/v1/education-materials/${material.id}/progress`, payload);
      if (res.data?.status && res.data?.data) {
        setMaterial(res.data.data);
        setToast({ text: res.data.message || 'Progres belajar diperbarui.', type: 'success' });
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

  const handleSelectOption = (questionIndex, optionIndex) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionIndex]: optionIndex,
    }));
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!material?.has_quiz) return;

    const totalQuestions = material.quiz_questions.length;
    const answersArray = [];
    for (let i = 0; i < totalQuestions; i += 1) {
      if (selectedAnswers[i] === undefined || selectedAnswers[i] === null) {
        setToast({
          text: `Harap jawab soal nomor ${i + 1} terlebih dahulu sebelum mengirim latihan.`,
          type: 'error',
        });
        return;
      }
      answersArray.push(Number(selectedAnswers[i]));
    }

    setBusy(true);
    try {
      const res = await api.post(`/v1/education-materials/${material.id}/submit-quiz`, {
        answers: answersArray,
      });
      if (res.data?.status) {
        setMaterial(res.data.data);
        setQuizResult(res.data.quiz_result || null);
        setToast({
          text: res.data.message,
          type: res.data.quiz_result?.passed ? 'success' : 'error',
        });
      }
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal mengirim jawaban latihan.',
        type: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizResult(null);
  };

  const handleSubmitPractice = async (completed) => {
    if (!material) return;
    setBusy(true);
    try {
      const res = await api.post(`/v1/education-materials/${material.id}/practice`, {
        practice_completed: completed,
        practice_submission: practiceNote,
      });
      if (res.data?.status && res.data?.data) {
        setMaterial(res.data.data);
        setToast({
          text: res.data.message || 'Status tugas praktik diperbarui.',
          type: 'success',
        });
      }
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal menyimpan status tugas praktik.',
        type: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#00B4D8] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-[#536B82] font-medium mt-3">Memuat halaman materi course...</p>
      </div>
    );
  }

  if (error || !material) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white rounded-2xl border border-[#D8E5EE] p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-extrabold text-[#03045E]">Materi Tidak Dapat Dibuka</h1>
          <p className="text-xs text-[#536B82]">{error || 'Materi tidak ditemukan.'}</p>
          <Link
            to="/materi-edukasi"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Pusat Materi Edukasi</span>
          </Link>
        </div>
      </div>
    );
  }

  const progStatus = material.progress?.status || 'not_started';
  const statusBadge = PROGRESS_BADGES[progStatus] || PROGRESS_BADGES.not_started;
  const catClass = CATEGORY_STYLES[material.category] || CATEGORY_STYLES.pembuatan_cv;
  const isBookmarked = Boolean(material.progress?.is_bookmarked);
  const passingScore = material.passing_score ?? 70;
  const quizPassed = Boolean(material.progress?.quiz_passed);
  const quizScore = material.progress?.quiz_score;
  const practiceCompleted = Boolean(material.progress?.practice_completed);
  const hasQuiz = Boolean(material.has_quiz && material.quiz_questions?.length > 0);
  const hasPractice = Boolean(material.practice_task);
  const answeredCount = Object.keys(selectedAnswers).filter(
    (k) => selectedAnswers[k] !== undefined && selectedAnswers[k] !== null
  ).length;

  const FormatIcon =
    material.format === 'video'
      ? PlayCircle
      : material.format === 'checklist'
      ? ListChecks
      : FileText;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Toast Notification */}
      {toast.text && (
        <div
          role="status"
          className="fixed top-6 right-6 z-50 max-w-md bg-white border border-[#D8E5EE] rounded-2xl shadow-xl p-4 flex items-start gap-3"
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

      {/* Course Hero Header */}
      <section className="bg-gradient-to-r from-[#03045E] via-[#023E8A] to-[#102C4D] rounded-2xl p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <Link
              to="/materi-edukasi"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#CAF0F8] hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Pusat Materi Edukasi</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${catClass}`}>
                {material.category_label}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  material.is_official
                    ? 'bg-[#00B4D8]/25 text-[#CAF0F8] border border-[#00B4D8]/40'
                    : 'bg-amber-400/20 text-amber-100 border border-amber-300/40'
                }`}
              >
                {material.is_official ? 'Course Resmi ParuhKita' : 'Materi Pribadi'}
              </span>
              {hasQuiz && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                    quizPassed
                      ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40'
                      : 'bg-white/15 text-slate-100 border border-white/20'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  {quizPassed
                    ? `Lulus Course · Nilai ${quizScore}/100`
                    : `Syarat Lulus: Nilai > ${passingScore}`}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
              {material.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{material.summary}</p>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#CAF0F8]">
              <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-lg">
                <FormatIcon className="w-3.5 h-3.5 text-[#00B4D8]" />
                {FORMAT_LABELS[material.format] || material.format}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-lg">
                <Clock className="w-3.5 h-3.5 text-[#00B4D8]" />
                Estimasi {material.estimated_minutes} menit
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-lg">
                <Sparkles className="w-3.5 h-3.5 text-[#00B4D8]" />
                Level {LEVEL_LABELS[material.level] || material.level}
              </span>
            </div>
          </div>

          <div className="flex flex-row lg:flex-col items-center lg:items-end gap-3 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleUpdateProgress({ is_bookmarked: !isBookmarked })}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition border ${
                isBookmarked
                  ? 'bg-amber-400 text-[#03045E] border-amber-300'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              <span>{isBookmarked ? 'Tersimpan' : 'Simpan Course'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Course Navigation Tabs */}
      <nav
        aria-label="Bagian course"
        className="bg-white rounded-2xl border border-[#D8E5EE] p-2 shadow-xs flex flex-wrap gap-2"
      >
        <button
          type="button"
          onClick={() => setActiveTab('materi')}
          className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
            activeTab === 'materi'
              ? 'bg-[#023E8A] text-white shadow-xs'
              : 'text-[#536B82] hover:bg-[#F6F9FC] hover:text-[#023E8A]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>1. Materi Pembelajaran</span>
          {material.modules?.length > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                activeTab === 'materi' ? 'bg-white/20 text-white' : 'bg-[#F6F9FC] text-[#536B82]'
              }`}
            >
              {material.modules.length} Modul
            </span>
          )}
        </button>

        {hasQuiz && (
          <button
            type="button"
            onClick={() => setActiveTab('latihan')}
            className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
              activeTab === 'latihan'
                ? 'bg-[#023E8A] text-white shadow-xs'
                : 'text-[#536B82] hover:bg-[#F6F9FC] hover:text-[#023E8A]'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>2. Latihan Pemahaman</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] ${
                quizPassed
                  ? activeTab === 'latihan'
                    ? 'bg-emerald-400/30 text-emerald-100'
                    : 'bg-emerald-50 text-emerald-700'
                  : activeTab === 'latihan'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#F6F9FC] text-[#536B82]'
              }`}
            >
              {quizPassed ? `Lulus (${quizScore})` : `${material.quiz_questions.length} Soal`}
            </span>
          </button>
        )}

        {hasPractice && (
          <button
            type="button"
            onClick={() => setActiveTab('praktik')}
            className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
              activeTab === 'praktik'
                ? 'bg-[#023E8A] text-white shadow-xs'
                : 'text-[#536B82] hover:bg-[#F6F9FC] hover:text-[#023E8A]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>3. Tugas Praktik</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] ${
                practiceCompleted
                  ? activeTab === 'praktik'
                    ? 'bg-emerald-400/30 text-emerald-100'
                    : 'bg-emerald-50 text-emerald-700'
                  : activeTab === 'praktik'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {practiceCompleted ? 'Selesai' : 'Aksi Nyata'}
            </span>
          </button>
        )}
      </nav>

      {/* Main Content + Sidebar Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Area */}
        <div className="lg:col-span-8 space-y-5">
          {/* TAB 1: MATERI PEMBELAJARAN */}
          {activeTab === 'materi' && (
            <>
              {/* Structured Modules */}
              {material.modules && material.modules.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-[#03045E]">
                      Modul Pembelajaran Terstruktur
                    </h2>
                    <span className="text-[11px] font-semibold text-[#536B82]">
                      {material.modules.length} bagian materi
                    </span>
                  </div>

                  {material.modules.map((mod, idx) => (
                    <article
                      key={idx}
                      className="bg-white rounded-2xl border border-[#D8E5EE] p-5 sm:p-6 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-xl bg-[#CAF0F8] text-[#023E8A] text-xs font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <h3 className="text-sm font-extrabold text-[#03045E] leading-snug">
                            {mod.title}
                          </h3>
                        </div>
                        {mod.duration && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F6F9FC] border border-[#D8E5EE] text-[10px] font-bold text-[#536B82] shrink-0">
                            {mod.duration}
                          </span>
                        )}
                      </div>
                      <div className="text-xs sm:text-[13px] text-[#102C4D] leading-relaxed whitespace-pre-line pl-0 sm:pl-10">
                        {mod.body}
                      </div>
                    </article>
                  ))}
                </section>
              )}

              {/* Full Reading / Overview Content */}
              <section className="bg-white rounded-2xl border border-[#D8E5EE] p-5 sm:p-6 shadow-xs space-y-3">
                <h2 className="text-sm font-extrabold text-[#03045E]">
                  {material.modules?.length > 0 ? 'Ringkasan Panduan Lengkap' : 'Isi Materi'}
                </h2>
                <div className="text-xs sm:text-[13px] text-[#102C4D] leading-relaxed whitespace-pre-line">
                  {material.content}
                </div>

                {material.resource_url && (
                  <div className="pt-3 border-t border-[#D8E5EE] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#03045E]">Referensi / Video Pendukung</p>
                      <p className="text-[11px] text-[#536B82] break-all">{material.resource_url}</p>
                    </div>
                    <a
                      href={material.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0"
                    >
                      <span>Buka Referensi</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </section>

              {/* Personal Study Notes */}
              <section className="bg-white rounded-2xl border border-[#D8E5EE] p-5 sm:p-6 shadow-xs space-y-3">
                <label
                  htmlFor="personal-note-input"
                  className="block text-sm font-extrabold text-[#03045E]"
                >
                  Catatan Belajar Pribadi
                </label>
                <p className="text-[11px] text-[#536B82]">
                  Catat poin penting, template jawaban wawancara, atau hal yang ingin kamu terapkan.
                </p>
                <textarea
                  id="personal-note-input"
                  rows={3}
                  maxLength={1000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tulis catatan belajarmu di sini..."
                  className="w-full px-3.5 py-2.5 bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white transition"
                />
                <div className="flex items-center justify-between text-[11px] text-[#536B82]">
                  <span>Tersimpan otomatis pada akunmu saat menekan Simpan Catatan.</span>
                  <span className="font-semibold">{note.length}/1000 karakter</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUpdateProgress({ personal_note: note })}
                    className="px-4 py-2.5 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Catatan</span>
                  </button>

                  {hasQuiz ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('latihan')}
                      className="px-5 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <span>Lanjut ke Latihan Pemahaman</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleUpdateProgress({
                          status: progStatus === 'completed' ? 'in_progress' : 'completed',
                        })
                      }
                      className={`px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                        progStatus === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{progStatus === 'completed' ? 'Sudah Selesai' : 'Tandai Selesai'}</span>
                    </button>
                  )}
                </div>
              </section>
            </>
          )}

          {/* TAB 2: LATIHAN PEMAHAMAN (KUIS > 70) */}
          {activeTab === 'latihan' && hasQuiz && (
            <section className="space-y-5">
              {/* Rule Info Banner */}
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
                <Target className="w-5 h-5 text-[#023E8A] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="text-sm font-extrabold text-[#03045E]">
                    Latihan Pemahaman Course (Syarat Lulus: Nilai &gt; {passingScore})
                  </h2>
                  <p className="text-xs text-[#536B82] leading-relaxed">
                    Jawab seluruh {material.quiz_questions.length} pertanyaan di bawah ini untuk memastikan pemahamanmu. Course otomatis dinyatakan{' '}
                    <strong className="text-[#03045E]">LULUS / SELESAI</strong> apabila nilaimu{' '}
                    <strong className="text-emerald-700">lebih dari {passingScore}</strong>. Jika belum mencapai target, kamu dapat mengulangi latihan kapan saja.
                  </p>
                </div>
              </div>

              {/* Quiz Result Summary Card */}
              {quizResult && (
                <div
                  role="region"
                  aria-label="Hasil Latihan"
                  className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
                    quizResult.passed
                      ? 'bg-emerald-50/80 border-emerald-200'
                      : 'bg-rose-50/80 border-rose-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                          quizResult.passed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {quizResult.passed ? (
                          <Award className="w-6 h-6" />
                        ) : (
                          <XCircle className="w-6 h-6" />
                        )}
                      </div>
                      <div>
                        <p
                          className={`text-sm font-extrabold ${
                            quizResult.passed ? 'text-emerald-900' : 'text-rose-900'
                          }`}
                        >
                          {quizResult.passed
                            ? 'Selamat! Kamu LULUS Course Ini'
                            : `Belum Lulus (Butuh Nilai > ${quizResult.passing_score})`}
                        </p>
                        <p
                          className={`text-xs mt-0.5 ${
                            quizResult.passed ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          Jawaban benar: {quizResult.correct_count} dari {quizResult.total_questions} soal
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-semibold text-[#536B82]">Nilai Latihan</p>
                      <p
                        className={`text-3xl font-black ${
                          quizResult.passed ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {quizResult.score}
                        <span className="text-sm font-bold text-[#536B82]">/100</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-black/5">
                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="px-4 py-2 rounded-xl bg-white border border-[#D8E5EE] text-[#102C4D] hover:border-[#00B4D8] text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Ulangi Latihan</span>
                    </button>
                    {!quizResult.passed && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('materi')}
                        className="px-4 py-2 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Pelajari Ulang Materi</span>
                      </button>
                    )}
                    {hasPractice && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('praktik')}
                        className="px-4 py-2 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        <span>Lanjut ke Tugas Praktik</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Quiz Form */}
              <form onSubmit={handleSubmitQuiz} className="space-y-4">
                {material.quiz_questions.map((q, qIdx) => {
                  const chosen = selectedAnswers[qIdx];
                  const feedback = quizResult?.results?.find((r) => r.index === qIdx);

                  return (
                    <div
                      key={qIdx}
                      className="bg-white rounded-2xl border border-[#D8E5EE] p-5 sm:p-6 shadow-xs space-y-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <span className="w-7 h-7 rounded-xl bg-[#023E8A] text-white text-xs font-black flex items-center justify-center shrink-0">
                          {qIdx + 1}
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-[#03045E] leading-relaxed">
                          {q.question}
                        </p>
                      </div>

                      <div className="space-y-2 pl-0 sm:pl-10">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          let optionStyle =
                            'bg-[#F6F9FC] border-[#D8E5EE] text-[#102C4D] hover:border-[#00B4D8] hover:bg-sky-50/40';

                          if (feedback) {
                            if (optIdx === feedback.correct_index) {
                              optionStyle =
                                'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                            } else if (isSelected && !feedback.is_correct) {
                              optionStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                            }
                          } else if (isSelected) {
                            optionStyle =
                              'bg-[#CAF0F8]/60 border-[#023E8A] text-[#03045E] font-semibold';
                          }

                          return (
                            <label
                              key={optIdx}
                              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition text-xs ${optionStyle}`}
                            >
                              <input
                                type="radio"
                                name={`quiz-q-${qIdx}`}
                                value={optIdx}
                                checked={isSelected}
                                onChange={() => handleSelectOption(qIdx, optIdx)}
                                className="mt-0.5 accent-[#023E8A]"
                              />
                              <span className="font-bold text-[#023E8A] shrink-0">
                                {OPTION_LETTERS[optIdx] || optIdx + 1}.
                              </span>
                              <span className="leading-relaxed">{opt}</span>
                            </label>
                          );
                        })}
                      </div>

                      {feedback && (
                        <div
                          className={`ml-0 sm:ml-10 p-3 rounded-xl text-xs border ${
                            feedback.is_correct
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          <p className="font-bold">
                            {feedback.is_correct ? 'Jawaban Benar!' : 'Jawaban Kurang Tepat'}
                          </p>
                          {feedback.explanation && (
                            <p className="mt-0.5 text-[11px] leading-relaxed">
                              {feedback.explanation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-[#536B82]">
                    Terjawab:{' '}
                    <span className="font-extrabold text-[#03045E]">
                      {answeredCount}/{material.quiz_questions.length}
                    </span>{' '}
                    soal
                  </p>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-6 py-2.5 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{busy ? 'Menilai Jawaban...' : 'Kirim Jawaban Latihan'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* TAB 3: TUGAS PRAKTIK */}
          {activeTab === 'praktik' && hasPractice && (
            <section className="bg-white rounded-2xl border border-[#D8E5EE] p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Tugas Praktik Terapan</span>
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#03045E] pt-1">
                    {material.practice_task.title}
                  </h2>
                </div>
                {practiceCompleted && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Tugas Selesai</span>
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-[13px] text-[#536B82] leading-relaxed">
                {material.practice_task.description}
              </p>

              {/* Requirements Checklist */}
              {material.practice_task.requirements?.length > 0 && (
                <div className="bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl p-4 space-y-2.5">
                  <p className="text-xs font-extrabold text-[#03045E]">
                    Ketentuan yang Perlu Dipenuhi:
                  </p>
                  <ul className="space-y-2">
                    {material.practice_task.requirements.map((req, idx) => (
                      <li key={idx} className="text-xs text-[#102C4D] flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#CAF0F8] text-[#023E8A] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action CTA Buttons to ParuhKita Pages */}
              <div className="flex flex-wrap items-center gap-3">
                {material.practice_task.action_route && (
                  <Link
                    to={material.practice_task.action_route}
                    className="px-5 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
                  >
                    <span>{material.practice_task.action_label || 'Kerjakan Sekarang'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                {material.practice_task.secondary_route && (
                  <Link
                    to={material.practice_task.secondary_route}
                    className="px-4 py-2.5 rounded-xl bg-white border border-[#D8E5EE] hover:border-[#00B4D8] text-[#023E8A] text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <span>{material.practice_task.secondary_label || 'Buka Halaman Terkait'}</span>
                  </Link>
                )}
              </div>

              {/* Practice Submission / Reflection */}
              <div className="pt-4 border-t border-[#D8E5EE] space-y-3">
                <label
                  htmlFor="practice-submission-input"
                  className="block text-xs font-extrabold text-[#03045E]"
                >
                  Catatan / Bukti Penyelesaian Tugas Praktik (Opsional)
                </label>
                <textarea
                  id="practice-submission-input"
                  rows={3}
                  value={practiceNote}
                  onChange={(e) => setPracticeNote(e.target.value)}
                  placeholder="Contoh: Sudah memperbarui bio Tentang Saya, menambahkan 4 skill, dan mengunggah CV ATS terbaru sebagai CV Utama..."
                  className="w-full px-3.5 py-2.5 bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white transition"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSubmitPractice(true)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 transition disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {practiceCompleted ? 'Simpan Pembaruan Tugas' : 'Tandai Tugas Praktik Selesai'}
                    </span>
                  </button>
                  {practiceCompleted && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSubmitPractice(false)}
                      className="px-4 py-2.5 rounded-xl bg-white border border-[#D8E5EE] text-[#536B82] hover:text-rose-600 text-xs font-bold transition"
                    >
                      Batalkan Status Selesai
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar: Progress & Key Takeaways */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
          {/* Course Progress Card */}
          <div className="bg-white rounded-2xl border border-[#D8E5EE] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#03045E]">Progres Course</h3>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge.className}`}>
                {statusBadge.label}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {hasQuiz && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE]">
                  <span className="text-[#536B82] font-medium">Nilai Latihan</span>
                  <span
                    className={`font-extrabold ${
                      quizPassed
                        ? 'text-emerald-700'
                        : quizScore !== null && quizScore !== undefined
                        ? 'text-rose-600'
                        : 'text-[#102C4D]'
                    }`}
                  >
                    {quizScore !== null && quizScore !== undefined
                      ? `${quizScore}/100 (${quizPassed ? 'Lulus' : 'Belum Lulus'})`
                      : 'Belum dikerjakan'}
                  </span>
                </div>
              )}

              {hasQuiz && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE]">
                  <span className="text-[#536B82] font-medium">Syarat Lulus</span>
                  <span className="font-bold text-[#023E8A]">Nilai &gt; {passingScore}</span>
                </div>
              )}

              {hasPractice && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE]">
                  <span className="text-[#536B82] font-medium">Tugas Praktik</span>
                  <span
                    className={`font-bold ${
                      practiceCompleted ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {practiceCompleted ? 'Selesai' : 'Belum Selesai'}
                  </span>
                </div>
              )}
            </div>

            {hasQuiz ? (
              <button
                type="button"
                onClick={() => setActiveTab('latihan')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
              >
                <HelpCircle className="w-4 h-4" />
                <span>{quizPassed ? 'Lihat / Ulangi Latihan' : 'Kerjakan Latihan Sekarang'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  handleUpdateProgress({
                    status: progStatus === 'completed' ? 'in_progress' : 'completed',
                  })
                }
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {progStatus === 'completed' ? 'Tandai Sedang Dipelajari' : 'Tandai Selesai'}
                </span>
              </button>
            )}
          </div>

          {/* Key Takeaways Card */}
          {material.key_takeaways?.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#D8E5EE] p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-[#03045E]">Poin Kunci Materi</h3>
              <ul className="space-y-2.5">
                {material.key_takeaways.map((point, idx) => (
                  <li key={idx} className="text-xs text-[#102C4D] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#00B4D8] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
