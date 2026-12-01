export const COMMUNITY_CATEGORIES = [
  'F&B & Barista',
  'Retail & Kasir',
  'Kreatif & Digital',
  'Event & Kampus',
  'Admin & Edukasi',
  'Umum',
];

export const COMMUNITY_TOPICS = [
  'Review Tempat Kerja',
  'Tips Wawancara & CV',
  'Info Lowongan dari Teman',
  'Diskusi Upah & Hak Pekerja',
  'Pengalaman Kerja Pertama',
  'Keluhan & Solusi Masalah Kerja',
];

export function formatRelativeDate(value) {
  if (!value) return '-';
  try {
    return new Date(value).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return value;
  }
}
