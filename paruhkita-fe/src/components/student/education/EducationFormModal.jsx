import React, { useEffect, useState } from 'react';
import { BookPlus, Save, X } from 'lucide-react';
import { CATEGORY_OPTIONS } from './educationConstants';

const EMPTY_FORM = {
  title: '',
  category: 'pembuatan_cv',
  format: 'artikel',
  level: 'pemula',
  estimated_minutes: 5,
  summary: '',
  content: '',
  resource_url: '',
  key_takeaways_text: '',
};

export default function EducationFormModal({
  open,
  initialData,
  busy,
  error,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        title: initialData.title || '',
        category: initialData.category || 'pembuatan_cv',
        format: initialData.format || 'artikel',
        level: initialData.level || 'pemula',
        estimated_minutes: initialData.estimated_minutes || 5,
        summary: initialData.summary || '',
        content: initialData.content || '',
        resource_url: initialData.resource_url || '',
        key_takeaways_text: Array.isArray(initialData.key_takeaways)
          ? initialData.key_takeaways.join('\n')
          : '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialData]);

  if (!open) return null;

  const isEdit = Boolean(initialData?.id);

  const handleSubmit = (event) => {
    event.preventDefault();
    const keyTakeaways = form.key_takeaways_text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    onSubmit({
      title: form.title.trim(),
      category: form.category,
      format: form.format,
      level: form.level,
      estimated_minutes: Number(form.estimated_minutes) || 5,
      summary: form.summary.trim(),
      content: form.content.trim(),
      resource_url: form.resource_url.trim() || null,
      key_takeaways: keyTakeaways,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-[#D8E5EE] shadow-2xl flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="education-form-title"
      >
        <header className="px-6 py-4 bg-[#03045E] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#00B4D8]/20 text-[#00B4D8]">
              <BookPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 id="education-form-title" className="text-base font-extrabold">
                {isEdit ? 'Edit Materi Edukasi Pribadi' : 'Tambah Materi Edukasi Pribadi'}
              </h2>
              <p className="text-[11px] text-slate-300">
                Simpan catatan belajar, checklist pribadi, atau tautan sumber persiapan karier.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form materi"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="edu-title" className="block text-xs font-bold text-[#102C4D] mb-1">
              Judul Materi <span className="text-rose-500">*</span>
            </label>
            <input
              id="edu-title"
              type="text"
              required
              maxLength={160}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Daftar Pertanyaan Latihan Wawancara Barista"
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edu-category" className="block text-xs font-bold text-[#102C4D] mb-1">
                Kategori Materi <span className="text-rose-500">*</span>
              </label>
              <select
                id="edu-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="edu-format" className="block text-xs font-bold text-[#102C4D] mb-1">
                  Format
                </label>
                <select
                  id="edu-format"
                  value={form.format}
                  onChange={(e) => setForm({ ...form, format: e.target.value })}
                  className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-2.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
                >
                  <option value="artikel">Artikel</option>
                  <option value="video">Video</option>
                  <option value="checklist">Checklist</option>
                </select>
              </div>
              <div>
                <label htmlFor="edu-level" className="block text-xs font-bold text-[#102C4D] mb-1">
                  Level
                </label>
                <select
                  id="edu-level"
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                  className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-2.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
                >
                  <option value="pemula">Pemula</option>
                  <option value="menengah">Menengah</option>
                  <option value="lanjutan">Lanjutan</option>
                </select>
              </div>
              <div>
                <label htmlFor="edu-minutes" className="block text-xs font-bold text-[#102C4D] mb-1">
                  Menit
                </label>
                <input
                  id="edu-minutes"
                  type="number"
                  min={1}
                  max={180}
                  value={form.estimated_minutes}
                  onChange={(e) => setForm({ ...form, estimated_minutes: e.target.value })}
                  className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-2.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="edu-summary" className="block text-xs font-bold text-[#102C4D] mb-1">
              Ringkasan Singkat <span className="text-rose-500">*</span>
            </label>
            <input
              id="edu-summary"
              type="text"
              required
              maxLength={300}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Ringkasan 1-2 kalimat mengenai inti materi ini..."
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="edu-content" className="block text-xs font-bold text-[#102C4D] mb-1">
              Isi Materi / Catatan Lengkap <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="edu-content"
              required
              rows={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Tulis langkah, tips, atau ringkasan materi yang ingin kamu pelajari..."
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edu-url" className="block text-xs font-bold text-[#102C4D] mb-1">
                Tautan Referensi / Video (Opsional)
              </label>
              <input
                id="edu-url"
                type="url"
                maxLength={255}
                value={form.resource_url}
                onChange={(e) => setForm({ ...form, resource_url: e.target.value })}
                placeholder="https://youtube.com/..."
                className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="edu-takeaways" className="block text-xs font-bold text-[#102C4D] mb-1">
                Poin Kunci (1 baris = 1 poin, opsional)
              </label>
              <textarea
                id="edu-takeaways"
                rows={2}
                value={form.key_takeaways_text}
                onChange={(e) => setForm({ ...form, key_takeaways_text: e.target.value })}
                placeholder={"Datang 15 menit lebih awal\nBawa jadwal kuliah mingguan"}
                className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#D8E5EE] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#D8E5EE] text-xs font-semibold text-[#536B82] hover:bg-slate-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{busy ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambahkan Materi'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
