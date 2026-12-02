import React, { useEffect, useState } from 'react';
import { Award, Upload, X } from 'lucide-react';
import api from '../../../api/axios';
import { resolveStorageUrl } from '../../../utils/assetUrl';

const CRITERIA_OPTIONS = [
  {
    value: 'verified_shifts',
    label: 'Shift terverifikasi',
    helper: 'Jumlah minimal shift yang telah diverifikasi merchant untuk memperoleh badge.',
  },
  {
    value: 'on_time_shifts',
    label: 'Shift tepat waktu',
    helper: 'Jumlah minimal shift tepat waktu yang diperlukan untuk memperoleh badge.',
  },
  {
    value: 'verified_hours',
    label: 'Jam kerja terverifikasi',
    helper: 'Jumlah minimal jam kerja terverifikasi yang diperlukan untuk memperoleh badge.',
  },
];

function buildCriteriaLabel(type, target) {
  const value = Number(target) || 0;
  if (type === 'on_time_shifts') return `Minimal ${value} shift tepat waktu`;
  if (type === 'verified_hours') return `Minimal ${value} jam terverifikasi`;
  return `Minimal ${value} shift terverifikasi`;
}

function errorText(error) {
  const validationErrors = error.response?.data?.errors;
  return (validationErrors && Object.values(validationErrors)[0]?.[0])
    || error.response?.data?.message
    || (error.request ? 'Tidak dapat terhubung ke server.' : error.message);
}

export default function BadgeFormModal({ badge = null, onClose, onSaved }) {
  const isEdit = Boolean(badge);
  const [form, setForm] = useState(() => ({
    name: badge?.name || '',
    description: badge?.description || '',
    criteria_type: badge?.criteria_type || 'verified_shifts',
    criteria_target: badge?.criteria_target ?? 5,
  }));
  const [iconFile, setIconFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(() => (badge?.icon_path ? resolveStorageUrl(badge.icon_path) : ''));
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => () => {
    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const criteria = CRITERIA_OPTIONS.find((option) => option.value === form.criteria_type) || CRITERIA_OPTIONS[0];

  const handleIconChange = (event) => {
    const file = event.target.files?.[0] || null;
    setIconFile(file);
    setPreviewUrl((current) => {
      if (current.startsWith('blob:')) URL.revokeObjectURL(current);
      return file ? URL.createObjectURL(file) : '';
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage('');

    const payload = new FormData();
    payload.append('name', form.name);
    payload.append('description', form.description);
    payload.append('criteria_type', form.criteria_type);
    payload.append('criteria_target', String(Number(form.criteria_target) || 0));
    if (iconFile) payload.append('icon', iconFile);

    try {
      const endpoint = isEdit ? `/v1/admin/badges/${badge.id}` : '/v1/admin/badges';
      const { data } = await api.post(endpoint, payload);
      onSaved(data.message || 'Jenis badge berhasil disimpan.');
    } catch (error) {
      setErrorMessage(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="badge-modal-title" className="admin-modal">
        <div className="admin-modal-heading">
          <div>
            <h2 id="badge-modal-title">{isEdit ? 'Edit Jenis Badge' : 'Buat Jenis Badge'}</h2>
            <p>Tentukan identitas dan syarat pencapaian otomatis untuk badge.</p>
          </div>
          <button type="button" className="admin-icon-button" aria-label="Tutup" onClick={onClose}><X size={18} /></button>
        </div>

        {errorMessage && <div role="alert" className="admin-alert admin-alert-error">{errorMessage}</div>}

        <form className="admin-modal-form" onSubmit={submit}>
          <div className="admin-field admin-badge-field-full">
            <span>Ikon Badge</span>
            <div className="admin-badge-upload">
              <div className={`admin-badge-upload-preview ${previewUrl || badge?.icon_path ? '' : 'is-default'}`}>
                {previewUrl ? <img src={previewUrl} alt="Pratinjau ikon badge" /> : <Award size={30} />}
              </div>
              <div>
                <label htmlFor="badgeIconInput" className="admin-button admin-button-outline admin-badge-upload-button">
                  <Upload size={15} /> Unggah Ikon
                </label>
                <input id="badgeIconInput" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="admin-badge-file-input" onChange={handleIconChange} />
                <p className="admin-badge-helper">Ikon lencana dipilih. Format JPG, PNG, WEBP, atau SVG maks 2MB.</p>
              </div>
            </div>
          </div>

          <label className="admin-field admin-badge-field-full"><span>Nama Badge *</span><input required maxLength={255} value={form.name} onChange={(event) => setField('name', event.target.value)} placeholder="Masukkan nama badge" /></label>

          <label className="admin-field admin-badge-field-full"><span>Deskripsi Badge *</span><textarea required maxLength={2000} rows={3} value={form.description} onChange={(event) => setField('description', event.target.value)} placeholder="Jelaskan pencapaian yang diwakili badge ini." /></label>

          <label className="admin-field"><span>Jenis Kriteria *</span>
            <select required value={form.criteria_type} onChange={(event) => setField('criteria_type', event.target.value)}>
              {CRITERIA_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <label className="admin-field"><span>Kriteria Pencapaian *</span>
            <input type="number" min="1" required value={form.criteria_target} onChange={(event) => setField('criteria_target', event.target.value)} placeholder="Masukkan jumlah minimal shift terverifikasi" />
          </label>

          <div className="admin-field admin-badge-field-full">
            <p className="admin-badge-helper">{criteria.helper}</p>
            <div className="admin-badge-label-preview">Label otomatis: <strong>{buildCriteriaLabel(form.criteria_type, form.criteria_target)}</strong></div>
          </div>

          <div className="admin-modal-actions">
            <button type="button" className="admin-button admin-button-outline" onClick={onClose}>Batal</button>
            <button type="submit" className="admin-button admin-button-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Badge'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
