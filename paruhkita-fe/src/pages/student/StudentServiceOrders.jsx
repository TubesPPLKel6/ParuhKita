import React, { useCallback, useEffect, useState } from 'react';
import { Check, Clock3, PackageCheck, X } from 'lucide-react';
import api from '../../api/axios';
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

export default function StudentServiceOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [workspaceOrder, setWorkspaceOrder] = useState(null);
  const [rejectingOrder, setRejectingOrder] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchOrders = useCallback(async () => {
    const { data } = await api.get('/v1/student/service-orders', { params: { status } });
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

  const updateStatus = async (order, nextStatus, extraData = {}) => {
    setProcessingId(order.id);
    setErrorMessage('');
    setNotice('');
    try {
      const { data } = await api.patch(`/v1/student/service-orders/${order.id}/status`, {
        status: nextStatus,
        ...extraData,
      });
      setNotice(data.message || 'Status pesanan berhasil diperbarui.');
      setLoading(true);
      await refreshOrders();
      return true;
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      return false;
    } finally {
      setProcessingId(null);
    }
  };

  const confirmRejection = async (event) => {
    event.preventDefault();
    const reason = rejectionReason.trim();
    if (!rejectingOrder || !reason) return;

    const updated = await updateStatus(rejectingOrder, 'rejected', { student_note: reason });
    if (updated) {
      setRejectingOrder(null);
      setRejectionReason('');
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-pk-primary">Layanan jasa</p>
          <h1 className="mt-1 text-2xl font-extrabold text-pk-navy sm:text-3xl">Pesanan jasa masuk</h1>
          <p className="mt-2 text-sm text-pk-muted">Tinjau kebutuhan merchant, tentukan ketersediaanmu, lalu perbarui progres pengerjaan.</p>
        </div>
        <select value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value); }} aria-label="Filter status pesanan" className="rounded-xl border border-pk-border bg-white px-3 py-2.5 text-sm text-pk-body outline-none focus:border-pk-cyan">
          {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </header>

      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {errorMessage && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{errorMessage}</p>}
      {loading && <div role="status" className="rounded-2xl border border-pk-border bg-white p-8 text-center text-sm text-pk-muted">Memuat pesanan jasa...</div>}
      {!loading && orders.length === 0 && !errorMessage && (
        <div className="rounded-2xl border border-dashed border-pk-border bg-white p-10 text-center">
          <PackageCheck className="mx-auto h-8 w-8 text-pk-cyan" />
          <p className="mt-3 font-bold text-pk-navy">Belum ada pesanan masuk</p>
          <p className="mt-1 text-sm text-pk-muted">Pesanan merchant untuk penawaran jasamu akan muncul di sini.</p>
        </div>
      )}
      {!loading && orders.length > 0 && (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-pk-border bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-pk-muted">{order.service_category} · Pesanan #{order.id}</p>
                  <h2 className="mt-1 text-lg font-extrabold text-pk-navy">{order.service_title}</h2>
                  <p className="mt-1 text-sm text-pk-muted">Merchant: {order.merchant?.name || 'Merchant'}</p>
                </div>
                <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${order.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : order.status === 'rejected' || order.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : order.status === 'in_progress' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>{order.status_label}</span>
              </div>
              <div className="mt-4 grid gap-3 rounded-xl bg-pk-soft p-4 sm:grid-cols-3">
                <div><p className="text-xs text-pk-muted">Jumlah</p><p className="mt-1 text-sm font-bold text-pk-body">{order.quantity}</p></div>
                <div><p className="text-xs text-pk-muted">Estimasi total</p><p className="mt-1 text-sm font-bold text-pk-primary">{formatPrice(order.total_price)}</p></div>
                <div><p className="text-xs text-pk-muted">Estimasi pengerjaan</p><p className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-pk-body"><Clock3 className="h-3.5 w-3.5" />{order.duration_days} hari</p></div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div><p className="text-xs font-bold text-pk-muted">Kebutuhan merchant</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-pk-body">{order.requirements}</p></div>
                <div><p className="text-xs font-bold text-pk-muted">Informasi tambahan</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-pk-body">{order.additional_info || 'Tidak ada informasi tambahan.'}</p></div>
              </div>
              {order.student_note && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{order.status === 'rejected' ? 'Alasan penolakan:' : 'Catatanmu:'} {order.student_note}</p>}
              {order.status === 'pending' && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-pk-border pt-4">
                  <button type="button" disabled={processingId === order.id} onClick={() => updateStatus(order, 'accepted')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"><Check className="h-4 w-4" />Terima pesanan</button>
                  <button type="button" disabled={processingId === order.id} onClick={() => { setRejectingOrder(order); setRejectionReason(''); setErrorMessage(''); }} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60"><X className="h-4 w-4" />Tolak pesanan</button>
                </div>
              )}
              {order.status === 'accepted' && (
                <div className="mt-4 border-t border-pk-border pt-4">
                  <button type="button" disabled={processingId === order.id} onClick={() => updateStatus(order, 'in_progress')} className="rounded-lg bg-pk-primary px-4 py-2 text-xs font-bold text-white hover:bg-pk-navy disabled:opacity-60">Mulai pengerjaan</button>
                </div>
              )}
              {['accepted', 'in_progress', 'completed'].includes(order.status) && (
                <button type="button" onClick={() => setWorkspaceOrder(order)} className="mt-4 w-full rounded-xl border border-pk-border px-4 py-2.5 text-sm font-bold text-pk-primary hover:bg-pk-soft">Buka chat & hasil kerja</button>
              )}
            </article>
          ))}
        </div>
      )}
      {rejectingOrder && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="reject-service-order-title">
          <form onSubmit={confirmRejection} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Konfirmasi penolakan</p>
              <h2 id="reject-service-order-title" className="mt-1 text-xl font-extrabold text-pk-navy">Mengapa pesanan ini ditolak?</h2>
              <p className="mt-2 text-sm text-pk-muted">{rejectingOrder.service_title} · Merchant: {rejectingOrder.merchant?.name || 'Merchant'}</p>
            </div>
            <label htmlFor="service-order-rejection-reason" className="block text-sm font-bold text-pk-body">
              Alasan penolakan <span className="text-rose-700">*</span>
              <textarea
                id="service-order-rejection-reason"
                required
                maxLength={1000}
                rows={4}
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Jelaskan alasan pesanan tidak dapat diterima."
                className="mt-1.5 w-full rounded-xl border border-pk-border px-3 py-2.5 text-sm font-normal outline-none focus:border-pk-cyan"
              />
              <span className="mt-1 block text-xs font-normal text-pk-muted">{rejectionReason.length}/1000 karakter</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={processingId === rejectingOrder.id}
                onClick={() => { setRejectingOrder(null); setRejectionReason(''); }}
                className="rounded-xl border border-pk-border px-4 py-2.5 text-sm font-bold text-pk-muted disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingId === rejectingOrder.id || !rejectionReason.trim()}
                className="rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processingId === rejectingOrder.id ? 'Mengirim...' : 'Konfirmasi penolakan'}
              </button>
            </div>
          </form>
        </div>
      )}
      {workspaceOrder && <ServiceOrderWorkspace order={workspaceOrder} role="student" onClosed={() => setWorkspaceOrder(null)} />}
    </section>
  );
}
