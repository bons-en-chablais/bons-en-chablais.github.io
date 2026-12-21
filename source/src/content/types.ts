/**
 * Contenu du « Cahier des fondamentaux » (handball seniors, département, saison 2026-2027).
 * Les textes peuvent contenir **gras** et *italique* (rendu par <Rich>).
 */

export type Famille = 'perturber' | 'proteger' | 'recuperer';

export type IntentionId =
  | 'harceler'
  | 'dissuader'
  | 'excentrer'
  | 'neutraliser'
  | 'aider'
  | 'contrer'
  | 'glisser'
  | 'intercepter'
  | 'subtiliser';

export interface Intention {
  n: number;
  id: IntentionId;
  /** nom court affiché : « Harceler », « Aider / couvrir », « S'aligner / glisser »… */
  nom: string;
  famille: Famille;
  /** définition en une phrase */
  definition: string;
  /** à qui je réponds (porteur, non-porteur…) */
  cible: string;
  /** texte complet « À qui je réponds » */
  repondA: string;
  reperes: string[];
  prerequis: string[];
  erreurs: string[];
  /** numéro(s) de fiche pratique associée(s) */
  fiches: number[];
  /** colonnes du tableau de synthèse */
  prerequisCle: string;
  erreurN1: string;
}

export interface FamilleInfo {
  id: Famille;
  nom: string;
  couleur: string;
  /** une phrase qui résume la famille */
  resume: string;
}

/** Nœud de l'arbre de décision : une question avec des réponses, ou une feuille = intention */
export interface ArbreNoeud {
  question?: string;
  choix?: { reponse: string; suite: ArbreNoeud }[];
  intention?: IntentionId;
  /** précision affichée sur la feuille */
  note?: string;
}

export interface Paragraphe {
  titre: string;
  texte: string;
}

export interface Ligne {
  [colonne: string]: string;
}

/** Coordonnées TikZ brutes du document (demi-terrain : x ∈ [-10,10], y ∈ [0,15], but en y = 0) */
export type P = [number, number];

export interface SchemaJoueur {
  label: string;
  role: 'att' | 'def' | 'gk';
  at: P;
}

export interface Schema {
  /**
   * demi : \demicourt (coordonnées telles quelles) ;
   * autre : schéma hors terrain (carré, couloir, cercle) — coordonnées telles quelles,
   * la forme du dispositif est décrite dans `formes`.
   */
  terrain: 'demi' | 'autre';
  joueurs: SchemaJoueur[];
  ballon?: P;
  fleches: { type: 'passe' | 'deplace'; de: P; vers: P }[];
  textes: { at: P; texte: string; couleur?: 'perturber' | 'proteger' | 'recuperer' }[];
  formes: (
    | { type: 'rect'; de: P; vers: P }
    | { type: 'cercle'; centre: P; rayon: number }
    | { type: 'ligne'; de: P; vers: P; pointilles?: boolean }
  )[];
}

export interface Fiche {
  n: number;
  /** « Harceler : pressing à la réception » (sans « Fiche n — ») */
  titre: string;
  /** intention travaillée (fiches 1 à 9) */
  intention?: IntentionId;
  /** thème collectif (fiches 10 à 15) */
  theme?: string;
  objectif: string;
  dispositif: string;
  deroulement: string;
  consignes: string;
  variables?: string;
  criteres: string;
  erreurs: string;
  schema: Schema;
}

export type TypeBloc = 'echauffement' | 'situation' | 'jeu' | 'bilan';

export interface Seance {
  n: number;
  titre: string;
  objectifs: string;
  blocs: { type: TypeBloc; minutes: number; texte: string; fiche?: number }[];
}

export interface Cycle {
  n: number;
  nom: string;
  semaines: number;
  periode: string;
  theme: string;
  intentions: string;
  collectif: string;
  evaluation: string;
  contenus: string;
  /** paragraphe descriptif du cycle */
  texte: string;
}
