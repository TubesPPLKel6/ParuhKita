import React, { useEffect, useState } from 'react';
import { Globe, Lock, MessageSquarePlus, Send, X } from 'lucide-react';
import { COMMUNITY_TOPICS } from './communityConstants';

export default function PostFormModal({
  open,
  initialData,
  joinedCommunities = [],
  lockedCommunityId = null,
  busy,
  error,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    community_id: lockedCommunityId ? String(lockedCommunityId) : '',
    topic: COMMUNITY_TOPICS[0],
    visibility: 'public',
    title: '',
    content: '',
    reference_url: '',
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        community_id: initialData.community_id ? String(initialData.community_id) : '',
        topic: initialData.topic || COMMUNITY_TOPICS[0],
        visibility: initialData.visibility || 'public',
        title: initialData.title || '',
        content: initialData.content || '',
        reference_url: initialData.reference_url || '',
      });
    } else {
      setForm({
        community_id: lockedCommunityId ? String(lockedCommunityId) : '',
        topic: COMMUNITY_TOPICS[0],
        visibility: 'public',
        title: '',
        content: '',
        reference_url: '',
      });
    }
  }, [open, initialData, lockedCommunityId]);

  if (!open) return null;

  const isEdit = Boolean(initialData?.id);
  const isInCommunity = Boolean(lockedCommunityId || form.community_id);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      community_id: form.community_id ? Number(form.community_id) : null,
      topic: form.topic,
      visibility: isInCommunity ? form.visibility : 'public',
      title: form.title.trim(),
      content: form.content.trim(),
      reference_url: form.reference_url.trim() || null,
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
        aria-labelledby="post-form-title"
      >
        <header className="px-6 py-4 bg-[#03045E] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#00B4D8]/20 text-[#00B4D8]">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <div>
              <h2 id="post-form-title" className="text-base font-extrabold">
                {isEdit ? 'Edit Postingan' : 'Bagikan Info & Pengalaman Part-Time'}
              </h2>
              <p className="text-[11px] text-slate-300">
                Bantu mahasiswa lain lewat review jujur, tips wawancara, atau info lowongan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form postingan"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isEdit && !lockedCommunityId && (
              <div>
                <label htmlFor="post-community" className="block text-xs font-bold text-[#102C4D] mb-1">
                  Tujuan Ruang Diskusi
                </label>
                <select
                  id="post-community"
                  value={form.community_id}
                  onChange={(e) => setForm({ ...form, community_id: e.target.value })}
                  className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
                >
                  <option value="">Forum Umum ParuhKita</option>
                  {joinedCommunities.map((com) => (
                    <option key={com.id} value={com.id}>
                      {com.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={!isEdit && !lockedCommunityId ? '' : 'sm:col-span-2'}>
              <label htmlFor="post-topic" className="block text-xs font-bold text-[#102C4D] mb-1">
                Topik Diskusi <span className="text-rose-500">*</span>
              </label>
              <select
                id="post-topic"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              >
                {COMMUNITY_TOPICS.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isInCommunity && (
            <div>
              <label htmlFor="post-visibility" className="block text-xs font-bold text-[#102C4D] mb-1.5">
                Visibilitas Postingan <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, visibility: 'public' })}
                  className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                    form.visibility === 'public'
                      ? 'bg-[#CAF0F8]/40 border-[#00B4D8] text-[#03045E]'
                      : 'bg-[#F6F9FC] border-[#D8E5EE] text-[#536B82] hover:border-[#00B4D8]'
                  }`}
                >
                  <Globe className="w-4 h-4 text-[#00B4D8] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold">Publik</p>
                    <p className="text-[10px] opacity-80 leading-snug">
                      Bisa dilihat semua mahasiswa tanpa join komunitas (komentar tetap khusus anggota).
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, visibility: 'private' })}
                  className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                    form.visibility === 'private'
                      ? 'bg-amber-50 border-amber-400 text-amber-900'
                      : 'bg-[#F6F9FC] border-[#D8E5EE] text-[#536B82] hover:border-amber-300'
                  }`}
                >
                  <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold">Khusus Anggota (Private)</p>
                    <p className="text-[10px] opacity-80 leading-snug">
                      Hanya anggota yang sudah bergabung yang dapat melihat &amp; mengakses.
                    </p>
                  </div>
                </button>
              </div>
              <select
                id="post-visibility"
                aria-label="Visibilitas Postingan"
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                className="sr-only"
              >
                <option value="public">Publik</option>
                <option value="private">Khusus Anggota (Private)</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="post-title" className="block text-xs font-bold text-[#102C4D] mb-1">
              Judul Informasi / Diskusi <span className="text-rose-500">*</span>
            </label>
            <input
              id="post-title"
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Info Lowongan Barista Weekend Area Kampus / Tips Bagi Waktu Shift"
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="post-content" className="block text-xs font-bold text-[#102C4D] mb-1">
              Isi Informasi / Pengalaman <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="post-content"
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Ceritakan pengalaman kerjamu, rincian info part-time, atau ajukan pertanyaan ke sesama mahasiswa..."
              className="w-full bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2.5 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="post-url" className="block text-xs font-bold text-[#102C4D] mb-1">
              Tautan Referensi / Lowongan (Opsional)
            </label>
            <input
              id="post-url"
              type="url"
              maxLength={255}
              value={form.reference_url}
              onChange={(e) => setForm({ ...form, reference_url: e.target.value })}
              placeholder="https://..."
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
              className="px-5 py-2 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{busy ? 'Mengirim...' : isEdit ? 'Simpan Perubahan' : 'Bagikan Sekarang'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
