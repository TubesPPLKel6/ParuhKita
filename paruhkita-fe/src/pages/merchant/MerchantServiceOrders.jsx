import React, { useCallback, useEffect, useState } from 'react';
import { Check, Clock3, Pencil, ShoppingBag, Trash2, X } from 'lucide-react';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';
import ServiceOrderWorkspace from '../../components/shared/ServiceOrderWorkspace';

const STATUSES = [
  ['all', 'Semua status'],
  ['pending', 'Menunggu Konfirmasi'],
  ['accepted', 'Diterima'],
  ['rejected', 'Ditolak'],
  ['in_progress', 'Sedang Dikerjakan'],
  ['completed', 'Selesai'],
  ['cancelled', 'Dibatalkan'],
];

const formatPrice = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(value || 0);

function getErrorMessage(error) {
  if (error.response?.data?.errors) return Object.values(error.response.data.errors)[0]?.[0] || 'Periksa kembali data.';
  return error.response?.data?.message || (error.request ? 'Tidak dapat memuat pesanan jasa.' : error.message);
}

export default function MerchantServiceOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ requirements: '', quantity: 1, additional_info: '' });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [workspaceOrder, setWorkspaceOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    const { data } = await api.get('/v1/merchant/service-orders', { params: { status } });
    return data.data || [];
  }, [status]);

  const refreshOrders = async () => {
    try {
      setOrders(await fetchOrders());
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchOrders()
      .then((data) => {
        if (active) {
          setOrders(data);
          setErrorMessage('');
        }
      })
      .catch((error) => {
        if (active) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [fetchOrders]);

  const startEditing = (order) => {
    setEditingId(order.id);
    setForm({
      requirements: order.requirements,
      quantity: order.quantity,
      additional_info: order.additional_info || '',
    });
    setErrorMessage('');
    setNotice('');
  };

  const saveChanges = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage('');
    try {
      await api.put(`/v1/merchant/service-orders/${editingId}`, {
        ...form,
        quantity: Number(form.quantity),
        additional_info: form.additional_info || null,
      });
      setEditingId(null);
      setNotice('Detail pesanan berhasil diperbarui.');
      setLoading(true);
      await refreshOrders();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const cancelOrder = async (order) => {
    if (!window.confirm(`Batalkan pesanan "${order.service_title}"?`)) return;
    setErrorMessage('');
    setNotice('');
    try {
      await api.delete(`/v1/merchant/service-orders/${order.id}`);
      setNotice('Pesanan berhasil dibatalkan.');
      setLoading(true);
      await refreshOrders();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  return (
    <MerchantShell active="Pesanan jasa">
      <section className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-pk-primary">Marketplace jasa</p>
            <h1 className="mt-1 text-2xl font-extrabold text-pk-navy sm:text-3xl">Pesanan jasa</h1>
            <p className="mt-2 text-sm text-pk-muted">Pantau respons mahasiswa dan perkembangan pekerjaan.</p>
          </div>
          <select value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value); }} aria-label="Filter status pesanan" className="rounded-xl border border-pk-border bg-white px-3 py-2.5 text-sm text-pk-body outline-none focus:border-pk-cyan">
            {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </header>

        {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        {errorMessage && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{errorMessage}</p>}
        {loading && <div role="status" className="rounded-2xl border border-pk-border bg-white p-8 text-center text-sm text-pk-muted">Memuat pesanan...</div>}
        {!loading && orders.length === 0 && !errorMessage && (
          <div className="rounded-2xl border border-dashed border-pk-border bg-white p-10 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-pk-cyan" />
            <p className="mt-3 font-bold text-pk-navy">Belum ada pesanan jasa</p>
            <p className="mt-1 text-sm text-pk-muted">Pilih layanan mahasiswa dari katalog untuk mulai memesan.</p>
          </div>
        )}
        {!loading && orders.length > 0 && (
          <div className="space-y-4">
            {orders.map((order) => (
              <article key={order.id} className="rounded-2xl border border-pk-border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-pk-muted">{order.service_category} · #{order.id}</p>
                    <h2 className="mt-1 text-lg font-extrabold text-pk-navy">{order.service_title}</h2>
                    <p className="mt-1 text-sm text-pk-muted">Penyedia: {order.student?.name || 'Mahasiswa'}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${order.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : order.status === 'rejected' || order.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : order.status === 'in_progress' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>
                    {order.status_label}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 rounded-xl bg-pk-soft p-4 sm:grid-cols-3">
                  <div><p className="text-xs text-pk-muted">Jumlah</p><p className="mt-1 text-sm font-bold text-pk-body">{order.quantity}</p></div>
                  <div><p className="text-xs text-pk-muted">Estimasi total</p><p className="mt-1 text-sm font-bold text-pk-primary">{formatPrice(order.total_price)}</p></div>
                  <div><p className="text-xs text-pk-muted">Durasi penawaran</p><p className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-pk-body"><Clock3 className="h-3.5 w-3.5" />{order.duration_days} hari</p></div>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div><p className="text-xs font-bold text-pk-muted">Detail kebutuhan</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-pk-body">{order.requirements}</p></div>
                  <div><p className="text-xs font-bold text-pk-muted">Informasi tambahan</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-pk-body">{order.additional_info || 'Tidak ada informasi tambahan.'}</p></div>
                </div>
                {order.student_note && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{order.status === 'rejected' ? 'Alasan penolakan mahasiswa:' : 'Catatan mahasiswa:'} {order.student_note}</p>}
                {['accepted', 'in_progress', 'completed'].includes(order.status) && (
                  <button type="button" onClick={() => setWorkspaceOrder(order)} className="mt-4 w-full rounded-xl border border-pk-border px-4 py-2.5 text-sm font-bold text-pk-primary hover:bg-pk-soft">Buka chat, hasil kerja & pembayaran</button>
                )}

                {editingId === order.id ? (
                  <form onSubmit={saveChanges} className="mt-4 grid gap-3 rounded-xl border border-pk-border p-4 sm:grid-cols-2">
                    <label className="text-xs font-bold text-pk-body sm:col-span-2">Detail kebutuhan
                      <textarea required maxLength={3000} rows={3} value={form.requirements} onChange={(event) => setForm((current) => ({ ...current, requirements: event.target.value }))} className="mt-1 w-full rounded-lg border border-pk-border p-2 text-sm font-normal" />
                    </label>
                    <label className="text-xs font-bold text-pk-body">Jumlah
                      <input required type="number" min="1" max="100" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} className="mt-1 w-full rounded-lg border border-pk-border p-2 text-sm font-normal" />
                    </label>
                    <label className="text-xs font-bold text-pk-body">Informasi tambahan
                      <input maxLength={2000} value={form.additional_info} onChange={(event) => setForm((current) => ({ ...current, additional_info: event.target.value }))} className="mt-1 w-full rounded-lg border border-pk-border p-2 text-sm font-normal" />
                    </label>
                    <div className="flex gap-2 sm:col-span-2">
                      <button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-pk-primary px-3 py-2 text-xs font-bold text-white disabled:opacity-60"><Check className="h-4 w-4" />{saving ? 'Menyimpan...' : 'Simpan perubahan'}</button>
                      <button type="button" onClick={() => setEditingId(null)} className="inline-flex items-center gap-2 rounded-lg border border-pk-border px-3 py-2 text-xs font-bold text-pk-muted"><X className="h-4 w-4" />Batal</button>
                    </div>
                  </form>
                ) : order.status === 'pending' && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-pk-border pt-4">
                    <button type="button" onClick={() => startEditing(order)} className="inline-flex items-center gap-2 rounded-lg border border-pk-border px-3 py-2 text-xs font-bold text-pk-primary hover:bg-pk-soft"><Pencil className="h-3.5 w-3.5" />Ubah pesanan</button>
                    <button type="button" onClick={() => cancelOrder(order)} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Batalkan pesanan</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
        {workspaceOrder && <ServiceOrderWorkspace order={workspaceOrder} role="merchant" onClosed={() => setWorkspaceOrder(null)} />}
      </section>
    </MerchantShell>
  );
}
