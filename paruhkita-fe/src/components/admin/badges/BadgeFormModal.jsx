import React, { useState } from 'react';
import { X } from 'lucide-react';
import api from '../../../api/axios';
import BadgeVisual, { BADGE_COLORS, BADGE_ICONS } from '../../badges/BadgeVisual';

const CRITERIA_OPTIONS = [
  {
    value: 'completed_part_times',
    label: 'Selesai Pekerjaan Part-Time',
    helper: 'Jumlah minimal pekerjaan part-time yang selesai dan memiliki logbook terverifikasi.',
  },
  {
    value: 'total_applications',
    label: 'Jumlah Melamar (Apply)',
    helper: 'Jumlah minimal lamaran yang dikirim mahasiswa melalui ParuhKita.',
  },
];

function buildCriteriaLabel(type, target) {
  const value = Number(target) || 0;
  if (type === 'total_applications') return `Melamar minimal ${value} lowongan`;
  return `Menyelesaikan ${value} pekerjaan part-time`;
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
    tier_level: badge?.tier_level ?? 1,
    criteria_type: badge?.criteria_type || 'completed_part_times',
    criteria_target: badge?.criteria_target ?? 1,
    color: badge?.color || '#2563EB',
    icon_name: badge?.icon_name || 'award',
  }));
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const criteria = CRITERIA_OPTIONS.find((option) => option.value === form.criteria_type) || CRITERIA_OPTIONS[0];

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage('');

    const payload = {
      name: form.name,
      description: form.description,
      tier_level: Number(form.tier_level) || 1,
      criteria_type: form.criteria_type,
      criteria_target: Number(form.criteria_target) || 0,
      color: form.color,
      icon_name: form.icon_name,
    };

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
            <span>Pratinjau Lencana</span>
            <div className="admin-badge-visual-preview">
              <BadgeVisual color={form.color} iconName={form.icon_name} size="lg" />
              <div>
                <p className="admin-badge-visual-name">{form.name || 'Nama Badge'}</p>
                <p className="admin-badge-helper">Level {Number(form.tier_level) || 1} · {buildCriteriaLabel(form.criteria_type, form.criteria_target)}</p>
              </div>
            </div>
          </div>

          <div className="admin-field admin-badge-field-full">
            <span>Warna Badge *</span>
            <div className="admin-badge-color-options" role="radiogroup" aria-label="Pilih warna badge">
              {BADGE_COLORS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={form.color === option.value}
                  title={option.label}
                  onClick={() => setField('color', option.value)}
                  className={`admin-badge-color-swatch ${form.color === option.value ? 'is-selected' : ''}`}
                  style={{ backgroundColor: option.value }}
                >
                  <span className="sr-only">{option.label}</span>
                </button>
              ))}
            </div>
            <p className="admin-badge-helper">Pilih warna preset untuk lencana badge.</p>
          </div>

          <div className="admin-field admin-badge-field-full">
            <span>Ikon Badge *</span>
            <div className="admin-badge-icon-options" role="radiogroup" aria-label="Pilih ikon badge">
              {BADGE_ICONS.map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={form.icon_name === value}
                  onClick={() => setField('icon_name', value)}
                  className={`admin-badge-icon-option ${form.icon_name === value ? 'is-selected' : ''}`}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="admin-field admin-badge-field-full"><span>Nama Badge *</span><input required maxLength={255} value={form.name} onChange={(event) => setField('name', event.target.value)} placeholder="Masukkan nama badge" /></label>

          <label className="admin-field admin-badge-field-full"><span>Deskripsi Badge *</span><textarea required maxLength={2000} rows={3} value={form.description} onChange={(event) => setField('description', event.target.value)} placeholder="Jelaskan pencapaian yang diwakili badge ini." /></label>

          <label className="admin-field"><span>Tingkatan (Level) *</span>
            <input type="number" min="1" max="100" required value={form.tier_level} onChange={(event) => setField('tier_level', event.target.value)} placeholder="Contoh: 1" />
          </label>

          <label className="admin-field"><span>Jenis Kriteria *</span>
            <select required value={form.criteria_type} onChange={(event) => setField('criteria_type', event.target.value)}>
              {CRITERIA_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <label className="admin-field"><span>Target Kriteria *</span>
            <input type="number" min="1" required value={form.criteria_target} onChange={(event) => setField('criteria_target', event.target.value)} placeholder="Masukkan jumlah minimal pencapaian" />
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
