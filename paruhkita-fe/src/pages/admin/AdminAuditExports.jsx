import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eye, FileText, Pencil, RefreshCw, Trash2, X } from 'lucide-react';
import api from '../../api/axios';

const ROLE_LABELS = {
  mahasiswa: 'Mahasiswa',
  merchant: 'Merchant',
  admin: 'Admin',
};

const STATUS_LABELS = {
  pending: 'Menunggu',
  processing: 'Diproses',
  completed: 'Selesai',
  failed: 'Gagal',
};

const CATEGORY_LABELS = {
  all: 'Semua kategori',
  user_activity: 'Aktivitas pengguna',
  job_management: 'Pengelolaan lowongan',
  applications: 'Proses lamaran',
  administration: 'Aktivitas administrasi',
  other: 'Aktivitas lainnya',
};

const EMPTY_FILTERS = {
  start_date: '',
  end_date: '',
  category: 'all',
  action_type: '',
  actor_role: '',
  format: 'csv',
};

function errorMessage(error) {
  return error.response?.data?.message
    || (error.request ? 'Tidak dapat terhubung ke server.' : error.message);
}

function formatDate(date) {
  if (!date) return '-';
  return new Date(`${String(date).slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID');
}

function formatDateTime(date) {
  if (!date) return '-';
  return new Date(date).toLocaleString('id-ID');
}

function formatLabel(format) {
  return format === 'xlsx' ? 'Excel' : format.toUpperCase();
}

export default function AdminAuditExports() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [listError, setListError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const autoDownloadId = useRef(null);
  const previousStatuses = useRef(new Map());

  const downloadRequest = useCallback(async (request) => {
    setDownloadingId(request.id);
    setListError('');

    try {
      const { data } = await api.get(`/v1/admin/audit-exports/${request.id}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `laporan-audit-${request.id}.${request.format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch (error) {
      setListError(errorMessage(error));
      return false;
    } finally {
      setDownloadingId(null);
    }
  }, []);

  const fetchRequests = useCallback(async (requestedPage) => {
    const { data } = await api.get('/v1/admin/audit-exports', {
      params: { page: requestedPage },
    });
    return data;
  }, []);

  const updateRequests = useCallback((data, requestedPage) => {
    const nextRequests = data.data || [];
    let completedRequest = null;
    let nextNotice = '';
    let nextNoticeIsError = false;

    nextRequests.forEach((request) => {
      const previousStatus = previousStatuses.current.get(request.id);
      const changed = previousStatus && previousStatus !== request.status;
      previousStatuses.current.set(request.id, request.status);

      if (request.status === 'completed' && request.id === autoDownloadId.current) {
        completedRequest = request;
      } else if (request.status === 'failed' && request.id === autoDownloadId.current) {
        nextNotice = `Ekspor #${request.id} gagal diproses. ${request.error_message || ''}`.trim();
        nextNoticeIsError = true;
        autoDownloadId.current = null;
      } else if (changed && request.status === 'completed') {
        nextNotice = `Ekspor #${request.id} berhasil diselesaikan.`;
      } else if (changed && request.status === 'failed') {
        nextNotice = `Ekspor #${request.id} gagal diproses.`;
        nextNoticeIsError = true;
      }
    });

    setRequests(nextRequests);
    setMeta(data.meta || { current_page: requestedPage, last_page: 1, total: 0 });
    setSelectedRequest((current) => {
      if (!current) return current;
      const latestRequest = nextRequests.find((request) => request.id === current.id);
      return latestRequest ? { ...current, ...latestRequest } : current;
    });
    if (nextNotice) {
      setNotice(nextNotice);
      setNoticeIsError(nextNoticeIsError);
    }

    if (completedRequest) {
      autoDownloadId.current = null;
      downloadRequest(completedRequest).then((downloadStarted) => {
        setNotice(downloadStarted
          ? 'Laporan audit selesai dibuat dan unduhan dimulai.'
          : 'Laporan audit selesai, tetapi unduhan gagal. Coba unduh dari riwayat.');
        setNoticeIsError(!downloadStarted);
      });
    }
  }, [downloadRequest]);

  const loadRequests = useCallback(async (requestedPage = page) => {
    try {
      const data = await fetchRequests(requestedPage);
      updateRequests(data, requestedPage);
      setListError('');
    } catch (error) {
      setListError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [fetchRequests, page, updateRequests]);

  useEffect(() => {
    let active = true;
    fetchRequests(page)
      .then((data) => {
        if (!active) return;
        updateRequests(data, page);
        setListError('');
      })
      .catch((error) => {
        if (active) setListError(errorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchRequests, page, updateRequests]);

  const hasActiveRequest = requests.some((request) => (
    request.status === 'pending' || request.status === 'processing'
  ));

  useEffect(() => {
    if (!hasActiveRequest) return undefined;
    const intervalId = window.setInterval(() => loadRequests(page), 3000);
    return () => window.clearInterval(intervalId);
  }, [hasActiveRequest, loadRequests, page]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFilters(EMPTY_FILTERS);
    setFormError('');
  };

  const editRequest = (request) => {
    setEditingId(request.id);
    setFilters({
      start_date: String(request.start_date).slice(0, 10),
      end_date: String(request.end_date).slice(0, 10),
      category: request.category || 'all',
      action_type: request.action_type || '',
      actor_role: request.actor_role || '',
      format: request.format,
    });
    setFormError('');
    document.getElementById('audit-export-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError('');
    setNotice('');
    setNoticeIsError(false);

    try {
      const payload = {
        ...filters,
        action_type: filters.action_type || null,
        actor_role: filters.actor_role || null,
      };

      if (editingId) {
        const { data } = await api.put(`/v1/admin/audit-exports/${editingId}`, payload);
        setNotice(data.message || 'Parameter permintaan ekspor diperbarui.');
        setNoticeIsError(false);
        setEditingId(null);
        setFilters(EMPTY_FILTERS);
        await loadRequests(page);
      } else {
        const { data } = await api.post('/v1/admin/audit-exports', payload);
        autoDownloadId.current = data.data.id;
        setNotice('Permintaan dibuat. Unduhan akan dimulai setelah ekspor selesai diproses.');
        setNoticeIsError(false);
        if (page === 1) {
          await loadRequests(1);
        } else {
          setPage(1);
        }
      }
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = async (requestId) => {
    setSelectedRequest(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/v1/admin/audit-exports/${requestId}`);
      setSelectedRequest(data.data);
    } catch (error) {
      setDetailError(errorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  };

  const deleteRequest = async (request) => {
    if (!window.confirm(`Hapus riwayat ekspor #${request.id}?`)) return false;

    try {
      const { data } = await api.delete(`/v1/admin/audit-exports/${request.id}`);
      setNotice(data.message || 'Riwayat ekspor berhasil dihapus.');
      setNoticeIsError(false);
      if (request.id === autoDownloadId.current) autoDownloadId.current = null;
      if (requests.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadRequests(page);
      }
      return true;
    } catch (error) {
      setListError(errorMessage(error));
      return false;
    }
  };

  return (
    <section id="ekspor-audit" className="admin-dashboard-panel scroll-mt-24">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0EA5E9]">Ekspor data audit</p>
        <h2 className="mt-1 text-xl font-bold text-[#0A2540]">Permintaan ekspor laporan</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Buat, pantau, ubah, dan unduh laporan aktivitas sistem berdasarkan periode dan kategori.
        </p>
      </div>

      <form id="audit-export-form" onSubmit={submitRequest} className="mb-6 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <h3 className="text-sm font-bold text-[#0A2540]">
          {editingId ? `Ubah permintaan #${editingId}` : 'Buat permintaan ekspor'}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
              <label className="text-xs font-medium text-[#64748B]">
                Dari tanggal
                <input
                  type="date"
                  required
                  value={filters.start_date}
                  max={filters.end_date || undefined}
                  onChange={(event) => updateFilter('start_date', event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm text-[#1E293B] focus:border-[#0EA5E9] focus:outline-none"
                />
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                Sampai tanggal
                <input
                  type="date"
                  required
                  value={filters.end_date}
                  min={filters.start_date || undefined}
                  onChange={(event) => updateFilter('end_date', event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm text-[#1E293B] focus:border-[#0EA5E9] focus:outline-none"
                />
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                Kategori aktivitas
                <select
                  required
                  value={filters.category}
                  onChange={(event) => updateFilter('category', event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#1E293B] focus:border-[#0EA5E9] focus:outline-none"
                >
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                Jenis aksi
                <select
                  value={filters.action_type}
                  onChange={(event) => updateFilter('action_type', event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#1E293B] focus:border-[#0EA5E9] focus:outline-none"
                >
                  <option value="">Semua jenis aksi</option>
                  <option value="create">Create</option>
                  <option value="update">Update</option>
                  <option value="delete">Delete</option>
                </select>
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                Role pelaku
                <select
                  value={filters.actor_role}
                  onChange={(event) => updateFilter('actor_role', event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#1E293B] focus:border-[#0EA5E9] focus:outline-none"
                >
                  <option value="">Semua role</option>
                  <option value="mahasiswa">Mahasiswa</option>
                  <option value="merchant">Merchant</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                Format file
                <select
                  value={filters.format}
                  onChange={(event) => updateFilter('format', event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#1E293B] focus:border-[#0EA5E9] focus:outline-none"
                >
                  <option value="csv">CSV</option>
                  <option value="xlsx">Excel (.xlsx)</option>
                  <option value="pdf">PDF</option>
                </select>
              </label>
        </div>
        {formError && <p role="alert" className="mt-3 text-xs text-red-700">{formError}</p>}
        {notice && (
          <p
            role={noticeIsError ? 'alert' : 'status'}
            aria-live={noticeIsError ? 'assertive' : 'polite'}
            className={`mt-3 text-xs ${noticeIsError ? 'text-red-700' : 'text-emerald-700'}`}
          >
            {notice}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[#64748B]">
                Laporan mencakup aktivitas mahasiswa, merchant, dan admin sesuai filter yang dipilih.
              </p>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                  >
                    Batal
                  </button>
                )}
                <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0EA5E9] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0284C7] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FileText className="h-4 w-4" />
                {submitting ? 'Menyimpan...' : editingId ? 'Simpan perubahan' : 'Buat & proses ekspor'}
              </button>
              </div>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-[#0A2540]">Riwayat permintaan ekspor</h2>
                <p className="mt-1 text-xs text-[#64748B]">{meta.total} permintaan tercatat</p>
              </div>
              <button
                type="button"
                onClick={() => loadRequests(page)}
                disabled={loading}
                aria-label="Muat ulang riwayat ekspor"
                className="rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {listError && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{listError}</p>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[10px] uppercase tracking-wide text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Dibuat oleh</th>
                    <th className="px-4 py-3">Periode</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Format</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Waktu permintaan</th>
                    <th className="px-4 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {loading && requests.length === 0 ? (
                    <tr><td colSpan="7" className="px-4 py-10 text-center text-[#64748B]">Memuat riwayat...</td></tr>
                  ) : requests.length === 0 ? (
                    <tr><td colSpan="7" className="px-4 py-10 text-center text-[#64748B]">Belum ada permintaan ekspor.</td></tr>
                  ) : requests.map((request) => (
                    <tr key={request.id} className="text-[#334155]">
                      <td className="px-4 py-3">{request.requester?.name || 'Admin dihapus'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDate(request.start_date)} – {formatDate(request.end_date)}
                      </td>
                      <td className="px-4 py-3">
                        <strong className="block font-semibold text-[#334155]">
                          {CATEGORY_LABELS[request.category] || CATEGORY_LABELS.all}
                        </strong>
                        <span className="mt-1 block text-[10px] text-[#64748B]">
                          {request.action_type || 'Semua aksi'} · {ROLE_LABELS[request.actor_role] || 'Semua role'}
                        </span>
                      </td>
                      <td className="px-4 py-3">{formatLabel(request.format)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 font-semibold ${
                          request.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : request.status === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}>
                          {STATUS_LABELS[request.status] || request.status}
                        </span>
                        {request.error_message && <p className="mt-1 max-w-48 text-[10px] text-red-700">{request.error_message}</p>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(request.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetails(request.id)}
                            aria-label={`Detail ekspor ${request.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2 py-1.5 font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                          >
                            <Eye className="h-3.5 w-3.5" /> Detail
                          </button>
                          {request.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => editRequest(request)}
                              aria-label={`Ubah permintaan ekspor ${request.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2 py-1.5 font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Ubah
                            </button>
                          )}
                          {request.status === 'completed' && (
                            <button
                              type="button"
                              onClick={() => downloadRequest(request)}
                              disabled={downloadingId === request.id}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#BAE6FD] px-2 py-1.5 font-semibold text-[#0369A1] hover:bg-[#F0F9FF] disabled:opacity-50"
                            >
                              <Download className="h-3.5 w-3.5" />
                              {downloadingId === request.id ? 'Menyiapkan...' : 'Unduh'}
                            </button>
                          )}
                          {request.status !== 'processing' && (
                            <button
                              type="button"
                              onClick={() => deleteRequest(request)}
                              aria-label={`Hapus riwayat ekspor ${request.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-100 px-2 py-1.5 font-semibold text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {meta.last_page > 1 && (
              <div className="flex items-center justify-between border-t border-[#E2E8F0] px-5 py-3">
                <span className="text-xs text-[#64748B]">Halaman {meta.current_page} dari {meta.last_page}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs disabled:opacity-50"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={page >= meta.last_page || loading}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs disabled:opacity-50"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
      </section>

      {(detailLoading || detailError || selectedRequest) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-export-detail-title"
            className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#0EA5E9]">Detail permintaan</p>
                <h3 id="audit-export-detail-title" className="mt-1 text-lg font-bold text-[#0A2540]">
                  {selectedRequest ? `Ekspor #${selectedRequest.id}` : 'Memuat detail...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => { setSelectedRequest(null); setDetailError(''); }}
                aria-label="Tutup detail"
                className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {detailLoading && <p className="mt-5 text-sm text-[#64748B]">Memuat detail permintaan...</p>}
            {detailError && <p role="alert" className="mt-5 text-sm text-red-700">{detailError}</p>}
            {selectedRequest && (
              <>
                <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-xs text-[#64748B]">Peminta</dt><dd className="mt-1 font-medium">{selectedRequest.requester?.name || 'Admin dihapus'}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">Status</dt><dd className="mt-1 font-medium">{STATUS_LABELS[selectedRequest.status] || selectedRequest.status}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">Periode data</dt><dd className="mt-1 font-medium">{formatDate(selectedRequest.start_date)} – {formatDate(selectedRequest.end_date)}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">Kategori</dt><dd className="mt-1 font-medium">{CATEGORY_LABELS[selectedRequest.category] || CATEGORY_LABELS.all}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">Jenis aksi</dt><dd className="mt-1 font-medium">{selectedRequest.action_type || 'Semua aksi'}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">Role pelaku</dt><dd className="mt-1 font-medium">{ROLE_LABELS[selectedRequest.actor_role] || 'Semua role'}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">Format</dt><dd className="mt-1 font-medium">{formatLabel(selectedRequest.format)}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">Dibuat</dt><dd className="mt-1 font-medium">{formatDateTime(selectedRequest.created_at)}</dd></div>
                  {selectedRequest.completed_at && (
                    <div><dt className="text-xs text-[#64748B]">Selesai</dt><dd className="mt-1 font-medium">{formatDateTime(selectedRequest.completed_at)}</dd></div>
                  )}
                </dl>
                {selectedRequest.error_message && (
                  <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{selectedRequest.error_message}</p>
                )}
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  {selectedRequest.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => { editRequest(selectedRequest); setSelectedRequest(null); }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#334155]"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Ubah parameter
                    </button>
                  )}
                  {selectedRequest.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => downloadRequest(selectedRequest)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0EA5E9] px-3 py-2 text-xs font-semibold text-white"
                    >
                      <Download className="h-3.5 w-3.5" /> Unduh hasil
                    </button>
                  )}
                  {selectedRequest.status !== 'processing' && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (await deleteRequest(selectedRequest)) setSelectedRequest(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus riwayat
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
