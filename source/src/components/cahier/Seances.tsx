import { useEffect, useRef, useState } from 'react';
import { FICHES, MODE_EMPLOI_SEANCES, SEANCES, SEANCES_TABLEAU } from '../../content/fiches';
import type { Seance, TypeBloc } from '../../content/types';
import { fichePlay } from '../../content/fichePlays';
import { navigate } from '../../App';
import { Icon } from '../Icon';
import { CahierShell, MiniPlayer, PartHero, Rich, Thumb } from './ui';
import { FicheLinks } from './Planning';

export const BLOC_INFO: Record<TypeBloc, { nom: string; color: string }> = {
  echauffement: { nom: 'Échauffement', color: '#f59e0b' },
  situation: { nom: 'Situation', color: '#2563eb' },
  jeu: { nom: 'Jeu', color: '#6d4aff' },
  bilan: { nom: 'Bilan', color: '#0f766e' },
};

const totalMin = (s: Seance) => s.blocs.reduce((a, b) => a + b.minutes, 0);

function BlocBar({ s, className = 'h-3' }: { s: Seance; className?: string }) {
  return (
    <div className={`flex overflow-hidden rounded-full ${className}`}>
      {s.blocs.map((b, i) => (
        <div key={i} style={{ flex: b.minutes, background: BLOC_INFO[b.type].color }} className="border-r border-white/60 last:border-0" title={`${BLOC_INFO[b.type].nom} · ${b.minutes} min`} />
      ))}
    </div>
  );
}

export function SeancesPage() {
  return (
    <CahierShell active="/seances">
      <PartHero kicker="Partie 5" title="Les séances numérotées" color="#ca8a04">
        <Rich text={MODE_EMPLOI_SEANCES} />
      </PartHero>
      <div className="mb-4 flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
        {Object.values(BLOC_INFO).map((b) => (
          <span key={b.nom} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: b.color }} /> {b.nom}
          </span>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {SEANCES.map((s) => {
          const tab = SEANCES_TABLEAU.find((t) => t.n === String(s.n));
          const fiches = [...new Set(s.blocs.map((b) => b.fiche).filter(Boolean))] as number[];
          return (
            <div key={s.n} className="group flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg">
              <button className="flex items-start gap-4 text-left" onClick={() => navigate(`/seances/${s.n}`)}>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-2xl font-black text-white">{s.n}</span>
                <span className="min-w-0 flex-1">
                  {tab?.cycle && <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cycle {tab.cycle}</span>}
                  <span className="block text-lg font-black leading-tight text-slate-900">{s.titre}</span>
                  <span className="mt-1 block text-sm text-slate-600">{s.objectifs}</span>
                </span>
              </button>
              <BlocBar s={s} className="mt-4 h-2.5" />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-500">{totalMin(s)} min</span>
                {fiches.map((n) => (
                  <button key={n} onClick={() => navigate(`/fiches/${n}`)} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-200">
                    Fiche {n}
                  </button>
                ))}
                <span className="flex-1" />
                <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => navigate(`/seances/${s.n}/direct`)}>
                  <Icon name="play" className="h-3.5 w-3.5" /> Mode terrain
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </CahierShell>
  );
}

export function SeancePage({ n }: { n: number }) {
  const s = SEANCES.find((x) => x.n === n);
  if (!s)
    return (
      <CahierShell active="/seances">
        <p>Séance introuvable.</p>
      </CahierShell>
    );
  let t = 0;
  return (
    <CahierShell active="/seances">
      <button className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900" onClick={() => navigate('/seances')}>
        <Icon name="back" className="h-4 w-4" /> Toutes les séances
      </button>
      <header className="mb-6 flex flex-wrap items-start gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-3xl font-black text-white">{s.n}</span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Séance · {totalMin(s)} minutes</div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">{s.titre}</h1>
          <p className="mt-1 text-slate-600">
            <b>Objectifs :</b> {s.objectifs}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button className="btn-soft" onClick={() => window.print()}>
            <Icon name="print" className="h-4 w-4" />
          </button>
          <button className="btn-soft" onClick={() => navigate(`/suivi/appel/${s.n}`)}>
            <Icon name="users" className="h-4 w-4" /> Faire l’appel
          </button>
          <button className="btn-primary" onClick={() => navigate(`/seances/${s.n}/direct`)}>
            <Icon name="play" className="h-4 w-4" /> Lancer en mode terrain
          </button>
        </div>
      </header>
      <BlocBar s={s} className="mb-6 h-3" />
      <ol className="space-y-3">
        {s.blocs.map((b, i) => {
          const start = t;
          t += b.minutes;
          const play = b.fiche ? fichePlay(b.fiche) : undefined;
          const fiche = b.fiche ? FICHES.find((f) => f.n === b.fiche) : undefined;
          return (
            <li key={i} className="grid gap-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 md:grid-cols-[110px_1fr_auto]">
              <div className="flex items-center gap-3 p-4 text-white md:flex-col md:items-start md:justify-center" style={{ background: BLOC_INFO[b.type].color }}>
                <span className="text-3xl font-black">{b.minutes}′</span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                  {start}′ → {t}′
                </span>
              </div>
              <div className="p-4 md:pl-0">
                <div className="text-xs font-black uppercase tracking-widest" style={{ color: BLOC_INFO[b.type].color }}>
                  {BLOC_INFO[b.type].nom}
                </div>
                <p className="mt-1 text-[15px] text-slate-800">
                  <FicheLinks text={b.texte} />
                </p>
                {fiche && (
                  <p className="mt-2 text-sm text-slate-500">
                    <b className="text-slate-700">Objectif :</b> {fiche.objectif} <b className="text-slate-700">Réussite :</b> {fiche.criteres}
                  </p>
                )}
              </div>
              {play && (
                <div className="w-full p-3 md:w-56">
                  <div className="print:hidden">
                    <MiniPlayer play={play} showNote={false} autoplay={false} />
                  </div>
                  <div className="hidden aspect-square w-40 overflow-hidden rounded-lg bg-slate-900 print:block">
                    <Thumb play={play} step={Math.min(2, play.steps.length - 1)} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </CahierShell>
  );
}

/* ---------- Mode terrain : chrono bloc par bloc ---------- */

const beep = () => {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((d) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + d);
      o.stop(ctx.currentTime + d + 0.22);
    });
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* pas de son disponible */
  }
};

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export function SeanceRunner({ n }: { n: number }) {
  const s = SEANCES.find((x) => x.n === n)!;
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(() => (s?.blocs[0].minutes ?? 0) * 60);
  const [running, setRunning] = useState(false);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);

  // l'écran reste allumé pendant la séance
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (running && nav.wakeLock) nav.wakeLock.request('screen').then((l) => (lock.current = l)).catch(() => {});
    return () => void lock.current?.release().catch(() => {});
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  // fin du bloc : signal sonore et passage au suivant
  useEffect(() => {
    if (!running || left > 0) return;
    beep();
    if (idx + 1 >= s.blocs.length) setRunning(false);
    else {
      setIdx(idx + 1);
      setLeft(s.blocs[idx + 1].minutes * 60);
    }
  }, [left, running, idx, s]);

  if (!s) return null;
  const b = s.blocs[idx];
  const go = (i: number) => {
    setIdx(i);
    setLeft(s.blocs[i].minutes * 60);
  };
  const elapsed = s.blocs.slice(0, idx).reduce((a, x) => a + x.minutes * 60, 0) + (b.minutes * 60 - left);
  const total = totalMin(s) * 60;
  const play = b.fiche ? fichePlay(b.fiche) : undefined;
  const color = BLOC_INFO[b.type].color;

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-white">
      <header className="flex items-center gap-3 px-4 py-3">
        <button className="btn-icon text-white hover:bg-white/10" onClick={() => navigate(`/seances/${s.n}`)} title="Quitter">
          <Icon name="close" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Séance {s.n}</div>
          <div className="truncate font-black">{s.titre}</div>
        </div>
        <div className="text-right text-xs text-slate-400">
          {fmt(elapsed)} / {fmt(total)}
        </div>
      </header>
      <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-white transition-all" style={{ width: `${(elapsed / total) * 100}%` }} />
      </div>
      <div className="flex gap-1 px-4 pt-3">
        {s.blocs.map((x, i) => (
          <button key={i} onClick={() => go(i)} className={`flex-1 truncate rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${i === idx ? 'text-white' : i < idx ? 'bg-white/5 text-slate-500 line-through' : 'bg-white/10 text-slate-300'}`} style={i === idx ? { background: BLOC_INFO[x.type].color } : undefined}>
            {BLOC_INFO[x.type].nom} · {x.minutes}′
          </button>
        ))}
      </div>

      <main className={`grid flex-1 items-center gap-6 p-4 sm:p-8 ${play ? 'lg:grid-cols-[1fr_minmax(0,520px)]' : ''}`}>
        <div className="text-center lg:text-left">
          <div className="text-sm font-black uppercase tracking-[0.25em]" style={{ color }}>
            {BLOC_INFO[b.type].nom}
          </div>
          <div className={`my-2 font-black tabular-nums leading-none ${left <= 30 && running ? 'animate-pulse text-red-400' : ''}`} style={{ fontSize: 'clamp(72px, 18vw, 200px)' }}>
            {fmt(left)}
          </div>
          <p className="mx-auto max-w-2xl text-xl leading-snug text-slate-200 sm:text-2xl lg:mx-0">{b.texte}</p>
          {b.fiche && (
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400 lg:mx-0">
              <b className="text-slate-200">Consignes :</b> {FICHES.find((f) => f.n === b.fiche)?.consignes}
            </p>
          )}
          <div className="mt-8 flex items-center justify-center gap-3 lg:justify-start">
            <button className="btn-icon h-14 w-14 rounded-full bg-white/10 text-white hover:bg-white/20" disabled={idx === 0} onClick={() => go(idx - 1)} title="Bloc précédent">
              <Icon name="prev" className="h-6 w-6" />
            </button>
            <button className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-slate-950 shadow-xl transition active:scale-95" onClick={() => setRunning(!running)} title={running ? 'Pause' : 'Démarrer'}>
              <Icon name={running ? 'pause' : 'play'} className="h-9 w-9" />
            </button>
            <button className="btn-icon h-14 w-14 rounded-full bg-white/10 text-white hover:bg-white/20" disabled={idx >= s.blocs.length - 1} onClick={() => go(idx + 1)} title="Bloc suivant">
              <Icon name="next" className="h-6 w-6" />
            </button>
            <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => setLeft((l) => l + 60)}>
              +1 min
            </button>
          </div>
        </div>
        {play && <MiniPlayer play={play} className="w-full" />}
      </main>
    </div>
  );
}
