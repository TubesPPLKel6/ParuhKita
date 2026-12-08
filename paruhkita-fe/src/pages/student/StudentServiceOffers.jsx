import React, { useEffect, useState } from 'react';
import { BriefcaseBusiness, Check, Eye, Pencil, Plus, ToggleLeft, ToggleRight, Trash2, X } from 'lucide-react';
import api from '../../api/axios';

const EMPTY_FORM = { title: '', category: '', description: '', offered_skills: '', supporting_info: '', portfolio_ids: [], price: '', duration_days: '', is_available: true };

const formatPrice = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(value || 0);

function getErrorMessage(error) {
  if (error.response?.data?.errors) return Object.values(error.response.data.errors)[0]?.[0] || 'Periksa kembali data.';
  return error.response?.data?.message || (error.request ? 'Tidak dapat memuat penawaran jasa.' : error.message);
}

export default function StudentServiceOffers() {
  const [offers, setOffers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [detailOffer, setDetailOffer] = useState(null);
  const [portfolios, setPortfolios] = useState([]);

  useEffect(() => {
    let active = true;
    api.get('/v1/student/service-offers')
      .then(({ data }) => {
        if (active) setOffers(data.data || []);
      })
      .catch((error) => {
        if (active) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    api.get('/v1/portfolio')
      .then(({ data }) => setPortfolios(data.data || []))
      .catch(() => setPortfolios([]));
    return () => { active = false; };
  }, []);

  const openForm = (offer = null) => {
    setEditingId(offer?.id || null);
    setForm(offer ? {
      title: offer.title,
      category: offer.category,
      description: offer.description,
      offered_skills: (offer.offered_skills || []).join(', '),
      supporting_info: offer.supporting_info || '',
      portfolio_ids: offer.portfolio_ids || [],
      price: String(offer.price),
      duration_days: String(offer.duration_days),
      is_available: offer.is_available,
    } : EMPTY_FORM);
    setFormOpen(true);
    setErrorMessage('');
    setNotice('');
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage('');
    setNotice('');
    const payload = {
      ...form,
      offered_skills: form.offered_skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),
      portfolio_ids: form.portfolio_ids.map(Number),
      price: Number(form.price),
      duration_days: Number(form.duration_days),
    };
    try {
      let response;
      if (editingId) {
        response = await api.put(`/v1/student/service-offers/${editingId}`, payload);
        setOffers((current) => current.map((offer) => offer.id === editingId ? response.data.data : offer));
        setNotice('Penawaran jasa berhasil diperbarui.');
      } else {
        response = await api.post('/v1/student/service-offers', payload);
        setOffers((current) => [response.data.data, ...current]);
        setNotice('Penawaran jasa berhasil diterbitkan.');
      }
      setFormOpen(false);
      setEditingId(null);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleOffer = async (offer) => {
    setErrorMessage('');
    setNotice('');
    try {
      let updatedOffer;
      if (offer.is_available) {
        await api.delete(`/v1/student/service-offers/${offer.id}`);
        updatedOffer = { ...offer, is_available: false };
      } else {
        const { data } = await api.patch(`/v1/student/service-offers/${offer.id}/activate`);
        updatedOffer = data.data;
      }
      setOffers((current) => current.map((item) => item.id === offer.id ? updatedOffer : item));
      setNotice(offer.is_available ? 'Penawaran dinonaktifkan.' : 'Penawaran kembali tersedia.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const deleteOffer = async (offer) => {
    if (!window.confirm(`Hapus permanen penawaran "${offer.title}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    setErrorMessage('');
    setNotice('');
    try {
      await api.delete(`/v1/student/service-offers/${offer.id}/permanent`);
      setOffers((current) => current.filter((item) => item.id !== offer.id));
      setDetailOffer(null);
      setNotice('Penawaran jasa berhasil dihapus permanen.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const openDetail = async (offer) => {
    try {
      const { data } = await api.get(`/v1/student/service-offers/${offer.id}`);
      setDetailOffer(data.data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-pk-primary">Layanan jasa</p>
          <h1 className="mt-1 text-2xl font-extrabold text-pk-navy sm:text-3xl">Penawaran jasa saya</h1>
          <p className="mt-2 max-w-2xl text-sm text-pk-muted">Buat layanan yang bisa dipesan merchant. Keterampilan dan portofolio profilmu ikut ditampilkan di detail penawaran.</p>
        </div>
        <button type="button" onClick={() => openForm()} className="inline-flex items-center gap-2 rounded-xl bg-pk-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-pk-navy"><Plus className="h-4 w-4" />Tambah penawaran</button>
      </header>

      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {errorMessage && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{errorMessage}</p>}

      {formOpen && (
        <form onSubmit={submitForm} className="grid gap-4 rounded-2xl border border-pk-border bg-white p-5 shadow-sm md:grid-cols-2">
          <div className="flex items-start justify-between md:col-span-2">
            <div><h2 className="text-lg font-extrabold text-pk-navy">{editingId ? 'Ubah penawaran' : 'Buat penawaran jasa'}</h2><p className="mt-1 text-xs text-pk-muted">Cantumkan tarif dan estimasi pengerjaan dengan jelas.</p></div>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Tutup form" className="rounded-lg p-2 text-pk-muted hover:bg-pk-soft"><X className="h-4 w-4" /></button>
          </div>
          <label className="text-sm font-bold text-pk-body">Nama jasa *
            <input required maxLength={150} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Contoh: Desain konten media sosial" className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
          </label>
          <label className="text-sm font-bold text-pk-body">Kategori *
            <input required maxLength={100} value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} placeholder="Contoh: Desain dan Kreatif" className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
          </label>
          <label className="text-sm font-bold text-pk-body md:col-span-2">Deskripsi layanan *
            <textarea required maxLength={3000} rows={4} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Jelaskan ruang lingkup, hasil yang diterima, dan informasi penting lainnya." className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
          </label>
          <label className="text-sm font-bold text-pk-body md:col-span-2">Keterampilan yang ditawarkan
            <input value={form.offered_skills} onChange={(event) => setForm((current) => ({ ...current, offered_skills: event.target.value }))} placeholder="Contoh: Figma, Desain Grafis, Copywriting" className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
            <span className="mt-1 block text-xs font-normal text-pk-muted">Pisahkan setiap keterampilan dengan koma.</span>
          </label>
          <label className="text-sm font-bold text-pk-body md:col-span-2">Informasi pendukung
            <textarea maxLength={3000} rows={3} value={form.supporting_info} onChange={(event) => setForm((current) => ({ ...current, supporting_info: event.target.value }))} placeholder="Revisi, format file, sumber daya yang diperlukan, atau ketentuan layanan." className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
          </label>
          <fieldset className="md:col-span-2">
            <legend className="text-sm font-bold text-pk-body">Portofolio pendukung</legend>
            {portfolios.length === 0 ? (
              <p className="mt-2 text-xs text-pk-muted">Belum ada portofolio. Tambahkan melalui menu profil/portofolio terlebih dahulu.</p>
            ) : (
              <div className="mt-2 grid max-h-44 gap-2 overflow-y-auto rounded-xl border border-pk-border p-3 sm:grid-cols-2">
                {portfolios.map((portfolio) => (
                  <label key={portfolio.id} className="flex items-start gap-2 rounded-lg p-2 text-xs text-pk-body hover:bg-pk-soft">
                    <input type="checkbox" checked={form.portfolio_ids.includes(portfolio.id)} onChange={(event) => setForm((current) => ({
                      ...current,
                      portfolio_ids: event.target.checked
                        ? [...current.portfolio_ids, portfolio.id]
                        : current.portfolio_ids.filter((id) => id !== portfolio.id),
                    }))} className="mt-0.5 h-4 w-4 accent-pk-primary" />
                    <span><span className="block font-bold">{portfolio.title}</span>{portfolio.description && <span className="mt-0.5 block line-clamp-2 text-pk-muted">{portfolio.description}</span>}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
          <label className="text-sm font-bold text-pk-body">Tarif per pesanan (Rp) *
            <input required type="number" min="1" max="1000000000" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
          </label>
          <label className="text-sm font-bold text-pk-body">Estimasi pengerjaan (hari) *
            <input required type="number" min="1" max="365" value={form.duration_days} onChange={(event) => setForm((current) => ({ ...current, duration_days: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-pk-body md:col-span-2">
            <input type="checkbox" checked={form.is_available} onChange={(event) => setForm((current) => ({ ...current, is_available: event.target.checked }))} className="h-4 w-4 accent-pk-primary" />
            Tampilkan sebagai penawaran yang tersedia
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-pk-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"><Check className="h-4 w-4" />{saving ? 'Menyimpan...' : 'Simpan penawaran'}</button>
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-pk-border px-4 py-2.5 text-sm font-bold text-pk-muted">Batal</button>
          </div>
        </form>
      )}

      {loading && <div role="status" className="rounded-2xl border border-pk-border bg-white p-8 text-center text-sm text-pk-muted">Memuat penawaran jasa...</div>}
      {!loading && offers.length === 0 && !errorMessage && (
        <div className="rounded-2xl border border-dashed border-pk-border bg-white p-10 text-center">
          <BriefcaseBusiness className="mx-auto h-8 w-8 text-pk-cyan" />
          <p className="mt-3 font-bold text-pk-navy">Belum ada penawaran jasa</p>
          <p className="mt-1 text-sm text-pk-muted">Tambahkan layanan pertamamu agar merchant dapat menemukan dan memesannya.</p>
        </div>
      )}
      {!loading && offers.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {offers.map((offer) => (
            <article key={offer.id} className="rounded-2xl border border-pk-border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div><span className="rounded-full bg-pk-pastel px-3 py-1 text-[11px] font-bold text-pk-primary">{offer.category}</span><h2 className="mt-3 text-lg font-extrabold text-pk-navy">{offer.title}</h2></div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${offer.is_available ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{offer.is_available ? 'Tersedia' : 'Nonaktif'}</span>
              </div>
              <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-pk-muted">{offer.description}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-pk-border pt-4">
                <div><p className="text-lg font-extrabold text-pk-primary">{formatPrice(offer.price)}</p><p className="text-xs text-pk-muted">Estimasi {offer.duration_days} hari · {offer.orders_count || 0} pesanan</p></div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => openDetail(offer)} className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border px-3 py-2 text-xs font-bold text-pk-primary hover:bg-pk-soft"><Eye className="h-3.5 w-3.5" />Detail</button>
                  <button type="button" onClick={() => openForm(offer)} className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border px-3 py-2 text-xs font-bold text-pk-primary hover:bg-pk-soft"><Pencil className="h-3.5 w-3.5" />Ubah</button>
                  <button type="button" onClick={() => toggleOffer(offer)} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${offer.is_available ? 'bg-rose-50 text-rose-700 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                    {offer.is_available ? <ToggleLeft className="h-4 w-4" /> : <ToggleRight className="h-4 w-4" />}{offer.is_available ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button type="button" onClick={() => deleteOffer(offer)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Hapus</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {detailOffer && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="offer-detail-title">
          <article className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-pk-pastel px-3 py-1 text-[11px] font-bold text-pk-primary">{detailOffer.category}</span>
                <h2 id="offer-detail-title" className="mt-3 text-xl font-extrabold text-pk-navy">{detailOffer.title}</h2>
              </div>
              <button type="button" onClick={() => setDetailOffer(null)} aria-label="Tutup detail" className="rounded-lg p-2 text-pk-muted hover:bg-pk-soft"><X className="h-5 w-5" /></button>
            </div>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-pk-body">{detailOffer.description}</p>
            <dl className="mt-5 grid gap-3 rounded-xl bg-pk-soft p-4 sm:grid-cols-3">
              <div><dt className="text-xs text-pk-muted">Tarif</dt><dd className="mt-1 font-extrabold text-pk-primary">{formatPrice(detailOffer.price)}</dd></div>
              <div><dt className="text-xs text-pk-muted">Durasi</dt><dd className="mt-1 font-bold text-pk-body">{detailOffer.duration_days} hari</dd></div>
              <div><dt className="text-xs text-pk-muted">Status</dt><dd className="mt-1 font-bold text-pk-body">{detailOffer.is_available ? 'Tersedia' : 'Nonaktif'}</dd></div>
            </dl>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-bold text-pk-navy">Keterampilan</h3>
                {detailOffer.offered_skills?.length ? (
                  <div className="mt-2 flex flex-wrap gap-2">{detailOffer.offered_skills.map((skill) => <span key={skill} className="rounded-full border border-pk-border px-2.5 py-1 text-xs">{skill}</span>)}</div>
                ) : <p className="mt-2 text-xs text-pk-muted">Belum ada keterampilan khusus.</p>}
              </div>
              <div>
                <h3 className="text-sm font-bold text-pk-navy">Informasi pendukung</h3>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-pk-muted">{detailOffer.supporting_info || 'Tidak ada informasi tambahan.'}</p>
              </div>
            </div>
            <div className="mt-4">
              <h3 className="text-sm font-bold text-pk-navy">Portofolio terpilih</h3>
              {detailOffer.student?.portfolios?.length ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">{detailOffer.student.portfolios.map((portfolio) => (
                  <a key={portfolio.id} href={portfolio.file_url} target="_blank" rel="noreferrer" className="rounded-xl border border-pk-border p-3 text-xs font-bold text-pk-primary hover:bg-pk-soft">{portfolio.title}</a>
                ))}</div>
              ) : <p className="mt-2 text-xs text-pk-muted">Belum ada portofolio yang dipilih.</p>}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => { setDetailOffer(null); openForm(detailOffer); }} className="rounded-xl border border-pk-border px-4 py-2 text-sm font-bold text-pk-primary">Ubah penawaran</button>
              <button type="button" onClick={() => setDetailOffer(null)} className="rounded-xl bg-pk-primary px-4 py-2 text-sm font-bold text-white">Tutup</button>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
