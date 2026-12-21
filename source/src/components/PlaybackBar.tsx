import type { Play } from '../types';
import type { Player } from '../lib/usePlayer';
import { stepStartTime } from '../lib/engine';
import { Icon } from './Icon';

export const SPEEDS = [0.25, 0.5, 1, 1.5, 2];

/** Index de l'étape « atteinte » à l'instant t (0 = départ). */
export const reachedStep = (play: Play, time: number) => {
  let idx = 0;
  for (let i = 1; i < play.steps.length; i++) if (time >= stepStartTime(play, i) - 1e-3) idx = i;
  return idx;
};

export const stepPrev = (play: Play, p: Player) => {
  const r = reachedStep(play, p.time);
  const atStart = Math.abs(p.time - stepStartTime(play, r)) < 0.05;
  p.pause();
  p.seek(stepStartTime(play, atStart ? Math.max(0, r - 1) : r));
};
export const stepNext = (play: Play, p: Player) => {
  const r = reachedStep(play, p.time);
  p.pause();
  p.seek(stepStartTime(play, Math.min(play.steps.length - 1, r + 1)));
};

export function PlaybackBar({ play, player, dark }: { play: Play; player: Player; dark?: boolean }) {
  const ticks = play.steps.slice(1).map((_, i) => stepStartTime(play, i + 1));
  const total = player.total || 1;
  const btn = dark ? 'btn-icon text-white hover:bg-white/10' : 'btn-icon';
  return (
    <div className={`flex w-full flex-col gap-2 ${dark ? 'text-white' : ''}`}>
      <div className="relative h-6">
        <input
          type="range"
          min={0}
          max={total}
          step={0.01}
          value={player.time}
          onChange={(e) => (player.pause(), player.seek(+e.target.value))}
          className="absolute inset-0 w-full cursor-pointer"
          aria-label="Position dans l'animation"
        />
        <div className="pointer-events-none absolute inset-x-[7px] top-0 h-full">
          {ticks.map((t, i) => (
            <span key={i} className={`absolute top-0 h-1.5 w-0.5 -translate-x-1/2 rounded ${dark ? 'bg-white/50' : 'bg-slate-400'}`} style={{ left: `${(t / total) * 100}%` }} />
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button className={btn} onClick={() => stepPrev(play, player)} title="Étape précédente (←)">
            <Icon name="prev" className="h-4 w-4" />
          </button>
          <button
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-700 active:scale-95"
            onClick={player.toggle}
            title="Lecture / pause (Espace)"
          >
            <Icon name={player.playing ? 'pause' : 'play'} className="h-5 w-5" />
          </button>
          <button className={btn} onClick={() => stepNext(play, player)} title="Étape suivante (→)">
            <Icon name="next" className="h-4 w-4" />
          </button>
          <span className={`ml-2 hidden font-mono text-xs tabular-nums sm:inline ${dark ? 'text-white/70' : 'text-slate-500'}`}>
            {player.time.toFixed(1)} / {player.total.toFixed(1)} s
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button className={`${btn} ${player.loop ? (dark ? 'bg-white/15' : 'bg-brand-50 text-brand-600') : ''}`} onClick={() => player.setLoop(!player.loop)} title="Lecture en boucle">
            <Icon name="loop" className="h-4 w-4" />
          </button>
          <select
            className={`rounded-lg px-2 py-1.5 text-sm font-semibold ${dark ? 'bg-white/10 text-white' : 'bg-slate-100'}`}
            value={player.speed}
            onChange={(e) => player.setSpeed(+e.target.value)}
            title="Vitesse"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s} className="text-slate-900">
                ×{s}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
