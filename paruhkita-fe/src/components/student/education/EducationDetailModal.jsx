import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  ListChecks,
  PlayCircle,
  Save,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import {
  CATEGORY_STYLES,
  FORMAT_LABELS,
  LEVEL_LABELS,
  PROGRESS_BADGES,
} from './educationConstants';

export default function EducationDetailModal({
  material,
  busy,
  onClose,
  onUpdateProgress,
}) {
  const [note, setNote] = useState(material?.progress?.personal_note || '');

  useEffect(() => {
    setNote(material?.progress?.personal_note || '');
  }, [material]);

  if (!material) return null;

  const status = material.progress?.status || 'not_started';
  const isBookmarked = Boolean(material.progress?.is_bookmarked);
  const statusInfo = PROGRESS_BADGES[status] || PROGRESS_BADGES.not_started;
  const categoryClass = CATEGORY_STYLES[material.category] || CATEGORY_STYLES.pembuatan_cv;

  const FormatIcon =
    material.format === 'video'
      ? PlayCircle
      : material.format === 'checklist'
      ? ListChecks
      : FileText;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl border border-[#D8E5EE] shadow-2xl flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="education-detail-title"
      >
        {/* Header */}
        <header className="px-6 py-5 bg-gradient-to-r from-[#03045E] to-[#023E8A] text-white flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${categoryClass}`}>
                {material.category_label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white inline-flex items-center gap-1">
                <FormatIcon className="w-3 h-3" />
                {FORMAT_LABELS[material.format] || material.format}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {material.estimated_minutes} menit · {LEVEL_LABELS[material.level] || material.level}
              </span>
            </div>
            <h2 id="education-detail-title" className="text-lg font-extrabold leading-snug">
              {material.title}
            </h2>
            <p className="text-xs text-slate-200 leading-relaxed">{material.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail materi"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Status Bar & Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#536B82]">Status belajar:</span>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusInfo.className}`}>
                {statusInfo.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onUpdateProgress(material.id, { is_bookmarked: !isBookmarked })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                  isBookmarked
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-[#D8E5EE] text-[#102C4D] hover:border-[#00B4D8]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? 'Tersimpan' : 'Simpan'}</span>
              </button>

              {status !== 'in_progress' && status !== 'completed' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onUpdateProgress(material.id, { status: 'in_progress' })}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00B4D8] hover:bg-[#0096B4] text-white transition"
                >
                  Mulai Belajar
                </button>
              )}

              {status !== 'completed' ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onUpdateProgress(material.id, { status: 'completed' })}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tandai Selesai</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onUpdateProgress(material.id, { status: 'in_progress' })}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#D8E5EE] hover:border-amber-400 text-[#536B82] transition"
                >
                  Pelajari Ulang
                </button>
              )}
            </div>
          </div>

          {/* Key Takeaways */}
          {Array.isArray(material.key_takeaways) && material.key_takeaways.length > 0 && (
            <div className="p-4 rounded-xl bg-[#CAF0F8]/35 border border-[#00B4D8]/30 space-y-2">
              <h3 className="text-xs font-extrabold text-[#023E8A] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#00B4D8]" />
                <span>Poin Kunci Pembelajaran</span>
              </h3>
              <ul className="space-y-1.5">
                {material.key_takeaways.map((point, idx) => (
                  <li key={idx} className="text-xs text-[#102C4D] flex items-start gap-2 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00B4D8] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Main Content */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#03045E] uppercase tracking-wider">Isi Materi</h3>
            <div className="text-xs sm:text-sm text-[#102C4D] leading-relaxed whitespace-pre-line bg-white border border-[#D8E5EE] rounded-xl p-4">
              {material.content}
            </div>
          </div>

          {/* External Resource Link */}
          {material.resource_url && (
            <div className="p-3.5 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#03045E]">Tautan Referensi / Video</p>
                <p className="text-xs text-[#536B82] truncate">{material.resource_url}</p>
              </div>
              <a
                href={material.resource_url}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition"
              >
                <span>Buka Tautan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Personal Study Notes */}
          <div className="pt-2 border-t border-[#D8E5EE] space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="personal-note-input" className="text-xs font-bold text-[#03045E] flex items-center gap-1.5">
                <StickyNote className="w-4 h-4 text-[#F59E0B]" />
                <span>Catatan Belajar Pribadi</span>
              </label>
              <span className="text-[10px] text-slate-400">{note.length}/1000 karakter</span>
            </div>
            <textarea
              id="personal-note-input"
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Tulis rangkuman, poin yang ingin dipraktikkan ke CV/wawancara, atau pertanyaan untuk nanti..."
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white transition"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() => onUpdateProgress(material.id, { personal_note: note })}
                className="px-4 py-2 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Catatan</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
