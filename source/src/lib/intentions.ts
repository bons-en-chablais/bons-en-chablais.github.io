import type { Famille, IntentionId } from '../content/types';
import type { Play, Step, Vec } from '../types';
import { goalDist } from './facing';

/** Les 9 intentions défensives du cahier, en version courte pour le terrain. */
export const INTENT_META: Record<IntentionId, { n: number; court: string; famille: Famille }> = {
  harceler: { n: 1, court: 'Harceler', famille: 'perturber' },
  dissuader: { n: 2, court: 'Dissuader', famille: 'perturber' },
  excentrer: { n: 3, court: 'Excentrer', famille: 'perturber' },
  neutraliser: { n: 4, court: 'Neutraliser', famille: 'proteger' },
  aider: { n: 5, court: 'Aider', famille: 'proteger' },
  contrer: { n: 6, court: 'Contrer', famille: 'proteger' },
  glisser: { n: 7, court: 'Glisser', famille: 'proteger' },
  intercepter: { n: 8, court: 'Intercepter', famille: 'recuperer' },
  subtiliser: { n: 9, court: 'Subtiliser', famille: 'recuperer' },
};

export const INTENT_IDS = Object.keys(INTENT_META) as IntentionId[];

export const FAMILY_COLORS: Record<Famille, string> = {
  perturber: '#C0392B',
  proteger: '#1F6FB2',
  recuperer: '#1E8449',
};

export const FAMILY_LABELS: Record<Famille, string> = {
  perturber: 'Perturber',
  proteger: 'Protéger',
  recuperer: 'Récupérer',
};

export const intentColor = (id: IntentionId) => FAMILY_COLORS[INTENT_META[id].famille];

const d2 = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Lecture de l'arbre de décision du cahier pour les défenseurs automatiques :
 * sur le porteur → harceler / excentrer / neutraliser / contrer ;
 * sur un non-porteur → intercepter / dissuader / aider / glisser.
 */
export function autoIntents(
  play: Play,
  positions: Record<string, Vec>,
  ball: Vec | null,
  holder: string | null,
  ctx: { passing: boolean; shot: boolean },
): Record<string, IntentionId> {
  const out: Record<string, IntentionId> = {};
  const autos = play.tokens.filter((t) => t.auto && t.kind === 'player' && positions[t.id]);
  if (!autos.length) return out;
  const allDef = play.tokens.filter((t) => t.team === 'B' && t.kind === 'player' && positions[t.id]);
  const attackers = play.tokens.filter((t) => t.team === 'A' && t.kind === 'player' && positions[t.id]);

  if (ctx.passing && ball) {
    const near = autos.map((t) => ({ t, d: d2(positions[t.id], ball) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 1.8) out[near.t.id] = 'intercepter';
  }

  const carrier = holder && attackers.some((a) => a.id === holder) ? positions[holder] : null;
  if (!carrier) {
    for (const t of autos) out[t.id] ??= 'glisser';
    return out;
  }

  const dc = allDef.map((t) => ({ t, d: d2(positions[t.id], carrier) })).sort((a, b) => a.d - b.d)[0];
  const pdc = positions[dc.t.id];

  for (const t of autos) {
    if (out[t.id]) continue;
    const p = positions[t.id];
    if (t.id === dc.t.id) {
      const inside = Math.abs(p.x - 10) < Math.abs(carrier.x - 10) - 0.35;
      if (ctx.shot) out[t.id] = 'contrer';
      else if (inside && Math.abs(carrier.x - 10) > 2.5 && dc.d < 2.6) out[t.id] = 'excentrer';
      else if (goalDist(p) >= 8.2) out[t.id] = 'harceler';
      else out[t.id] = 'neutraliser';
      continue;
    }
    if (Math.abs(p.x - pdc.x) < 3.4 && goalDist(p) < goalDist(pdc) - 0.3 && d2(p, pdc) < 4) {
      out[t.id] = 'aider';
      continue;
    }
    const opp = attackers
      .filter((a) => a.id !== holder)
      .map((a) => ({ a, d: d2(positions[a.id], p) }))
      .sort((x, y) => x.d - y.d)[0];
    if (opp && opp.d < 2.4 && d2(positions[opp.a.id], carrier) < 7.5) out[t.id] = 'dissuader';
    else out[t.id] = 'glisser';
  }
  return out;
}

/** Intentions à afficher : celles posées à la main dans l'étape, puis celles des défenseurs automatiques. */
export function shownIntents(auto: Record<string, IntentionId>, step: Step): Record<string, IntentionId> {
  return step.intents ? { ...auto, ...step.intents } : auto;
}
