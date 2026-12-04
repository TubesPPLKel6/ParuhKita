import React from 'react';
import { Award, Crown, Shield, Star, Trophy, Zap } from 'lucide-react';
import { resolveStorageUrl } from '../../utils/assetUrl';

export const BADGE_COLORS = [
  { value: '#2563EB', label: 'Biru Ocean' },
  { value: '#D97706', label: 'Emas / Amber' },
  { value: '#059669', label: 'Hijau Emerald' },
  { value: '#7C3AED', label: 'Ungu Royal' },
  { value: '#DC2626', label: 'Merah Crimson' },
  { value: '#EA580C', label: 'Oranye' },
];

export const BADGE_ICONS = [
  { value: 'award', label: 'Medali', Icon: Award },
  { value: 'trophy', label: 'Piala', Icon: Trophy },
  { value: 'star', label: 'Bintang', Icon: Star },
  { value: 'shield', label: 'Perisai', Icon: Shield },
  { value: 'crown', label: 'Mahkota', Icon: Crown },
  { value: 'zap', label: 'Kilat', Icon: Zap },
];

const SIZES = {
  xs: { box: 18, icon: 10, radius: 6 },
  sm: { box: 28, icon: 14, radius: 8 },
  md: { box: 38, icon: 20, radius: 11 },
  lg: { box: 64, icon: 32, radius: 16 },
};

export function getBadgeIcon(iconName) {
  return BADGE_ICONS.find((item) => item.value === iconName)?.Icon || Award;
}

function tint(color) {
  if (/^#[0-9A-Fa-f]{6}$/.test(color || '')) return `${color}1F`;
  return '#EAF6FB';
}

export default function BadgeVisual({
  color = '#2563EB',
  iconName = 'award',
  iconPath = '',
  size = 'md',
  muted = false,
  solid = false,
  className = '',
}) {
  const style = SIZES[size] || SIZES.md;
  const Icon = getBadgeIcon(iconName);
  const legacySrc = !iconName && iconPath ? resolveStorageUrl(iconPath) : '';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      style={{
        width: style.box,
        height: style.box,
        borderRadius: style.radius,
        color: solid ? '#FFFFFF' : color,
        backgroundColor: solid ? color : tint(color),
        border: solid ? `1px solid ${color}` : `1px solid ${color}33`,
        opacity: muted ? 0.5 : 1,
        filter: muted ? 'grayscale(0.65)' : undefined,
      }}
    >
      {legacySrc ? (
        <img src={legacySrc} alt="" className="h-full w-full object-contain p-1" />
      ) : (
        <Icon style={{ width: style.icon, height: style.icon }} strokeWidth={2.2} />
      )}
    </span>
  );
}
