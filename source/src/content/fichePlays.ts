/**
 * Animations des 15 fiches pratiques du cahier.
 * Coordonnées écrites comme dans le document (TikZ : x ∈ [-10,10], but en y = 0),
 * converties sur le terrain de l'application par `tf`.
 */
import type { Category, Drawing, DrawingType, PassTiming, Phase, Play, Step, Token, Vec } from '../types';
import type { IntentionId } from './types';

type Pt = [number, number];
type Role = 'att' | 'def' | 'gk';

interface StepSpec {
  d?: number;
  note: string;
  mv?: Record<string, Pt>;
  /** milieu de course (courbe) */
  via?: Record<string, Pt>;
  /** porteur, ou point où le ballon est libre */
  ball?: string | Pt;
  timing?: PassTiming;
  intents?: Record<string, IntentionId>;
  screens?: string[];
}

interface DSpec {
  type: DrawingType;
  pts: Pt[];
  color?: string;
  dashed?: boolean;
  text?: string;
  from?: number;
  to?: number;
}

interface Spec {
  n: number;
  title: string;
  category: Category;
  phase: Phase;
  force: string;
  description: string;
  tf?: (p: Pt) => Vec;
  players: [string, Role, Pt][];
  /** défenseurs (et gardien) pilotés par l'intelligence de jeu */
  auto?: boolean;
  ball: string;
  note0: string;
  steps: StepSpec[];
  drawings?: DSpec[];
}

const demi = ([x, y]: Pt): Vec => ({ x: +(x + 10).toFixed(2), y: +y.toFixed(2) });
const shift =
  (dx: number, dy: number) =>
  ([x, y]: Pt): Vec => ({ x: +(x + dx).toFixed(2), y: +(y + dy).toFixed(2) });

const WHITE = '#ffffff';
const RED = '#ef4444';
const GREEN = '#22c55e';
const YELLOW = '#facc15';

function build(s: Spec): Play {
  const tf = s.tf ?? demi;
  const tokens: Token[] = s.players.map(([label, role]) => ({
    id: label,
    kind: role === 'gk' ? 'goalkeeper' : 'player',
    team: role === 'att' ? 'A' : 'B',
    label,
    auto: role === 'gk' || (s.auto && role === 'def') ? true : undefined,
  }));
  const pos0: Record<string, Vec> = Object.fromEntries(s.players.map(([l, , p]) => [l, tf(p)]));
  const ballOf = (b: string | Pt) => (typeof b === 'string' ? { holder: b } : { holder: null, pos: tf(b) });
  const steps: Step[] = [
    { id: `f${s.n}-0`, duration: 1.5, positions: pos0, curves: {}, ball: ballOf(s.ball), passTiming: 'milieu', easing: 'fluide', note: s.note0 },
  ];
  s.steps.forEach((st, i) => {
    const prev = steps[steps.length - 1];
    const positions = { ...prev.positions };
    const curves: Record<string, Vec> = {};
    for (const [id, p] of Object.entries(st.mv ?? {})) positions[id] = tf(p);
    for (const [id, m] of Object.entries(st.via ?? {})) {
      const a = prev.positions[id];
      const b = positions[id];
      const mid = tf(m);
      curves[id] = { x: +(2 * mid.x - (a.x + b.x) / 2).toFixed(2), y: +(2 * mid.y - (a.y + b.y) / 2).toFixed(2) };
    }
    steps.push({
      id: `f${s.n}-${i + 1}`,
      duration: st.d ?? 1.3,
      positions,
      curves,
      ball: st.ball !== undefined ? ballOf(st.ball) : { ...prev.ball },
      passTiming: st.timing ?? 'milieu',
      easing: 'fluide',
      note: st.note,
      intents: st.intents,
      screens: st.screens,
    });
  });
  const drawings: Drawing[] = (s.drawings ?? []).map((d, i) => ({
    id: `f${s.n}-d${i}`,
    type: d.type,
    points: d.pts.map(tf),
    color: d.color ?? WHITE,
    dashed: d.dashed,
    text: d.text,
    from: d.from ?? 0,
    to: d.to,
  }));
  return {
    id: `fiche-${s.n}`,
    title: s.title,
    category: s.category,
    phase: s.phase,
    force: s.force,
    description: s.description,
    tokens,
    steps,
    drawings,
    fiche: s.n,
    createdAt: 0,
    updatedAt: 0,
  };
}

/* ---------- Placements types (coordonnées du document) ---------- */

const ATT7: [string, Role, Pt][] = [
  ['AL', 'att', [-9.2, 3]],
  ['A1', 'att', [-5.4, 10.4]],
  ['A2', 'att', [-2, 11]],
  ['A3', 'att', [2, 11]],
  ['A4', 'att', [5.4, 10.4]],
  ['AD', 'att', [9.2, 3]],
  ['P', 'att', [0, 6.6]],
];
const DEF06: [string, Role, Pt][] = [
  ['D1', 'def', [-7.4, 2.7]],
  ['D2', 'def', [-5.7, 5.1]],
  ['D3', 'def', [-2.3, 6.7]],
  ['D4', 'def', [2.3, 6.7]],
  ['D5', 'def', [5.7, 5.1]],
  ['D6', 'def', [7.4, 2.7]],
];
const GB: [string, Role, Pt] = ['GB', 'gk', [0, 0.8]];
/** tir dans le but, x = position latérale (−1,5 → 1,5) */
const but = (x: number): Pt => [x, 0.25];

const SPECS: Spec[] = [
  {
    n: 1,
    title: 'Harceler : pressing à la réception',
    category: 'defense',
    phase: 'pressing',
    force: '3c3',
    description: 'Le défenseur sort pendant la passe et arrive au contact au moment où le ballon touche les mains du receveur.',
    players: [
      ['A1', 'att', [-6, 9]],
      ['A2', 'att', [0, 9.2]],
      ['A3', 'att', [6, 9]],
      ['D1', 'def', [-6, 6.4]],
      ['D2', 'def', [0, 6.4]],
      ['D3', 'def', [6, 6.4]],
      GB,
    ],
    ball: 'A1',
    note0: 'A1 a le ballon. Les trois défenseurs attendent sur leur ligne, orientés vers le ballon.',
    steps: [
      { d: 1.2, note: 'Passe vers A2 : D2 part au moment où le ballon quitte les mains de A1.', ball: 'A2', mv: { D2: [-0.2, 7.6], D1: [-5.6, 6.6] }, intents: { D2: 'harceler' } },
      { d: 0.8, note: 'À la réception : distance de combat (un bras + un pas), bras vers le ballon. A2 doit se débarrasser vite du ballon.', mv: { D2: [0.15, 8.1] }, intents: { D2: 'harceler' } },
      { d: 1.3, note: 'Passe vers A3 : D2 recule sur sa ligne, D3 sort à son tour pendant la passe.', ball: 'A3', mv: { D2: [0.3, 6.6], D3: [5.8, 7.9] }, intents: { D3: 'harceler' } },
    ],
  },
  {
    n: 2,
    title: 'Dissuader : la passe interdite',
    category: 'defense',
    phase: 'defense-placee',
    force: '4c4',
    description: 'Carré de 15 m : chaque défenseur coupe la ligne de passe de son attaquant. Une passe renoncée vaut 2 points pour la défense.',
    tf: shift(2.5, 3.5),
    players: [
      ['A1', 'att', [0, 0]],
      ['A2', 'att', [15, 0]],
      ['A3', 'att', [15, 15]],
      ['A4', 'att', [0, 15]],
      ['D1', 'def', [3.7, 7.5]],
      ['D2', 'def', [7.5, 3.7]],
      ['D3', 'def', [11.3, 7.5]],
      ['D4', 'def', [7.5, 11.3]],
    ],
    ball: 'A1',
    note0: 'A1 a le ballon. Ses deux partenaires proches sont A2 et A4.',
    steps: [
      { d: 1.2, note: 'D2 se place sur la ligne A1 → A2, D1 sur la ligne A1 → A4 : les deux passes courtes sont coupées.', mv: { D2: [7.5, 0.9], D1: [0.9, 7.5] }, intents: { D1: 'dissuader', D2: 'dissuader' } },
      { d: 1.0, note: 'A1 renonce : 2 points pour la défense. Il n’a plus que la passe longue.', mv: { A1: [0.6, 0.6] } },
      { d: 1.4, note: 'Passe longue vers A3 : D3 et D4 coupent à leur tour ses lignes de passe, D1 et D2 reviennent au centre.', ball: 'A3', mv: { D3: [14.1, 7.5], D4: [7.5, 14.1], D1: [3.7, 7.5], D2: [7.5, 3.7] }, intents: { D3: 'dissuader', D4: 'dissuader' } },
    ],
    drawings: [
      { type: 'rect', pts: [[0, 0], [15, 15]], color: WHITE, dashed: true },
      { type: 'ligne', pts: [[7.5, 7.5], [7.5, 0]], color: RED, from: 1, to: 2 },
      { type: 'texte', pts: [[9.8, 4]], text: 'passe coupée', color: RED, from: 1, to: 2 },
    ],
  },
  {
    n: 3,
    title: 'Excentrer : le couloir',
    category: 'defense',
    phase: 'defense-placee',
    force: '1c1',
    description: 'Couloir de 6 m × 10 m. Le défenseur ferme l’axe central (demi-retrait côté intérieur) et envoie l’attaquant vers l’extérieur.',
    tf: shift(7, 6),
    players: [
      ['A', 'att', [3, 9.6]],
      ['D', 'def', [3, 7.2]],
      ['GB', 'gk', [3, -5.2]],
    ],
    ball: 'A',
    note0: 'L’attaquant part du fond du couloir avec le ballon. Le défenseur l’attend dans l’axe.',
    steps: [
      { d: 1.0, note: 'D se décale côté axe (demi-retrait) : il ferme l’intérieur avant même le duel.', mv: { A: [3.2, 8.3], D: [2.7, 7.3] }, intents: { D: 'excentrer' } },
      { d: 1.2, note: 'L’attaquant ne peut pas passer par l’axe : il est envoyé vers l’extérieur. D l’accompagne sans croiser les jambes.', mv: { A: [4.7, 6.1], D: [3.8, 5.5] }, via: { A: [4.2, 7.4] }, intents: { D: 'excentrer' } },
      { d: 0.8, note: 'Tir excentré, angle fermé : avantage au gardien.', mv: { A: [5.1, 5.0] }, ball: [4.2, -5.8], intents: { D: 'excentrer' } },
    ],
    drawings: [
      { type: 'rect', pts: [[0, 0], [6, 10]], color: WHITE },
      { type: 'rect', pts: [[2, 0], [4, 10]], color: RED },
      { type: 'texte', pts: [[3, 0.7]], text: 'axe central', color: WHITE },
      { type: 'texte', pts: [[1, 4.4]], text: 'ext.', color: WHITE },
      { type: 'texte', pts: [[5, 4.4]], text: 'ext.', color: WHITE },
    ],
  },
  {
    n: 4,
    title: 'Neutraliser : gagner la zone',
    category: 'defense',
    phase: 'defense-placee',
    force: '1c1',
    description: 'Le défenseur avance au contact et repousse l’attaquant derrière sa ligne de départ, sans faute.',
    players: [
      ['A', 'att', [0, 10.4]],
      ['D', 'def', [0, 6.8]],
      GB,
    ],
    ball: 'A',
    note0: 'L’attaquant part de la ligne de départ et a 5 secondes pour franchir la ligne de tir.',
    steps: [
      { d: 1.1, note: 'L’attaquant s’engage. D avance au contact : corps-obstacle, bassin bas, mains ouvertes.', mv: { A: [0.4, 8.5], D: [0.2, 7.6] }, intents: { D: 'neutraliser' } },
      { d: 1.2, note: 'D gagne du terrain vers l’avant : l’attaquant recule.', mv: { A: [0.3, 9.7], D: [0.2, 8.8] }, intents: { D: 'neutraliser' } },
      { d: 0.9, note: 'Repoussé derrière la ligne de départ : duel gagné, sans faute.', mv: { A: [0.2, 10.8], D: [0.1, 9.3] }, intents: { D: 'neutraliser' } },
    ],
    drawings: [
      { type: 'ligne', pts: [[-3, 10], [3, 10]], color: YELLOW, dashed: true },
      { type: 'texte', pts: [[0, 11.6]], text: 'ligne de départ', color: YELLOW },
      { type: 'rect', pts: [[-3, 4], [3, 10]], color: WHITE, dashed: true },
    ],
  },
  {
    n: 5,
    title: 'Aider / couvrir : le glissement d’aide',
    category: 'defense',
    phase: 'defense-placee',
    force: '3c3',
    description: 'Quand un partenaire est battu, le voisin ferme le couloir du porteur ; le suivant couvre son secteur.',
    players: [
      ['A1', 'att', [-6, 9.5]],
      ['A2', 'att', [5, 9.5]],
      ['P', 'att', [0, 6.8]],
      ['D1', 'def', [-5.8, 7.8]],
      ['D2', 'def', [5, 6.4]],
      ['D3', 'def', [1.2, 6.2]],
      GB,
    ],
    ball: 'A1',
    note0: 'D1 est sorti sur A1. D3 défend le pivot, D2 surveille A2.',
    steps: [
      { d: 1.1, note: 'A1 élimine D1 par l’intérieur en dribble.', mv: { A1: [-3.4, 8.1], D1: [-5.2, 6.9] }, via: { A1: [-4.5, 9.2] } },
      { d: 1.0, note: 'D3 annonce « aide », quitte le pivot et ferme le couloir de A1.', mv: { A1: [-2.6, 7.6], D3: [-1.6, 6.4], D1: [-4.4, 5.4] }, intents: { D3: 'aider', D1: 'glisser' } },
      { d: 1.1, note: 'Couverture : D2 glisse et prend le pivot laissé libre, D1 se replace à côté de D3.', mv: { D2: [1.2, 6.1], D1: [-3.9, 6.0], A1: [-3.2, 8.4] }, intents: { D3: 'neutraliser', D2: 'aider' } },
    ],
    drawings: [{ type: 'texte', pts: [[-2.4, 4.6]], text: 'aide', color: RED, from: 2 }],
  },
  {
    n: 6,
    title: 'Contrer : contre et gardien',
    category: 'defense',
    phase: 'defense-placee',
    force: '1c1',
    description: 'Le défenseur sort au bon moment et lève les bras à l’appel du tireur, en lien avec son gardien.',
    players: [
      ['A1', 'att', [-5, 10]],
      ['A2', 'att', [5, 10]],
      ['D', 'def', [0, 6.2]],
      GB,
    ],
    ball: 'A1',
    note0: 'Deux files de tireurs à 9 m, un défenseur sur les 6 m, un gardien.',
    steps: [
      { d: 1.1, note: 'A1 prend son élan vers l’axe. D sort d’un pas, sans se jeter.', mv: { A1: [-1, 9.6], D: [-0.3, 7.5] }, via: { A1: [-3, 9.4] }, intents: { D: 'contrer' } },
      { d: 0.6, note: 'Appel du tireur : D lève les bras à ce moment-là, ni avant ni après.', mv: { A1: [-0.6, 9.1], D: [-0.4, 7.9] }, ball: [-0.45, 8.35], timing: 'fin', intents: { D: 'contrer' } },
      { d: 0.8, note: 'Ballon contré. Variante : D ferme un côté et oriente le tir vers le côté fort du gardien.', ball: [1.6, 9.6], intents: { D: 'contrer' } },
    ],
  },
  {
    n: 7,
    title: 'S’aligner / glisser : la ligne de quatre',
    category: 'defense',
    phase: 'defense-placee',
    force: '4c4',
    description: 'Le bloc se déplace d’un seul mouvement, du côté du ballon, sans laisser d’intervalle.',
    players: [
      ['A1', 'att', [-8, 10]],
      ['A2', 'att', [-2.5, 10]],
      ['A3', 'att', [2.5, 10]],
      ['A4', 'att', [8, 10]],
      ['D1', 'def', [-6, 6.4]],
      ['D2', 'def', [-2, 6.3]],
      ['D3', 'def', [2, 6.3]],
      ['D4', 'def', [6, 6.4]],
      GB,
    ],
    ball: 'A2',
    note0: 'Quatre défenseurs en ligne, même largeur d’intervalle.',
    steps: [
      {
        d: 1.3,
        note: 'Passe vers A1 : tout le bloc glisse en pas chassés. D1 sort sur le porteur, D4 côté faible se place en aide.',
        ball: 'A1',
        mv: { D1: [-7.6, 7.4], D2: [-4.5, 6.2], D3: [-0.6, 6.2], D4: [3.4, 6.3] },
        intents: { D1: 'neutraliser', D2: 'glisser', D3: 'glisser', D4: 'aider' },
      },
      { d: 1.3, note: 'Retour vers A2 : la ligne repart d’un bloc, sans traverser le ballon.', ball: 'A2', mv: { D1: [-6, 6.4], D2: [-2.2, 7.3], D3: [2, 6.3], D4: [6, 6.4] }, intents: { D2: 'neutraliser', D1: 'glisser', D3: 'glisser', D4: 'glisser' } },
      {
        d: 1.3,
        note: 'Passe vers A3 : glissement à droite. Aucun trou : la passe ne traverse pas la ligne.',
        ball: 'A3',
        mv: { D1: [-3.6, 6.2], D2: [0.2, 6.2], D3: [2.6, 7.3], D4: [6.4, 6.4] },
        intents: { D3: 'neutraliser', D1: 'aider', D2: 'glisser', D4: 'glisser' },
      },
    ],
  },
  {
    n: 8,
    title: 'Intercepter : quatre contre deux',
    category: 'defense',
    phase: 'defense-placee',
    force: '4c2',
    description: 'Cercle de 12 m : deux défenseurs partent au moment de la passe pour couper la trajectoire, sans laisser de trou.',
    tf: ([x, y]) => ({ x: +(x + 10).toFixed(2), y: +(12 - y).toFixed(2) }),
    players: [
      ['A1', 'att', [0, 6]],
      ['A2', 'att', [6, 0]],
      ['A3', 'att', [0, -6]],
      ['A4', 'att', [-6, 0]],
      ['D1', 'def', [-1.5, 1.5]],
      ['D2', 'def', [1.5, -1.5]],
    ],
    ball: 'A1',
    note0: 'Quatre attaquants sur le cercle, deux défenseurs au centre. Regarder le ballon, pas la passe.',
    steps: [
      { d: 1.2, note: 'Passe A1 → A4 : les défenseurs se décalent ensemble côté ballon.', ball: 'A4', mv: { D1: [-2.2, 0.6], D2: [0.4, -1.8] } },
      {
        d: 1.1,
        note: 'A4 tente A3 : D2 part au moment de la passe et coupe la trajectoire. Interception !',
        ball: 'D2',
        timing: 'fin',
        mv: { D2: [-2.9, -2.9], D1: [-0.6, 0.6] },
        intents: { D2: 'intercepter' },
      },
    ],
    drawings: [
      { type: 'cercle', pts: [[0, 0], [6, 0]], color: WHITE, dashed: true },
      { type: 'texte', pts: [[-3.6, -4.2]], text: 'interception', color: RED, from: 2 },
    ],
  },
  {
    n: 9,
    title: 'Subtiliser : la prise sur le dribble',
    category: 'defense',
    phase: 'defense-placee',
    force: '1c1',
    description: 'Couloir de 5 m × 12 m : le défenseur accompagne le dribbleur et prend le ballon au rebond, sans toucher le corps.',
    tf: shift(7.5, 6),
    players: [
      ['A', 'att', [2.5, 10.8]],
      ['D', 'def', [2.5, 8]],
      ['GB', 'gk', [2.5, -5.2]],
    ],
    ball: 'A',
    note0: 'L’attaquant doit traverser le couloir en dribblant.',
    steps: [
      { d: 1.2, note: 'L’attaquant dribble. D accompagne en reculant, à distance, sans plonger.', mv: { A: [2.8, 8.4], D: [2.6, 6.8] }, intents: { D: 'subtiliser' } },
      { d: 0.8, note: 'Au moment du rebond, D avance la main côté ballon, main ouverte.', mv: { A: [2.9, 7.4], D: [2.8, 6.2] }, intents: { D: 'subtiliser' } },
      { d: 0.7, note: 'Ballon pris proprement, sans arracher ni toucher le corps.', ball: 'D', timing: 'debut', mv: { D: [2.7, 5.9] }, intents: { D: 'subtiliser' } },
    ],
    drawings: [
      { type: 'rect', pts: [[0, 0], [5, 12]], color: WHITE },
      { type: 'texte', pts: [[4.3, 9.6]], text: 'dribble', color: WHITE },
      { type: 'texte', pts: [[0.9, 6.8]], text: 'prise', color: RED, from: 2 },
    ],
  },
  {
    n: 10,
    title: 'La 0-6 : glissement et sortie',
    category: 'defense',
    phase: 'defense-placee',
    force: '7c6',
    description: 'Dès qu’un arrière reçoit à 9 m, son défenseur sort ; le voisin glisse pour couvrir ; le pivot est pris à deux.',
    players: [...ATT7, ...DEF06, GB],
    ball: 'A1',
    note0: '0-6 de référence : six défenseurs alignés, un par intervalle.',
    steps: [
      {
        d: 1.3,
        note: 'A2 reçoit : D3 annonce « je sors » et sort sur lui. D4 glisse et couvre derrière en prenant le pivot.',
        ball: 'A2',
        mv: { D3: [-1.9, 8.7], D4: [1.0, 6.4], D2: [-4.6, 6.1], D5: [4.9, 5.6] },
        intents: { D3: 'harceler', D4: 'aider', D2: 'glisser', D5: 'glisser' },
      },
      {
        d: 1.3,
        note: 'Passe vers A3 : D4 sort à son tour, D3 rentre et prend le pivot, D5 couvre. Jamais deux défenseurs sur le porteur.',
        ball: 'A3',
        mv: { D3: [-0.9, 6.4], D4: [1.9, 8.7], D5: [3.9, 6.2], D2: [-5.4, 5.2] },
        intents: { D4: 'harceler', D3: 'aider', D5: 'aider', D2: 'glisser' },
      },
      {
        d: 1.3,
        note: 'Passe vers A4 : D5 sort, D4 revient couvrir, D6 glisse. La ligne suit le ballon.',
        ball: 'A4',
        mv: { D4: [2.5, 6.6], D5: [5.0, 8.5], D6: [7.0, 3.8], D3: [-0.7, 6.4] },
        intents: { D5: 'harceler', D4: 'aider', D6: 'glisser', D3: 'glisser' },
      },
    ],
    drawings: [{ type: 'texte', pts: [[-4.2, 4.3]], text: 'glisse', color: RED, from: 1, to: 1 }],
  },
  {
    n: 11,
    title: 'Attaquer la 0-6',
    category: 'attaque',
    phase: 'attaque-placee',
    force: '7c6',
    description: 'Écarter, fixer, renverser et conclure : renversement A4 → A1 → AL contre une 0-6 qui glisse (défense automatique).',
    players: [...ATT7, ...DEF06, GB],
    auto: true,
    ball: 'A4',
    note0: 'Toute la largeur est occupée : les ailiers collés à la touche, le pivot entre deux défenseurs.',
    steps: [
      { d: 1.0, note: 'A4 fixe son défenseur : la défense glisse côté droit.', mv: { A4: [4.5, 9.0] } },
      { d: 1.3, note: 'Renversement : passe tendue vers A1, au-dessus du bloc qui a glissé.', ball: 'A1', mv: { A4: [5.4, 10.4] } },
      { d: 1.0, note: 'A1 attaque l’intervalle et fixe à son tour.', mv: { A1: [-4.6, 9.0], AL: [-9.0, 3.6] } },
      { d: 1.0, note: 'Passe à l’ailier : le défenseur côté faible n’a pas eu le temps de revenir.', ball: 'AL', mv: { AL: [-8.6, 4.4] } },
      { d: 0.8, note: 'Tir de l’aile, dans l’espace laissé libre.', mv: { AL: [-7.9, 4.7] }, ball: but(-1.1) },
    ],
    drawings: [
      { type: 'texte', pts: [[0, 13.2]], text: 'renversement A4 → A1 → AL', color: YELLOW, from: 1, to: 3 },
      { type: 'zone', pts: [[-10, 1.4], [-7.8, 3.2], [-7.2, 6.6], [-10, 6.6]], color: RED, from: 3, to: 4 },
    ],
  },
  {
    n: 12,
    title: 'Attaquer la 1-5 (zone et mixte)',
    category: 'attaque',
    phase: 'attaque-placee',
    force: '7c6',
    description: 'Jouer dans l’intervalle derrière l’avancé : le pivot s’y déplace, le ballon y arrive par une passe tendue.',
    players: [
      ...ATT7,
      ['D1', 'def', [-7.4, 2.7]],
      ['D2', 'def', [-5.4, 5.5]],
      ['D3', 'def', [-1.8, 6.7]],
      ['D4', 'def', [1.8, 6.7]],
      ['D5', 'def', [5.4, 5.5]],
      ['D0', 'def', [0, 9.4]],
      GB,
    ],
    auto: true,
    ball: 'A2',
    note0: 'Un avancé (D0) flotte devant, cinq défenseurs en ligne derrière lui.',
    steps: [
      { d: 1.2, note: 'Passe vers A1 : l’avancé suit le ballon. Le pivot se déplace dans l’intervalle derrière lui.', ball: 'A1', mv: { P: [-2.6, 7.6] }, via: { P: [-1.4, 6.9] } },
      { d: 1.0, note: 'Passe tendue au pivot, dans le dos de l’avancé (jamais dans ses pieds).', ball: 'P' },
      { d: 0.8, note: 'Le pivot se retourne et tire.', mv: { P: [-2.2, 7.1] }, ball: but(-0.8) },
    ],
    drawings: [
      { type: 'zone', pts: [[-4.4, 6.9], [-0.8, 6.9], [-0.4, 8.9], [-4.6, 8.9]], color: RED, from: 1, to: 2 },
      { type: 'texte', pts: [[-2.5, 4.6]], text: 'derrière l’avancé', color: WHITE, from: 1, to: 2 },
    ],
  },
  {
    n: 13,
    title: 'Attaquer la 3-3 et la 4-2',
    category: 'attaque',
    phase: 'attaque-placee',
    force: '7c6',
    description: 'Jouer dans le dos des avancés avec des passes tendues dans les couloirs, jamais au-dessus des avancés.',
    players: [
      ...ATT7,
      ['D1', 'def', [-4, 9.3]],
      ['D2', 'def', [0, 9.3]],
      ['D3', 'def', [4, 9.3]],
      ['D4', 'def', [-3.5, 6.3]],
      ['D5', 'def', [0, 6.3]],
      ['D6', 'def', [3.5, 6.3]],
      GB,
    ],
    auto: true,
    ball: 'A4',
    note0: '3-3 : trois avancés, trois défenseurs en ligne. L’espace est dans leur dos.',
    steps: [
      { d: 1.2, note: 'Passe vers A3 : le pivot se place dans le dos des avancés.', ball: 'A3', mv: { P: [2.4, 7.8] }, via: { P: [1.4, 6.9] } },
      { d: 1.0, note: 'Passe tendue dans le couloir, sous les bras des avancés.', ball: 'P' },
      { d: 0.8, note: 'Le pivot conclut.', mv: { P: [2.0, 7.2] }, ball: but(0.9) },
    ],
    drawings: [
      { type: 'rect', pts: [[-6, 7.1], [6, 8.6]], color: RED, from: 1, to: 2 },
      { type: 'texte', pts: [[-6.5, 12.2]], text: '3-3', color: YELLOW },
    ],
  },
  {
    n: 14,
    title: 'Homme à homme et changement',
    category: 'defense',
    phase: 'defense-placee',
    force: '4c4',
    description: 'Chaque défenseur suit son adversaire, entre lui et le but. Quand un attaquant change d’intervalle, on change en l’annonçant.',
    players: [
      ['A1', 'att', [-6, 9.5]],
      ['A2', 'att', [-1.5, 10]],
      ['A3', 'att', [2, 9.5]],
      ['A4', 'att', [6.5, 9.5]],
      ['D1', 'def', [-6, 7.6]],
      ['D2', 'def', [-1.5, 8.1]],
      ['D3', 'def', [2, 7.6]],
      ['D4', 'def', [6.5, 7.6]],
      GB,
    ],
    ball: 'A1',
    note0: 'Chaque défenseur a son adversaire : il reste entre lui et le but, et ne suit pas le ballon.',
    steps: [
      { d: 1.2, note: 'Passe vers A2 : D2 serre son adversaire, les autres restent sur le leur.', ball: 'A2', mv: { D2: [-1.5, 8.9], D1: [-5.8, 7.9] } },
      {
        d: 1.4,
        note: 'Croisé : A3 change d’intervalle. D2 et D3 s’échangent leurs adversaires en l’annonçant : « change ! ».',
        mv: { A2: [1.4, 9.5], A3: [-2.6, 8.6], D2: [-2.3, 7.4], D3: [1.3, 8.4] },
        via: { A3: [-0.4, 8.3], A2: [0, 10.2] },
      },
      { d: 1.0, note: 'Personne n’est démarqué dans le dos : zéro trou.', mv: { A3: [-3.2, 8.9], D2: [-2.9, 7.7] } },
    ],
    drawings: [
      { type: 'texte', pts: [[3.5, 12.2]], text: 'chaque défenseur suit son adversaire', color: WHITE, from: 0, to: 1 },
      { type: 'texte', pts: [[-0.4, 6.0]], text: '« change ! »', color: YELLOW, from: 2, to: 2 },
    ],
  },
  {
    n: 15,
    title: 'Repli défensif : les trois rideaux',
    category: 'defense',
    phase: 'repli',
    force: '3c4',
    description: 'Dès la perte du ballon : le plus proche harcèle, les suivants dissuadent la passe longue, le dernier intercepte.',
    players: [
      ['A1', 'att', [-4, 13]],
      ['A2', 'att', [0, 13.5]],
      ['A3', 'att', [4, 13]],
      ['D1', 'def', [0.9, 15.4]],
      ['D2', 'def', [-3.4, 17.4]],
      ['D3', 'def', [3.8, 17.6]],
      ['D', 'def', [0, 5.5]],
      GB,
    ],
    ball: 'A2',
    note0: 'Ballon perdu : l’adversaire relance. Premier réflexe, changer de statut.',
    steps: [
      {
        d: 1.2,
        note: '1er rideau : le plus proche (D1) harcèle le porteur. Les autres courent en se replaçant.',
        mv: { D1: [0.3, 12.4], D2: [-4.4, 13.2], D3: [4.6, 13.4], A1: [-5.6, 11], A3: [5.6, 11], D: [0, 7.2] },
        intents: { D1: 'harceler', D2: 'dissuader', D3: 'dissuader', D: 'intercepter' },
      },
      {
        d: 1.2,
        note: '2e rideau : D2 et D3 se placent sur les lignes de passe longue. 3e rideau : D attend au centre.',
        mv: { A1: [-6.5, 9.5], A3: [6.5, 9.5], D2: [-5.5, 10.4], D3: [5.6, 10.3], D: [0, 8.0], D1: [0.2, 12.6] },
        intents: { D1: 'harceler', D2: 'dissuader', D3: 'dissuader', D: 'intercepter' },
      },
      { d: 0.9, note: 'A2 tente la passe vers A3 : D3, replié sur la trajectoire, intercepte.', ball: 'D3', timing: 'fin', mv: { D3: [5.4, 10.5] }, intents: { D3: 'intercepter' } },
    ],
    drawings: [
      { type: 'texte', pts: [[0, 11.2]], text: '1. harceler', color: RED, from: 1 },
      { type: 'texte', pts: [[-6.2, 8.2]], text: '2. dissuader', color: RED, from: 2 },
      { type: 'texte', pts: [[6.2, 8.2]], text: '2. dissuader', color: RED, from: 2 },
      { type: 'texte', pts: [[0, 9.2]], text: '3. intercepter', color: GREEN, from: 2 },
    ],
  },
];

export const FICHE_PLAYS: Play[] = SPECS.map(build);

export const fichePlay = (n: number) => FICHE_PLAYS.find((p) => p.fiche === n);
export const fichePlayById = (id: string) => FICHE_PLAYS.find((p) => p.id === id);
