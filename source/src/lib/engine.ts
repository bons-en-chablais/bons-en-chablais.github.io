import type { BallState, EasingName, Frame, PassTiming, Play, Step, Vec } from '../types';
import { autoDefense, hasAuto } from './defense';

export const BALL_OFFSET: Vec = { x: 0.5, y: -0.45 };

export const EASINGS: Record<EasingName, (t: number) => number> = {
  fluide: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  lineaire: (t) => t,
  acceleration: (t) => t * t * t,
  freinage: (t) => 1 - Math.pow(1 - t, 3),
};

export const EASING_LABELS: Record<EasingName, string> = {
  fluide: 'Fluide',
  lineaire: 'Linéaire',
  acceleration: 'Accélération',
  freinage: 'Freinage',
};

const PASS_WINDOWS: Record<PassTiming, [number, number]> = {
  debut: [0, 0.45],
  milieu: [0.25, 0.75],
  fin: [0.55, 1],
};

export const PASS_LABELS: Record<PassTiming, string> = {
  debut: 'Début',
  milieu: 'Milieu',
  fin: 'Fin',
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export const quad = (a: Vec, c: Vec, b: Vec, t: number): Vec => {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
};

/** Point de contrôle tel que la courbe passe par `mid` à t = 0.5 (plus intuitif à manipuler). */
export const controlFromMid = (a: Vec, mid: Vec, b: Vec): Vec => ({
  x: 2 * mid.x - (a.x + b.x) / 2,
  y: 2 * mid.y - (a.y + b.y) / 2,
});
export const midFromControl = (a: Vec, c: Vec, b: Vec): Vec => quad(a, c, b, 0.5);

export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const same = (a?: Vec, b?: Vec, eps = 0.01) => !!a && !!b && Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps;

/** temps laissé aux défenseurs automatiques pour finir de se replacer */
const SETTLE = 0.5;

export const totalDuration = (play: Play) =>
  play.steps.reduce((s, st, i) => (i === 0 ? s : s + st.duration), 0) + (hasAuto(play) && play.steps.length > 1 ? SETTLE : 0);

/** Instant (s) où l'étape `index` est atteinte. */
export const stepStartTime = (play: Play, index: number) => {
  let t = 0;
  for (let i = 1; i <= index && i < play.steps.length; i++) t += play.steps[i].duration;
  return t;
};

export const resolveBall = (ball: BallState, positions: Record<string, Vec>): Vec | null => {
  if (ball.holder && positions[ball.holder]) {
    const p = positions[ball.holder];
    return { x: p.x + BALL_OFFSET.x, y: p.y + BALL_OFFSET.y };
  }
  return ball.pos ?? null;
};

/** Positions d'une étape figée, défenseurs automatiques compris. */
export const stepPositions = (play: Play, index: number): Record<string, Vec> => {
  const step = play.steps[index];
  if (!hasAuto(play)) return step.positions;
  return autoDefense(play, step.positions, resolveBall(step.ball, step.positions));
};

/** Positions figées d'une étape (sans interpolation). */
export const stepFrame = (play: Play, index: number): Frame => {
  const step = play.steps[index];
  const positions = stepPositions(play, index);
  return {
    positions,
    ball: resolveBall(step.ball, positions),
    ballScale: 1,
    stepIndex: index,
    t: 1,
  };
};

export const isPass = (from: BallState, to: BallState) =>
  from.holder !== to.holder || (!from.holder && !to.holder && !same(from.pos, to.pos));

/** Temps de réaction des défenseurs : ils réagissent à ce qu'ils ont vu il y a 0,1 à 0,5 s. */
const LAGS: [number, number][] = [
  [0.1, 0.3],
  [0.2, 0.25],
  [0.3, 0.2],
  [0.4, 0.15],
  [0.5, 0.1],
];

/** Calcule l'état de toute la scène à l'instant `time` (secondes). */
export const computeFrame = (play: Play, time: number): Frame => {
  const f = computeBase(play, time);
  if (!hasAuto(play)) return f;
  const acc: Record<string, Vec> = {};
  for (const [lag, w] of LAGS) {
    const b = computeBase(play, time - lag);
    const ai = autoDefense(play, b.positions, b.ball);
    for (const t of play.tokens) {
      if (!t.auto || !ai[t.id]) continue;
      const a = (acc[t.id] ??= { x: 0, y: 0 });
      a.x += ai[t.id].x * w;
      a.y += ai[t.id].y * w;
    }
  }
  const positions = { ...f.positions, ...acc };
  // si un défenseur auto a le ballon (interception), le ballon le suit
  const holder = play.steps[f.stepIndex].ball.holder;
  const ball = holder && acc[holder] && f.ballScale === 1 ? resolveBall({ holder }, positions) : f.ball;
  return { ...f, positions, ball };
};

/** Interpolation pure entre étapes, sans intelligence défensive. */
const computeBase = (play: Play, time: number): Frame => {
  const steps = play.steps;
  if (steps.length < 2 || time <= 0) {
    const s0 = steps[0];
    return { positions: s0.positions, ball: resolveBall(s0.ball, s0.positions), ballScale: 1, stepIndex: 0, t: 0 };
  }

  let acc = 0;
  let k = steps.length - 1;
  let t = 1;
  for (let i = 1; i < steps.length; i++) {
    const d = Math.max(0.05, steps[i].duration);
    if (time <= acc + d) {
      k = i;
      t = (time - acc) / d;
      break;
    }
    acc += d;
  }

  const prev = steps[k - 1];
  const cur = steps[k];
  const e = EASINGS[cur.easing ?? 'fluide'](clamp01(t));

  const positions: Record<string, Vec> = {};
  for (const tok of play.tokens) {
    const a = prev.positions[tok.id];
    const b = cur.positions[tok.id] ?? a;
    if (!a || !b) continue;
    const c = cur.curves[tok.id];
    positions[tok.id] = c ? quad(a, c, b, e) : lerp(a, b, e);
  }

  let ball: Vec | null;
  let ballScale = 1;
  if (!isPass(prev.ball, cur.ball)) {
    ball = resolveBall(cur.ball, positions);
  } else {
    const [w0, w1] = PASS_WINDOWS[cur.passTiming ?? 'milieu'];
    const u = clamp01((t - w0) / (w1 - w0));
    const start = resolveBall(prev.ball, positions);
    const end = resolveBall(cur.ball, positions);
    if (start && end) {
      const ue = 1 - Math.pow(1 - u, 2);
      ball = lerp(start, end, ue);
      ballScale = 1 + 0.45 * Math.sin(Math.PI * u);
    } else ball = end ?? start;
  }

  return { positions, ball, ballScale, stepIndex: k, t };
};

/** Échantillonne la trajectoire complète d'un joueur (pour l'affichage des traces). */
export const fullPath = (play: Play, id: string): string => {
  const pts: string[] = [];
  const auto = play.tokens.find((t) => t.id === id)?.auto;
  play.steps.forEach((s, i) => {
    const p = auto ? stepPositions(play, i)[id] : s.positions[id];
    if (!p) return;
    if (i === 0) return pts.push(`M${p.x} ${p.y}`);
    const c = auto ? undefined : s.curves[id];
    pts.push(c ? `Q${c.x} ${c.y} ${p.x} ${p.y}` : `L${p.x} ${p.y}`);
  });
  return pts.join(' ');
};

export const cloneStep = (s: Step, id: string): Step => ({
  ...structuredClone(s),
  id,
  curves: {},
  note: '',
  duration: s.duration || 1.5,
});
