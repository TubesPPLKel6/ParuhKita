import React from 'react';

export default function BrandMark({ className = 'h-8 w-8' }) {
  return <img src="/brand-mark.svg" alt="" aria-hidden="true" className={`block shrink-0 object-contain ${className}`} />;
}
