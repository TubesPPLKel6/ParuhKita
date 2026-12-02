import React from 'react';
import { statusMeta } from '../../utils/logbookFormat';

export default function LogbookStatusPill({ status, label, className = '' }) {
  const meta = statusMeta(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold leading-none ${meta.pillClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {label || meta.label}
    </span>
  );
}
