import React from 'react';
import BadgeVisual from '../badges/BadgeVisual';

const SIZES = {
  xs: { pill: 'gap-1 px-1.5 py-0.5 text-[9px]', visual: 'xs' },
  sm: { pill: 'gap-1.5 px-2.5 py-1 text-[10.5px]', visual: 'sm' },
  md: { pill: 'gap-2 px-3 py-1.5 text-xs', visual: 'md' },
};

function tint(color) {
  if (/^#[0-9A-Fa-f]{6}$/.test(color || '')) return `${color}1A`;
  return '#FEF3C7';
}

export default function RankPill({
  rank,
  size = 'sm',
  showName = true,
  showTier = true,
  solid = false,
  className = '',
}) {
  if (!rank) return null;

  const style = SIZES[size] || SIZES.sm;
  const color = rank.color || '#D97706';
  const foregroundColor = solid ? '#FFFFFF' : color;

  return (
    <span
      title={rank.name || rank.criteria_label}
      className={`inline-flex w-fit items-center rounded-full border font-bold ${style.pill} ${className}`}
      style={{
        color: foregroundColor,
        backgroundColor: solid ? color : tint(color),
        borderColor: solid ? 'rgba(255, 255, 255, 0.8)' : `${color}55`,
      }}
    >
      <BadgeVisual
        color={foregroundColor}
        iconName={rank.icon_name}
        iconPath={rank.icon_path || rank.icon_url}
        size={style.visual}
      />
      {showName && <span className="max-w-[140px] truncate">{rank.name}</span>}
      {showTier && rank.tier_level ? (
        <span
          className="shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] font-extrabold"
          style={{
            backgroundColor: solid ? 'rgba(255, 255, 255, 0.2)' : `${color}24`,
            color: foregroundColor,
          }}
        >
          Lv {rank.tier_level}
        </span>
      ) : null}
    </span>
  );
}
