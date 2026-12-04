import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleCheck, Info, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import BadgeFormModal from '../../components/admin/badges/BadgeFormModal';
import CancelAchievementModal from '../../components/admin/badges/CancelAchievementModal';
import ConfirmDeleteModal from '../../components/admin/badges/ConfirmDeleteModal';
import BadgeVisual from '../../components/badges/BadgeVisual';

const TABS = [
  { id: 'master', label: 'Master Jenis Badge' },
  { id: 'achievements', label: 'Pencapaian Mahasiswa' },
];
const PAGE_SIZE = 8;

function errorText(error) {
  const validationErrors = error.response?.data?.errors;
  return (validationErrors && Object.values(validationErrors)[0]?.[0])
    || error.response?.data?.message
    || (error.request ? 'Tidak dapat terhubung ke server.' : error.message);
}

function Pagination({ page, lastPage, onChange }) {
  return (
    <div className="admin-pagination">
      <button type="button" disabled={page <= 1} aria-label="Halaman sebelumnya" onClick={() => onChange(page - 1)}><ChevronLeft size={15} /></button>
      <button type="button" className="page-current">{page}</button>
      {lastPage > 1 && <><button type="button" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>{Math.min(page + 1, lastPage)}</button>{lastPage > 2 && <><span>…</span><button type="button" onClick={() => onChange(lastPage)}>{lastPage}</button></>}</>}
      <button type="button" disabled={page >= lastPage} aria-label="Halaman berikutnya" onClick={() => onChange(page + 1)}><ChevronRight size={15} /></button>
    </div>
  );
}

function InfoBanner({ title, children }) {
  return (
    <div className="admin-badge-info">
      <Info size={18} />
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </div>
  );
}

export default function AdminBadges() {
  const [activeTab, setActiveTab] = useState('master');
  const [badges, setBadges] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [meta, setMeta] = useState({ total_achievements: 0, total_students: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState('');
  const [masterPage, setMasterPage] = useState(1);
  const [achievementPage, setAchievementPage] = useState(1);

  const loadData = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [badgeResponse, achievementResponse] = await Promise.all([
        api.get('/v1/admin/badges'),
        api.get('/v1/admin/user-badges'),
      ]);
      setBadges(badgeResponse.data.data || []);
      setAchievements(achievementResponse.data.data || []);
      setMeta(achievementResponse.data.meta || { total_achievements: 0, total_students: 0 });
    } catch (error) {
      setErrorMessage(errorText(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const masterLastPage = Math.max(1, Math.ceil(badges.length / PAGE_SIZE));
  const achievementLastPage = Math.max(1, Math.ceil(achievements.length / PAGE_SIZE));
  const visibleBadges = badges.slice((masterPage - 1) * PAGE_SIZE, masterPage * PAGE_SIZE);
  const visibleAchievements = achievements.slice((achievementPage - 1) * PAGE_SIZE, achievementPage * PAGE_SIZE);

  const changeTab = (tab) => {
    setActiveTab(tab);
    setNotice('');
    setMasterPage(1);
    setAchievementPage(1);
  };

  const openCreate = () => {
    setModalError('');
    setModal({ type: 'form', badge: null });
  };

  const openEdit = (badge) => {
    setModalError('');
    setModal({ type: 'form', badge });
  };

  const saved = async (message) => {
    setModal(null);
    setNotice(message);
    await loadData();
  };

  const confirmDeleteBadge = async () => {
    setBusy(true);
    setModalError('');
    try {
      const { data } = await api.delete(`/v1/admin/badges/${modal.badge.id}`);
      setModal(null);
      setNotice(data.message || 'Jenis badge berhasil dihapus.');
      await loadData();
    } catch (error) {
      setModalError(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const confirmCancelAchievement = async (reason) => {
    setBusy(true);
    setModalError('');
    try {
      const { data } = await api.post(`/v1/admin/badges/achievements/${modal.record.id}/revoke`, { reason });
      setModal(null);
      setNotice(data.message || 'Pencapaian mahasiswa berhasil dibatalkan.');
      await loadData();
    } catch (error) {
      setModalError(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const subtitle = activeTab === 'master'
    ? 'Atur jenis badge dan kelola pencapaian kerja mahasiswa secara terpusat.'
    : 'Tinjau pencapaian mahasiswa dan batalkan catatan yang tercatat keliru.';

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <h1>Kelola Badge &amp; Pencapaian</h1>
        <p>{subtitle}</p>
      </div>

      {errorMessage && <div role="alert" className="admin-alert admin-alert-error">{errorMessage}</div>}
      {notice && <div role="status" className="admin-alert admin-alert-success"><CircleCheck size={16} /> {notice}<button type="button" aria-label="Tutup notifikasi" onClick={() => setNotice('')}>×</button></div>}

      <div className="admin-filter-tabs">
        {TABS.map((tab) => (
          <button key={tab.id} type="button" onClick={() => changeTab(tab.id)} className={activeTab === tab.id ? 'is-selected' : ''}>{tab.label}</button>
        ))}
      </div>

      {activeTab === 'master' ? (
        <>
          <div className="admin-badge-card">
            <div className="admin-badge-card-head">
              <div>
                <h2>Master jenis badge &amp; tingkatan</h2>
                <p>Daftar rank/tingkatan badge yang tersedia untuk pencapaian mahasiswa.</p>
              </div>
              <button type="button" className="admin-button admin-button-primary" onClick={openCreate}><Plus size={16} /> Buat Jenis Badge</button>
            </div>
            <div className="admin-table-scroll">
              <table className="admin-table admin-badge-table">
                <thead>
                  <tr><th>Ikon</th><th>Nama Badge</th><th>Tingkatan</th><th>Deskripsi</th><th>Kriteria Otomatis</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="6" className="admin-table-message">Memuat jenis badge...</td></tr>
                  ) : visibleBadges.length === 0 ? (
                    <tr><td colSpan="6" className="admin-table-message">Belum ada jenis badge. Buat jenis badge pertama.</td></tr>
                  ) : visibleBadges.map((badge) => (
                    <tr key={badge.id}>
                      <td><BadgeVisual color={badge.color} iconName={badge.icon_name} iconPath={badge.icon_path} size="md" /></td>
                      <td><strong>{badge.name}</strong></td>
                      <td><span className="admin-badge-tier-pill">Level {badge.tier_level || 1}</span></td>
                      <td>{badge.description}</td>
                      <td><span className="admin-badge-criteria-pill">{badge.criteria_label}</span></td>
                      <td>
                        <div className="admin-badge-row-actions">
                          <button type="button" className="admin-badge-action-edit" onClick={() => openEdit(badge)}><Pencil size={13} /> Edit</button>
                          <button type="button" className="admin-badge-action-delete" onClick={() => { setModalError(''); setModal({ type: 'deleteBadge', badge }); }}><Trash2 size={13} /> Hapus</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-table-footer">
              <span>{badges.length ? `Menampilkan ${(masterPage - 1) * PAGE_SIZE + 1}–${Math.min(masterPage * PAGE_SIZE, badges.length)} dari ${badges.length} jenis badge` : 'Menampilkan 0 dari 0 jenis badge'}</span>
              <Pagination page={masterPage} lastPage={masterLastPage} onChange={setMasterPage} />
            </div>
          </div>
          <InfoBanner title="Tingkatan badge menjadi rank akun mahasiswa">
            Setiap badge dengan level lebih tinggi akan menggantikan tampilan rank sebelumnya. Kriteria dihitung otomatis dari pekerjaan part-time selesai dan jumlah lamaran mahasiswa.
          </InfoBanner>
        </>
      ) : (
        <>
          <div className="admin-badge-card">
            <div className="admin-badge-card-head">
              <div>
                <h2>Pencapaian mahasiswa</h2>
                <p>Riwayat badge yang telah diperoleh mahasiswa.</p>
              </div>
              <span className="admin-badge-count-pill">{meta.total_achievements} pencapaian · {meta.total_students} mahasiswa</span>
            </div>
            <div className="admin-table-scroll">
              <table className="admin-table admin-badge-table">
                <thead>
                  <tr><th>Mahasiswa</th><th>Badge Diperoleh</th><th>Tanggal Diperoleh</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="4" className="admin-table-message">Memuat pencapaian mahasiswa...</td></tr>
                  ) : visibleAchievements.length === 0 ? (
                    <tr><td colSpan="4" className="admin-table-message">Belum ada pencapaian mahasiswa yang tercatat.</td></tr>
                  ) : visibleAchievements.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <strong>{record.user?.name || '-'}</strong>
                        <small className="admin-cell-subtitle">{record.user?.university || '-'}</small>
                      </td>
                      <td>
                        <div className="admin-badge-earned-cell">
                          <BadgeVisual color={record.badge?.color} iconName={record.badge?.icon_name} iconPath={record.badge?.icon_path} size="sm" />
                          <span>{record.badge?.name || '-'}</span>
                        </div>
                      </td>
                      <td>{record.awarded_at_label || '-'}</td>
                      <td>
                        <button type="button" className="admin-badge-cancel-button" onClick={() => { setModalError(''); setModal({ type: 'cancelAchievement', record }); }}>
                          <Trash2 size={13} /> Batalkan Pencapaian
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-table-footer">
              <span>{achievements.length ? `Menampilkan ${(achievementPage - 1) * PAGE_SIZE + 1}–${Math.min(achievementPage * PAGE_SIZE, achievements.length)} dari ${achievements.length} pencapaian` : 'Menampilkan 0 dari 0 pencapaian'}</span>
              <Pagination page={achievementPage} lastPage={achievementLastPage} onChange={setAchievementPage} />
            </div>
          </div>
          <InfoBanner title="Koreksi pencapaian yang tercatat keliru">
            Gunakan Batalkan Pencapaian hanya jika mahasiswa memperoleh badge yang tidak sesuai. Pastikan nama mahasiswa dan jenis badge sudah benar sebelum melanjutkan.
          </InfoBanner>
        </>
      )}

      {modal?.type === 'form' && (
        <BadgeFormModal badge={modal.badge} onClose={() => setModal(null)} onSaved={saved} />
      )}

      {modal?.type === 'deleteBadge' && (
        <ConfirmDeleteModal
          title="Hapus Jenis Badge?"
          message={`Jenis badge “${modal.badge.name}” akan dihapus dari daftar master dan tidak tersedia untuk pencapaian baru.`}
          note="Pastikan jenis badge yang dipilih sudah benar."
          busy={busy}
          errorMessage={modalError}
          onClose={() => setModal(null)}
          onConfirm={confirmDeleteBadge}
        />
      )}

      {modal?.type === 'cancelAchievement' && (
        <CancelAchievementModal
          record={modal.record}
          busy={busy}
          errorMessage={modalError}
          onClose={() => setModal(null)}
          onConfirm={confirmCancelAchievement}
        />
      )}
    </section>
  );
}
