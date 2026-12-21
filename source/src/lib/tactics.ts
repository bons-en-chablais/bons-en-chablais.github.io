import type { Category, LabelMode, Phase, Play, RosterPlayer, Token } from '../types';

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

/** Ce qui s'affiche dans / sous chaque jeton selon l'effectif et le mode choisi. */
export function tokenDisplay(play: Play, roster: RosterPlayer[], mode: LabelMode, showNames: boolean): TokenDisplay {
  const byId = new Map(roster.map((r) => [r.id, r]));
  const who = (t: Token) => {
    const rid = play.assignments?.[t.id];
    return rid ? byId.get(rid) : undefined;
  };
  return {
    label: (t) => {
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
