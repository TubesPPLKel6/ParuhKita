import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { ChevronDown, HelpCircle, Search } from 'lucide-react';

export default function PusatBantuan() {
  const [faqs, setFaqs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [openFaqId, setOpenFaqId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/v1/help-faqs')
      .then(({ data }) => {
        if (!active) return;
        const list = data?.data || [];
        setFaqs(list);
        if (list.length > 0) setOpenFaqId(list[0].id);
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(error.response?.data?.message || 'Gagal memuat daftar FAQ Pusat Bantuan.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const categories = ['all', ...Array.from(new Set(faqs.map((item) => item.category).filter(Boolean)))];

  const filteredFaqs = faqs.filter((item) => {
    const matchCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const keyword = searchQuery.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      item.question.toLowerCase().includes(keyword) ||
      item.answer.toLowerCase().includes(keyword);
    return matchCategory && matchKeyword;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#03045E] text-white rounded-3xl p-6 sm:p-8 space-y-3 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#90E0EF] text-xs font-bold">
          <HelpCircle className="w-4 h-4" />
          <span>Pusat Bantuan &amp; FAQ ParuhKita</span>
        </div>
        <h1 className="text-2xl font-extrabold">Ada yang bisa kami bantu?</h1>
        <p className="text-xs sm:text-sm text-slate-200 max-w-2xl">
          Temukan jawaban atas pertanyaan yang paling sering diajukan seputar pendaftaran, lamaran kerja paruh waktu, rekrutmen, hingga pelaporan masalah.
        </p>

        <div className="relative pt-2 max-w-xl">
          <Search className="w-4 h-4 text-[#536B82] absolute left-3.5 top-1/2 translate-y-0.5 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ketik kata kunci pertanyaan (misal: lamaran, CV, logbook, upah)..."
            className="w-full rounded-xl bg-white pl-10 pr-4 py-2.5 text-xs text-[#03045E] focus:outline-none"
          />
        </div>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-700 font-medium">
          {errorMessage}
        </div>
      )}

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                selectedCategory === cat
                  ? 'bg-[#023E8A] text-white border-[#023E8A]'
                  : 'bg-white text-[#536B82] border-[#D8E5EE] hover:text-[#03045E]'
              }`}
            >
              {cat === 'all' ? 'Semua Topik' : cat}
            </button>
          ))}
        </div>
      )}

      <section className="bg-white rounded-2xl border border-[#D8E5EE] p-5 sm:p-6 space-y-3">
        {loading ? (
          <p className="text-xs text-[#536B82]">Memuat panduan &amp; FAQ...</p>
        ) : filteredFaqs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8E5EE] p-8 text-center space-y-1">
            <p className="text-xs font-bold text-[#03045E]">Pertanyaan tidak ditemukan</p>
            <p className="text-[11px] text-[#536B82]">
              Coba gunakan kata kunci lain atau pilih kategori "Semua Topik".
            </p>
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div
                key={faq.id}
                className="rounded-xl border border-[#D8E5EE] bg-[#F6F9FC] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-white transition"
                >
                  <div className="space-y-1">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-[#CAF0F8] text-[#023E8A] text-[10px] font-bold">
                      {faq.category}
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-[#03045E]">{faq.question}</p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#536B82] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-[#D8E5EE] bg-white text-xs text-[#536B82] whitespace-pre-line leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
