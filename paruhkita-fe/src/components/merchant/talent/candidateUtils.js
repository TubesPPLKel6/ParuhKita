export const AVAILABILITY_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function initialsOf(name) {
  if (!name) return 'NA';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function educationLabel(candidate) {
  return [candidate?.degree_level, candidate?.major].filter(Boolean).join(' ') || 'Program studi belum diisi';
}

export function availabilityLabel(candidate) {
  const days = candidate?.availability_days || [];
  if (days.length === 0) return 'Ketersediaan belum diisi';

  const ordered = AVAILABILITY_DAYS.filter((day) => days.includes(day));
  const label = ordered.length === 7
    ? 'Setiap hari'
    : ordered.length > 3
      ? `${ordered.slice(0, 3).join(', ')}, +${ordered.length - 3} hari`
      : ordered.join(', ');

  const hours = Number(candidate?.weekly_hours || 0);
  return hours > 0 ? `${label} · ${hours} jam/minggu` : label;
}

export function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
