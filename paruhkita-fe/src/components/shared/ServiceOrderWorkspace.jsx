import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, MessageCircle, Send, Upload, WalletCards } from 'lucide-react';
import api from '../../api/axios';

const formatPrice = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(value || 0);

export default function ServiceOrderWorkspace({ order, role, onClosed }) {
  const [workspace, setWorkspace] = useState(null);
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [deliveryText, setDeliveryText] = useState('');
  const [deliveryFile, setDeliveryFile] = useState(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const { data } = await api.get(`/v1/service-orders/${order.id}/workspace`);
    setWorkspace(data.data);
  };

  useEffect(() => {
    let active = true;
    api.get(`/v1/service-orders/${order.id}/workspace`)
      .then(({ data }) => { if (active) setWorkspace(data.data); })
      .catch((error) => { if (active) setError(error.response?.data?.message || 'Workspace tidak dapat dimuat.'); });
    return () => { active = false; };
  }, [order.id, role]);

  const post = async (url, payload, config = {}) => {
    setError('');
    setNotice('');
    try {
      const { data } = await api.post(url, payload, config);
      setNotice(data.message || 'Berhasil.');
      await load();
      return data;
    } catch (err) {
      setError(err.response?.data?.errors ? Object.values(err.response.data.errors)[0]?.[0] : (err.response?.data?.message || 'Permintaan gagal.'));
      return null;
    }
  };

  const sendMessage = async (event) => {
    event?.preventDefault();
    const form = new FormData();
    if (message) form.append('body', message);
    if (attachment) form.append('attachment', attachment);
    await post(`/v1/service-orders/${order.id}/messages`, form);
    setMessage('');
    setAttachment(null);
  };

  const submitDelivery = async (event) => {
    event.preventDefault();
    const form = new FormData();
    if (deliveryText) form.append('description', deliveryText);
    if (deliveryFile) form.append('attachment', deliveryFile);
    const result = await post(`/v1/student/service-orders/${order.id}/deliveries`, form);
    if (result) {
      setDeliveryText('');
      setDeliveryFile(null);
    }
  };


  if (!workspace) return null;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/40 p-4" role="dialog" aria-modal="true">
      <section className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-pk-border bg-white px-5 py-4">
          <div><p className="text-xs font-bold text-pk-primary">Workspace pesanan #{order.id}</p><h2 className="mt-1 font-extrabold text-pk-navy">{order.service_title}</h2></div>
          <button type="button" onClick={onClosed} className="rounded-lg border border-pk-border px-3 py-2 text-sm font-bold text-pk-muted">Tutup</button>
        </header>
        <div className="grid gap-5 p-5 lg:grid-cols-[1.15fr_.85fr]">
          <div className="space-y-5">
            {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
            {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <section className="rounded-xl border border-pk-border">
              <div className="flex items-center justify-between gap-3 border-b border-pk-border px-4 py-3">
                <h3 className="flex items-center gap-2 font-bold text-pk-navy"><MessageCircle className="h-4 w-4" />Chat pesanan</h3>
                <Link to={`/pesan?serviceOrderId=${order.id}`} className="shrink-0 text-xs font-bold text-pk-primary hover:underline">Buka di Pesan</Link>
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto p-4">
                {workspace.messages.length === 0 && <p className="text-xs text-pk-muted">Belum ada percakapan. Mulai diskusi kebutuhan atau progres kerja.</p>}
                {workspace.messages.map((item) => (
                  <div key={item.id} className={`rounded-lg p-3 text-sm ${item.sender_id === (role === 'student' ? order.student?.id : order.merchant?.id) ? 'ml-10 bg-pk-pastel' : 'mr-10 bg-pk-soft'}`}>
                    <p className="text-[11px] font-bold text-pk-primary">{item.sender_name}</p>
                    {item.body && <p className="mt-1 whitespace-pre-line text-pk-body">{item.body}</p>}
                    {item.attachment_url && <a href={item.attachment_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-pk-primary"><Download className="h-3.5 w-3.5" />{item.attachment_name}</a>}
                  </div>
                ))}
              </div>
              <div className="border-t border-pk-border p-3">
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={2} placeholder="Tulis pesan..." className="w-full resize-none rounded-lg border border-pk-border px-3 py-2 text-sm" />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-pk-primary"><Upload className="h-4 w-4" />Lampiran<input type="file" className="hidden" onChange={(event) => setAttachment(event.target.files?.[0] || null)} /></label>
                  <button type="button" onClick={sendMessage} className="inline-flex items-center gap-2 rounded-lg bg-pk-primary px-3 py-2 text-xs font-bold text-white"><Send className="h-3.5 w-3.5" />Kirim</button>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-pk-border">
              <h3 className="border-b border-pk-border px-4 py-3 font-bold text-pk-navy">Hasil pekerjaan & revisi</h3>
              <div className="space-y-3 p-4">
                {workspace.deliveries.map((delivery) => (
                  <article key={delivery.id} className="rounded-lg bg-pk-soft p-3">
                    <div className="flex justify-between gap-3"><p className="text-xs font-bold text-pk-primary">{delivery.status === 'approved' ? 'Disetujui' : delivery.status === 'revision_requested' ? 'Perlu revisi' : 'Menunggu review'}</p><p className="text-[11px] text-pk-muted">{delivery.created_at?.slice(0, 10)}</p></div>
                    {delivery.description && <p className="mt-2 whitespace-pre-line text-sm text-pk-body">{delivery.description}</p>}
                    {delivery.attachment_url && <a href={delivery.attachment_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-pk-primary"><Download className="h-3.5 w-3.5" />{delivery.attachment_name}</a>}
                    {delivery.revisions?.map((revision) => <p key={revision.id} className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">Revisi: {revision.note}</p>)}
                    {role === 'merchant' && ['accepted', 'in_progress'].includes(workspace.order_status) && ['submitted', 'revision_requested'].includes(delivery.status) && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
                        <input value={revisionNote} onChange={(event) => setRevisionNote(event.target.value)} placeholder="Tulis catatan revisi..." className="rounded-lg border border-pk-border px-3 py-2 text-xs" />
                        <div className="flex gap-2">
                          <button type="button" disabled={!revisionNote.trim()} onClick={async () => { const result = await post(`/v1/merchant/service-orders/${order.id}/deliveries/${delivery.id}/revision`, { note: revisionNote }); if (result) setRevisionNote(''); }} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-bold text-amber-800 disabled:opacity-50">Minta revisi</button>
                          <button type="button" onClick={() => post(`/v1/merchant/service-orders/${order.id}/deliveries/${delivery.id}/approve`, {})} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Setujui &amp; selesaikan</button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
                {workspace.deliveries.length === 0 && <p className="text-xs text-pk-muted">Belum ada hasil yang dikirim.</p>}
                {role === 'student' && ['accepted', 'in_progress'].includes(workspace.order_status) && !workspace.deliveries.some((delivery) => delivery.status === 'approved') && (
                  <form onSubmit={submitDelivery} className="grid gap-2 rounded-lg border border-dashed border-pk-border p-3">
                    <p className="text-xs font-bold text-pk-navy">Kirim hasil final untuk ditinjau merchant</p>
                    <textarea value={deliveryText} onChange={(event) => setDeliveryText(event.target.value)} rows={3} placeholder="Tulis ringkasan atau hasil akhir..." className="rounded-lg border border-pk-border px-3 py-2 text-sm" />
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-pk-primary"><Upload className="h-4 w-4" />Lampirkan hasil final (PDF, dokumen, gambar, atau ZIP)<input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.zip" className="hidden" onChange={(event) => setDeliveryFile(event.target.files?.[0] || null)} /></label>
                    {deliveryFile && <p className="text-xs text-pk-muted">Lampiran final: {deliveryFile.name}</p>}
                    <button className="rounded-lg bg-pk-primary px-3 py-2 text-xs font-bold text-white">Kirim hasil final</button>
                  </form>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            {role === 'merchant' ? (
              <section className="rounded-xl border border-pk-border p-4">
                <h3 className="flex items-center gap-2 font-bold text-pk-navy"><WalletCards className="h-4 w-4" />Pembayaran aman</h3>
                <p className="mt-2 text-sm text-pk-muted">Total pesanan <strong className="text-pk-primary">{formatPrice(workspace.escrow_amount)}</strong></p>
                <div className="mt-3 rounded-lg bg-pk-soft p-3 text-xs text-pk-body">
                  Saldo telah {workspace.escrow_status === 'held' ? 'ditahan dari saldo merchant saat pesanan dibuat.' : workspace.escrow_status === 'settled' ? 'dicairkan ke saldo mahasiswa setelah pekerjaan disetujui.' : 'dikembalikan ke saldo merchant.'}
                </div>
              </section>
            ) : (
              <section className="rounded-xl border border-pk-border p-4">
                <h3 className="flex items-center gap-2 font-bold text-pk-navy"><WalletCards className="h-4 w-4" />Saldo &amp; Pencairan</h3>
                <p className="mt-2 text-xs leading-relaxed text-pk-muted">Saldo penawaran jasa dan kerja part-time dikelola dari halaman profil.</p>
                <Link to="/profil" onClick={onClosed} className="mt-3 inline-flex w-full justify-center rounded-lg bg-pk-primary px-3 py-2 text-xs font-bold text-white">Buka profil &amp; saldo</Link>
              </section>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
