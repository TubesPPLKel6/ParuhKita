import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Clock3, Search, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';

const formatPrice = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(value || 0);

function getErrorMessage(error) {
  return error.response?.data?.message
    || (error.request ? 'Tidak dapat memuat katalog jasa.' : error.message);
}

export default function MerchantServiceCatalog() {
  const [offers, setOffers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ q: '', category: '', min_price: '', max_price: '', min_duration: '', max_duration: '' });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/v1/merchant/service-offers', { params: appliedFilters })
      .then(({ data }) => {
        if (!active) return;
        setOffers(data.data || []);
        setCategories(data.meta?.categories || []);
        setErrorMessage('');
      })
      .catch((error) => {
        if (active) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [appliedFilters]);

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));

  const submitFilters = (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorMessage('');
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== ''),
    );
    setAppliedFilters(params);
  };

  return (
    <MerchantShell active="Katalog jasa">
      <section className="space-y-6">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-pk-primary">Marketplace jasa</p>
          <h1 className="mt-1 text-2xl font-extrabold text-pk-navy sm:text-3xl">Katalog jasa mahasiswa</h1>
          <p className="mt-2 max-w-2xl text-sm text-pk-muted">Temukan layanan mahasiswa berdasarkan kategori, tarif, dan waktu pengerjaan.</p>
        </header>

        <form onSubmit={submitFilters} className="grid gap-3 rounded-2xl border border-pk-border bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-6">
          <label className="relative md:col-span-2 xl:col-span-2">
            <span className="sr-only">Cari jasa atau mahasiswa</span>
            <Search className="absolute left-3 top-3 h-4 w-4 text-pk-muted" />
            <input value={filters.q} onChange={(event) => updateFilter('q', event.target.value)} placeholder="Cari jasa atau mahasiswa" className="w-full rounded-xl border border-pk-border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-pk-cyan" />
          </label>
          <label>
            <span className="sr-only">Kategori jasa</span>
            <select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)} className="w-full rounded-xl border border-pk-border bg-white px-3 py-2.5 text-sm text-pk-body outline-none focus:border-pk-cyan">
              <option value="">Semua kategori</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Tarif minimum</span>
            <input type="number" min="0" value={filters.min_price} onChange={(event) => updateFilter('min_price', event.target.value)} placeholder="Tarif min. (Rp)" className="w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm outline-none focus:border-pk-cyan" />
          </label>
          <label>
            <span className="sr-only">Tarif maksimum</span>
            <input type="number" min="0" value={filters.max_price} onChange={(event) => updateFilter('max_price', event.target.value)} placeholder="Tarif maks. (Rp)" className="w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm outline-none focus:border-pk-cyan" />
          </label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-pk-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-pk-navy">
            <SlidersHorizontal className="h-4 w-4" /> Terapkan
          </button>
          <label>
            <span className="sr-only">Durasi minimum</span>
            <input type="number" min="1" value={filters.min_duration} onChange={(event) => updateFilter('min_duration', event.target.value)} placeholder="Durasi min. (hari)" className="w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm outline-none focus:border-pk-cyan" />
          </label>
          <label>
            <span className="sr-only">Durasi maksimum</span>
            <input type="number" min="1" value={filters.max_duration} onChange={(event) => updateFilter('max_duration', event.target.value)} placeholder="Durasi maks. (hari)" className="w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm outline-none focus:border-pk-cyan" />
          </label>
        </form>

        {loading && <div role="status" className="rounded-2xl border border-pk-border bg-white p-8 text-center text-sm text-pk-muted">Memuat katalog jasa...</div>}
        {!loading && errorMessage && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{errorMessage}</div>}
        {!loading && !errorMessage && offers.length === 0 && (
          <div className="rounded-2xl border border-dashed border-pk-border bg-white p-10 text-center">
            <p className="font-bold text-pk-navy">Belum ada penawaran yang cocok</p>
            <p className="mt-1 text-sm text-pk-muted">Coba ubah filter atau periksa kembali nanti.</p>
          </div>
        )}
        {!loading && !errorMessage && offers.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {offers.map((offer) => (
              <article key={offer.id} className="flex flex-col rounded-2xl border border-pk-border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-pk-pastel px-3 py-1 text-[11px] font-bold text-pk-primary">{offer.category}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-pk-muted"><Clock3 className="h-3.5 w-3.5" />{offer.duration_days} hari</span>
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-pk-navy">{offer.title}</h2>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-pk-muted">{offer.description}</p>
                <div className="mt-5 border-t border-pk-border pt-4">
                  <p className="text-xs text-pk-muted">Penyedia jasa</p>
                  <p className="mt-0.5 font-bold text-pk-body">{offer.student?.name || 'Mahasiswa'}</p>
                  <p className="mt-3 text-lg font-extrabold text-pk-primary">{formatPrice(offer.price)}</p>
                  <Link to={`/merchant/services/${offer.id}`} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pk-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-pk-navy">
                    Lihat detail <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </MerchantShell>
  );
}
