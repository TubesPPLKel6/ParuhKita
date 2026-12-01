export const EDUCATION_CATEGORIES = [
  { key: 'all', label: 'Semua Materi', shortLabel: 'Semua' },
  { key: 'pembuatan_cv', label: 'Pembuatan CV', shortLabel: 'Pembuatan CV' },
  { key: 'pengembangan_portofolio', label: 'Pengembangan Portofolio', shortLabel: 'Portofolio' },
  { key: 'wawancara', label: 'Wawancara Kerja', shortLabel: 'Wawancara' },
  { key: 'komunikasi_profesional', label: 'Komunikasi Profesional', shortLabel: 'Komunikasi' },
  { key: 'hak_pekerja', label: 'Hak Pekerja', shortLabel: 'Hak Pekerja' },
];

export const CATEGORY_OPTIONS = EDUCATION_CATEGORIES.filter((item) => item.key !== 'all');

export const FORMAT_LABELS = {
  artikel: 'Artikel',
  video: 'Video',
  checklist: 'Checklist',
};

export const LEVEL_LABELS = {
  pemula: 'Pemula',
  menengah: 'Menengah',
  lanjutan: 'Lanjutan',
};

export const PROGRESS_BADGES = {
  not_started: {
    label: 'Belum Dipelajari',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  in_progress: {
    label: 'Sedang Dipelajari',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  completed: {
    label: 'Selesai',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const CATEGORY_STYLES = {
  pembuatan_cv: 'bg-[#CAF0F8] text-[#023E8A] border-[#00B4D8]/30',
  pengembangan_portofolio: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  wawancara: 'bg-amber-50 text-amber-800 border-amber-200',
  komunikasi_profesional: 'bg-sky-50 text-sky-700 border-sky-200',
  hak_pekerja: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};
