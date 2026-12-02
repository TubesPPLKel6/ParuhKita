const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const STATUS_META = {
  pending: {
    label: 'Menunggu Verifikasi',
    pillClass: 'border-amber-200 bg-amber-50 text-amber-800',
    dotClass: 'bg-amber-500',
  },
  revision_requested: {
    label: 'Perlu Revisi',
    pillClass: 'border-orange-200 bg-orange-50 text-orange-700',
    dotClass: 'bg-orange-500',
  },
  verified: {
    label: 'Terverifikasi',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
  },
};

function parseDate(value) {
  if (!value) return null;
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function formatDateLabel(value, options = {}) {
  const date = parseDate(value);
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: options.shortMonth ? 'short' : 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDayLabel(value) {
  const date = parseDate(value);
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
}

export function formatMonthLabel(value) {
  if (!value) return '-';
  const [year, month] = String(value).split('-');
  const monthIndex = Number(month) - 1;
  if (!MONTH_NAMES[monthIndex] || !year) return value;
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

export function formatDurationLabel(value) {
  const duration = Number(value) || 0;
  const formatted = duration.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${formatted} jam`;
}

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function statusMeta(status) {
  return STATUS_META[status] || {
    label: status || 'Tidak diketahui',
    pillClass: 'border-slate-200 bg-slate-100 text-slate-600',
    dotClass: 'bg-slate-400',
  };
}

export function logbookErrorText(error) {
  const validationErrors = error.response?.data?.errors;
  return (
    (validationErrors && Object.values(validationErrors).flat()[0])
    || error.response?.data?.message
    || (error.request ? 'Tidak dapat terhubung ke server.' : error.message)
    || 'Terjadi kesalahan. Silakan coba lagi.'
  );
}
