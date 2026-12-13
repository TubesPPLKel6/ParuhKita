import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import {
  CheckCircle2,
  HelpCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

const FAQ_CATEGORIES = [
  'Umum & Akun',
  'Lowongan & Lamaran',
  'Rekrutmen & Seleksi',
  'Upah & Logbook Kerja',
  'Keamanan & Pelaporan',
];

const TARGET_ROLE_LABELS = {
  all: 'Semua Pengguna (Mahasiswa & Merchant)',
  mahasiswa: 'Khusus Mahasiswa',
  merchant: 'Khusus Merchant',
};

export default function AdminPusatBantuan() {
  const [faqs, setFaqs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');

  const [editingId, setEditingId] = useState(null);
  const [category, setCategory] = useState(FAQ_CATEGORIES[0]);
  const [targetRole, setTargetRole] = useState('all');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadFaqs = () => {
    setLoading(true);
    api.get('/v1/admin/help-faqs')
      .then(({ data }) => {
        setFaqs(data?.data || []);
      })
      .catch((error) => {
        setErrorMessage(error.response?.data?.message || 'Gagal memuat daftar FAQ.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadFaqs();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setCategory(FAQ_CATEGORIES[0]);
    setTargetRole('all');
    setQuestion('');
    setAnswer('');
    setSortOrder(0);
    setIsActive(true);
  };

  const handleEdit = (faq) => {
    setErrorMessage('');
    setSuccessMessage('');
    setEditingId(faq.id);
    setCategory(faq.category || FAQ_CATEGORIES[0]);
    setTargetRole(faq.target_role || 'all');
    setQuestion(faq.question || '');
    setAnswer(faq.answer || '');
    setSortOrder(faq.sort_order ?? 0);
    setIsActive(Boolean(faq.is_active));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (faq) => {
    if (!window.confirm(`Hapus pertanyaan FAQ "${faq.question}"?`)) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await api.delete(`/v1/admin/help-faqs/${faq.id}`);
      if (editingId === faq.id) resetForm();
      setSuccessMessage(data.message || 'FAQ berhasil dihapus.');
      loadFaqs();
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Gagal menghapus FAQ.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (question.trim().length < 5) {
      setErrorMessage('Pertanyaan minimal 5 karakter.');
      return;
    }
    if (answer.trim().length < 10) {
      setErrorMessage('Jawaban minimal 10 karakter.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category,
        target_role: targetRole,
        question: question.trim(),
        answer: answer.trim(),
        sort_order: Number(sortOrder) || 0,
        is_active: isActive,
      };

      const { data } = editingId
        ? await api.put(`/v1/admin/help-faqs/${editingId}`, payload)
        : await api.post('/v1/admin/help-faqs', payload);

      setSuccessMessage(
        data.message || (editingId ? 'FAQ berhasil diperbarui.' : 'FAQ berhasil ditambahkan.')
      );
      resetForm();
      loadFaqs();
    } catch (error) {
      const errors = error.response?.data?.errors;
      const firstErr = errors ? Object.values(errors).flat()[0] : null;
      setErrorMessage(firstErr || error.response?.data?.message || 'Gagal menyimpan FAQ.');
    } finally {
      setSaving(false);
    }
  };

  const filteredFaqs = faqs.filter((item) => {
    const matchRole = filterRole === 'all' || item.target_role === filterRole;
    const keyword = searchQuery.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      item.question.toLowerCase().includes(keyword) ||
      item.answer.toLowerCase().includes(keyword) ||
      item.category.toLowerCase().includes(keyword);
    return matchRole && matchKeyword;
  });

    return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#03045E]">Kelola Pusat Bantuan &amp; FAQ</h1>
        <p className="text-xs text-[#536B82] mt-1">
          Tambah, ubah, dan atur visibilitas pertanyaan serta jawaban panduan penggunaan platform untuk Mahasiswa dan Merchant.
        </p>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-700 font-medium">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-700 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Tambah / Ubah FAQ */}
        <section className="bg-white rounded-2xl border border-[#D8E5EE] p-6 space-y-4 h-fit">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#03045E] flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#0077B6]" />
              <span>{editingId ? 'Ubah Item FAQ' : 'Tambah FAQ Baru'}</span>
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8E5EE] px-2 py-1 text-[11px] font-bold text-[#536B82] hover:text-[#03045E]"
              >
                <X className="w-3 h-3" />
                <span>Batal</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#03045E] mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#D8E5EE] px-3 py-2 text-xs font-semibold text-[#03045E]"
              >
                {FAQ_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#03045E] mb-1">Target Pengguna</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-xl border border-[#D8E5EE] px-3 py-2 text-xs font-semibold text-[#03045E]"
              >
                <option value="all">Semua Pengguna (Mahasiswa &amp; Merchant)</option>
                <option value="mahasiswa">Khusus Mahasiswa</option>
                <option value="merchant">Khusus Merchant</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#03045E] mb-1">
                Pertanyaan <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Contoh: Bagaimana cara melamar lowongan kerja paruh waktu?"
                className="w-full rounded-xl border border-[#D8E5EE] px-3 py-2 text-xs text-[#03045E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#03045E] mb-1">
                Jawaban Lengkap <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Tuliskan penjelasan langkah demi langkah yang jelas bagi pengguna..."
                className="w-full rounded-xl border border-[#D8E5EE] p-3 text-xs text-[#03045E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-bold text-[#03045E] mb-1">Urutan Tampil</label>
                <input
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-full rounded-xl border border-[#D8E5EE] px-3 py-2 text-xs text-[#03045E]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-[#03045E] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Publikasikan (Aktif)</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#023E8A] hover:bg-[#03045E] disabled:opacity-60 text-white px-4 py-2.5 text-xs font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan FAQ' : 'Tambah FAQ'}</span>
            </button>
          </form>
        </section>

        {/* Daftar FAQ Terdaftar */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-[#D8E5EE] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#03045E]">
              Daftar Pertanyaan &amp; Jawaban ({filteredFaqs.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#536B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari pertanyaan..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-[#D8E5EE] text-xs text-[#03045E]"
                />
              </div>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="rounded-xl border border-[#D8E5EE] px-2.5 py-1.5 text-xs font-semibold text-[#03045E]"
              >
                <option value="all">Semua Target</option>
                <option value="mahasiswa">Mahasiswa</option>
                <option value="merchant">Merchant</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p className="text-xs text-[#536B82]">Memuat daftar FAQ...</p>
          ) : filteredFaqs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8E5EE] p-8 text-center space-y-1">
              <p className="text-xs font-bold text-[#03045E]">Belum ada FAQ ditemukan</p>
              <p className="text-[11px] text-[#536B82]">
                Tambahkan pertanyaan dan jawaban melalui formulir di sebelah kiri.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => (
                <div
                  key={faq.id}
                  className="rounded-xl border border-[#D8E5EE] bg-[#F6F9FC] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#CAF0F8] text-[#023E8A] text-[10px] font-bold">
                        {faq.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#D8E5EE] text-[#536B82] text-[10px] font-semibold">
                        {TARGET_ROLE_LABELS[faq.target_role] || faq.target_role}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          faq.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {faq.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(faq)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#D8E5EE] hover:border-[#023E8A] px-2.5 py-1 text-[11px] font-bold text-[#023E8A]"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(faq)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-extrabold text-[#03045E]">{faq.question}</p>
                  <p className="text-xs text-[#536B82] whitespace-pre-line">{faq.answer}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
