import type { Play, Vec } from '../types';

/*
 * « Intelligence » défensive : chaque défenseur automatique a un poste de base (sa position au
 * placement de départ) et réagit au ballon selon les principes d'une défense de zone :
 *  1. le bloc glisse latéralement côté ballon ;
 *  2. le défenseur le plus proche du porteur sort au contact, entre le porteur et le but ;
 *  3. ses partenaires proches ferment l'intervalle intérieur (aide) ;
 *  4. les défenseurs éloignés reculent sur leur 6 m ;
 *  5. un pivot est pris en charge par le défenseur le plus proche, côté ballon ;
 *  6. un avancé (5-1, 3-2-1…) suit le ballon latéralement pour gêner la circulation ;
 *  7. le gardien se place sur la bissectrice ballon / but.
 * Tout est continu (pondérations douces) pour que l'animation reste fluide.
 */

const PL = 8.5;
const PR = 11.5;
const R = 6;
const ARC = (Math.PI / 2) * R;
export const LINE_LEN = 2 * ARC + (PR - PL);
const MID = LINE_LEN / 2;
const GOAL: Vec = { x: 10, y: 0 };
const MIN_DEPTH = 0.4; // distance minimale à la zone des 6 m
const SPACING = 1.15; // écart minimal entre deux défenseurs

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const gauss = (x: number, w: number) => Math.exp(-((x / w) ** 2));
const lerpV = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Coordonnées « zone » : s = abscisse le long de la ligne des 6 m (0 → 21,85 m), d = distance au-delà de la ligne. */
export function toZone(p: Vec) {
  const y = Math.max(p.y, 0.001);
  if (p.x < PL) {
    const dx = p.x - PL;
    return { s: (Math.PI - Math.atan2(y, dx)) * R, d: Math.hypot(dx, y) - R };
  }
  if (p.x > PR) {
    const dx = p.x - PR;
    return { s: ARC + (PR - PL) + (Math.PI / 2 - Math.atan2(y, dx)) * R, d: Math.hypot(dx, y) - R };
  }
  return { s: ARC + (p.x - PL), d: y - R };
}

export function fromZone(s: number, d: number): Vec {
  s = clamp(s, 0, LINE_LEN);
  const r = R + d;
  let p: Vec;
  if (s < ARC) {
    const th = Math.PI - s / R;
    p = { x: PL + r * Math.cos(th), y: r * Math.sin(th) };
  } else if (s <= ARC + (PR - PL)) {
    p = { x: PL + (s - ARC), y: R + d };
  } else {
    const th = Math.PI / 2 - (s - ARC - (PR - PL)) / R;
    p = { x: PR + r * Math.cos(th), y: r * Math.sin(th) };
  }
  return { x: clamp(p.x, 0.4, 19.6), y: clamp(p.y, 0.4, 19.5) };
}

/** Garde un point hors de la zone et à une profondeur maximale. */
const keepOut = (p: Vec, maxDepth: number): Vec => {
  const z = toZone(p);
  if (z.d < MIN_DEPTH) return fromZone(z.s, MIN_DEPTH);
  if (z.d > maxDepth) return fromZone(z.s, maxDepth);
  return { x: clamp(p.x, 0.4, 19.6), y: clamp(p.y, 0.4, 19.5) };
};

export const hasAuto = (play: Play) => play.tokens.some((t) => t.auto);

export const AI_LEVELS: [number, string][] = [
  [0.6, 'Prudente'],
  [1, 'Normale'],
  [1.35, 'Agressive'],
];

/** Positions des défenseurs automatiques pour un état donné (positions de base + ballon). */
export function autoDefense(play: Play, base: Record<string, Vec>, ball: Vec | null): Record<string, Vec> {
  const autos = play.tokens.filter((t) => t.auto && t.kind !== 'cone' && base[t.id]);
  if (!autos.length) return base;
  const res = { ...base };
  const home = play.steps[0].positions;
  const level = play.aiLevel ?? 1;
  const b = ball ?? { x: 10, y: 12 };
  const bz = toZone(b);
  // menace : 1 jusqu'à 9 m, ~0,8 à 9,7 m, 0 au-delà de 12,5 m
  const threat = clamp01(1 - (bz.d - 3) / 3.5);
  // le ballon dans la zone (tir) : plus de sortie
  const active = clamp01((bz.d + 0.3) / 0.8);

  for (const t of autos)
    if (t.kind === 'goalkeeper') res[t.id] = { x: 10 + clamp((b.x - 10) * 0.14, -1.2, 1.2), y: 0.7 + 0.25 * threat };

  const field = autos.filter((t) => t.kind === 'player' && home[t.id]);
  if (!field.length) return res;

  /* 1. glissement du bloc côté ballon */
  const slide = clamp((bz.s - MID) * 0.22, -2.4, 2.4) * (0.45 + 0.55 * threat);
  const ds = field.map((t) => {
    const z = toZone(home[t.id]);
    const adv = z.d > 2.2;
    const edge = clamp(Math.min(z.s, LINE_LEN - z.s) / 4, 0.25, 1); // les ailes glissent moins
    let s = z.s + slide * edge;
    if (adv) s = z.s + (bz.s - z.s) * 0.45 * (0.5 + 0.5 * threat); // 6. l'avancé suit le ballon
    return { id: t.id, s, d: Math.max(MIN_DEPTH, z.d), homeD: Math.max(MIN_DEPTH, z.d), adv, c: 0 };
  });

  /* 2. qui sort sur le porteur ? pondération douce selon la distance */
  const dist = ds.map((x) => Math.hypot(fromZone(x.s, x.d).x - b.x, fromZone(x.s, x.d).y - b.y));
  const dmin = Math.min(...dist);
  // un seul défenseur sort : la responsabilité est partagée (et passe de l'un à l'autre en douceur)
  const g = dist.map((v) => gauss(v - dmin, 0.9) ** 3);
  const gSum = g.reduce((a, v) => a + v, 0) || 1;
  ds.forEach((x, i) => (x.c = (g[i] / gSum) * active));
  const wSum = ds.reduce((a, x) => a + x.c ** 4, 0) || 1;
  const sR = ds.reduce((a, x) => a + x.s * x.c ** 4, 0) / wSum;

  /* 3 & 4. aide intérieure et recul des défenseurs éloignés */
  for (const x of ds) {
    if (x.adv) continue;
    const help = (1 - x.c) * gauss(x.s - sR, 3) * threat;
    x.s += clamp(sR - x.s, -1, 1) * 0.9 * help;
    x.d += 0.35 * help;
    x.d = Math.max(MIN_DEPTH, x.d - 0.3 * threat * (1 - help) * (1 - x.c));
  }

  /* 5. prise en charge du pivot */
  const pivots = play.tokens
    .filter((t) => t.team === 'A' && t.kind === 'player' && !t.auto && base[t.id])
    .map((t) => ({ p: base[t.id], z: toZone(base[t.id]) }))
    .filter((v) => v.z.d > -0.5 && v.z.d < 2.6 && Math.hypot(v.p.x - b.x, v.p.y - b.y) > 1.3);
  for (const pv of pivots) {
    const ts = pv.z.s + Math.sign(bz.s - pv.z.s || 1) * 0.9; // côté ballon, au contact
    const td = clamp(pv.z.d - 0.15, MIN_DEPTH, 2.2);
    for (const x of ds) {
      if (x.adv) continue;
      const pull = gauss(x.s - pv.z.s, 1.8) * (1 - x.c) * 0.65;
      x.s += (ts - x.s) * pull;
      x.d += (td - x.d) * pull;
    }
  }

  /* 2 (suite). sortie : entre le porteur et le but */
  const dir = { x: GOAL.x - b.x, y: GOAL.y - b.y };
  const len = Math.hypot(dir.x, dir.y) || 1;
  const contact = { x: b.x + (dir.x / len) * 1.05, y: b.y + (dir.y / len) * 1.05 };
  const out = ds.map((x) => {
    const k = clamp(threat * level, 0, 0.95) * x.c;
    return { id: x.id, p: keepOut(lerpV(fromZone(x.s, x.d), contact, k), x.homeD + 4), maxD: x.homeD + 4, c: x.c };
  });

  /* séparation : on évite que deux défenseurs se chevauchent */
  for (let it = 0; it < 4; it++)
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i];
        const o = out[j];
        let dx = o.p.x - a.p.x;
        let dy = o.p.y - a.p.y;
        let dd = Math.hypot(dx, dy);
        if (dd >= SPACING) continue;
        if (dd < 1e-3) ((dx = 1), (dy = 0), (dd = 1));
        const push = (SPACING - dd) / 2;
        const wa = 1 - a.c * 0.8;
        const wo = 1 - o.c * 0.8;
        const tot = wa + wo || 1;
        a.p = keepOut({ x: a.p.x - (dx / dd) * push * 2 * (wa / tot), y: a.p.y - (dy / dd) * push * 2 * (wa / tot) }, a.maxD);
        o.p = keepOut({ x: o.p.x + (dx / dd) * push * 2 * (wo / tot), y: o.p.y + (dy / dd) * push * 2 * (wo / tot) }, o.maxD);
      }

  /* pas de chevauchement avec les attaquants (le défenseur se décale, l'attaquant ne bouge pas) */
  const attackers = play.tokens.filter((t) => t.team === 'A' && t.kind !== 'cone' && !t.auto && base[t.id]).map((t) => base[t.id]);
  for (const o of out)
    for (const a of attackers) {
      const dx = o.p.x - a.x;
      const dy = o.p.y - a.y;
      const dd = Math.hypot(dx, dy);
      if (dd >= 1.0 || dd < 1e-3) continue;
      o.p = keepOut({ x: a.x + (dx / dd) * 1.0, y: a.y + (dy / dd) * 1.0 }, o.maxD);
    }

  for (const o of out) res[o.id] = { x: +o.p.x.toFixed(3), y: +o.p.y.toFixed(3) };
  return res;
}
