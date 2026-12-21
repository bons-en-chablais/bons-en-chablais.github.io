import { memo } from 'react';
import { COURT_H, COURT_W, PATHS, VIEW } from '../lib/court';

/** Demi-terrain de handball dessiné en SVG (unités = mètres). */
export const Court = memo(function Court({ uid, light }: { uid: string; light?: boolean }) {
  if (light) return <LightCourt />;
  return (
    <g>
      <defs>
        <linearGradient id={`floor-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b82c4" />
          <stop offset="1" stopColor="#2f6fb0" />
        </linearGradient>
        <pattern id={`net-${uid}`} width="0.3" height="0.3" patternUnits="userSpaceOnUse">
          <path d="M0 0 L0.3 0.3 M0.3 0 L0 0.3" stroke="#ffffff" strokeWidth="0.03" opacity="0.6" />
        </pattern>
      </defs>
      <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill="#1e3a5f" />
      <rect x={0} y={0} width={COURT_W} height={COURT_H} fill={`url(#floor-${uid})`} />
      <path d={PATHS.nineArea} fill="#c0504d" opacity={0.78} />
      <path d={PATHS.sixMeters} fill="#2a5f9e" />
      <g fill="none" stroke="#fff" strokeWidth={0.08} strokeLinecap="round">
        <rect x={0} y={0} width={COURT_W} height={COURT_H} />
        <path d={PATHS.sixMeters} />
        <path d={PATHS.nineMeters} strokeDasharray="0.35 0.3" />
        <path d={PATHS.sevenMeters} />
        <path d={PATHS.fourMeters} />
        <path d={PATHS.centerArc} opacity={0.6} />
      </g>
      <rect x={8.5} y={-1} width={3} height={1} fill={`url(#net-${uid})`} />
      <path d={PATHS.goal} fill="none" stroke="#f8fafc" strokeWidth={0.16} strokeLinejoin="round" />
      <path d="M8.5 0 L8.5 -1 L11.5 -1 L11.5 0" fill="none" stroke="#ef4444" strokeWidth={0.16} strokeDasharray="0.2 0.2" />
    </g>
  );
});

/** Version claire, économe en encre, pour l'impression. */
function LightCourt() {
  return (
    <g>
      <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill="#fff" />
      <rect x={0} y={0} width={COURT_W} height={COURT_H} fill="#f8fafc" />
      <path d={PATHS.nineArea} fill="#fde2e1" />
      <path d={PATHS.sixMeters} fill="#e0ecff" />
      <g fill="none" stroke="#1e3a8a" strokeWidth={0.08} strokeLinecap="round">
        <rect x={0} y={0} width={COURT_W} height={COURT_H} />
        <path d={PATHS.sixMeters} />
        <path d={PATHS.nineMeters} strokeDasharray="0.35 0.3" />
        <path d={PATHS.sevenMeters} />
        <path d={PATHS.fourMeters} />
        <path d={PATHS.centerArc} opacity={0.6} />
      </g>
      <path d={PATHS.goal} fill="none" stroke="#0f172a" strokeWidth={0.16} strokeLinejoin="round" />
    </g>
  );
}
