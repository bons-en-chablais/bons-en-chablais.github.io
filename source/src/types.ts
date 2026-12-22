import type { IntentionId } from './content/types';

/** Coordonnées en mètres sur un demi-terrain : x ∈ [0,20], y ∈ [0,20], but en y = 0. */
export interface Vec {
  x: number;
  y: number;
}

export type Team = 'A' | 'B' | 'N';
export type TokenKind = 'player' | 'goalkeeper' | 'cone';
export type Category = 'attaque' | 'defense';
export type PassTiming = 'debut' | 'milieu' | 'fin';
export type EasingName = 'fluide' | 'lineaire' | 'acceleration' | 'freinage';
export type Phase =
  | 'attaque-placee'
  | 'contre-attaque'
  | 'engagement'
  | 'coup-franc'
  | 'touche'
  | 'defense-placee'
  | 'repli'
  | 'pressing';
export type LabelMode = 'poste' | 'numero' | '123';

/** Joueur de l'effectif du club */
export interface RosterPlayer {
  id: string;
  name: string;
  number: string;
  /** postes préférés : AG, ARG, DC, ARD, AD, PV, G, DEF… */
  positions: string[];
}

export interface Token {
  id: string;
  kind: TokenKind;
  /** A = attaque (bleu), B = défense (rouge), N = neutre (plots) */
  team: Team;
  label: string;
  color?: string;
  /** défenseur piloté par l'intelligence de jeu (suit le ballon) */
  auto?: boolean;
}

export interface BallState {
  /** id du porteur, ou null si le ballon est libre */
  holder: string | null;
  /** position quand le ballon est libre */
  pos?: Vec;
}

export interface Step {
  id: string;
  /** durée (s) de la transition depuis l'étape précédente — ignorée pour l'étape 0 */
  duration: number;
  positions: Record<string, Vec>;
  /** point de contrôle (courbe de Bézier quadratique) du déplacement vers cette étape */
  curves: Record<string, Vec>;
  ball: BallState;
  passTiming: PassTiming;
  easing: EasingName;
  /** joueurs qui posent un écran / bloc à la fin de cette étape */
  screens?: string[];
  /** consigne affichée pendant l'animation */
  note: string;
  /** orientation forcée du corps (degrés, 0 = vers la droite, 90 = vers le bas) — sinon automatique */
  facing?: Record<string, number>;
  /** intention défensive annoncée pour un joueur à cette étape */
  intents?: Record<string, IntentionId>;
}

export type DrawingType = 'ligne' | 'fleche' | 'zone' | 'rect' | 'cercle' | 'texte';

/** Tracé posé sur le terrain (ligne, flèche, zone, texte), visible sur une plage d'étapes */
export interface Drawing {
  id: string;
  type: DrawingType;
  /** ligne/flèche : [début, fin] ; zone : sommets ; rect : 2 coins ; cercle : [centre, point du bord] ; texte : [position] */
  points: Vec[];
  color: string;
  dashed?: boolean;
  text?: string;
  /** première étape où le tracé apparaît */
  from: number;
  /** dernière étape (incluse) ; absent = jusqu'à la fin */
  to?: number;
}

export interface Play {
  id: string;
  title: string;
  category: Category;
  description: string;
  tokens: Token[];
  steps: Step[];
  /** agressivité de la défense automatique (0.6 prudente → 1.35 agressive) */
  aiLevel?: number;
  /** phase de jeu (sous-catégorie) */
  phase?: Phase;
  /** rapport de force : 6c6, 7c6, 5c6… */
  force?: string;
  /** nom de code / annonce / signal du meneur */
  code?: string;
  /** au programme du prochain match */
  inMatch?: boolean;
  /** jeton → joueur de l'effectif */
  assignments?: Record<string, string>;
  /** tracés (zones, lignes, flèches, textes) */
  drawings?: Drawing[];
  /** fiche pratique du cahier d'où vient l'animation */
  fiche?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Frame {
  positions: Record<string, Vec>;
  ball: Vec | null;
  /** échelle du ballon (effet de hauteur pendant une passe) */
  ballScale: number;
  /** index de l'étape d'arrivée de la transition en cours */
  stepIndex: number;
  /** avancement 0..1 dans la transition */
  t: number;
  /** orientation des joueurs (radians, repère du terrain) */
  facing?: Record<string, number>;
}
