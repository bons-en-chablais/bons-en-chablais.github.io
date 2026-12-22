import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BallState, Drawing, DrawingType, EasingName, PassTiming, Phase, Play, RosterPlayer, Token, TokenKind, Team, Vec } from '../types';
import type { IntentionId } from '../content/types';
import { DRAW_COLORS, DRAW_TOOLS, toolName } from '../lib/drawings';
import { DEG } from '../lib/facing';
import { FAMILY_LABELS, INTENT_IDS, INTENT_META } from '../lib/intentions';
import { usePlaybook } from '../store';
import { usePlayer } from '../lib/usePlayer';
import { EASING_LABELS, PASS_LABELS, cloneStep, computeFrame, isPass, same, stepFacing, stepPositions, stepStartTime, totalDuration } from '../lib/engine';
import { AI_LEVELS } from '../lib/defense';
import { FORCES, PHASES, autoAssign, defaultPhase } from '../lib/tactics';
import { useTokenDisplay } from '../lib/useDisplay';
import { LabelSelect } from './LabelSelect';
import { useRoster } from '../lib/club';
import { uid } from '../lib/templates';
import { COURT_W, TEAM_COLORS } from '../lib/court';
import { Stage, tokenColor, type StageEditApi } from './Stage';
import { PlaybackBar } from './PlaybackBar';
import { ExportDialog } from './ExportDialog';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { toast } from './Toast';
import { navigate } from '../App';

const PALETTE = ['#2563eb', '#111827', '#0ea5e9', '#0f766e', '#16a34a', '#6d4aff', '#dc2626', '#ea580c', '#9333ea', '#db2777', '#f59e0b', '#334155'];
const sameBall = (a: BallState, b: BallState) => a.holder === b.holder && (a.holder !== null || same(a.pos, b.pos));

export function Editor({ id }: { id: string }) {
  const play = usePlaybook((s) => s.plays.find((p) => p.id === id));
  const clubPlay = usePlaybook((s) => s.club.plays.find((p) => p.id === id));
  const adopt = usePlaybook((s) => s.adoptClubPlay);
  if (!play && clubPlay)
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <span className="rounded-md bg-emerald-100 px-2 py-1 text-xs font-black text-emerald-700">PLAYBOOK DU CLUB</span>
        <h1 className="mt-3 text-xl font-extrabold">{clubPlay.title}</h1>
        <p className="mt-2 text-sm text-slate-600">
          Cette combinaison est publiée par le club. Pour la modifier, créez-en une copie sur cet appareil. Les autres ne verront vos changements que lorsqu’ils seront republiés pour le club.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button className="btn-ghost" onClick={() => history.back()}>
            Annuler
          </button>
          <button className="btn-primary" onClick={() => adopt(id)}>
            <Icon name="edit" className="h-4 w-4" /> Créer ma copie modifiable
          </button>
        </div>
      </div>
    );
  if (!play)
    return (
      <div className="p-10 text-center">
        <p className="font-semibold">Combinaison introuvable.</p>
        <button className="btn-primary mt-4" onClick={() => navigate('/')}>
          Retour
        </button>
      </div>
    );
  return <EditorInner play={play} />;
}

function EditorInner({ play }: { play: Play }) {
  const update = usePlaybook((s) => s.updatePlay);
  const checkpoint = usePlaybook((s) => s.checkpoint);
  const undo = usePlaybook((s) => s.undo);
  const redo = usePlaybook((s) => s.redo);
  usePlaybook((s) => s.historyTick);
  const canUndo = usePlaybook.getState().canUndo(play.id);
  const canRedo = usePlaybook.getState().canRedo(play.id);

  const [k, setK] = useState(play.steps.length > 1 ? 1 : 0);
  const [selected, setSelected] = useState<string | null>(null);
  const [tool, setTool] = useState<DrawingType | null>(null);
  const [pen, setPen] = useState('#ef4444');
  const [selDrawing, setSelDrawing] = useState<string | null>(null);
  const [showIntents, setShowIntents] = useState(true);
  const lastRotate = useRef(0);
  const [exporting, setExporting] = useState(false);
  const [help, setHelp] = useState(() => !localStorage.getItem('pb-help-seen'));
  const player = usePlayer(play);
  const previewing = player.playing;
  const roster = useRoster();
  const display = useTokenDisplay(play);

  const stepIdx = Math.min(k, play.steps.length - 1);
  const step = play.steps[stepIdx];
  const selToken = play.tokens.find((t) => t.id === selected) ?? null;
  const selDraw = play.drawings?.find((d) => d.id === selDrawing) ?? null;
  const mut = useCallback((fn: (d: Play) => void, record = true) => update(play.id, fn, { record }), [update, play.id]);

  /* ---------- Actions sur le terrain ---------- */

  const editApi: StageEditApi = {
    stepIndex: stepIdx,
    selectedId: selected,
    onSelect: (tid) => {
      setSelected(tid);
      if (tid) setSelDrawing(null);
    },
    tool,
    penColor: pen,
    selectedDrawing: selDrawing,
    onSelectDrawing: (did) => {
      setSelDrawing(did);
      if (did) setSelected(null);
    },
    onAddDrawing: (dr) => {
      const did = uid();
      mut((d) => void (d.drawings ??= []).push({ id: did, color: pen, from: stepIdx, ...dr }));
      setSelDrawing(did);
      setSelected(null);
      if (dr.type === 'texte') setTool(null);
    },
    onDrawingChange: (did, pts) =>
      mut((d) => {
        const x = d.drawings?.find((y) => y.id === did);
        if (x) x.points = pts;
      }, false),
    onRotate: (tid, delta) => {
      const now = performance.now();
      if (now - lastRotate.current > 700) checkpoint(play.id);
      lastRotate.current = now;
      const cur = stepFacing(play, stepIdx, stepPositions(play, stepIdx))[tid] ?? 0;
      setFacing(tid, Math.round(cur / DEG + delta), false);
    },
    onBeginChange: () => checkpoint(play.id),
    onMoveToken: (tid, pos) => {
      // état le plus récent (plusieurs mouvements peuvent arriver avant le re-rendu)
      const fresh = usePlaybook.getState().plays.find((p) => p.id === play.id) ?? play;
      const tok = fresh.tokens.find((t) => t.id === tid);
      if (tok?.auto) {
        if (stepIdx === 0) {
          // au départ : on déplace le poste de base du défenseur automatique
          const shown = stepPositions(fresh, 0)[tid];
          return mut((d) => {
            const h = d.steps[0].positions[tid];
            d.steps[0].positions[tid] = { x: +(h.x + pos.x - shown.x).toFixed(2), y: +(h.y + pos.y - shown.y).toFixed(2) };
          }, false);
        }
        // à une autre étape : le défenseur repasse en manuel, sans saut de position
        mut((d) => bake(d, fresh, [tid]), false);
        toast(`Défenseur ${tok.label} passé en mode manuel`);
      }
      mut((d) => {
        const old = d.steps[stepIdx].positions[tid];
        d.steps[stepIdx].positions[tid] = pos;
        // les étapes suivantes où le joueur n'avait pas bougé le suivent
        for (let j = stepIdx + 1; j < d.steps.length; j++) {
          if (!same(d.steps[j].positions[tid], old)) break;
          d.steps[j].positions[tid] = pos;
        }
      }, false);
    },
    onCurve: (tid, c) =>
      mut((d) => {
        if (c) d.steps[stepIdx].curves[tid] = { x: +c.x.toFixed(2), y: +c.y.toFixed(2) };
        else delete d.steps[stepIdx].curves[tid];
      }, !c),
    onBall: (holder, pos) => setBall(holder ? { holder } : { holder: null, pos }, false),
    onGiveBall: (tid) => setBall({ holder: tid }, true),
  };

  const setBall = (ball: BallState, record: boolean) =>
    mut((d) => {
      const old = d.steps[stepIdx].ball;
      d.steps[stepIdx].ball = ball;
      for (let j = stepIdx + 1; j < d.steps.length; j++) {
        if (!sameBall(d.steps[j].ball, old)) break;
        d.steps[j].ball = { ...ball };
      }
    }, record);

  /* ---------- Orientation, intentions, tracés ---------- */

  const setFacing = (tid: string, deg: number | null, record = true) =>
    mut((d) => {
      const s = d.steps[stepIdx];
      if (deg === null) {
        if (s.facing) delete s.facing[tid];
      } else (s.facing ??= {})[tid] = ((((deg + 180) % 360) + 360) % 360) - 180;
    }, record);

  const setIntent = (tid: string, it: IntentionId | null) =>
    mut((d) => {
      const s = d.steps[stepIdx];
      if (!it) {
        if (s.intents) delete s.intents[tid];
      } else (s.intents ??= {})[tid] = it;
    });

  const patchDrawing = (did: string, patch: Partial<Drawing>, record = true) =>
    mut((d) => {
      const x = d.drawings?.find((y) => y.id === did);
      if (x) Object.assign(x, patch);
      if (x && 'to' in patch && patch.to === undefined) delete x.to;
    }, record);

  const removeDrawing = (did: string) => {
    mut((d) => void (d.drawings = d.drawings?.filter((x) => x.id !== did)));
    setSelDrawing(null);
  };

  /* ---------- Défense automatique ---------- */

  /** Fige les positions calculées par l'IA dans les étapes et repasse les jetons en manuel. */
  const bake = (d: Play, src: Play, ids: string[]) => {
    const frames = src.steps.map((_, j) => stepPositions(src, j));
    d.steps.forEach((s, j) =>
      ids.forEach((id) => {
        if (frames[j][id]) s.positions[id] = { x: +frames[j][id].x.toFixed(2), y: +frames[j][id].y.toFixed(2) };
        delete s.curves[id];
      }),
    );
    d.tokens.forEach((t) => ids.includes(t.id) && (t.auto = false));
  };

  const defenders = play.tokens.filter((t) => t.team === 'B' && t.kind !== 'cone');
  const autoOn = defenders.some((t) => t.auto);

  const setAutoAll = (on: boolean) => {
    if (on) mut((d) => d.tokens.forEach((t) => t.team === 'B' && t.kind !== 'cone' && (t.auto = true)));
    else mut((d) => bake(d, play, defenders.filter((t) => t.auto).map((t) => t.id)));
    toast(on ? 'Les défenseurs suivent maintenant le ballon' : 'Défense manuelle : positions figées, modifiables');
  };

  const setAutoOne = (tid: string, on: boolean) => {
    if (on) mut((d) => void (d.tokens.find((t) => t.id === tid)!.auto = true));
    else mut((d) => bake(d, play, [tid]));
  };

  /* ---------- Effectif ---------- */

  const assign = (tid: string, rid: string | null) =>
    mut((d) => {
      const a = { ...(d.assignments ?? {}) };
      for (const k in a) if (a[k] === rid) delete a[k]; // un joueur n'occupe qu'un rôle
      if (rid) a[tid] = rid;
      else delete a[tid];
      d.assignments = a;
    });

  const assignAll = () => {
    const a = autoAssign(play, roster);
    mut((d) => void (d.assignments = a));
    toast(`${Object.keys(a).length} joueur(s) attribué(s) selon leurs postes`);
  };

  const toggleScreen = (tid: string) =>
    mut((d) => {
      const st = d.steps[stepIdx];
      const set = new Set(st.screens ?? []);
      if (set.has(tid)) set.delete(tid);
      else set.add(tid);
      st.screens = [...set];
    });

  /* ---------- Étapes ---------- */

  const addStep = () => {
    const fresh = cloneStep(play.steps[stepIdx], uid());
    mut((d) => {
      d.steps.splice(stepIdx + 1, 0, fresh);
      d.drawings?.forEach((x) => {
        if (x.from > stepIdx) x.from++;
        if (x.to !== undefined && x.to > stepIdx) x.to++;
      });
    });
    setK(stepIdx + 1);
    toast(`Étape ${stepIdx + 1} créée : déplacez les joueurs`);
  };

  const deleteStep = () => {
    if (play.steps.length <= 1) return;
    mut((d) => {
      d.steps.splice(stepIdx, 1);
      if (stepIdx === 0) d.steps[0].curves = {};
      d.drawings?.forEach((x) => {
        if (x.from > stepIdx) x.from--;
        if (x.to !== undefined && x.to >= stepIdx) x.to = Math.max(x.from, x.to - 1);
      });
    });
    setK(Math.max(0, stepIdx - 1));
  };

  const moveStep = (dir: -1 | 1) => {
    const to = stepIdx + dir;
    if (to < 1 || to >= play.steps.length || stepIdx === 0) return;
    mut((d) => {
      const [s] = d.steps.splice(stepIdx, 1);
      d.steps.splice(to, 0, s);
    });
    setK(to);
  };

  /* ---------- Jetons ---------- */

  const addToken = (kind: TokenKind, team: Team) => {
    const same = play.tokens.filter((t) => t.team === team && t.kind === kind);
    const label = kind === 'cone' ? '' : kind === 'goalkeeper' ? 'G' : String(same.length + 1);
    const tid = uid();
    const base: Vec = kind === 'goalkeeper' ? { x: 10, y: 0.7 } : { x: 10 + ((same.length % 5) - 2) * 1.6, y: team === 'B' ? 8.2 : 14 };
    mut((d) => {
      d.tokens.push({ id: tid, kind, team, label, auto: team === 'B' && kind !== 'cone' && autoOn ? true : undefined });
      d.steps.forEach((s) => (s.positions[tid] = { ...base }));
    });
    setSelected(tid);
  };

  const removeToken = (tid: string) => {
    mut((d) => {
      d.tokens = d.tokens.filter((t) => t.id !== tid);
      d.steps.forEach((s) => {
        const p = s.positions[tid];
        if (s.ball.holder === tid) s.ball = { holder: null, pos: p ? { x: p.x + 0.5, y: p.y - 0.45 } : { x: 10, y: 12 } };
        delete s.positions[tid];
        delete s.curves[tid];
      });
    });
    setSelected(null);
  };

  const patchToken = (tid: string, patch: Partial<Token>) =>
    mut((d) => {
      const t = d.tokens.find((x) => x.id === tid);
      if (t) Object.assign(t, patch);
    });

  const mirror = () =>
    mut((d) => {
      const f = (v: Vec) => ({ x: +(COURT_W - v.x).toFixed(2), y: v.y });
      d.steps.forEach((s) => {
        for (const id in s.positions) s.positions[id] = f(s.positions[id]);
        for (const id in s.curves) s.curves[id] = f(s.curves[id]);
        if (s.ball.pos) s.ball.pos = f(s.ball.pos);
        for (const id in s.facing ?? {}) s.facing![id] = s.facing![id] === 0 || Math.abs(s.facing![id]) === 180 ? 180 - Math.abs(s.facing![id]) : Math.sign(s.facing![id]) * (180 - Math.abs(s.facing![id]));
      });
      d.drawings?.forEach((x) => (x.points = x.points.map(f)));
    });

  /* ---------- Aperçu ---------- */

  const preview = useCallback(() => {
    if (player.playing) return player.pause();
    setSelected(null);
    player.seek(stepStartTime(play, Math.max(0, stepIdx - 1)));
    player.play();
  }, [player, play, stepIdx]);

  // quand l'aperçu s'arrête, on se replace sur l'étape atteinte
  useEffect(() => {
    if (previewing) return;
    if (player.time > 0) {
      const f = computeFrame(play, player.time);
      setK(f.t >= 0.999 ? f.stepIndex : Math.max(0, f.stepIndex - 1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewing]);

  /* ---------- Clavier ---------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(play.id);
        else undo(play.id);
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo(play.id);
      } else if (e.code === 'Space') {
        e.preventDefault();
        preview();
      } else if (e.key === 'ArrowRight') setK((v) => Math.min(play.steps.length - 1, v + 1));
      else if (e.key === 'ArrowLeft') setK((v) => Math.max(0, v - 1));
      else if (e.key.toLowerCase() === 'n' && !mod) addStep();
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) removeToken(selected);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selDrawing) removeDrawing(selDrawing);
      else if (e.key === 'Escape') {
        setSelected(null);
        setSelDrawing(null);
        setTool(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const frame = previewing ? computeFrame(play, player.time) : undefined;
  const total = totalDuration(play);
  const passHere = stepIdx > 0 && isPass(play.steps[stepIdx - 1].ball, step.ball);
  const holderLabel = useMemo(() => play.tokens.find((t) => t.id === step.ball.holder)?.label, [play.tokens, step.ball.holder]);

  return (
    <div className="flex h-dvh flex-col bg-slate-100">
      {/* ---------- Barre du haut ---------- */}
      <header className="flex items-center gap-1 border-b border-slate-200 bg-white px-2 py-1.5 sm:gap-2 sm:px-3">
        <button className="btn-icon" onClick={() => navigate('/')} title="Retour au playbook">
          <Icon name="back" />
        </button>
        <input
          className="min-w-0 flex-1 rounded-lg px-2 py-1.5 text-base font-extrabold outline-none hover:bg-slate-100 focus:bg-slate-100 sm:text-lg"
          value={play.title}
          onChange={(e) => mut((d) => void (d.title = e.target.value), false)}
          aria-label="Nom de la combinaison"
        />
        <select
          className={`rounded-lg px-2 py-1.5 text-xs font-bold uppercase ${play.category === 'attaque' ? 'bg-blue-50 text-brand-600' : 'bg-violet-50 text-violet-700'}`}
          value={play.category}
          onChange={(e) =>
            mut((d) => {
              d.category = e.target.value as Play['category'];
              d.phase = defaultPhase(d.category);
            })
          }
        >
          <option value="attaque">Attaque</option>
          <option value="defense">Défense</option>
        </select>
        <button className="btn-icon" disabled={!canUndo} onClick={() => undo(play.id)} title="Annuler (Ctrl+Z)">
          <Icon name="undo" />
        </button>
        <button className="btn-icon" disabled={!canRedo} onClick={() => redo(play.id)} title="Rétablir (Ctrl+Y)">
          <Icon name="redo" />
        </button>
        <button className="btn-icon hidden sm:inline-flex" onClick={() => setHelp(true)} title="Aide">
          <Icon name="help" />
        </button>
        <button className="btn-soft hidden md:inline-flex" onClick={() => setExporting(true)}>
          <Icon name="share" className="h-4 w-4" /> Partager
        </button>
        <button className="btn-primary" onClick={() => navigate(`/voir/${play.id}`)}>
          <Icon name="eye" className="h-4 w-4" /> <span className="hidden sm:inline">Présenter</span>
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* ---------- Terrain ---------- */}
        <section className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-1.5 px-3 pt-2 text-xs">
            <ToolButton color={TEAM_COLORS.A} onClick={() => addToken('player', 'A')} label="Attaquant" />
            <ToolButton color={TEAM_COLORS.B} onClick={() => addToken('player', 'B')} label="Défenseur" />
            <ToolButton color="#16a34a" square onClick={() => addToken('goalkeeper', 'B')} label="Gardien" />
            <ToolButton color="#f59e0b" cone onClick={() => addToken('cone', 'N')} label="Plot" />
            <LabelSelect className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-700 ring-1 ring-slate-200" />
            <span className="mx-1 h-5 w-px bg-slate-300" />
            {defenders.length > 0 && (
              <button
                className={`btn px-2.5 py-1 text-xs ${autoOn ? 'bg-amber-400 text-amber-950 shadow-sm hover:bg-amber-300' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'}`}
                onClick={() => setAutoAll(!autoOn)}
                title="Les défenseurs suivent le ballon automatiquement (glissements, sortie sur le porteur, aide, pivot)"
              >
                <Icon name="brain" className="h-4 w-4" /> Défense auto {autoOn ? 'ON' : 'OFF'}
              </button>
            )}
            <button className="btn-ghost px-2 py-1 text-xs" onClick={mirror} title="Inverser gauche / droite">
              <Icon name="mirror" className="h-4 w-4" /> Symétrie
            </button>
            {defenders.length > 0 && (
              <label className="flex cursor-pointer items-center gap-1 px-1 font-semibold text-slate-600" title="Affiche l'intention défensive (harceler, aider, glisser…) au-dessus des défenseurs">
                <input type="checkbox" checked={showIntents} onChange={(e) => setShowIntents(e.target.checked)} /> Intentions
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1 px-3 pt-1.5 text-xs">
            <span className="mr-1 font-bold uppercase tracking-wide text-slate-400">Tracés</span>
            {DRAW_TOOLS.map((tl) => (
              <button
                key={tl.id}
                className={`btn gap-1 px-2 py-1 text-xs ${tool === tl.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'}`}
                onClick={() => {
                  setTool(tool === tl.id ? null : tl.id);
                  setSelected(null);
                }}
                title={tl.aide}
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <path d={tl.icon} />
                </svg>
                <span className="hidden sm:inline">{tl.nom}</span>
              </button>
            ))}
            {(tool || selDraw) && (
              <span className="ml-1 flex items-center gap-1">
                {DRAW_COLORS.map(({ c, nom }) => (
                  <button
                    key={c}
                    title={nom}
                    className={`h-5 w-5 rounded-full ring-1 ring-slate-300 ${(selDraw?.color ?? pen) === c ? 'outline-2 outline-offset-1 outline-slate-900' : ''}`}
                    style={{ background: c }}
                    onClick={() => {
                      setPen(c);
                      if (selDraw) patchDrawing(selDraw.id, { color: c });
                    }}
                  />
                ))}
              </span>
            )}
          </div>

          <div className="relative min-h-[320px] flex-1 p-2">
            <Stage play={play} frame={frame} edit={editApi} display={display} showIntents={showIntents} className={`absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)] ${tool ? 'cursor-crosshair' : ''}`} />
            {tool && (
              <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                {DRAW_TOOLS.find((x) => x.id === tool)!.aide} · Échap pour finir
              </div>
            )}
            {!tool && !previewing && stepIdx > 0 && (
              <div className="pointer-events-none absolute left-1/2 top-3 hidden -translate-x-1/2 rounded-full md:block bg-slate-900/70 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                Étape {stepIdx} · les cercles pâles = position à l'étape précédente
              </div>
            )}
          </div>

          {/* ---------- Timeline ---------- */}
          <div className="border-t border-slate-200 bg-white px-3 py-2">
            {previewing ? (
              <div className="mx-auto max-w-3xl">
                <PlaybackBar play={play} player={player} />
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700 disabled:opacity-40"
                  onClick={preview}
                  disabled={play.steps.length < 2}
                  title="Aperçu de l'étape (Espace)"
                >
                  <Icon name="play" className="h-5 w-5" />
                </button>
                <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
                  {play.steps.map((s, i) => (
                    <button
                      key={s.id}
                      onClick={() => setK(i)}
                      className={`flex shrink-0 flex-col items-center rounded-xl border-2 px-3 py-1 transition ${i === stepIdx ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
                    >
                      <span className="text-sm font-extrabold">{i === 0 ? 'Départ' : i}</span>
                      <span className="text-[10px] font-medium opacity-70">{i === 0 ? 'placement' : `${s.duration.toFixed(1)} s`}</span>
                    </button>
                  ))}
                  <button onClick={addStep} className="flex shrink-0 items-center gap-1 rounded-xl border-2 border-dashed border-brand-500/60 px-3 py-2.5 text-sm font-bold text-brand-600 hover:bg-brand-50" title="Nouvelle étape (N)">
                    <Icon name="plus" className="h-4 w-4" /> Étape
                  </button>
                </div>
                <span className="hidden shrink-0 text-xs text-slate-500 sm:block">Total {total.toFixed(1)} s</span>
              </div>
            )}
          </div>
        </section>

        {/* ---------- Panneau latéral ---------- */}
        <aside className="max-h-[34vh] shrink-0 overflow-y-auto border-t border-slate-200 bg-white p-4 lg:max-h-none lg:w-80 lg:border-l lg:border-t-0">
          {selDraw ? (
            <DrawingPanel
              d={selDraw}
              stepIdx={stepIdx}
              nSteps={play.steps.length}
              onPatch={(p, rec) => patchDrawing(selDraw.id, p, rec)}
              onRemove={() => removeDrawing(selDraw.id)}
              onClose={() => setSelDrawing(null)}
            />
          ) : selToken ? (
            <TokenPanel
              token={selToken}
              hasBall={step.ball.holder === selToken.id}
              onPatch={(p) => patchToken(selToken.id, p)}
              onGiveBall={() => setBall({ holder: selToken.id }, true)}
              onRemove={() => removeToken(selToken.id)}
              onClose={() => setSelected(null)}
              onStraighten={() => editApi.onCurve(selToken.id, null)}
              hasCurve={!!step.curves[selToken.id] && !selToken.auto}
              roster={roster}
              assigned={play.assignments?.[selToken.id] ?? null}
              onAssign={(rid) => assign(selToken.id, rid)}
              screen={stepIdx > 0 && selToken.kind === 'player' ? (step.screens ?? []).includes(selToken.id) : undefined}
              onScreen={() => toggleScreen(selToken.id)}
              onAuto={selToken.team === 'B' && selToken.kind !== 'cone' ? (on) => setAutoOne(selToken.id, on) : undefined}
              facing={step.facing?.[selToken.id]}
              onFacing={(deg) => setFacing(selToken.id, deg)}
              intent={step.intents?.[selToken.id] ?? null}
              onIntent={(it) => setIntent(selToken.id, it)}
              stepLabel={stepIdx === 0 ? 'au départ' : `à l’étape ${stepIdx}`}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">{stepIdx === 0 ? 'Placement de départ' : `Étape ${stepIdx}`}</h3>
                <div className="flex gap-0.5">
                  {stepIdx > 0 && (
                    <>
                      <button className="btn-icon h-8 w-8" disabled={stepIdx <= 1} onClick={() => moveStep(-1)} title="Avancer l'étape">
                        <Icon name="back" className="h-4 w-4" />
                      </button>
                      <button className="btn-icon h-8 w-8" disabled={stepIdx >= play.steps.length - 1} onClick={() => moveStep(1)} title="Reculer l'étape">
                        <Icon name="back" className="h-4 w-4 rotate-180" />
                      </button>
                    </>
                  )}
                  <button className="btn-icon h-8 w-8 hover:bg-red-50 hover:text-red-600" disabled={play.steps.length <= 1} onClick={deleteStep} title="Supprimer l'étape">
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="label">Consigne affichée</label>
                <textarea
                  className="input min-h-16"
                  placeholder={stepIdx === 0 ? 'ex. Mise en place, balle au DC' : 'ex. Le DC fixe l’intervalle 3-4'}
                  value={step.note}
                  onChange={(e) => mut((d) => void (d.steps[stepIdx].note = e.target.value), false)}
                />
              </div>

              {stepIdx > 0 && (
                <>
                  <div>
                    <label className="label">Durée : {step.duration.toFixed(1)} s</label>
                    <input
                      type="range"
                      min={0.3}
                      max={5}
                      step={0.1}
                      className="w-full"
                      value={step.duration}
                      onPointerDown={() => checkpoint(play.id)}
                      onChange={(e) => mut((d) => void (d.steps[stepIdx].duration = +e.target.value), false)}
                    />
                  </div>
                  <div>
                    <label className="label">Mouvement</label>
                    <Segmented
                      value={step.easing}
                      options={Object.entries(EASING_LABELS) as [EasingName, string][]}
                      onChange={(v) => mut((d) => void (d.steps[stepIdx].easing = v))}
                    />
                  </div>
                  {passHere && (
                    <div>
                      <label className="label">Moment de la passe</label>
                      <Segmented
                        value={step.passTiming}
                        options={Object.entries(PASS_LABELS) as [PassTiming, string][]}
                        onChange={(v) => mut((d) => void (d.steps[stepIdx].passTiming = v))}
                      />
                    </div>
                  )}
                </>
              )}

              {autoOn && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
                  <div className="mb-1 flex items-center gap-1.5 font-bold">
                    <Icon name="brain" className="h-4 w-4" /> Défense automatique
                  </div>
                  <p className="mb-2">
                    Les défenseurs entourés en jaune glissent côté ballon, sortent sur le porteur, ferment l’intervalle et prennent le pivot. Placez leur poste de base à l’étape « Départ ».
                  </p>
                  <label className="label text-amber-800">Sortie sur le porteur</label>
                  <Segmented
                    value={String(AI_LEVELS.reduce((b, [v]) => (Math.abs(v - (play.aiLevel ?? 1)) < Math.abs(b - (play.aiLevel ?? 1)) ? v : b), 1))}
                    options={AI_LEVELS.map(([v, l]) => [String(v), l] as [string, string])}
                    onChange={(v) => mut((d) => void (d.aiLevel = +v))}
                  />
                </div>
              )}

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <div className="mb-1 flex items-center gap-1.5 font-bold text-slate-800">
                  <Icon name="ball" className="h-4 w-4" /> Ballon : {holderLabel ? `joueur ${holderLabel}` : 'libre'}
                </div>
                Glissez le ballon sur un joueur ou double-cliquez un joueur pour lui donner. Lâché ailleurs, il reste libre (tir, ballon perdu…).
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <h3 className="text-sm font-extrabold">Fiche de la combinaison</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label">Phase de jeu</label>
                    <select
                      className="input px-2"
                      value={play.phase ?? defaultPhase(play.category)}
                      onChange={(e) =>
                        mut((d) => {
                          d.phase = e.target.value as Phase;
                          d.category = PHASES.find((x) => x.id === d.phase)!.category;
                        })
                      }
                    >
                      {PHASES.map((ph) => (
                        <option key={ph.id} value={ph.id}>
                          {ph.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Rapport de force</label>
                    <select className="input px-2" value={play.force ?? '6c6'} onChange={(e) => mut((d) => void (d.force = e.target.value))}>
                      {FORCES.map((f) => (
                        <option key={f.id} value={f.id} title={f.hint}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label">Nom de code / annonce</label>
                  <input
                    className="input"
                    placeholder="ex. « PARIS », poing fermé"
                    value={play.code ?? ''}
                    onChange={(e) => mut((d) => void (d.code = e.target.value), false)}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={!!play.inMatch} onChange={(e) => mut((d) => void (d.inMatch = e.target.checked))} />
                  Au programme du prochain match
                </label>
                <div>
                  <label className="label">Description / lecture de jeu</label>
                  <textarea
                    className="input min-h-20"
                    value={play.description}
                    placeholder="Objectif, déclencheur, lectures (si le n°3 sort → …)"
                    onChange={(e) => mut((d) => void (d.description = e.target.value), false)}
                  />
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Effectif ({roster.length})</span>
                    <button className="text-xs font-semibold text-brand-600 hover:underline" onClick={() => navigate('/equipe')}>
                      Gérer
                    </button>
                  </div>
                  {roster.length ? (
                    <button className="btn-soft w-full py-1.5 text-xs" onClick={assignAll}>
                      Attribuer les joueurs selon leurs postes
                    </button>
                  ) : (
                    <p className="text-xs text-slate-500">Ajoutez vos joueurs dans « Mon équipe » pour afficher prénoms et numéros.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {exporting && <ExportDialog play={play} stepIndex={stepIdx} onClose={() => setExporting(false)} />}
      {help && (
        <HelpDialog
          onClose={() => {
            localStorage.setItem('pb-help-seen', '1');
            setHelp(false);
          }}
        />
      )}
    </div>
  );
}

/* ---------- Petits composants ---------- */

function ToolButton({ color, label, onClick, square, cone }: { color: string; label: string; onClick: () => void; square?: boolean; cone?: boolean }) {
  return (
    <button className="btn-soft gap-1.5 px-2.5 py-1 text-xs" onClick={onClick} title={`Ajouter : ${label}`}>
      <Icon name="plus" className="h-3 w-3" />
      {cone ? (
        <span className="h-0 w-0 border-x-[6px] border-b-[10px] border-x-transparent" style={{ borderBottomColor: color }} />
      ) : (
        <span className={`h-3 w-3 ${square ? 'rounded-[3px]' : 'rounded-full'}`} style={{ background: color }} />
      )}
      {label}
    </button>
  );
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-lg bg-slate-100 p-0.5">
      {options.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} className={`flex-1 rounded-md px-1.5 py-1 text-xs font-semibold transition ${value === v ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

function TokenPanel(props: {
  token: Token;
  hasBall: boolean;
  hasCurve: boolean;
  onPatch: (p: Partial<Token>) => void;
  onGiveBall: () => void;
  onRemove: () => void;
  onClose: () => void;
  onStraighten: () => void;
  onAuto?: (on: boolean) => void;
  roster: RosterPlayer[];
  assigned: string | null;
  onAssign: (rid: string | null) => void;
  screen?: boolean;
  onScreen: () => void;
  facing?: number;
  onFacing: (deg: number | null) => void;
  intent: IntentionId | null;
  onIntent: (it: IntentionId | null) => void;
  stepLabel: string;
}) {
  const { token: t } = props;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-extrabold">
          <span className="inline-block h-4 w-4 rounded-full" style={{ background: tokenColor(t) }} />
          {t.kind === 'cone' ? 'Plot' : t.kind === 'goalkeeper' ? 'Gardien' : t.team === 'A' ? 'Attaquant' : 'Défenseur'}
        </h3>
        <button className="btn-icon h-8 w-8" onClick={props.onClose} title="Fermer">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
      {t.kind !== 'cone' && (
        <div>
          <label className="label">Étiquette</label>
          <input className="input" maxLength={3} value={t.label} onChange={(e) => props.onPatch({ label: e.target.value.toUpperCase() })} />
          <div className="mt-1.5 flex flex-wrap gap-1">
            {(t.team === 'A' ? ['AG', 'ARG', 'DC', 'ARD', 'AD', 'PV'] : ['1', '2', '3', '4', '5', '6', 'AV']).map((l) => (
              <button key={l} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 hover:bg-slate-200" onClick={() => props.onPatch({ label: l })}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <label className="label">Couleur</label>
        <div className="flex flex-wrap gap-1.5">
          {PALETTE.map((c) => (
            <button key={c} className={`h-7 w-7 rounded-full ring-offset-2 transition ${tokenColor(t) === c ? 'ring-2 ring-slate-800' : ''}`} style={{ background: c }} onClick={() => props.onPatch({ color: c })} aria-label={c} />
          ))}
          <button className="h-7 rounded-full bg-slate-100 px-2 text-[10px] font-bold text-slate-600" onClick={() => props.onPatch({ color: undefined })}>
            Auto
          </button>
        </div>
      </div>
      {t.kind !== 'cone' && t.team !== 'N' && (
        <div>
          <label className="label">Équipe</label>
          <Segmented value={t.team as 'A' | 'B'} options={[['A', 'Attaque'], ['B', 'Défense']]} onChange={(v) => props.onPatch({ team: v })} />
        </div>
      )}
      {t.kind !== 'cone' && props.roster.length > 0 && (
        <div>
          <label className="label">Joueur de l’effectif</label>
          <select className="input" value={props.assigned ?? ''} onChange={(e) => props.onAssign(e.target.value || null)}>
            <option value="">— Aucun —</option>
            {props.roster.map((r) => (
              <option key={r.id} value={r.id}>
                {r.number ? `#${r.number} ` : ''}
                {r.name}
                {r.positions.length ? ` (${r.positions.join(', ')})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}
      {t.kind !== 'cone' && (
        <div>
          <label className="label">Orientation du corps {props.stepLabel}</label>
          <div className="flex items-center gap-3">
            <div className="grid shrink-0 grid-cols-3 gap-0.5">
              {[-135, -90, -45, 180, null, 0, 135, 90, 45].map((deg, i) =>
                deg === null ? (
                  <button
                    key={i}
                    className={`h-8 w-8 rounded-md text-[10px] font-black ${props.facing === undefined ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    onClick={() => props.onFacing(null)}
                    title="Orientation automatique"
                  >
                    AUTO
                  </button>
                ) : (
                  <button
                    key={i}
                    className={`flex h-8 w-8 items-center justify-center rounded-md ${props.facing === deg ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    onClick={() => props.onFacing(deg)}
                    title={`Tourner vers ${deg}°`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" style={{ transform: `rotate(${deg}deg)` }} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                ),
              )}
            </div>
            <p className="min-w-0 text-[11px] leading-snug text-slate-500">
              Auto : les défenseurs regardent le ballon, le porteur le but, le pivot se place dos à la zone côté ballon. <b>Molette</b> sur le terrain pour tourner (Maj = fin).
            </p>
          </div>
        </div>
      )}
      {t.kind !== 'cone' && (
        <div>
          <label className="label">Intention {props.stepLabel}</label>
          <select className="input" value={props.intent ?? ''} onChange={(e) => props.onIntent((e.target.value || null) as IntentionId | null)}>
            <option value="">{t.auto ? '— Lue automatiquement —' : '— Aucune —'}</option>
            {(['perturber', 'proteger', 'recuperer'] as const).map((f) => (
              <optgroup key={f} label={FAMILY_LABELS[f]}>
                {INTENT_IDS.filter((i) => INTENT_META[i].famille === f).map((i) => (
                  <option key={i} value={i}>
                    {INTENT_META[i].n}. {INTENT_META[i].court}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      )}
      {props.screen !== undefined && (
        <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 ring-1 ring-slate-200">
          <input type="checkbox" className="mt-0.5" checked={props.screen} onChange={props.onScreen} />
          <span>
            <b>Pose un écran / bloc à cette étape</b>
            <br />
            La course se termine par une barre ⊥ (convention des schémas).
          </span>
        </label>
      )}
      {props.onAuto && (
        <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
          <input type="checkbox" className="mt-0.5" checked={!!t.auto} onChange={(e) => props.onAuto!(e.target.checked)} />
          <span>
            <b>Suit le ballon automatiquement</b>
            <br />
            {t.auto ? 'Déplacez-le à l’étape « Départ » pour régler son poste de base.' : 'Positions placées à la main.'}
          </span>
        </label>
      )}
      <div className="flex flex-col gap-2">
        {t.kind !== 'cone' && (
          <button className="btn-soft" disabled={props.hasBall} onClick={props.onGiveBall}>
            <Icon name="ball" className="h-4 w-4" /> {props.hasBall ? 'A le ballon' : 'Donner le ballon'}
          </button>
        )}
        {props.hasCurve && (
          <button className="btn-soft" onClick={props.onStraighten}>
            Course en ligne droite
          </button>
        )}
        <button className="btn text-red-600 hover:bg-red-50" onClick={props.onRemove}>
          <Icon name="trash" className="h-4 w-4" /> Retirer du terrain
        </button>
      </div>
    </div>
  );
}

function DrawingPanel({ d, stepIdx, nSteps, onPatch, onRemove, onClose }: { d: Drawing; stepIdx: number; nSteps: number; onPatch: (p: Partial<Drawing>, record?: boolean) => void; onRemove: () => void; onClose: () => void }) {
  const stepName = (i: number) => (i === 0 ? 'Départ' : `Étape ${i}`);
  const mode = d.from === 0 && d.to === undefined ? 'tout' : d.to === d.from ? 'seule' : d.to === undefined ? 'depuis' : 'plage';
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-extrabold">
          <span className="inline-block h-4 w-4 rounded" style={{ background: d.color }} />
          {toolName(d.type)}
        </h3>
        <button className="btn-icon h-8 w-8" onClick={onClose} title="Fermer">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
      {d.type === 'texte' && (
        <div>
          <label className="label">Texte</label>
          <input className="input" autoFocus value={d.text ?? ''} onFocus={(e) => e.target.select()} onChange={(e) => onPatch({ text: e.target.value }, false)} />
        </div>
      )}
      {d.type !== 'texte' && (
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={!!d.dashed} onChange={(e) => onPatch({ dashed: e.target.checked })} /> Pointillés
        </label>
      )}
      <div>
        <label className="label">Visible</label>
        <Segmented
          value={mode === 'plage' ? 'depuis' : mode}
          options={[
            ['tout', 'Toujours'],
            ['depuis', 'À partir d’ici'],
            ['seule', 'Cette étape'],
          ]}
          onChange={(v) => onPatch(v === 'tout' ? { from: 0, to: undefined } : v === 'seule' ? { from: stepIdx, to: stepIdx } : { from: stepIdx, to: undefined })}
        />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label className="label">De</label>
            <select className="input px-2" value={d.from} onChange={(e) => onPatch({ from: +e.target.value, to: d.to !== undefined && d.to < +e.target.value ? +e.target.value : d.to })}>
              {Array.from({ length: nSteps }, (_, i) => (
                <option key={i} value={i}>
                  {stepName(i)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Jusqu’à</label>
            <select className="input px-2" value={d.to ?? -1} onChange={(e) => onPatch({ to: +e.target.value < 0 ? undefined : +e.target.value })}>
              <option value={-1}>la fin</option>
              {Array.from({ length: nSteps }, (_, i) => i)
                .filter((i) => i >= d.from)
                .map((i) => (
                  <option key={i} value={i}>
                    {stepName(i)}
                  </option>
                ))}
            </select>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">Astuce : une zone rouge « Cette étape » montre l’espace à attaquer au bon moment.</p>
      </div>
      <button className="btn w-full text-red-600 hover:bg-red-50" onClick={onRemove}>
        <Icon name="trash" className="h-4 w-4" /> Supprimer le tracé
      </button>
    </div>
  );
}

function HelpDialog({ onClose }: { onClose: () => void }) {
  const items: [string, string][] = [
    ['1. Placez', "À l'étape « Départ », glissez les joueurs à leur position initiale."],
    ['2. Ajoutez une étape', 'Cliquez « + Étape » (ou touche N) puis déplacez les joueurs : une flèche montre leur course.'],
    ['3. Courbez', 'Tirez le petit rond blanc au milieu d’une flèche pour faire une course courbe (double-clic = ligne droite).'],
    ['4. Passez le ballon', 'Glissez le ballon sur un joueur ou double-cliquez le receveur. La passe s’anime toute seule.'],
    ['Lire un schéma', 'Trait plein = course · zigzag = dribble (automatique quand le joueur garde la balle) · pointillés jaunes = passe · orange = tir · barre ⊥ = écran.'],
    ['Tracés', 'Flèche, ligne, zone, rectangle, cercle, texte : choisissez la couleur et les étapes où ils apparaissent (ex. zone rouge à attaquer).'],
    ['Orientation', 'Le chevron du jeton montre où regarde le joueur. Automatique, ou réglé à la molette / dans le panneau du joueur.'],
    ['5. Vérifiez', '▶ (ou Espace) lit l’étape en cours. « Présenter » montre la combinaison en grand.'],
  ];
  return (
    <Modal title="Créer une animation en 5 gestes" onClose={onClose}>
      <ol className="space-y-3">
        {items.map(([t, d]) => (
          <li key={t} className="rounded-xl bg-slate-50 p-3">
            <div className="text-sm font-extrabold text-brand-600">{t}</div>
            <div className="text-sm text-slate-600">{d}</div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-slate-500">Raccourcis : Ctrl+Z annuler · Ctrl+Y rétablir · ← → changer d’étape · Suppr retirer le joueur sélectionné.</p>
      <div className="mt-4 flex justify-end">
        <button className="btn-primary" onClick={onClose}>
          C’est parti
        </button>
      </div>
    </Modal>
  );
}
