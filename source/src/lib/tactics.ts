import type { Category, LabelMode, Phase, Play, RosterPlayer, Token, Vec } from '../types';

export const PHASES: { id: Phase; label: string; category: Category }[] = [
  { id: 'attaque-placee', label: 'Attaque placée', category: 'attaque' },
  { id: 'contre-attaque', label: 'Contre-attaque', category: 'attaque' },
  { id: 'engagement', label: 'Engagement rapide', category: 'attaque' },
  { id: 'coup-franc', label: 'Jet franc (9 m)', category: 'attaque' },
  { id: 'touche', label: 'Remise en jeu', category: 'attaque' },
  { id: 'defense-placee', label: 'Défense placée', category: 'defense' },
  { id: 'repli', label: 'Repli défensif', category: 'defense' },
  { id: 'pressing', label: 'Défense pressing / individuelle', category: 'defense' },
];

export const phaseLabel = (p?: Phase) => PHASES.find((x) => x.id === p)?.label;
export const defaultPhase = (c: Category): Phase => (c === 'attaque' ? 'attaque-placee' : 'defense-placee');

/** Rapports de force (attaquants contre défenseurs de champ, gardiens non compris sauf 7c6). */
export const FORCES = [
  { id: '6c6', label: '6 c 6', hint: 'égalité numérique' },
  { id: '7c6', label: '7 c 6', hint: 'gardien remplacé par un joueur de champ' },
  { id: '6c5', label: '6 c 5', hint: 'supériorité (exclusion adverse)' },
  { id: '5c6', label: '5 c 6', hint: 'infériorité (exclusion)' },
  { id: '5c5', label: '5 c 5', hint: 'double exclusion' },
  { id: '4c6', label: '4 c 6', hint: 'double infériorité' },
];

export const PHASE_COLORS: Record<Category, string> = {
  attaque: 'bg-blue-50 text-brand-600',
  defense: 'bg-violet-50 text-violet-700',
};

/** Postes de référence pour l'attribution automatique. */
export const POSTES = ['AG', 'ARG', 'DC', 'ARD', 'AD', 'PV', 'G', 'DEF'];

export interface TokenDisplay {
  label: (t: Token) => string;
  name: (t: Token) => string | undefined;
}

/** Numéro d'un attaquant selon son poste : ailier 1, arrière 2, demi-centre et pivot 3. */
function attackNumber(label: string, p: Vec) {
  const l = label.toUpperCase();
  if (/^(AL|AG|AD)$/.test(l)) return '1';
  if (/^(AR|ARG|ARD)$/.test(l)) return '2';
  if (/^(DC|P|PV|PVT)$/.test(l)) return '3';
  // étiquette sans poste (A1, 2…) : on le déduit de la position de départ
  const side = Math.abs(p.x - 10);
  if (side >= 7) return '1';
  const nearGoal = Math.hypot(Math.max(0, side - 1.5), p.y) < 7.5; // pivot, contre la zone
  return nearGoal || side < 2.5 ? '3' : '2';
}

/**
 * Numérotation handball, d'après la position de départ.
 * Attaque : selon le poste. Défense : 1, 2, 3 en comptant depuis chaque côté (1-2-3-3-2-1 à six).
 * Gardiens et plots gardent leur étiquette.
 */
export function numbers123(play: Play) {
  const out = new Map<string, string>();
  const start = play.steps[0]?.positions ?? {};
  const field = (team: Token['team']) => play.tokens.filter((t) => t.team === team && t.kind === 'player' && start[t.id]);
  for (const t of field('A')) out.set(t.id, attackNumber(t.label, start[t.id]));
  const defense = field('B').sort((a, b) => start[a.id].x - start[b.id].x);
  defense.forEach((t, i) => out.set(t.id, String(Math.min(i + 1, defense.length - i, 3))));
  return out;
}

/** Ce qui s'affiche dans / sous chaque jeton selon l'effectif et le mode choisi. */
export function tokenDisplay(play: Play, roster: RosterPlayer[], mode: LabelMode, showNames: boolean): TokenDisplay {
  const byId = new Map(roster.map((r) => [r.id, r]));
  const who = (t: Token) => {
    const rid = play.assignments?.[t.id];
    return rid ? byId.get(rid) : undefined;
  };
  const numbers = mode === '123' ? numbers123(play) : undefined;
  return {
    label: (t) => {
      const n = numbers?.get(t.id);
      if (n) return n;
      const r = who(t);
      return mode === 'numero' && r?.number ? r.number.slice(0, 3) : t.label;
    },
    name: (t) => (showNames ? who(t)?.name : undefined),
  };
}

/**
 * Attribue les joueurs de l'effectif aux jetons d'attaque selon leurs postes préférés.
 * On commence par les postes les moins fournis pour éviter les impasses.
 */
export function autoAssign(play: Play, roster: RosterPlayer[]): Record<string, string> {
  const result: Record<string, string> = {};
  const used = new Set<string>();
  const tokens = play.tokens.filter((t) => t.kind !== 'cone' && (t.team === 'A' || (t.kind === 'goalkeeper' && play.category === 'defense') || (t.team === 'B' && play.category === 'defense')));
  const ownTeam = tokens.filter((t) => (play.category === 'attaque' ? t.team === 'A' : t.team === 'B'));
  const wanted = (t: Token) => (t.kind === 'goalkeeper' ? 'G' : play.category === 'defense' ? 'DEF' : t.label.toUpperCase());
  const candidates = (t: Token) => roster.filter((r) => !used.has(r.id) && r.positions.includes(wanted(t)));
  const order = [...ownTeam].sort((a, b) => candidates(a).length - candidates(b).length);
  for (const t of order) {
    const c = candidates(t)[0];
    if (c) {
      result[t.id] = c.id;
      used.add(c.id);
    }
  }
  // les jetons restants reçoivent les joueurs restants (hors gardiens)
  for (const t of ownTeam) {
    if (result[t.id] || t.kind === 'goalkeeper') continue;
    const c = roster.find((r) => !used.has(r.id) && !r.positions.every((p) => p === 'G'));
    if (c) {
      result[t.id] = c.id;
      used.add(c.id);
    }
  }
  return result;
}
