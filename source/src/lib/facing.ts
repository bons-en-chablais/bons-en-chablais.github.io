import type { Play, Step, Vec } from '../types';

/*
 * Orientation du corps des joueurs (le petit chevron autour du jeton) :
 *  - défenseurs et gardiens regardent le ballon ;
 *  - le porteur regarde le but ;
 *  - un attaquant qui court regarde où il va ;
 *  - un pivot (zone 6-9 m, dans l'axe) se place perpendiculaire à la ligne des 6 m, côté ballon ;
 *  - les autres attaquants partagent leur regard entre le but et le ballon.
 * Une orientation posée à la main dans une étape remplace l'automatique.
 */

export const DEG = Math.PI / 180;
const GOAL: Vec = { x: 10, y: 0 };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ang = (a: Vec, b: Vec) => Math.atan2(b.y - a.y, b.x - a.x);
/** écart signé le plus court entre deux angles */
export const angleDiff = (a: number, b: number) => {
  let d = (a - b) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return d;
};
export const lerpAngle = (a: number, b: number, t: number) => a + angleDiff(b, a) * t;

/** Point le plus proche sur la ligne de but (poteaux à 8,5 et 11,5 m). */
const goalPoint = (p: Vec): Vec => ({ x: clamp(p.x, 8.5, 11.5), y: 0 });
/** Distance à la cage : 6 = ligne des 6 m, 9 = ligne des 9 m. */
export const goalDist = (p: Vec) => Math.hypot(p.x - goalPoint(p).x, p.y);

const isPivotLabel = (l: string) => /^(PV|P|PIV|3)$/i.test(l.trim());

export function autoFacing(
  play: Play,
  positions: Record<string, Vec>,
  ball: Vec | null,
  holder: string | null,
  /** positions un court instant avant (pour la direction de course) */
  before?: Record<string, Vec> | null,
  dt = 0.12,
): Record<string, number> {
  const out: Record<string, number> = {};
  const attackers = play.tokens.filter((t) => t.team === 'A' && t.kind === 'player');
  for (const t of play.tokens) {
    if (t.kind === 'cone') continue;
    const p = positions[t.id];
    if (!p) continue;

    if (t.team !== 'A' || t.kind === 'goalkeeper') {
      // défenseur / gardien : il regarde le ballon (sinon l'attaquant le plus proche)
      let target = ball;
      if (!target || Math.hypot(target.x - p.x, target.y - p.y) < 0.15) {
        const near = attackers.map((a) => positions[a.id]).filter(Boolean).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        target = near ?? { x: p.x, y: p.y + 5 };
      }
      out[t.id] = ang(p, target);
      continue;
    }

    const q = before?.[t.id];
    if (q) {
      const vx = (p.x - q.x) / dt;
      const vy = (p.y - q.y) / dt;
      if (Math.hypot(vx, vy) > 1.4) {
        out[t.id] = Math.atan2(vy, vx);
        continue;
      }
    }
    if (holder === t.id) {
      out[t.id] = ang(p, GOAL);
      continue;
    }
    const gd = goalDist(p);
    if (gd > 5.8 && gd < 9.2 && (isPivotLabel(t.label) || (p.x > 5 && p.x < 15))) {
      // pivot : perpendiculaire à la ligne des 6 m, tourné côté ballon
      const g = goalPoint(p);
      let nx = (p.x - g.x) / gd;
      let ny = p.y / gd;
      if (ball && (ball.x - p.x) * nx + (ball.y - p.y) * ny < 0) (nx = -nx), (ny = -ny);
      out[t.id] = Math.atan2(ny, nx);
      continue;
    }
    const toGoal = ang(p, GOAL);
    out[t.id] = ball ? lerpAngle(toGoal, ang(p, ball), 0.5) : toGoal;
  }
  return out;
}

/** Combine l'orientation automatique avec celle posée à la main dans les étapes. */
export function mergeFacing(auto: Record<string, number>, prev: Step | null, cur: Step, t: number): Record<string, number> {
  if (!cur.facing && !prev?.facing) return auto;
  const out = { ...auto };
  for (const id in auto) {
    const m1 = cur.facing?.[id];
    const m0 = prev?.facing?.[id];
    if (m1 === undefined && m0 === undefined) continue;
    const a1 = m1 !== undefined ? m1 * DEG : auto[id];
    if (!prev || t >= 1) {
      out[id] = a1;
      continue;
    }
    const a0 = m0 !== undefined ? m0 * DEG : auto[id];
    out[id] = lerpAngle(a0, a1, t);
  }
  return out;
}
