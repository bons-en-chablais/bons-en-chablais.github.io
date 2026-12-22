import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { Drawing, DrawingType, Frame, Play, Token, Vec } from '../types';
import type { TokenDisplay } from '../lib/tactics';
import { Court } from './Court';
import { ARMS, GK_COLORS, TEAM_COLORS, TOKEN_R, VIEW, clampToView } from '../lib/court';
import { controlFromMid, dist, frameIntents, fullPath, isPass, isShotTarget, lerp, midFromControl, quad, resolveBall, same, stepFacing, stepPositions } from '../lib/engine';
import { DEG } from '../lib/facing';
import { INTENT_META, intentColor } from '../lib/intentions';
import { DRAW_COLORS, drawingOpacity, drawingPath, isFilled, moveDrawing } from '../lib/drawings';

export const tokenColor = (t: Token) => t.color ?? (t.kind === 'goalkeeper' ? GK_COLORS[t.team] : TEAM_COLORS[t.team]);

/* ---------- Géométrie des flèches ---------- */

/** Segment [0, t1] d'une courbe quadratique (de Casteljau). */
const subQuad = (a: Vec, c: Vec, b: Vec, t1: number) => ({ c: lerp(a, c, t1), b: quad(a, c, b, t1) });

/** Chemin d'une flèche raccourcie pour ne pas entrer dans le jeton d'arrivée. */
const arrowPath = (a: Vec, b: Vec, c: Vec | undefined, endGap: number, startGap = 0) => {
  const len = dist(a, b);
  if (len < endGap + startGap + 0.15) return null;
  if (!c) {
    const s = lerp(a, b, startGap / len);
    const e = lerp(a, b, 1 - endGap / len);
    return `M${s.x} ${s.y} L${e.x} ${e.y}`;
  }
  let t1 = 1;
  for (let i = 0; i < 40 && dist(quad(a, c, b, t1), b) < endGap; i++) t1 -= 0.025;
  const sub = subQuad(a, c, b, t1);
  return `M${a.x} ${a.y} Q${sub.c.x} ${sub.c.y} ${sub.b.x} ${sub.b.y}`;
};

const pointAt = (a: Vec, b: Vec, c: Vec | undefined, t: number) => (c ? quad(a, c, b, t) : lerp(a, b, t));

/** Flèche en zigzag (convention « dribble » : le joueur se déplace balle en main). */
const zigzagPath = (a: Vec, b: Vec, c: Vec | undefined, endGap: number) => {
  let len = 0;
  let pp = a;
  for (let i = 1; i <= 24; i++) {
    const p = pointAt(a, b, c, i / 24);
    len += dist(pp, p);
    pp = p;
  }
  const usable = len - endGap;
  if (usable < 1) return arrowPath(a, b, c, endGap);
  const zig = usable - 0.45;
  const n = Math.max(4, Math.round(zig / 0.24));
  const pts: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const t = ((i / n) * zig) / len;
    const p = pointAt(a, b, c, t);
    const q = pointAt(a, b, c, Math.min(1, t + 0.01));
    const dl = dist(p, q) || 1;
    const nx = -(q.y - p.y) / dl;
    const ny = (q.x - p.x) / dl;
    const amp = i === 0 || i === n ? 0 : i % 2 ? 0.17 : -0.17;
    pts.push({ x: p.x + nx * amp, y: p.y + ny * amp });
  }
  pts.push(pointAt(a, b, c, usable / len));
  return 'M' + pts.map((p) => `${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' L');
};

/** Barre perpendiculaire (convention « écran / bloc »). */
const screenBar = (at: Vec, dir: Vec, half = 0.48) => {
  const l = Math.hypot(dir.x, dir.y) || 1;
  const nx = -dir.y / l;
  const ny = dir.x / l;
  return `M${at.x + nx * half} ${at.y + ny * half} L${at.x - nx * half} ${at.y - ny * half}`;
};


/* ---------- Props ---------- */

type DragTarget =
  | { type: 'token'; id: string; offset: Vec; moved: boolean }
  | { type: 'curve'; id: string; moved: boolean }
  | { type: 'ball'; moved: boolean }
  | { type: 'create'; moved: boolean }
  | { type: 'drawing'; id: string; start: Vec; orig: Vec[]; moved: boolean }
  | { type: 'vertex'; id: string; index: number; moved: boolean };

const round = (p: Vec): Vec => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2) });
/** nez du jeton : indique l'orientation du corps */
const NOSE = `M${TOKEN_R - 0.08} -0.34 L${TOKEN_R + 0.3} 0 L${TOKEN_R - 0.08} 0.34 Z`;

export interface StageEditApi {
  stepIndex: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onBeginChange: () => void;
  onMoveToken: (id: string, pos: Vec) => void;
  onCurve: (id: string, control: Vec | null) => void;
  onBall: (holder: string | null, pos?: Vec) => void;
  onGiveBall: (id: string) => void;
  /** outil de tracé actif */
  tool?: DrawingType | null;
  penColor?: string;
  onAddDrawing?: (d: Pick<Drawing, 'type' | 'points'> & { text?: string }) => void;
  selectedDrawing?: string | null;
  onSelectDrawing?: (id: string | null) => void;
  onDrawingChange?: (id: string, points: Vec[]) => void;
  /** molette sur le joueur sélectionné : tourne son orientation */
  onRotate?: (id: string, deltaDeg: number) => void;
}

interface Props {
  play: Play;
  /** frame interpolée (lecture) ; si absente on affiche l'étape éditée */
  frame?: Frame;
  edit?: StageEditApi;
  showArrows?: boolean;
  showTrails?: boolean;
  className?: string;
  /** étiquettes / prénoms selon l'effectif */
  display?: TokenDisplay;
  /** joueur mis en avant (les autres sont estompés) */
  focusId?: string | null;
  /** terrain clair (impression) */
  light?: boolean;
  /** étiquettes d'intention défensive au-dessus des défenseurs */
  showIntents?: boolean;
  /** chevron d'orientation du corps */
  showFacing?: boolean;
}

export function Stage({ play, frame, edit, showArrows = true, showTrails = false, className, display, focusId, light, showIntents = false, showFacing = true }: Props) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<DragTarget | null>(null);
  const startPt = useRef({ x: 0, y: 0 });
  const [ballHover, setBallHover] = useState<string | null>(null);
  const lastTap = useRef<{ key: string; time: number }>({ key: '', time: 0 });
  /** double tap maison : fonctionne à la souris comme au doigt, même avec la capture du pointeur */
  const isDoubleTap = (key: string) => {
    const now = performance.now();
    const dbl = lastTap.current.key === key && now - lastTap.current.time < 380;
    lastTap.current = dbl ? { key: '', time: 0 } : { key, time: now };
    return dbl;
  };

  const editing = !!edit && !frame;
  const k = editing ? edit!.stepIndex : frame ? frame.stepIndex : 0;
  const step = play.steps[k] ?? play.steps[0];
  const prev = k > 0 ? play.steps[k - 1] : null;

  // positions « affichées » des étapes (défenseurs automatiques compris)
  const curPos = useMemo(() => stepPositions(play, Math.min(k, play.steps.length - 1)), [play, k]);
  const prevPos = useMemo(() => (k > 0 ? stepPositions(play, k - 1) : null), [play, k]);
  const autoIds = new Set(play.tokens.filter((t) => t.auto).map((t) => t.id));

  const positions = editing ? curPos : frame?.positions ?? stepPositions(play, 0);
  const ball = editing ? resolveBall(step.ball, curPos) : frame ? frame.ball : resolveBall(play.steps[0].ball, play.steps[0].positions);
  const ballScale = frame?.ballScale ?? 1;
  const still = editing || !frame;
  const facing = still ? stepFacing(play, k, positions) : (frame.facing ?? {});
  const intents = showIntents ? frameIntents(play, still ? { positions, ball, ballScale: 1, stepIndex: k, t: 1 } : frame) : null;

  /* ---------- Tracés ---------- */

  const tool = editing ? (edit!.tool ?? null) : null;
  const [draft, setDraft] = useState<{ type: DrawingType; points: Vec[] } | null>(null);
  const [hover, setHover] = useState<Vec | null>(null);
  useEffect(() => {
    setDraft(null);
    setHover(null);
  }, [tool]);
  const playingDraw = !!frame && !editing;
  const selDrawing = editing ? (edit!.selectedDrawing ?? null) : null;
  const shownDrawings = (play.drawings ?? [])
    .map((d) => ({ d, o: d.id === selDrawing ? Math.max(0.35, drawingOpacity(d, k, 1, false)) : drawingOpacity(d, k, frame?.t ?? 1, playingDraw) }))
    .filter((x) => x.o > 0);
  const finishZone = (pts: Vec[]) => {
    if (pts.length >= 3) edit?.onAddDrawing?.({ type: 'zone', points: pts });
    setDraft(null);
    setHover(null);
  };

  // molette : rotation du joueur sélectionné (Maj = rotation fine)
  const editRef = useRef(edit);
  editRef.current = edit;
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !editing) return;
    const on = (e: WheelEvent) => {
      const ed = editRef.current;
      if (!ed?.selectedId || !ed.onRotate) return;
      e.preventDefault();
      ed.onRotate(ed.selectedId, (e.deltaY > 0 ? 1 : -1) * (e.shiftKey ? 3 : 15));
    };
    svg.addEventListener('wheel', on, { passive: false });
    return () => svg.removeEventListener('wheel', on);
  }, [editing]);

  /* ---------- Pointeur ---------- */

  const toSvg = (e: { clientX: number; clientY: number }): Vec => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const startDrag = (e: RPointerEvent, target: DragTarget) => {
    if (!edit) return;
    e.stopPropagation();
    e.preventDefault();
    svgRef.current?.setPointerCapture(e.pointerId);
    drag.current = target;
    startPt.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: RPointerEvent) => {
    if (tool === 'zone' && draft) setHover(toSvg(e));
    const d = drag.current;
    if (!d || !edit) return;
    // petit seuil pour qu'un tap au doigt ne soit pas pris pour un déplacement
    if (!d.moved && Math.hypot(e.clientX - startPt.current.x, e.clientY - startPt.current.y) < 4) return;
    const p = toSvg(e);
    if (!d.moved && d.type !== 'create') edit.onBeginChange(); // point d'annulation seulement si quelque chose bouge
    d.moved = true;
    if (d.type === 'token') {
      const c = clampToView(p.x - d.offset.x, p.y - d.offset.y);
      edit.onMoveToken(d.id, { x: +c.x.toFixed(2), y: +c.y.toFixed(2) });
    } else if (d.type === 'curve' && prev) {
      const a = prev.positions[d.id];
      const b = step.positions[d.id];
      edit.onCurve(d.id, controlFromMid(a, p, b));
    } else if (d.type === 'create') {
      setDraft((dr) => dr && { ...dr, points: [dr.points[0], round(p)] });
    } else if (d.type === 'drawing') {
      edit.onDrawingChange?.(d.id, moveDrawing(d.orig, p.x - d.start.x, p.y - d.start.y));
    } else if (d.type === 'vertex') {
      const dw = play.drawings?.find((x) => x.id === d.id);
      if (dw) {
        const pts = dw.points.slice();
        pts[d.index] = round(p);
        edit.onDrawingChange?.(d.id, pts);
      }
    } else if (d.type === 'ball') {
      const near = nearestToken(p);
      setBallHover(near);
      const c = clampToView(p.x, p.y);
      edit.onBall(null, { x: +c.x.toFixed(2), y: +c.y.toFixed(2) });
    }
  };

  const onPointerUp = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !edit) return;
    svgRef.current?.releasePointerCapture?.(e.pointerId);
    if (d.type === 'token' && !d.moved) {
      const tok = play.tokens.find((t) => t.id === d.id);
      if (isDoubleTap(`t-${d.id}`) && tok?.kind !== 'cone') edit.onGiveBall(d.id);
      else edit.onSelect(d.id);
    }
    if (d.type === 'curve' && !d.moved && isDoubleTap(`c-${d.id}`)) edit.onCurve(d.id, null);
    if (d.type === 'ball') {
      const near = nearestToken(toSvg(e));
      if (near) edit.onBall(near);
      setBallHover(null);
    }
    if (d.type === 'create') {
      if (draft && dist(draft.points[0], draft.points[1]) > 0.3) edit.onAddDrawing?.({ type: draft.type, points: draft.points });
      setDraft(null);
    }
  };

  const onBackgroundDown = (e: RPointerEvent) => {
    if (!editing) return;
    if (!tool) {
      edit!.onSelect(null);
      edit!.onSelectDrawing?.(null);
      return;
    }
    const p = round(toSvg(e));
    if (tool === 'texte') return edit!.onAddDrawing?.({ type: 'texte', points: [p], text: 'Texte' });
    if (tool === 'zone') {
      e.preventDefault();
      const dbl = isDoubleTap('zone');
      const pts = draft?.points ?? [];
      if (pts.length >= 3 && dist(p, pts[0]) < 0.7) return finishZone(pts);
      if (dbl && pts.length >= 3) return finishZone(dist(p, pts[pts.length - 1]) < 0.5 ? pts : [...pts, p]);
      setDraft({ type: 'zone', points: [...pts, p] });
      return;
    }
    startDrag(e, { type: 'create', moved: false });
    setDraft({ type: tool, points: [p, p] });
  };

  const drawColor = (c: string) => (light && c === '#ffffff' ? '#334155' : c);
  const renderDrawing = (d: Drawing, o: number, isDraft = false) => {
    const sel = d.id === selDrawing;
    const color = drawColor(d.color);
    const grab =
      editing && !tool && !isDraft
        ? (e: RPointerEvent) => {
            edit!.onSelect(null);
            edit!.onSelectDrawing?.(d.id);
            startDrag(e, { type: 'drawing', id: d.id, start: toSvg(e), orig: d.points, moved: false });
          }
        : undefined;
    const style = { pointerEvents: tool || isDraft ? ('none' as const) : undefined };
    if (d.type === 'texte') {
      const p = d.points[0];
      return (
        <g key={d.id} opacity={o} style={style} className={grab ? 'cursor-move' : undefined} onPointerDown={grab}>
          <text
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={0.62}
            fontWeight={800}
            fill={color}
            stroke={d.color === '#0f172a' || light ? '#fff' : '#0f172a'}
            strokeWidth={0.14}
            paintOrder="stroke"
            style={{ fontFamily: 'inherit' }}
          >
            {d.text}
          </text>
          {sel && <circle cx={p.x} cy={p.y} r={0.18} fill="#fff" stroke="#0f172a" strokeWidth={0.05} />}
        </g>
      );
    }
    const path = drawingPath(d);
    if (!path) return null;
    const filled = isFilled(d.type);
    return (
      <g key={d.id} opacity={o} style={style} className={grab ? 'cursor-move' : undefined} onPointerDown={grab}>
        {grab && <path d={path} fill={filled ? 'transparent' : 'none'} stroke="transparent" strokeWidth={0.7} />}
        <path
          d={path}
          fill={filled ? color : 'none'}
          fillOpacity={filled ? 0.24 : undefined}
          stroke={color}
          strokeWidth={filled ? 0.08 : 0.14}
          strokeDasharray={d.dashed ? '0.35 0.25' : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          markerEnd={d.type === 'fleche' ? `url(#ah-${uid}-${color.slice(1)})` : undefined}
        />
        {sel && <path d={path} fill="none" stroke={light ? '#0f172a' : '#fff'} strokeWidth={0.04} strokeDasharray="0.12 0.12" />}
      </g>
    );
  };

  const nearestToken = (p: Vec) => {
    let best: string | null = null;
    let bd = 1.3;
    for (const t of play.tokens) {
      if (t.kind === 'cone') continue;
      const q = curPos[t.id];
      if (!q) continue;
      const d = dist(p, q);
      if (d < bd) {
        bd = d;
        best = t.id;
      }
    }
    return best;
  };

  /* ---------- Flèches ---------- */

  type Arrow = { d: string; color: string; key: string; dashed?: boolean; head?: boolean; width?: number; owner?: string };
  const arrows: Arrow[] = [];
  const handles: { id: string; p: Vec; color: string }[] = [];
  if (prev && prevPos && showArrows) {
    const screens = new Set(step.screens ?? []);
    const defenders = play.tokens.filter((t) => t.team === 'B' && t.kind === 'player');
    for (const t of play.tokens) {
      const a = prevPos[t.id];
      const b = curPos[t.id];
      if (!a || !b) continue;
      const moved = !same(a, b, 0.05);
      const color = tokenColor(t);
      const c = autoIds.has(t.id) ? undefined : step.curves[t.id];
      if (screens.has(t.id)) {
        // écran : course terminée par une barre, ou barre seule face au défenseur le plus proche
        let dir: Vec;
        if (moved) {
          const near = pointAt(a, b, c, 0.97);
          dir = { x: b.x - near.x, y: b.y - near.y };
          const d = arrowPath(a, b, c, TOKEN_R + 0.2);
          if (d) arrows.push({ d, color, key: t.id, head: false, owner: t.id });
        } else {
          const opp = defenders.map((x) => curPos[x.id]).filter(Boolean).sort((p, q) => dist(p, b) - dist(q, b))[0] ?? { x: 10, y: 0 };
          dir = { x: opp.x - b.x, y: opp.y - b.y };
        }
        const l = Math.hypot(dir.x, dir.y) || 1;
        const at = { x: b.x + (dir.x / l) * (TOKEN_R + 0.2), y: b.y + (dir.y / l) * (TOKEN_R + 0.2) };
        arrows.push({ d: screenBar(at, dir), color, key: `scr-${t.id}`, head: false, width: 0.2, owner: t.id });
      } else if (moved) {
        const dribble = prev.ball.holder === t.id && step.ball.holder === t.id;
        const d = dribble ? zigzagPath(a, b, c, TOKEN_R + 0.12) : arrowPath(a, b, c, TOKEN_R + 0.12);
        if (d) arrows.push({ d, color, key: t.id, owner: t.id });
      }
      if (moved && editing && !autoIds.has(t.id)) handles.push({ id: t.id, p: c ? midFromControl(a, c, b) : lerp(a, b, 0.5), color });
    }
    if (isPass(prev.ball, step.ball)) {
      // passe : de la position du porteur à la fin de l'étape précédente vers le receveur à l'arrivée
      const from = resolveBall(prev.ball, curPos);
      const to = resolveBall(step.ball, curPos);
      const shot = !step.ball.holder && isShotTarget(to);
      if (from && to) {
        const d = arrowPath(from, to, undefined, step.ball.holder ? 0.5 : 0.2, 0.25);
        const owner = prev.ball.holder ?? undefined; // la passe appartient au passeur (mode focus)
        if (d) arrows.push(shot ? { d, color: '#f97316', key: 'pass', width: 0.17, owner } : { d, color: light ? '#ca8a04' : '#facc15', key: 'pass', dashed: true, owner });
      }
    }
  }
  const dim = (id?: string) => (focusId && id !== focusId ? 0.28 : 1);
  // les barres d'écran passent au-dessus des jetons (sinon cachées par le défenseur bloqué)
  const bars = arrows.filter((a) => a.key.startsWith('scr-'));
  const lines = arrows.filter((a) => !a.key.startsWith('scr-'));

  const ghostTokens = editing && prevPos ? play.tokens.filter((t) => prevPos[t.id] && !same(prevPos[t.id], curPos[t.id], 0.05)) : [];

  return (
    <svg
      ref={svgRef}
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      className={`block select-none ${editing ? 'touch-none' : ''} ${className ?? ''}`}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerDown={onBackgroundDown}
      role="img"
      aria-label={`Schéma : ${play.title}`}
    >
      <defs>
        {[...new Set(play.tokens.map(tokenColor).concat('#facc15', '#f97316', '#ca8a04', '#334155', ...DRAW_COLORS.map((x) => x.c)))].map((c) => (
          <marker key={c} id={`ah-${uid}-${c.slice(1)}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse" markerUnits="strokeWidth">
            <path d="M0 0 L10 5 L0 10 Z" fill={c} stroke="#fff" strokeWidth="0.8" />
          </marker>
        ))}
        <radialGradient id={`ball-${uid}`} cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="0.6" stopColor="#facc15" />
          <stop offset="1" stopColor="#ca8a04" />
        </radialGradient>
      </defs>

      <Court uid={uid} light={light} />

      {play.tokens
        .filter((t) => (showTrails && !focusId) || t.id === focusId)
        .map((t) => (
          <path
            key={`tr-${t.id}`}
            d={fullPath(play, t.id)}
            fill="none"
            stroke={tokenColor(t)}
            strokeWidth={t.id === focusId ? 0.12 : 0.07}
            strokeDasharray="0.15 0.15"
            opacity={t.id === focusId ? 0.9 : 0.55}
          />
        ))}

      {shownDrawings.map(({ d, o }) => renderDrawing(d, o))}
      {draft &&
        renderDrawing(
          { id: 'draft', type: draft.type, points: draft.type === 'zone' && hover ? [...draft.points, hover] : draft.points, color: edit?.penColor ?? '#ef4444', from: 0 },
          0.9,
          true,
        )}
      {draft?.type === 'zone' &&
        draft.points.map((p, i) => <circle key={`dz-${i}`} cx={p.x} cy={p.y} r={i === 0 ? 0.22 : 0.12} fill="#fff" stroke="#0f172a" strokeWidth={0.04} style={{ pointerEvents: 'none' }} />)}

      {ghostTokens.map((t) => {
        const p = prevPos![t.id];
        return <circle key={`g-${t.id}`} cx={p.x} cy={p.y} r={TOKEN_R * 0.85} fill={tokenColor(t)} opacity={0.25} stroke="#fff" strokeWidth={0.05} strokeDasharray="0.12 0.1" />;
      })}

      <g opacity={editing ? 1 : 0.8}>
        {!light &&
          lines.map((a) => (
            <path
              key={`c-${a.key}`}
              d={a.d}
              fill="none"
              stroke="#fff"
              strokeWidth={(a.width ?? (a.dashed ? 0.11 : 0.13)) + 0.11}
              strokeDasharray={a.dashed ? '0.3 0.22' : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.75 * dim(a.owner)}
            />
          ))}
        {lines.map((a) => (
          <path
            key={a.key}
            d={a.d}
            fill="none"
            stroke={a.color}
            strokeWidth={a.width ?? (a.dashed ? 0.11 : 0.13)}
            strokeDasharray={a.dashed ? '0.3 0.22' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={dim(a.owner)}
            markerEnd={a.head === false ? undefined : `url(#ah-${uid}-${a.color.slice(1)})`}
          />
        ))}
      </g>

      {play.tokens.map((t) => {
        const p = positions[t.id];
        if (!p) return null;
        const color = tokenColor(t);
        const selected = editing && edit!.selectedId === t.id;
        const label = display?.label(t) ?? t.label;
        const name = display?.name(t);
        const fs = label.length >= 3 ? 0.38 : label.length === 2 ? 0.46 : 0.56;
        return (
          <g
            key={t.id}
            transform={`translate(${p.x} ${p.y})`}
            opacity={dim(t.id)}
            style={tool ? { pointerEvents: 'none' } : undefined}
            className={editing ? 'cursor-grab active:cursor-grabbing' : undefined}
            onPointerDown={editing ? (e) => startDrag(e, { type: 'token', id: t.id, offset: { x: toSvg(e).x - p.x, y: toSvg(e).y - p.y }, moved: false }) : undefined}
          >
            {editing && <circle r={TOKEN_R + 0.3} fill="transparent" />}
            {editing && t.auto && <circle r={TOKEN_R + 0.16} fill="none" stroke="#fde047" strokeWidth={0.06} strokeDasharray="0.14 0.1" />}
            {focusId === t.id && <circle r={TOKEN_R + 0.3} fill="none" stroke="#fde047" strokeWidth={0.14} />}
            {(selected || ballHover === t.id) && <circle r={TOKEN_R + 0.22} fill="none" stroke={ballHover === t.id ? '#facc15' : '#fff'} strokeWidth={0.1} opacity={0.9} />}
            {/* ombre portée (un simple disque : fluide même sur téléphone) */}
            <circle cx={0.07} cy={0.12} r={TOKEN_R} fill="#000" opacity={0.28} />
            {showFacing && t.kind !== 'cone' && facing[t.id] !== undefined && (
              <g transform={`rotate(${(facing[t.id] / DEG).toFixed(1)})`} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
                <path d={ARMS} stroke="#fff" strokeWidth={0.24} />
                <path d={ARMS} stroke={color} strokeWidth={0.13} />
              </g>
            )}
            {showFacing && t.kind !== 'cone' && facing[t.id] !== undefined && (
              <path d={NOSE} transform={`rotate(${(facing[t.id] / DEG).toFixed(1)})`} fill={color} stroke="#fff" strokeWidth={0.06} strokeLinejoin="round" />
            )}
            {t.kind === 'cone' ? (
              <path d="M0 -0.5 L0.45 0.35 L-0.45 0.35 Z" fill={color} stroke="#fff" strokeWidth={0.07} />
            ) : (
              <>
                {t.kind === 'goalkeeper' ? (
                  <rect x={-TOKEN_R} y={-TOKEN_R} width={TOKEN_R * 2} height={TOKEN_R * 2} rx={0.18} fill={color} stroke="#fff" strokeWidth={0.08} />
                ) : (
                  <circle r={TOKEN_R} fill={color} stroke="#fff" strokeWidth={0.08} />
                )}
                <text y={0.02} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight={800} fill="#fff" style={{ pointerEvents: 'none', fontFamily: 'inherit' }}>
                  {label}
                </text>
                {name && (
                  <text
                    y={TOKEN_R + 0.42}
                    textAnchor="middle"
                    fontSize={0.42}
                    fontWeight={700}
                    fill="#fff"
                    stroke="#0f172a"
                    strokeWidth={0.12}
                    paintOrder="stroke"
                    style={{ pointerEvents: 'none', fontFamily: 'inherit' }}
                  >
                    {name.length > 10 ? name.slice(0, 9) + '…' : name}
                  </text>
                )}
              </>
            )}
          </g>
        );
      })}

      {bars.map((a) => (
        <g key={a.key} opacity={dim(a.owner)}>
          <path d={a.d} stroke={light ? '#0f172a' : '#fff'} strokeWidth={0.34} strokeLinecap="round" />
          <path d={a.d} stroke={a.color} strokeWidth={0.2} strokeLinecap="round" />
        </g>
      ))}

      {intents &&
        Object.entries(intents).map(([id, it]) => {
          const p = positions[id];
          if (!p) return null;
          const label = INTENT_META[it].court;
          const w = label.length * 0.24 + 0.5;
          return (
            <g key={`it-${id}`} transform={`translate(${p.x} ${p.y - TOKEN_R - 0.48})`} opacity={dim(id)} style={{ pointerEvents: 'none' }}>
              <rect x={-w / 2} y={-0.3} width={w} height={0.6} rx={0.3} fill={intentColor(it)} stroke="#fff" strokeWidth={0.05} />
              <text y={0.02} textAnchor="middle" dominantBaseline="central" fontSize={0.36} fontWeight={800} fill="#fff" style={{ fontFamily: 'inherit' }}>
                {label}
              </text>
            </g>
          );
        })}

      {editing &&
        !tool &&
        selDrawing &&
        (play.drawings ?? [])
          .find((d) => d.id === selDrawing && d.type !== 'texte')
          ?.points.map((p, i) => (
            <circle
              key={`v-${i}`}
              cx={p.x}
              cy={p.y}
              r={0.2}
              fill="#fff"
              stroke="#0f172a"
              strokeWidth={0.05}
              className="cursor-move"
              onPointerDown={(e) => startDrag(e, { type: 'vertex', id: selDrawing, index: i, moved: false })}
            />
          ))}

      {editing &&
        !tool &&
        handles.map((h) => (
          <g key={`h-${h.id}`} className="cursor-grab" onPointerDown={(e) => startDrag(e, { type: 'curve', id: h.id, moved: false })}>
            <circle cx={h.p.x} cy={h.p.y} r={0.42} fill="transparent" />
            <circle cx={h.p.x} cy={h.p.y} r={0.2} fill="#fff" stroke={h.color} strokeWidth={0.08} />
          </g>
        ))}

      {ball && (
        <g
          transform={`translate(${ball.x} ${ball.y}) scale(${ballScale})`}
          className={editing ? 'cursor-grab' : undefined}
          style={tool ? { pointerEvents: 'none' } : undefined}
          onPointerDown={editing ? (e) => startDrag(e, { type: 'ball', moved: false }) : undefined}
        >
          {editing && <circle r={0.6} fill="transparent" />}
          <circle r={0.27} fill={`url(#ball-${uid})`} stroke="#713f12" strokeWidth={0.04} />
          <path d="M-0.27 0 Q0 -0.12 0.27 0 M0 -0.27 Q0.1 0 0 0.27" fill="none" stroke="#713f12" strokeWidth={0.025} opacity={0.6} />
        </g>
      )}
    </svg>
  );
}
