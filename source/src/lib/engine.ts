import type { BallState, EasingName, Frame, PassTiming, Play, Step, Vec } from '../types';
import { autoDefense, hasAuto } from './defense';
import { angleDiff, autoFacing, DEG, mergeFacing } from './facing';
import { autoIntents, shownIntents } from './intentions';
import type { IntentionId } from '../content/types';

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
    facing: stepFacing(play, index, positions),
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

/*
 * Lecture sans à-coups : la défense automatique et l'orientation changent parfois d'avis
 * d'une image à l'autre (changement de vis-à-vis, pivot qui passe de l'autre côté).
 * On rejoue donc l'animation à pas fixe en limitant la vitesse de course et de rotation.
 */
const DT = 1 / 60;
const MAX_SPEED = 6.5; // m/s
const MAX_TURN = 420 * DEG; // rad/s
const RUN_BLEND = 1 - Math.exp(-DT / 0.08);
const TURN_BLEND = 1 - Math.exp(-DT / 0.07);

interface Pose {
  pos: Record<string, Vec>;
  face: Record<string, number>;
}
const tracks = new WeakMap<Play, Pose[]>();

const limit = (v: number, max: number) => Math.max(-max, Math.min(max, v));

const poseAt = (play: Play, index: number): Pose => {
  let track = tracks.get(play);
  if (!track) {
    const f = computeRaw(play, 0);
    tracks.set(play, (track = [{ pos: f.positions, face: f.facing ?? {} }]));
  }
  while (track.length <= index) {
    const prev = track[track.length - 1];
    const raw = computeRaw(play, track.length * DT);
    const pos = { ...raw.positions };
    for (const t of play.tokens) {
      const a = prev.pos[t.id];
      const b = raw.positions[t.id];
      if (!t.auto || !a || !b) continue;
      let dx = (b.x - a.x) * RUN_BLEND;
      let dy = (b.y - a.y) * RUN_BLEND;
      const d = Math.hypot(dx, dy);
      if (d > MAX_SPEED * DT) {
        dx *= (MAX_SPEED * DT) / d;
        dy *= (MAX_SPEED * DT) / d;
      }
      pos[t.id] = { x: a.x + dx, y: a.y + dy };
    }
    const face = { ...raw.facing };
    for (const id in face) {
      const a = prev.face[id];
      if (a !== undefined) face[id] = a + limit(angleDiff(face[id], a) * TURN_BLEND, MAX_TURN * DT);
    }
    track.push({ pos, face });
  }
  return track[index];
};

/** Calcule l'état de toute la scène à l'instant `time` (secondes). */
export const computeFrame = (play: Play, time: number): Frame => {
  const f = computeRaw(play, time);
  if (time <= 0 || play.steps.length < 2) return f;
  const x = Math.min(time, totalDuration(play)) / DT;
  const i = Math.floor(x);
  const u = x - i;
  const a = poseAt(play, i);
  const b = poseAt(play, i + 1);
  const positions = { ...f.positions };
  for (const t of play.tokens) if (t.auto && a.pos[t.id] && b.pos[t.id]) positions[t.id] = lerp(a.pos[t.id], b.pos[t.id], u);
  const facing = { ...f.facing };
  for (const id in facing) if (a.face[id] !== undefined && b.face[id] !== undefined) facing[id] = a.face[id] + angleDiff(b.face[id], a.face[id]) * u;
  const holder = play.steps[f.stepIndex].ball.holder;
  const ball = holder && f.ballScale === 1 && play.tokens.some((t) => t.id === holder && t.auto) ? resolveBall({ holder }, positions) : f.ball;
  return { ...f, positions, facing, ball };
};

/** État « brut » : interpolation, défense automatique et orientation, sans lissage temporel (suffit pour une image fixe). */
export const computeRaw = (play: Play, time: number): Frame => {
  const f = computeScene(play, time);
  const before = time > 0 ? computeBase(play, Math.max(0, time - 0.12)).positions : null;
  const cur = play.steps[f.stepIndex];
  const prev = f.stepIndex > 0 && time > 0 ? play.steps[f.stepIndex - 1] : null;
  const auto = autoFacing(play, f.positions, f.ball, frameHolder(play, f), before);
  const e = EASINGS[cur.easing ?? 'fluide'](clamp01(f.t));
  return { ...f, facing: mergeFacing(auto, prev, cur, prev ? e : 1) };
};

/** Porteur du ballon à cet instant (null pendant le vol d'une passe). */
export const frameHolder = (play: Play, f: Frame): string | null => {
  const cur = play.steps[f.stepIndex];
  const prev = f.stepIndex > 0 ? play.steps[f.stepIndex - 1] : null;
  if (!prev || f.t >= 1 || !isPass(prev.ball, cur.ball)) return cur.ball.holder;
  if (f.ballScale > 1.001) return null;
  return f.t <= PASS_WINDOWS[cur.passTiming ?? 'milieu'][0] ? prev.ball.holder : cur.ball.holder;
};

export const isShotTarget = (p: Vec | null | undefined) => !!p && p.y < 0.6 && p.x > 7.5 && p.x < 12.5;

/** Orientation des joueurs sur une étape figée (édition). */
export const stepFacing = (play: Play, index: number, positions: Record<string, Vec>) => {
  const step = play.steps[index];
  return mergeFacing(autoFacing(play, positions, resolveBall(step.ball, positions), step.ball.holder, null), null, step, 1);
};

/** Intentions défensives affichées à cet instant (posées à la main + lues par l'IA). */
export const frameIntents = (play: Play, f: Frame): Record<string, IntentionId> => {
  const cur = play.steps[f.stepIndex];
  const prev = f.stepIndex > 0 ? play.steps[f.stepIndex - 1] : null;
  const passing = !!prev && f.t < 1 && isPass(prev.ball, cur.ball) && f.ballScale > 1.001;
  const shot = !!prev && !cur.ball.holder && isShotTarget(cur.ball.pos);
  const holder = passing ? cur.ball.holder : shot ? prev!.ball.holder : frameHolder(play, f);
  return shownIntents(autoIntents(play, f.positions, f.ball, holder, { passing, shot }), cur);
};

const computeScene = (play: Play, time: number): Frame => {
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
