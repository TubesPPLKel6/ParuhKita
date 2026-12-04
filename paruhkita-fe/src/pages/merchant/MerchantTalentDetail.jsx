import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  FolderOpen,
  GraduationCap,
  Mail,
  Phone,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import api from '../../api/axios';
import MerchantShell from '../../components/merchant/MerchantShell';
import AddToShortlistModal from '../../components/merchant/talent/AddToShortlistModal';
import {
  availabilityLabel,
  educationLabel,
  formatFileSize,
  initialsOf,
} from '../../components/merchant/talent/candidateUtils';
import resolveStorageUrl from '../../utils/assetUrl';

function timeLabel(value) {
  if (!value) return '';
  return String(value).slice(0, 5);
}

function SectionCard({ title, icon: Icon, count, children, className = '' }) {
  return (
    <section className={`rounded-xl border border-pk-border bg-white p-5 shadow-2xs ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[14px] font-bold text-pk-navy">
          <Icon className="h-4 w-4 text-pk-primary" />
          {title}
        </h2>
        {typeof count === 'number' && (
          <span className="rounded-md bg-pk-soft px-2 py-0.5 text-[10.5px] font-bold text-pk-muted">{count}</span>
        )}
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function EmptyRow({ children }) {
  return (
    <p className="rounded-lg border border-dashed border-pk-border bg-pk-canvas/50 px-3.5 py-4 text-center text-[11.5px] italic text-pk-muted">
      {children}
    </p>
  );
}

export default function MerchantTalentDetail() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [shortlists, setShortlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [shortlistOpen, setShortlistOpen] = useState(false);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? '' : current));
    }, 4000);
  }, []);

  const loadShortlists = useCallback(async () => {
    try {
      const response = await api.get('/v1/merchant/shortlists');
      setShortlists(response.data?.data || []);
    } catch {
      setShortlists([]);
    }
  }, []);

  const loadCandidate = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/v1/merchant/talent-search/${studentId}`);
      setCandidate(response.data?.data || null);
    } catch (requestError) {
      setCandidate(null);
      setError(requestError.response?.data?.message || 'Profil kandidat tidak ditemukan atau tidak dapat diakses.');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadCandidate();
    loadShortlists();
  }, [loadCandidate, loadShortlists]);

  const handleAdded = (message) => {
    showNotice(message);
    loadCandidate();
    loadShortlists();
  };

  const photoUrl = candidate?.photo_url ? resolveStorageUrl(candidate.photo_url) : '';
  const portfolios = candidate?.portfolios || [];
  const projects = candidate?.portfolio_projects || [];
  const experiences = candidate?.experiences || [];
  const availabilities = candidate?.availabilities || [];
  const skills = candidate?.skills || [];

  return (
    <MerchantShell
      active="Cari Talenta"
      activeTopNav="Talenta"
      showTips={false}
      contentClassName="px-6 py-7 lg:px-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-medium text-pk-muted">
            <button
              type="button"
              onClick={() => navigate('/merchant/talent-search')}
              className="inline-flex items-center gap-1 text-pk-muted transition hover:text-pk-primary"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Cari Talenta</span>
            </button>
            <span className="text-pk-hint">/</span>
            <span>Detail Kandidat</span>
          </nav>
          <h1 className="mt-1.5 text-[25px] font-extrabold leading-tight tracking-tight text-pk-navy">Profil Kandidat</h1>
        </div>

        <div className="flex flex-col items-end gap-2.5">
          {notice && (
            <div
              role="status"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-semibold text-emerald-700 shadow-2xs"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{notice}</span>
            </div>
          )}
          <Link
            to="/merchant/shortlists"
            className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-white px-4 py-2.5 text-[12px] font-bold text-pk-navy shadow-2xs transition hover:bg-pk-soft"
          >
            <Bookmark className="h-4 w-4 text-pk-primary" />
            Shortlist Saya
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">
          <div className="h-40 animate-pulse rounded-xl border border-pk-border bg-white/70" />
          <div className="h-64 animate-pulse rounded-xl border border-pk-border bg-white/70" />
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-5 py-8 text-center">
          <p className="text-[13px] font-bold text-rose-700">{error}</p>
          <Link
            to="/merchant/talent-search"
            className="mt-3 inline-flex rounded-lg bg-pk-primary px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-pk-navy"
          >
            Kembali ke Pencarian
          </Link>
        </div>
      ) : candidate ? (
        <>
          {/* Kartu identitas */}
          <section className="mt-6 overflow-hidden rounded-xl border border-pk-border bg-white shadow-2xs">
            <div className="h-20 bg-gradient-to-r from-pk-navy via-pk-primary to-pk-cyan" />
            <div className="px-6 pb-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={`Foto ${candidate.name}`}
                      className="-mt-10 h-20 w-20 rounded-2xl border-4 border-white object-cover shadow-sm"
                    />
                  ) : (
                    <span className="-mt-10 flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-pk-primary text-[22px] font-extrabold text-white shadow-sm">
                      {initialsOf(candidate.name)}
                    </span>
                  )}
                  <div className="pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[20px] font-extrabold text-pk-navy">{candidate.name}</h2>
                      {candidate.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[10px] font-bold text-cyan-700">
                          <BadgeCheck className="h-3 w-3" /> Terverifikasi
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] font-semibold text-pk-body">{educationLabel(candidate)}</p>
                    <p className="text-[11.5px] text-pk-muted">{candidate.university || 'Kampus belum diisi'}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {candidate.email && (
                    <a
                      href={`mailto:${candidate.email}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-white px-3 py-2 text-[11.5px] font-semibold text-pk-body transition hover:bg-pk-soft"
                    >
                      <Mail className="h-3.5 w-3.5 text-pk-primary" /> Email
                    </a>
                  )}
                  {candidate.phone && (
                    <a
                      href={`tel:${candidate.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-pk-border bg-white px-3 py-2 text-[11.5px] font-semibold text-pk-body transition hover:bg-pk-soft"
                    >
                      <Phone className="h-3.5 w-3.5 text-pk-primary" /> {candidate.phone}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setShortlistOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B00] px-4 py-2 text-[11.5px] font-bold text-white shadow-xs transition hover:brightness-95"
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Tambah ke Shortlist
                  </button>
                </div>
              </div>

              <p className="mt-4 max-w-4xl text-[12px] leading-relaxed text-pk-muted">
                {candidate.bio || 'Kandidat belum menuliskan ringkasan profil.'}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border border-pk-border bg-pk-canvas/60 px-3 py-2.5">
                  <p className="text-[10px] font-medium text-pk-muted">IPK</p>
                  <p className="mt-0.5 text-[14px] font-extrabold text-pk-navy">{candidate.gpa || '-'}</p>
                </div>
                <div className="rounded-lg border border-pk-border bg-pk-canvas/60 px-3 py-2.5">
                  <p className="text-[10px] font-medium text-pk-muted">Pengalaman</p>
                  <p className="mt-0.5 text-[14px] font-extrabold text-pk-navy">{candidate.experience_count || 0}</p>
                </div>
                <div className="rounded-lg border border-pk-border bg-pk-canvas/60 px-3 py-2.5">
                  <p className="text-[10px] font-medium text-pk-muted">Portofolio</p>
                  <p className="mt-0.5 text-[14px] font-extrabold text-pk-navy">{candidate.portfolio_count || 0}</p>
                </div>
                <div className="rounded-lg border border-pk-border bg-pk-canvas/60 px-3 py-2.5">
                  <p className="text-[10px] font-medium text-pk-muted">Jam / minggu</p>
                  <p className="mt-0.5 text-[14px] font-extrabold text-pk-navy">{Number(candidate.weekly_hours || 0)}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {skills.length === 0 ? (
                  <span className="text-[11px] italic text-pk-hint">Belum mencantumkan keterampilan</span>
                ) : (
                  skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-[#DCEBFA] bg-[#EEF5FC] px-2.5 py-1 text-[11px] font-semibold text-pk-primary"
                    >
                      {skill}
                    </span>
                  ))
                )}
              </div>
            </div>
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <SectionCard title="Pendidikan" icon={GraduationCap}>
                <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-pk-muted">Kampus</dt>
                    <dd className="mt-0.5 text-[12.5px] font-semibold text-pk-body">{candidate.university || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-pk-muted">Fakultas</dt>
                    <dd className="mt-0.5 text-[12.5px] font-semibold text-pk-body">{candidate.faculty || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-pk-muted">Program Studi</dt>
                    <dd className="mt-0.5 text-[12.5px] font-semibold text-pk-body">{educationLabel(candidate)}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-pk-muted">Tahun Masuk / Lulus</dt>
                    <dd className="mt-0.5 text-[12.5px] font-semibold text-pk-body">
                      {candidate.entry_year || '-'} / {candidate.is_currently_studying ? 'Sedang menempuh' : candidate.graduation_year || '-'}
                    </dd>
                  </div>
                </dl>
              </SectionCard>

              <SectionCard title="Pengalaman Kerja & Organisasi" icon={BriefcaseBusiness} count={experiences.length}>
                {experiences.length === 0 ? (
                  <EmptyRow>Kandidat belum menambahkan pengalaman kerja.</EmptyRow>
                ) : (
                  <ol className="space-y-4">
                    {experiences.map((experience, index) => (
                      <li key={experience.id || `${experience.role}-${index}`} className="relative border-l-2 border-pk-border pl-4">
                        <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-pk-cyan" />
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[12.5px] font-bold text-pk-navy">{experience.role || 'Peran tidak diisi'}</p>
                          {experience.period && (
                            <span className="rounded-md bg-pk-soft px-2 py-0.5 text-[10px] font-semibold text-pk-muted">
                              {experience.period}
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] font-semibold text-pk-primary">{experience.company || '-'}</p>
                        {experience.description && (
                          <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-pk-muted">
                            {experience.description}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </SectionCard>

              <SectionCard title="Portofolio" icon={FolderOpen} count={candidate.portfolio_count || 0}>
                {portfolios.length === 0 && projects.length === 0 ? (
                  <EmptyRow>Kandidat belum mengunggah portofolio.</EmptyRow>
                ) : (
                  <div className="space-y-5">
                    {portfolios.length > 0 && (
                      <div>
                        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-pk-muted">Lampiran Portofolio</p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {portfolios.map((portfolio) => (
                            <a
                              key={portfolio.id}
                              href={resolveStorageUrl(portfolio.file_url)}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-start gap-3 rounded-lg border border-pk-border bg-pk-canvas/40 px-3.5 py-3 transition hover:border-pk-cyan hover:bg-white"
                            >
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EEF5FC] text-pk-primary">
                                <FileText className="h-4 w-4" />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-[12px] font-bold text-pk-navy">{portfolio.title}</span>
                                {portfolio.description && (
                                  <span className="mt-0.5 line-clamp-2 block text-[10.5px] text-pk-muted">
                                    {portfolio.description}
                                  </span>
                                )}
                                <span className="mt-0.5 block text-[10px] text-pk-hint">
                                  {formatFileSize(portfolio.file_size) || 'Lampiran'}
                                </span>
                              </span>
                              <ExternalLink className="ml-auto h-3.5 w-3.5 shrink-0 text-pk-muted" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {projects.length > 0 && (
                      <div>
                        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-pk-muted">Proyek & Karya</p>
                        <div className="space-y-2.5">
                          {projects.map((project, index) => (
                            <div
                              key={project.id || `${project.title}-${index}`}
                              className="rounded-lg border border-pk-border bg-white px-3.5 py-3"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[12px] font-bold text-pk-navy">{project.title}</p>
                                {project.category && (
                                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                    {project.category}
                                  </span>
                                )}
                                {project.period && (
                                  <span className="text-[10px] text-pk-muted">{project.period}</span>
                                )}
                              </div>
                              {project.description && (
                                <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-pk-muted">
                                  {project.description}
                                </p>
                              )}
                              {project.project_url && (
                                <a
                                  href={project.project_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-pk-primary hover:underline"
                                >
                                  Lihat proyek <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </SectionCard>
            </div>

            <div className="space-y-5">
              <SectionCard title="Ketersediaan Waktu" icon={CalendarDays}>
                <p className="mb-2.5 text-[11.5px] font-semibold text-pk-body">{availabilityLabel(candidate)}</p>
                {availabilities.length === 0 ? (
                  <EmptyRow>Kandidat belum mengisi ketersediaan waktu.</EmptyRow>
                ) : (
                  <ul className="divide-y divide-pk-border/70">
                    {availabilities.map((availability) => (
                      <li key={availability.id} className="flex items-center justify-between gap-3 py-2">
                        <span className="text-[11.5px] font-semibold text-pk-body">{availability.day_of_week}</span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-pk-muted">
                          <Clock className="h-3 w-3 text-pk-cyan" />
                          {timeLabel(availability.start_time)}–{timeLabel(availability.end_time)}
                          {availability.hours_per_day ? ` · ${Number(availability.hours_per_day)} jam` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>

              <SectionCard title="Daftar Shortlist" icon={Bookmark} count={(candidate.shortlists || []).length}>
                {(candidate.shortlists || []).length === 0 ? (
                  <EmptyRow>Kandidat ini belum disimpan di shortlist mana pun.</EmptyRow>
                ) : (
                  <ul className="space-y-2">
                    {candidate.shortlists.map((shortlist) => (
                      <li
                        key={`${shortlist.id}-${shortlist.item_id}`}
                        className="rounded-lg border border-pk-border bg-pk-canvas/40 px-3.5 py-2.5"
                      >
                        <p className="text-[11.5px] font-bold text-pk-navy">{shortlist.name}</p>
                        {shortlist.note && <p className="mt-0.5 text-[10.5px] leading-relaxed text-pk-muted">{shortlist.note}</p>}
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  to="/merchant/shortlists"
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-pk-primary transition hover:underline"
                >
                  Kelola shortlist <ExternalLink className="h-3 w-3" />
                </Link>
              </SectionCard>

              <div className="rounded-xl border border-[#DCEBFA] bg-[#EEF5FC] px-5 py-4">
                <Sparkles className="h-5 w-5 text-pk-gold" />
                <p className="mt-2 text-[12px] font-bold text-pk-navy">Tips menemukan kandidat tepat</p>
                <p className="mt-1 text-[11px] leading-relaxed text-pk-muted">
                  Bandingkan pengalaman, portofolio, dan ketersediaan waktu sebelum menambahkan catatan evaluasi.
                </p>
              </div>
            </div>
          </div>
        </>
      ) : null}

      <AddToShortlistModal
        open={shortlistOpen}
        student={candidate}
        shortlists={shortlists}
        onClose={() => setShortlistOpen(false)}
        onAdded={handleAdded}
        onShortlistsChanged={(createdShortlist) => {
          if (createdShortlist) {
            setShortlists((current) => [createdShortlist, ...current.filter((item) => item.id !== createdShortlist.id)]);
          }
        }}
      />
    </MerchantShell>
  );
}
