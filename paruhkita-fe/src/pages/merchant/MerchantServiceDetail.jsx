import React, { useEffect, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, Clock3, ExternalLink, GraduationCap, Send } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';

const formatPrice = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(value || 0);

function getErrorMessage(error) {
  if (error.response?.data?.errors) {
    return Object.values(error.response.data.errors)[0]?.[0] || 'Periksa kembali data pesanan.';
  }
  return error.response?.data?.message
    || (error.request ? 'Tidak dapat memuat detail jasa.' : error.message);
}

export default function MerchantServiceDetail() {
  const { serviceOfferId } = useParams();
  const navigate = useNavigate();
  const [offer, setOffer] = useState(null);
  const [form, setForm] = useState({ requirements: '', quantity: '1', additional_info: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/v1/merchant/service-offers/${serviceOfferId}`)
      .then(({ data }) => {
        if (active) setOffer(data.data);
      })
      .catch((error) => {
        if (active) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [serviceOfferId]);

  const totalPrice = (Number(offer?.price) || 0) * (Number(form.quantity) || 1);

  const submitOrder = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await api.post('/v1/merchant/service-orders', {
        service_offer_id: offer.id,
        requirements: form.requirements,
        quantity: Number(form.quantity),
        additional_info: form.additional_info || null,
      });
      setSuccessMessage('Pesanan berhasil dikirim ke mahasiswa.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MerchantShell active="Katalog jasa">
      <section className="mx-auto max-w-5xl space-y-5">
        <Link to="/merchant/services" className="inline-flex items-center gap-2 text-sm font-bold text-pk-primary hover:text-pk-navy">
          <ArrowLeft className="h-4 w-4" /> Kembali ke katalog
        </Link>
        {loading && <div role="status" className="rounded-2xl border border-pk-border bg-white p-8 text-center text-sm text-pk-muted">Memuat detail jasa...</div>}
        {!loading && errorMessage && !offer && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{errorMessage}</div>}
        {!loading && offer && (
          <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
            <article className="space-y-5 rounded-2xl border border-pk-border bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-pk-pastel px-3 py-1 text-xs font-bold text-pk-primary">{offer.category}</span>
                <span className="inline-flex items-center gap-2 text-sm text-pk-muted"><Clock3 className="h-4 w-4" /> Estimasi {offer.duration_days} hari</span>
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-pk-navy sm:text-3xl">{offer.title}</h1>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-pk-body">{offer.description}</p>
              </div>
              <div className="rounded-xl bg-pk-soft p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-pk-pastel text-pk-primary"><GraduationCap className="h-5 w-5" /></span>
                  <div>
                    <p className="font-bold text-pk-navy">{offer.student?.name}</p>
                    <p className="mt-0.5 text-xs text-pk-muted">{[offer.student?.major, offer.student?.university].filter(Boolean).join(' · ') || 'Mahasiswa ParuhKita'}</p>
                  </div>
                </div>
                {offer.student?.bio && <p className="mt-3 text-sm leading-relaxed text-pk-muted">{offer.student.bio}</p>}
              </div>
              <div>
                <h2 className="flex items-center gap-2 font-bold text-pk-navy"><BriefcaseBusiness className="h-4 w-4" /> Keterampilan</h2>
                {offer.student?.skills?.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {offer.student.skills.map((skill) => <span key={skill} className="rounded-full border border-pk-border px-3 py-1.5 text-xs font-semibold text-pk-body">{skill}</span>)}
                  </div>
                ) : <p className="mt-2 text-sm text-pk-muted">Belum ada keterampilan yang dicantumkan.</p>}
              </div>
              <div>
                <h2 className="font-bold text-pk-navy">Portofolio</h2>
                {offer.student?.portfolios?.length ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {offer.student.portfolios.map((item) => (
                      <a key={item.id} href={item.file_url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-pk-border p-3 transition hover:border-pk-cyan hover:bg-pk-soft">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-pk-body">{item.title}</span>
                          {item.description && <span className="mt-1 block line-clamp-2 text-xs text-pk-muted">{item.description}</span>}
                        </span>
                        <ExternalLink className="h-4 w-4 shrink-0 text-pk-primary" />
                      </a>
                    ))}
                  </div>
                ) : <p className="mt-2 text-sm text-pk-muted">Belum ada portofolio yang dicantumkan.</p>}
              </div>
            </article>

            <form onSubmit={submitOrder} className="h-fit space-y-4 rounded-2xl border border-pk-border bg-white p-6 shadow-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-pk-primary">Buat pesanan</p>
                <h2 className="mt-1 text-xl font-extrabold text-pk-navy">Ceritakan kebutuhanmu</h2>
              </div>
              <label className="block text-sm font-bold text-pk-body">
                Detail kebutuhan <span className="text-rose-600">*</span>
                <textarea required maxLength={3000} rows={5} value={form.requirements} onChange={(event) => setForm((current) => ({ ...current, requirements: event.target.value }))} placeholder="Jelaskan hasil yang dibutuhkan, gaya, format, atau ruang lingkup pekerjaan." className="mt-2 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
              </label>
              <label className="block text-sm font-bold text-pk-body">
                Jumlah pesanan
                <input required type="number" min="1" max="100" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} className="mt-2 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
              </label>
              <label className="block text-sm font-bold text-pk-body">
                Informasi tambahan
                <textarea maxLength={2000} rows={3} value={form.additional_info} onChange={(event) => setForm((current) => ({ ...current, additional_info: event.target.value }))} placeholder="Tenggat, tautan referensi, atau catatan lain." className="mt-2 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan" />
              </label>
              <div className="rounded-xl bg-pk-soft p-4">
                <div className="flex justify-between gap-3 text-sm text-pk-muted"><span>Tarif per pesanan</span><span>{formatPrice(offer.price)}</span></div>
                <div className="mt-2 flex justify-between gap-3 text-sm text-pk-muted"><span>Jumlah</span><span>{form.quantity || 1}</span></div>
                <div className="mt-3 flex justify-between gap-3 border-t border-pk-border pt-3 font-extrabold text-pk-navy"><span>Estimasi total</span><span>{formatPrice(totalPrice)}</span></div>
                <p className="mt-2 text-[11px] leading-relaxed text-pk-muted">Nilai ini menjadi acuan pesanan dan tidak berubah jika tarif penawaran diperbarui.</p>
              </div>
              {errorMessage && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{errorMessage}</p>}
              {successMessage && (
                <div role="status" className="space-y-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                  <p>{successMessage}</p>
                  <button type="button" onClick={() => navigate('/merchant/service-orders')} className="font-bold underline">Lihat pesanan</button>
                </div>
              )}
              <button type="submit" disabled={saving || Boolean(successMessage)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pk-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-pk-navy disabled:cursor-not-allowed disabled:opacity-60">
                <Send className="h-4 w-4" /> {saving ? 'Mengirim pesanan...' : 'Kirim pesanan'}
              </button>
            </form>
          </div>
        )}
      </section>
    </MerchantShell>
  );
}
