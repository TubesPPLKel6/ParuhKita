import React from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  BookmarkCheck,
  BriefcaseBusiness,
  CalendarDays,
  FolderOpen,
  UserPlus,
} from 'lucide-react';
import resolveStorageUrl from '../../../utils/assetUrl';
import { availabilityLabel, educationLabel, initialsOf } from './candidateUtils';

export default function CandidateCard({ candidate, onAddToShortlist }) {
  const photoUrl = candidate.photo_url ? resolveStorageUrl(candidate.photo_url) : '';
  const skills = candidate.skills || [];
  const extraSkills = Math.max(0, skills.length - 4);
  const shortlistCount = (candidate.shortlists || []).length;

  return (
    <article className="flex h-full flex-col rounded-xl border border-pk-border bg-white p-5 shadow-2xs transition hover:border-pk-cyan/70 hover:shadow-sm">
      <div className="flex items-start gap-3">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`Foto ${candidate.name}`}
            className="h-12 w-12 shrink-0 rounded-full border border-pk-border object-cover"
          />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pk-primary to-pk-cyan text-[13px] font-bold text-white">
            {initialsOf(candidate.name)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/merchant/talent-search/${candidate.id}`}
                  className="truncate text-[14px] font-extrabold text-pk-navy transition hover:text-pk-primary"
                >
                  {candidate.name}
                </Link>
                {candidate.is_verified && (
                  <BadgeCheck className="h-4 w-4 shrink-0 text-pk-cyan" aria-label="Mahasiswa terverifikasi" />
                )}
              </div>
              <p className="mt-0.5 truncate text-[11.5px] font-semibold text-pk-body">{educationLabel(candidate)}</p>
              <p className="truncate text-[11px] text-pk-muted">{candidate.university || 'Kampus belum diisi'}</p>
            </div>

            {shortlistCount > 0 && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-1 text-[10px] font-bold text-emerald-700"
                title={`Tersimpan di ${shortlistCount} shortlist`}
              >
                <BookmarkCheck className="h-3 w-3" />
                {shortlistCount}
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 min-h-[32px] text-[11.5px] leading-relaxed text-pk-muted">
        {candidate.bio || 'Kandidat belum menuliskan ringkasan profil.'}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {skills.length === 0 ? (
          <span className="text-[11px] italic text-pk-hint">Belum mencantumkan keterampilan</span>
        ) : (
          <>
            {skills.slice(0, 4).map((skill) => (
              <span
                key={skill}
                className="rounded-md border border-[#DCEBFA] bg-[#EEF5FC] px-2 py-0.5 text-[10.5px] font-semibold text-pk-primary"
              >
                {skill}
              </span>
            ))}
            {extraSkills > 0 && (
              <span className="rounded-md border border-pk-border bg-pk-canvas px-2 py-0.5 text-[10.5px] font-semibold text-pk-muted">
                +{extraSkills}
              </span>
            )}
          </>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border border-pk-border/70 bg-pk-canvas/70 px-2 py-2.5 text-center">
        <div>
          <BriefcaseBusiness className="mx-auto h-3.5 w-3.5 text-pk-primary" />
          <p className="mt-1 text-[12px] font-extrabold text-pk-navy">{candidate.experience_count || 0}</p>
          <p className="text-[9.5px] font-medium text-pk-muted">Pengalaman</p>
        </div>
        <div className="border-x border-pk-border/70">
          <FolderOpen className="mx-auto h-3.5 w-3.5 text-pk-primary" />
          <p className="mt-1 text-[12px] font-extrabold text-pk-navy">{candidate.portfolio_count || 0}</p>
          <p className="text-[9.5px] font-medium text-pk-muted">Portofolio</p>
        </div>
        <div>
          <CalendarDays className="mx-auto h-3.5 w-3.5 text-pk-primary" />
          <p className="mt-1 text-[12px] font-extrabold text-pk-navy">{Number(candidate.weekly_hours || 0)}</p>
          <p className="text-[9.5px] font-medium text-pk-muted">Jam / minggu</p>
        </div>
      </div>

      <p className="mt-2.5 flex items-start gap-1.5 text-[10.8px] leading-snug text-pk-muted">
        <CalendarDays className="mt-0.5 h-3 w-3 shrink-0 text-pk-cyan" />
        <span>{availabilityLabel(candidate)}</span>
      </p>

      <div className="mt-auto flex items-center gap-2 pt-4">
        <Link
          to={`/merchant/talent-search/${candidate.id}`}
          className="inline-flex flex-1 items-center justify-center rounded-lg border border-pk-border bg-white px-3 py-2 text-[11.5px] font-semibold text-pk-navy transition hover:bg-pk-soft"
        >
          Lihat Profil
        </Link>
        <button
          type="button"
          onClick={() => onAddToShortlist?.(candidate)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-pk-primary px-3 py-2 text-[11.5px] font-bold text-white transition hover:bg-pk-navy"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Shortlist
        </button>
      </div>
    </article>
  );
}
