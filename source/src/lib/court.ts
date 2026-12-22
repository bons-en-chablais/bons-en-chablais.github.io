/** Géométrie d'un demi-terrain de handball (IHF), en mètres. But en haut (y = 0). */
export const COURT_W = 20;
export const COURT_H = 20;
export const GOAL_L = 8.5;
export const GOAL_R = 11.5;

export const VIEW = { x: -1.2, y: -1.8, w: 22.4, h: 22.4 };

const nine = Math.sqrt(81 - 8.5 * 8.5); // intersection de l'arc des 9 m avec la ligne de touche

export const PATHS = {
  sixMeters: `M2.5 0 A6 6 0 0 0 ${GOAL_L} 6 L${GOAL_R} 6 A6 6 0 0 0 17.5 0 Z`,
  nineMeters: `M0 ${nine} A9 9 0 0 0 ${GOAL_L} 9 L${GOAL_R} 9 A9 9 0 0 0 20 ${nine}`,
  /** zone 0-9 m (coins compris) : peinte en rouge, la zone des 6 m repasse par-dessus */
  nineArea: `M0 0 L0 ${nine} A9 9 0 0 0 ${GOAL_L} 9 L${GOAL_R} 9 A9 9 0 0 0 20 ${nine} L20 0 Z`,
  sevenMeters: 'M9.5 7 L10.5 7',
  fourMeters: 'M9.925 4 L10.075 4',
  centerArc: 'M7 20 A3 3 0 0 1 13 20',
  goal: `M${GOAL_L} 0 L${GOAL_L} -1 L${GOAL_R} -1 L${GOAL_R} 0`,
};

export const TOKEN_R = 0.55;

/** Bras « en bâton » (joueur tourné vers +x) : épaule, coude, main — on voit d'un coup d'œil où il est orienté. */
export const ARMS = 'M0 -0.5 L0.28 -0.95 L0.88 -0.7 M0 0.5 L0.28 0.95 L0.88 0.7';

export const TEAM_COLORS: Record<string, string> = {
  A: '#2563eb',
  B: '#6d4aff',
  N: '#f59e0b',
};

export const GK_COLORS: Record<string, string> = {
  A: '#0f766e',
  B: '#16a34a',
  N: '#f59e0b',
};

export const clampToView = (x: number, y: number) => ({
  x: Math.min(COURT_W + 0.8, Math.max(-0.8, x)),
  y: Math.min(COURT_H + 0.4, Math.max(-0.6, y)),
});
