import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useDesktop } from '../lib/useDesktop';
import type { Play } from '../types';
import { usePlaybook } from '../store';
import { usePlayer } from '../lib/usePlayer';
import { computeFrame } from '../lib/engine';
import { Stage } from './Stage';
import { PlaybackBar, reachedStep, stepNext, stepPrev } from './PlaybackBar';
import { ExportDialog } from './ExportDialog';
import { Icon } from './Icon';
import { navigate } from '../App';
import { useTokenDisplay } from '../lib/useDisplay';
import { defaultPhase, phaseLabel } from '../lib/tactics';
import { useCatalog } from '../lib/club';
import { fichePlayById } from '../content/fichePlays';

// la 3D n'est chargée que si on la demande
const Stage3D = lazy(() => import('./Stage3D'));

const CAMERAS = [
  ['coach', 'Coach'],
  ['dessus', 'Dessus'],
  ['gardien', 'Gardien'],
  ['cote', 'Côté'],
] as const;

export function Viewer({ id, start3d }: { id: string; start3d?: boolean }) {
  const play = useCatalog().find(id) ?? fichePlayById(id);
  if (!play)
    return (
      <div className="p-10 text-center">
        <p className="font-semibold">Combinaison introuvable.</p>
        <button className="btn-primary mt-4" onClick={() => navigate('/')}>
          Retour au playbook
        </button>
      </div>
    );
  return (
    <PlayViewer
      start3d={start3d}
      play={play}
      actions={
        play.fiche ? (
          <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => navigate(`/fiches/${play.fiche}`)}>
            <Icon name="book" className="h-4 w-4" /> <span className="hidden sm:inline">Fiche {play.fiche}</span>
          </button>
        ) : (
          <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => navigate(`/editer/${play.id}`)}>
            <Icon name="edit" className="h-4 w-4" /> <span className="hidden sm:inline">Modifier</span>
          </button>
        )
      }
    />
  );
}

/** Mode présentation : grand terrain, consignes, contrôles de lecture. */
export function PlayViewer({ play, actions, start3d }: { play: Play; actions?: ReactNode; start3d?: boolean }) {
  const desktop = useDesktop();
  const [want3d, setWant3d] = useState(!!start3d);
  const is3d = desktop && want3d;
  const [camera, setCamera] = useState<string>('coach');
  const player = usePlayer(play, { autoplay: true });
  const [arrows, setArrows] = useState(true);
  const [trails, setTrails] = useState(false);
  const hasIntents = play.tokens.some((t) => t.auto && t.kind === 'player') || play.steps.some((s) => s.intents && Object.keys(s.intents).length);
  const [intents, setIntents] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const display = useTokenDisplay(play);
  const settings = usePlaybook((s) => s.settings);
  const setSettings = usePlaybook((s) => s.setSettings);
  const hasRoster = !!play.assignments && Object.keys(play.assignments).length > 0;
  const focusable = play.tokens.filter((t) => t.kind !== 'cone');
  const rootRef = useRef<HTMLDivElement>(null);
  const frame = useMemo(() => computeFrame(play, player.time), [play, player.time]);
  const reached = reachedStep(play, player.time);
  const noteIdx = player.time <= 0 ? 0 : frame.stepIndex;
  const note = play.steps[noteIdx]?.note;

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return;
      if (e.code === 'Space') (e.preventDefault(), player.toggle());
      if (e.key === 'ArrowRight') stepNext(play, player);
      if (e.key === 'ArrowLeft') stepPrev(play, player);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [play, player]);

  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : rootRef.current?.requestFullscreen());

  return (
    <div ref={rootRef} className="flex h-dvh flex-col bg-slate-950 text-white">
      <header className="flex items-center gap-2 px-3 py-2 sm:px-5">
        <button className="btn-icon text-white hover:bg-white/10" onClick={() => (history.length > 1 ? history.back() : navigate('/'))} title="Retour">
          <Icon name="back" />
        </button>
        <div className="min-w-0 flex-1">
          <div className={`text-[11px] font-bold uppercase tracking-wider ${play.category === 'attaque' ? 'text-blue-300' : 'text-violet-300'}`}>
            {phaseLabel(play.phase ?? defaultPhase(play.category))}
            {play.force && play.force !== '6c6' ? ` · ${play.force.replace('c', ' c ')}` : ''}
            {play.code && <span className="ml-2 rounded bg-amber-400 px-1.5 py-0.5 text-amber-950">{play.code}</span>}
          </div>
          <h1 className="truncate text-lg font-extrabold leading-tight sm:text-xl">{play.title}</h1>
        </div>
        {desktop && (
          <div className="flex rounded-lg bg-white/10 p-0.5 text-sm font-black">
            {(['2D', '3D'] as const).map((m) => (
              <button key={m} onClick={() => setWant3d(m === '3D')} className={`rounded-md px-3 py-1 transition ${is3d === (m === '3D') ? 'bg-white text-slate-900' : 'text-white hover:bg-white/10'}`}>
                {m}
              </button>
            ))}
          </div>
        )}
        {actions}
        <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => (player.pause(), setExporting(true))}>
          <Icon name="share" className="h-4 w-4" /> <span className="hidden sm:inline">Partager</span>
        </button>
        {play.id !== 'shared' && (
          <button className="btn-icon hidden text-white hover:bg-white/10 sm:inline-flex" onClick={() => navigate(`/fiche/${play.id}`)} title="Fiche imprimable / PDF">
            <Icon name="print" />
          </button>
        )}
        <button className="btn-icon text-white hover:bg-white/10" onClick={fullscreen} title="Plein écran">
          <Icon name="fullscreen" />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
        {is3d ? (
          <Suspense fallback={<p className="text-sm text-slate-400">Chargement de la 3D…</p>}>
            <Stage3D play={play} frame={frame} display={display} focusId={focusId} showIntents={hasIntents && intents} view={camera} />
          </Suspense>
        ) : (
          <Stage play={play} frame={frame} showArrows={arrows} showTrails={trails} display={display} focusId={focusId} showIntents={hasIntents && intents} className="h-full w-full" />
        )}
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-2">
        <div className="mb-2 flex min-h-12 items-center gap-3 rounded-xl bg-white/5 px-4 py-2">
          <span className="shrink-0 rounded-md bg-brand-600 px-2 py-0.5 text-xs font-bold">{noteIdx === 0 ? 'Départ' : `Étape ${noteIdx}/${play.steps.length - 1}`}</span>
          <p className="text-sm text-slate-200">{note || <span className="text-slate-500">{play.description}</span>}</p>
        </div>
        <PlaybackBar play={play} player={player} dark />
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-400">
          <label className="flex items-center gap-1.5" title="Mettre en avant un joueur : idéal pour qu'un joueur apprenne son rôle">
            <Icon name="focus" className="h-4 w-4" />
            <select className="rounded-md bg-white/10 px-2 py-1 font-semibold text-white" value={focusId ?? ''} onChange={(e) => setFocusId(e.target.value || null)}>
              <option value="" className="text-slate-900">
                Suivre un joueur…
              </option>
              {focusable.map((t) => (
                <option key={t.id} value={t.id} className="text-slate-900">
                  {t.team === 'A' ? 'Att.' : 'Déf.'} {t.label}
                  {display?.name(t) ? ` — ${display.name(t)}` : ''}
                </option>
              ))}
            </select>
          </label>
          {hasRoster && (
            <>
              <button className="rounded-md bg-white/10 px-2 py-1 font-semibold text-white" onClick={() => setSettings({ labelMode: settings.labelMode === 'poste' ? 'numero' : 'poste' })}>
                {settings.labelMode === 'poste' ? 'Afficher les numéros' : 'Afficher les postes'}
              </button>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={settings.showNames} onChange={(e) => setSettings({ showNames: e.target.checked })} /> Prénoms
              </label>
            </>
          )}
          {is3d && (
            <div className="flex flex-wrap items-center gap-1.5">
              {CAMERAS.map(([v, l]) => (
                <button key={v} onClick={() => setCamera(v)} className={`rounded-md px-2 py-1 font-semibold ${camera === v ? 'bg-white text-slate-900' : 'bg-white/10 text-white'}`}>
                  {l}
                </button>
              ))}
              <select className="rounded-md bg-white/10 px-2 py-1 font-semibold text-white" value={CAMERAS.some(([v]) => v === camera) ? '' : camera} onChange={(e) => setCamera(e.target.value || 'coach')}>
                <option value="" className="text-slate-900">
                  Dans les yeux de…
                </option>
                {focusable.map((t) => (
                  <option key={t.id} value={t.id} className="text-slate-900">
                    {t.team === 'A' ? 'Att.' : 'Déf.'} {t.label}
                  </option>
                ))}
              </select>
              <span className="text-slate-500">Souris : glisser pour tourner, molette pour zoomer</span>
            </div>
          )}
          {!is3d && (
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={arrows} onChange={(e) => setArrows(e.target.checked)} /> Flèches de déplacement
            </label>
          )}
          {hasIntents && (
            <label className="flex cursor-pointer items-center gap-1.5" title="Intention défensive de chaque défenseur (cahier des fondamentaux)">
              <input type="checkbox" checked={intents} onChange={(e) => setIntents(e.target.checked)} /> Intentions
            </label>
          )}
          {!is3d && (
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={trails} onChange={(e) => setTrails(e.target.checked)} /> Trajectoires complètes
            </label>
          )}
        </div>
      </div>
      {exporting && <ExportDialog play={play} stepIndex={reached} onClose={() => setExporting(false)} />}
    </div>
  );
}
