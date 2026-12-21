import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { produce } from 'immer';
import type { LabelMode, Play, RosterPlayer } from './types';
import { samplePlays, uid } from './lib/templates';

interface History {
  past: Play[];
  future: Play[];
}
const histories = new Map<string, History>();
const hist = (id: string) => {
  let h = histories.get(id);
  if (!h) histories.set(id, (h = { past: [], future: [] }));
  return h;
};
const MAX_HISTORY = 100;

interface Settings {
  clubName: string;
  subtitle: string;
  roster: RosterPlayer[];
  labelMode: LabelMode;
  showNames: boolean;
}

/** Playbook officiel publié sur le site (club/playbook.json), en lecture seule. */
export interface ClubData {
  plays: Play[];
  roster: RosterPlayer[];
  publishedAt?: number;
}

/** Un entraînement (ou match) avec les présents. */
export interface Entrainement {
  id: string;
  /** AAAA-MM-JJ */
  date: string;
  titre: string;
  /** numéro de séance du cahier, si l'entraînement en suit une */
  seance?: number;
  presents: string[];
}
/** Une observation datée : niveau 1 à 4 par critère de la grille (0 = non observé). */
export interface Observation {
  date: string;
  niveaux: number[];
}
export interface Suivi {
  trainings: Entrainement[];
  obs: Record<string, Observation[]>;
  /** résultats de tests : joueur → nom du test → mesures */
  tests: Record<string, Record<string, { date: string; valeur: string }[]>>;
  notes: Record<string, string>;
}
const SUIVI_VIDE = (): Suivi => ({ trainings: [], obs: {}, tests: {}, notes: {} });

interface State {
  suivi: Suivi;
  patchSuivi: (recipe: (draft: Suivi) => void) => void;
  importSuivi: (s: Suivi) => void;
  plays: Play[];
  club: ClubData;
  setClub: (c: ClubData) => void;
  /** copie modifiable d'une combinaison du club (même identifiant : la copie locale prend le dessus) */
  adoptClubPlay: (id: string) => boolean;
  settings: Settings;
  /** incrémenté à chaque modification de l'historique (pour rafraîchir les boutons annuler/rétablir) */
  historyTick: number;
  addPlay: (play: Play) => void;
  updatePlay: (id: string, recipe: (draft: Play) => void, opts?: { record?: boolean }) => void;
  checkpoint: (id: string) => void;
  undo: (id: string) => void;
  redo: (id: string) => void;
  canUndo: (id: string) => boolean;
  canRedo: (id: string) => boolean;
  deletePlay: (id: string) => void;
  duplicatePlay: (id: string) => string | null;
  importPlays: (plays: Play[]) => number;
  setSettings: (s: Partial<Settings>) => void;
  upsertPlayer: (p: RosterPlayer) => void;
  removePlayer: (id: string) => void;
}

export const usePlaybook = create<State>()(
  persist(
    (set, get) => ({
      suivi: SUIVI_VIDE(),
      patchSuivi: (recipe) => set((s) => ({ suivi: produce(s.suivi, recipe) })),
      importSuivi: (suivi) => set({ suivi: { ...SUIVI_VIDE(), ...suivi } }),
      plays: samplePlays(),
      club: { plays: [], roster: [] },
      setClub: (club) => set({ club }),
      adoptClubPlay: (id) => {
        const src = get().club.plays.find((p) => p.id === id);
        if (!src || get().plays.some((p) => p.id === id)) return false;
        set((s) => ({ plays: [{ ...structuredClone(src), updatedAt: Date.now() }, ...s.plays] }));
        return true;
      },
      settings: { clubName: 'HBC Bons-en-Chablais', subtitle: 'Playbook • Saison 2026-2027', roster: [], labelMode: 'poste', showNames: true },
      historyTick: 0,

      addPlay: (play) => set((s) => ({ plays: [play, ...s.plays] })),

      updatePlay: (id, recipe, opts) =>
        set((s) => {
          const i = s.plays.findIndex((p) => p.id === id);
          if (i < 0) return s;
          const before = s.plays[i];
          const after = produce(before, (d) => {
            recipe(d);
            d.updatedAt = Date.now();
          });
          const plays = s.plays.slice();
          plays[i] = after;
          if (opts?.record === false) return { plays };
          const h = hist(id);
          h.past.push(before);
          if (h.past.length > MAX_HISTORY) h.past.shift();
          h.future = [];
          return { plays, historyTick: s.historyTick + 1 };
        }),

      checkpoint: (id) => {
        const p = get().plays.find((x) => x.id === id);
        if (!p) return;
        const h = hist(id);
        h.past.push(p);
        if (h.past.length > MAX_HISTORY) h.past.shift();
        h.future = [];
        set((s) => ({ historyTick: s.historyTick + 1 }));
      },

      undo: (id) => {
        const h = hist(id);
        const prev = h.past.pop();
        if (!prev) return;
        set((s) => {
          const cur = s.plays.find((p) => p.id === id);
          if (cur) h.future.push(cur);
          return { plays: s.plays.map((p) => (p.id === id ? prev : p)), historyTick: s.historyTick + 1 };
        });
      },

      redo: (id) => {
        const h = hist(id);
        const next = h.future.pop();
        if (!next) return;
        set((s) => {
          const cur = s.plays.find((p) => p.id === id);
          if (cur) h.past.push(cur);
          return { plays: s.plays.map((p) => (p.id === id ? next : p)), historyTick: s.historyTick + 1 };
        });
      },

      canUndo: (id) => (histories.get(id)?.past.length ?? 0) > 0,
      canRedo: (id) => (histories.get(id)?.future.length ?? 0) > 0,

      deletePlay: (id) => set((s) => ({ plays: s.plays.filter((p) => p.id !== id) })),

      duplicatePlay: (id) => {
        const src = get().plays.find((p) => p.id === id) ?? get().club.plays.find((p) => p.id === id);
        if (!src) return null;
        const copy: Play = { ...structuredClone(src), id: uid(), title: `${src.title} (copie)`, createdAt: Date.now(), updatedAt: Date.now() };
        set((s) => {
          const i = s.plays.findIndex((p) => p.id === id);
          const plays = s.plays.slice();
          plays.splice(i < 0 ? 0 : i + 1, 0, copy);
          return { plays };
        });
        return copy.id;
      },

      importPlays: (incoming) => {
        const valid = incoming.filter((p) => p && Array.isArray(p.tokens) && Array.isArray(p.steps) && p.steps.length > 0);
        const fresh = valid.map((p) => ({ ...p, id: uid(), updatedAt: Date.now(), createdAt: p.createdAt ?? Date.now() }));
        set((s) => ({ plays: [...fresh, ...s.plays] }));
        return fresh.length;
      },

      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      upsertPlayer: (p) =>
        set((s) => {
          const roster = s.settings.roster.some((r) => r.id === p.id) ? s.settings.roster.map((r) => (r.id === p.id ? p : r)) : [...s.settings.roster, p];
          return { settings: { ...s.settings, roster } };
        }),

      removePlayer: (id) =>
        set((s) => ({
          settings: { ...s.settings, roster: s.settings.roster.filter((r) => r.id !== id) },
          suivi: produce(s.suivi, (d) => {
            delete d.obs[id];
            delete d.tests[id];
            delete d.notes[id];
            d.trainings.forEach((t) => (t.presents = t.presents.filter((x) => x !== id)));
          }),
          // on retire aussi ses attributions dans les combinaisons
          plays: s.plays.map((p) =>
            p.assignments && Object.values(p.assignments).includes(id)
              ? { ...p, assignments: Object.fromEntries(Object.entries(p.assignments).filter(([, v]) => v !== id)) }
              : p,
          ),
        })),
    }),
    {
      name: 'playbook-handball',
      version: 2,
      partialize: (s) => ({ plays: s.plays, settings: s.settings, club: s.club, suivi: s.suivi }),
      // anciennes sauvegardes : on complète les réglages manquants
      migrate: (state) => {
        const st = state as { plays: Play[]; settings: Partial<Settings> };
        st.settings = { roster: [], labelMode: 'poste', showNames: true, ...st.settings } as Settings;
        return st as unknown as State;
      },
      merge: (persisted, current) => {
        const p = persisted as Partial<State>;
        const settings = { ...current.settings, ...(p?.settings ?? {}) };
        // ancien nom générique : on passe au nom du club
        if (settings.clubName === 'Mon club de handball') settings.clubName = current.settings.clubName;
        return { ...current, ...p, settings, suivi: { ...SUIVI_VIDE(), ...(p?.suivi ?? {}) } };
      },
    },
  ),
);
