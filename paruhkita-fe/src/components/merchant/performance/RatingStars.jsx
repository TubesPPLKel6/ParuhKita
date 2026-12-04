import React from 'react';
import { Star } from 'lucide-react';

export default function RatingStars({ value = 0, onChange, size = 'h-4 w-4', showEmpty = true }) {
  const current = Number(value) || 0;

  return (
    <div className="inline-flex items-center gap-0.5" role={onChange ? 'radiogroup' : undefined} aria-label="Rating bintang">
      {[1, 2, 3, 4, 5].map((score) => {
        const filled = score <= current;
        const icon = (
          <Star className={`${size} ${filled ? 'fill-pk-gold text-pk-gold' : 'text-pk-border'}`} strokeWidth={1.8} />
        );

        if (!onChange) return <span key={score}>{icon}</span>;

        return (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={current === score}
            aria-label={`${score} bintang`}
            onClick={() => onChange(score)}
            className="rounded p-0.5 transition hover:scale-110"
          >
            {icon}
          </button>
        );
      })}
      {!showEmpty && current === 0 && <span className="ml-1 text-[10.5px] text-pk-muted">Belum dinilai</span>}
    </div>
  );
}
