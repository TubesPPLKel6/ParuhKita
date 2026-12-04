import React, { useEffect, useState } from 'react';
import { Save, Users, X } from 'lucide-react';
import { COMMUNITY_CATEGORIES } from './communityConstants';

const EMPTY = {
  name: '',
  category: COMMUNITY_CATEGORIES[0],
  scope_region: 'Nasional',
  description: '',
  rules: '',
};

export default function CommunityFormModal({
  open,
  initialData,
  busy,
  error,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        name: initialData.name || '',
        category: initialData.category || COMMUNITY_CATEGORIES[0],
        scope_region: initialData.scope_region || 'Nasional',
        description: initialData.description || '',
        rules: initialData.rules || '',
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, initialData]);

  if (!open) return null;

  const isEdit = Boolean(initialData?.id);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      name: form.name.trim(),
      category: form.category,
      scope_region: form.scope_region.trim() || 'Nasional',
      description: form.description.trim(),
      rules: form.rules.trim() || null,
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
        className="w-full max-w-xl max-h-[90vh] bg-white rounded-2xl border border-[#D8E5EE] shadow-2xl flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="community-form-title"
      >
        <header className="px-6 py-4 bg-[#03045E] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#00B4D8]/20 text-[#00B4D8]">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 id="community-form-title" className="text-base font-extrabold">
                {isEdit ? 'Edit Informasi Komunitas' : 'Buat Komunitas Mahasiswa Baru'}
              </h2>
              <p className="text-[11px] text-slate-300">
                Bangun ruang diskusi part-time yang aman dan bermanfaat bersama sesama mahasiswa.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form komunitas"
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
            <label htmlFor="com-name" className="block text-xs font-bold text-[#102C4D] mb-1">
              Nama Komunitas <span className="text-rose-500">*</span>
            </label>
            <input
              id="com-name"
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Komunitas Barista Part-Time Mahasiswa"
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="com-category" className="block text-xs font-bold text-[#102C4D] mb-1">
                Kategori Bidang <span className="text-rose-500">*</span>
              </label>
              <select
                id="com-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              >
                {COMMUNITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="com-region" className="block text-xs font-bold text-[#102C4D] mb-1">
                Cakupan Wilayah / Kampus
              </label>
              <input
                id="com-region"
                type="text"
                maxLength={80}
                value={form.scope_region}
                onChange={(e) => setForm({ ...form, scope_region: e.target.value })}
                placeholder="Nasional / Bandung / Surabaya..."
                className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="com-desc" className="block text-xs font-bold text-[#102C4D] mb-1">
              Deskripsi Komunitas <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="com-desc"
              required
              minLength={10}
              maxLength={1500}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Jelaskan fokus diskusi, jenis info part-time yang dibagikan, dan siapa saja yang cocok bergabung..."
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="com-rules" className="block text-xs font-bold text-[#102C4D] mb-1">
              Aturan Komunitas (Opsional)
            </label>
            <textarea
              id="com-rules"
              rows={3}
              maxLength={2000}
              value={form.rules}
              onChange={(e) => setForm({ ...form, rules: e.target.value })}
              placeholder={"1. Gunakan bahasa sopan.\n2. Dilarang menyebarkan lowongan fiktif atau pungutan biaya."}
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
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
              <span>{busy ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Komunitas'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
