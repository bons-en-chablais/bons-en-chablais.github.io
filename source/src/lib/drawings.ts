import type { Drawing, DrawingType, Vec } from '../types';

export const DRAW_COLORS: { c: string; nom: string }[] = [
  { c: '#ef4444', nom: 'Rouge' },
  { c: '#22c55e', nom: 'Vert' },
  { c: '#facc15', nom: 'Jaune' },
  { c: '#ffffff', nom: 'Blanc' },
  { c: '#a78bfa', nom: 'Violet' },
  { c: '#38bdf8', nom: 'Bleu ciel' },
  { c: '#0f172a', nom: 'Noir' },
];

export const DRAW_TOOLS: { id: DrawingType; nom: string; aide: string; icon: string }[] = [
  { id: 'fleche', nom: 'Flèche', aide: 'Glissez pour tracer une flèche', icon: 'M4 20 19 5M11 5h8v8' },
  { id: 'ligne', nom: 'Ligne', aide: 'Glissez pour tracer une ligne (ex. ligne de départ)', icon: 'M4 20 20 4' },
  { id: 'zone', nom: 'Zone', aide: 'Cliquez les coins de la zone, puis cliquez le premier point (ou double-cliquez) pour fermer', icon: 'M5 7l9-3 6 9-8 7-7-5z' },
  { id: 'rect', nom: 'Rectangle', aide: 'Glissez d’un coin à l’autre (ex. couloir, carré de jeu)', icon: 'M4 6h16v12H4z' },
  { id: 'cercle', nom: 'Cercle', aide: 'Glissez du centre vers le bord', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z' },
  { id: 'texte', nom: 'Texte', aide: 'Cliquez à l’endroit du texte, puis écrivez-le dans le panneau', icon: 'M5 6V4h14v2M12 4v16M9 20h6' },
];

export const toolName = (t: DrawingType) => DRAW_TOOLS.find((x) => x.id === t)!.nom;

/** Chemin SVG du tracé (utilisable aussi par Path2D pour la vidéo). Texte : aucun. */
export function drawingPath(d: Drawing): string | null {
  const p = d.points;
  switch (d.type) {
    case 'ligne':
    case 'fleche':
      return p.length >= 2 ? `M${p[0].x} ${p[0].y} L${p[1].x} ${p[1].y}` : null;
    case 'zone':
      return p.length >= 2 ? 'M' + p.map((q) => `${q.x} ${q.y}`).join(' L') + (p.length >= 3 ? ' Z' : '') : null;
    case 'rect': {
      if (p.length < 2) return null;
      const [a, b] = p;
      return `M${a.x} ${a.y} L${b.x} ${a.y} L${b.x} ${b.y} L${a.x} ${b.y} Z`;
    }
    case 'cercle': {
      if (p.length < 2) return null;
      const r = Math.max(0.05, Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y));
      const c = p[0];
      return `M${c.x - r} ${c.y} A${r} ${r} 0 1 0 ${c.x + r} ${c.y} A${r} ${r} 0 1 0 ${c.x - r} ${c.y} Z`;
    }
    default:
      return null;
  }
}

export const isFilled = (t: DrawingType) => t === 'zone' || t === 'rect' || t === 'cercle';

/**
 * Opacité d'un tracé à l'étape `k` (0 = caché). Pendant la lecture, il apparaît en fondu
 * pendant la transition vers sa première étape et disparaît en fondu après la dernière.
 */
export function drawingOpacity(d: Drawing, k: number, t: number, playing: boolean): number {
  const end = d.to ?? Infinity;
  if (k >= d.from && k <= end) {
    if (playing && k === d.from && k > 0) return Math.min(1, t * 2.5);
    return 1;
  }
  if (playing && k === end + 1 && k > 0) return Math.max(0, 1 - t * 2.5);
  return 0;
}

export const moveDrawing = (pts: Vec[], dx: number, dy: number) => pts.map((p) => ({ x: +(p.x + dx).toFixed(2), y: +(p.y + dy).toFixed(2) }));
