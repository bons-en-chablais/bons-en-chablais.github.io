import type { BallState, Category, PassTiming, Play, Step, Token, Vec } from '../types';

export const uid = () => Math.random().toString(36).slice(2, 10);

type Spot = [string, number, number];

const ATTACK: Spot[] = [
  ['AG', 0.8, 3.0],
  ['ARG', 4.6, 10.4],
  ['DC', 10, 12],
  ['ARD', 15.4, 10.4],
  ['AD', 19.2, 3.0],
  ['PV', 10.2, 6.5],
];

const DEF_60: Spot[] = [
  ['1', 2.6, 2.7],
  ['2', 4.3, 5.1],
  ['3', 7.7, 6.7],
  ['4', 12.3, 6.7],
  ['5', 15.7, 5.1],
  ['6', 17.4, 2.7],
];

const DEF_51: Spot[] = [
  ['1', 2.6, 2.7],
  ['2', 4.6, 5.5],
  ['3', 8.2, 6.7],
  ['4', 11.8, 6.7],
  ['5', 15.4, 5.5],
  ['A', 10, 9.6],
];

export type Formation = 'attaque-60' | 'attaque-51' | 'attaque-seule' | 'defense-60' | 'defense-51' | 'vide';

export const FORMATIONS: { id: Formation; label: string; hint: string }[] = [
  { id: 'attaque-60', label: 'Attaque contre 6-0', hint: '6 attaquants, défense alignée + gardien' },
  { id: 'attaque-51', label: 'Attaque contre 5-1', hint: '6 attaquants, défense avec avancé + gardien' },
  { id: 'defense-60', label: 'Défense 6-0', hint: 'Bloc 6-0, attaque adverse en face' },
  { id: 'defense-51', label: 'Défense 5-1', hint: 'Bloc 5-1, attaque adverse en face' },
  { id: 'attaque-seule', label: 'Attaque seule', hint: '6 attaquants, aucun défenseur' },
  { id: 'vide', label: 'Terrain vide', hint: 'Ajoutez vos joueurs vous-même' },
];

interface Built {
  tokens: Token[];
  positions: Record<string, Vec>;
  byLabel: Record<string, string>;
}

const build = (formation: Formation): Built => {
  const tokens: Token[] = [];
  const positions: Record<string, Vec> = {};
  const byLabel: Record<string, string> = {};
  const add = (spots: Spot[], team: 'A' | 'B', prefix: string) =>
    spots.forEach(([label, x, y]) => {
      const id = `${prefix}${label}`;
      tokens.push({ id, kind: 'player', team, label, auto: team === 'B' ? true : undefined });
      positions[id] = { x, y };
      byLabel[`${prefix}${label}`] = id;
    });
  if (formation === 'vide') return { tokens, positions, byLabel };
  add(ATTACK, 'A', 'a');
  if (formation === 'attaque-60' || formation === 'defense-60') add(DEF_60, 'B', 'd');
  if (formation === 'attaque-51' || formation === 'defense-51') add(DEF_51, 'B', 'd');
  if (formation !== 'attaque-seule') {
    tokens.push({ id: 'gk', kind: 'goalkeeper', team: 'B', label: 'G', auto: true });
    positions.gk = { x: 10, y: 0.7 };
  }
  return { tokens, positions, byLabel };
};

const baseStep = (positions: Record<string, Vec>, ball: BallState): Step => ({
  id: uid(),
  duration: 1.5,
  positions,
  curves: {},
  ball,
  passTiming: 'milieu',
  easing: 'fluide',
  note: '',
});

export const createPlay = (title: string, category: Category, formation: Formation, description = ''): Play => {
  const { tokens, positions } = build(formation);
  const now = Date.now();
  return {
    id: uid(),
    title,
    category,
    description,
    tokens,
    steps: [baseStep(positions, tokens.some((t) => t.id === 'aDC') ? { holder: 'aDC' } : { holder: null, pos: { x: 10, y: 13 } })],
    createdAt: now,
    updatedAt: now,
  };
};

/* ---------- Construction des exemples ---------- */

interface Move {
  dur?: number;
  note?: string;
  ball?: string | Vec;
  pass?: PassTiming;
  screens?: string[];
  /** label → [x, y] ou [x, y, cx, cy] (avec point de contrôle) */
  to: Record<string, number[]>;
}

const scripted = (id: string, title: string, category: Category, formation: Formation, description: string, note0: string, moves: Move[], auto = false): Play => {
  const play = createPlay(title, category, formation, description);
  play.id = id;
  if (!auto) play.tokens.forEach((t) => delete t.auto);
  play.steps[0].note = note0;
  for (const m of moves) {
    const prev = play.steps[play.steps.length - 1];
    const s = baseStep(structuredClone(prev.positions), structuredClone(prev.ball));
    s.duration = m.dur ?? 1.4;
    s.note = m.note ?? '';
    s.passTiming = m.pass ?? 'milieu';
    if (m.screens) s.screens = m.screens;
    for (const [id, v] of Object.entries(m.to)) {
      s.positions[id] = { x: v[0], y: v[1] };
      if (v.length === 4) s.curves[id] = { x: v[2], y: v[3] };
    }
    if (m.ball !== undefined) s.ball = typeof m.ball === 'string' ? { holder: m.ball } : { holder: null, pos: m.ball };
    play.steps.push(s);
  }
  return play;
};

const META: Record<string, Partial<Play>> = {
  'exemple-croise-simple': { phase: 'attaque-placee', force: '6c6', code: 'CROISÉ', inMatch: true },
  'exemple-bloc-pivot': { phase: 'attaque-placee', force: '6c6', code: 'BLOC', inMatch: true },
  'exemple-defense-60': { phase: 'defense-placee', force: '6c6', code: '6-0' },
  'exemple-defense-51': { phase: 'defense-placee', force: '6c6', code: '5-1' },
};

export const samplePlays = (): Play[] => {
  const list = baseSamples();
  list.splice(1, 0, blocPivot());
  return list.map((p) => Object.assign(p, META[p.id] ?? {}));
};

/** Exemple montrant les conventions : écran du pivot, dribble, tir. */
const blocPivot = () =>
  scripted(
    'exemple-bloc-pivot',
    'Bloc du pivot pour l’arrière gauche',
    'attaque',
    'attaque-60',
    'Le pivot vient bloquer le n°3 ; l’arrière gauche attaque l’intervalle 2-3 balle en main et tire. Si le n°2 ferme, passe à l’ailier gauche.',
    'Balle au demi-centre, le pivot est côté droit.',
    [
      {
        dur: 1.3,
        note: 'Passe à l’ARG, le pivot remonte vers le n°3.',
        ball: 'aARG',
        to: { aPV: [10.8, 7.3], aARG: [5.2, 10.8] },
      },
      {
        dur: 1.0,
        note: 'Bloc du pivot sur le n°3 (barre ⊥).',
        screens: ['aPV'],
        to: { aPV: [8.3, 7.5, 9.6, 8.0] },
      },
      {
        dur: 1.3,
        note: 'L’ARG attaque l’intervalle 2-3 en dribble, dans le dos du bloc.',
        to: { aARG: [6.9, 8.6, 5.5, 9.6] },
      },
      { dur: 0.6, note: 'Tir à 8 m.', ball: { x: 9.0, y: -0.3 }, pass: 'debut', to: {} },
    ],
    true,
  );

const baseSamples = (): Play[] => [
  scripted(
    'exemple-croise-simple',
    'Croisé simple',
    'attaque',
    'attaque-60',
    "Le demi-centre fixe l'intervalle 4-5, l'arrière droit croise dans son dos et attaque l'intervalle 3-4 libéré.",
    'Mise en place : balle au demi-centre.',
    [
      {
        dur: 1.4,
        note: 'DC engage en diagonale vers l’intervalle 4-5.',
        to: { aDC: [12.6, 9.4, 11.6, 11.2], aARD: [15.8, 11.6] },
      },
      {
        dur: 1.2,
        note: 'Croisé : ARD passe dans le dos du DC et reçoit la balle.',
        ball: 'aARD',
        pass: 'fin',
        to: { aDC: [14, 8.4], aARD: [10.6, 10.2, 13.6, 11.8] },
      },
      {
        dur: 1.0,
        note: 'ARD attaque l’intervalle 3-4, le pivot bloque le n°3.',
        to: { aARD: [10.4, 8.1], aPV: [9.6, 6.3] },
      },
      { dur: 0.6, note: 'Tir !', ball: { x: 9.3, y: -0.3 }, pass: 'debut', to: {} },
    ],
    true,
  ),
  scripted(
    'exemple-defense-60',
    'Défense 6-0 : glissements',
    'defense',
    'defense-60',
    'Défense à plat : sortie sur le porteur, les partenaires glissent et ferment l’intervalle intérieur.',
    'Bloc aligné sur 6 m, bras hauts.',
    [
      {
        dur: 1.3,
        note: 'Passe à l’ARD : le n°5 sort au contact, le n°4 ferme l’intérieur.',
        ball: 'aARD',
        to: { d5: [15.2, 7.4], d4: [12.9, 6.6], d3: [9.4, 6.6], d2: [5.6, 5.8] },
      },
      {
        dur: 1.3,
        note: 'Passe à l’AD : le n°6 sort, tout le bloc glisse côté balle.',
        ball: 'aAD',
        to: { d6: [18.0, 4.3], d5: [16.3, 5.3], d4: [13.8, 6.5], d3: [10.6, 6.6], d2: [7.2, 6.5], d1: [3.6, 4.6] },
      },
      {
        dur: 1.5,
        note: 'Retour au centre : on se replace, on reste compact.',
        ball: 'aDC',
        to: { d6: [17.4, 2.7], d5: [15.7, 5.1], d4: [12.3, 7.6], d3: [8.6, 6.8], d2: [4.3, 5.1], d1: [2.6, 2.7] },
      },
    ],
  ),
  scripted(
    'exemple-defense-51',
    'Défense 5-1 : avancé chasseur',
    'defense',
    'defense-51',
    "L'avancé perturbe la circulation de balle et dissuade la passe vers le demi-centre.",
    "L'avancé se place devant le DC.",
    [
      {
        dur: 1.3,
        note: 'Passe à l’ARG : l’avancé coupe la ligne de passe de retour.',
        ball: 'aARG',
        to: { dA: [8, 10.2, 9.6, 10.6], d2: [5, 7.2], d3: [7.4, 6.7] },
      },
      {
        dur: 1.3,
        note: 'Passe au DC : l’avancé presse, le n°3 et le n°4 resserrent.',
        ball: 'aDC',
        to: { dA: [10, 10.8, 9, 11], d2: [4.6, 5.5], d3: [8.6, 6.8], d4: [11.4, 6.8] },
      },
    ],
  ),
];
