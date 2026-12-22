import { Fragment, useEffect, useState, type ReactNode } from 'react';
import type { Play } from '../../types';
import type { Famille, IntentionId } from '../../content/types';
import { FAMILY_COLORS, FAMILY_LABELS, INTENT_META } from '../../lib/intentions';
import { usePlayer } from '../../lib/usePlayer';
import { computeFrame, computeRaw, stepStartTime } from '../../lib/engine';
import { reachedStep } from '../PlaybackBar';
import { Stage } from '../Stage';
import { Icon } from '../Icon';
import { useDesktop } from '../../lib/useDesktop';
import { navigate } from '../../App';
import { search, type Hit } from '../../lib/search';

/* ---------- Texte enrichi : **gras**, *italique* ---------- */

export function Rich({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <strong key={i} className="font-bold">
            {p.slice(2, -2)}
          </strong>
        ) : p.startsWith('*') && p.length > 2 ? (
          <em key={i}>{p.slice(1, -1)}</em>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </span>
  );
}

/* ---------- Coque des pages du cahier ---------- */

export const PARTS = [
  { path: '/cahier', label: 'Sommaire', icon: 'book' },
  { path: '/cahier/joueur', label: 'Le joueur', icon: 'user' },
  { path: '/cahier/collectif', label: 'Le collectif', icon: 'users' },
  { path: '/cahier/planning', label: 'Le planning', icon: 'calendar' },
  { path: '/fiches', label: 'Fiches', icon: 'layers' },
  { path: '/seances', label: 'Séances', icon: 'clock' },
  { path: '/suivi', label: 'Suivi', icon: 'target' },
  { path: '/cahier/glossaire', label: 'Glossaire', icon: 'list' },
] as const;

const KIND_COLORS: Record<Hit['kind'], string> = {
  Intention: '#C0392B',
  Fiche: '#2563eb',
  'Séance': '#ca8a04',
  'Système': '#6d4aff',
  Dispositif: '#6d4aff',
  Cycle: '#0f766e',
  Test: '#0f766e',
  Glossaire: '#475569',
};

/** Recherche dans tout le cahier : touche « / » ou Ctrl+K. */
function SearchPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const hits = search(q);
  const go = (h: Hit) => {
    onClose();
    navigate(h.path);
  };
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-3 pt-[8vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl" role="dialog" aria-label="Rechercher dans le cahier">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4">
          <Icon name="search" className="h-5 w-5 text-slate-400" />
          <input
            autoFocus
            className="h-12 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
            placeholder="Chercher : harceler, 0-6, glissement, test…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(s + 1, hits.length - 1)));
              else if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(s - 1, 0)));
              else if (e.key === 'Enter' && hits[sel]) go(hits[sel]);
            }}
          />
          <kbd className="rounded border border-slate-200 px-1.5 text-[11px] font-bold text-slate-400">Échap</kbd>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-2">
          {q.trim() === '' && <li className="px-3 py-6 text-center text-sm text-slate-500">Intentions, fiches, séances, systèmes, tests, glossaire…</li>}
          {q.trim() !== '' && hits.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">Aucun résultat pour « {q} »</li>}
          {hits.map((h, i) => (
            <li key={h.kind + h.titre}>
              <button onMouseEnter={() => setSel(i)} onClick={() => go(h)} className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ${i === sel ? 'bg-slate-100' : ''}`}>
                <span className="mt-0.5 w-20 shrink-0 rounded-md px-1.5 py-0.5 text-center text-[10px] font-black uppercase tracking-wide text-white" style={{ background: KIND_COLORS[h.kind] }}>
                  {h.kind}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-900">{h.titre}</span>
                  <span className="line-clamp-1 text-xs text-slate-500">{h.extrait}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function CahierShell({ active, children }: { active: string; children: ReactNode }) {
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable;
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <div className="min-h-full bg-slate-50">
      {searching && <SearchPalette onClose={() => setSearching(false)} />}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2">
          <button className="btn-icon" onClick={() => navigate('/')} title="Retour au playbook">
            <Icon name="back" />
          </button>
          <div className="mr-2 hidden leading-tight sm:block">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Cahier des</div>
            <div className="text-sm font-black text-slate-900">Fondamentaux</div>
          </div>
          <nav className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-0.5">
            {PARTS.map((p) => (
              <button
                key={p.path}
                onClick={() => navigate(p.path)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${active === p.path ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <Icon name={p.icon} className="h-4 w-4" />
                {p.label}
              </button>
            ))}
          </nav>
          <button className="btn-icon shrink-0" onClick={() => setSearching(true)} title="Rechercher (touche /)">
            <Icon name="search" />
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 print:max-w-none print:px-[12mm] print:pb-0 print:pt-[10mm]">{children}</main>
    </div>
  );
}

/** Bandeau de titre d'une partie */
export function PartHero({ kicker, title, children, color = '#0b3fb8' }: { kicker: string; title: string; children?: ReactNode; color?: string }) {
  return (
    <section className="relative mb-8 overflow-hidden rounded-3xl px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10" style={{ background: `linear-gradient(135deg, ${color}, #0f172a)` }}>
      <CourtLines />
      <div className="relative">
        <div className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">{kicker}</div>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
        {children && <div className="mt-3 max-w-3xl text-base leading-relaxed text-white/85">{children}</div>}
      </div>
    </section>
  );
}

/** Décor : lignes de terrain stylisées */
export function CourtLines() {
  return (
    <svg className="pointer-events-none absolute -right-10 -top-6 h-[140%] opacity-15" viewBox="0 0 20 20" fill="none" stroke="#fff" strokeWidth="0.15">
      <path d="M2.5 0 A6 6 0 0 0 8.5 6 L11.5 6 A6 6 0 0 0 17.5 0" />
      <path d="M0 2.6 A9 9 0 0 0 8.5 9 L11.5 9 A9 9 0 0 0 20 2.6" strokeDasharray="0.5 0.4" />
      <path d="M9.5 7 L10.5 7M7 20 A3 3 0 0 1 13 20" />
    </svg>
  );
}

export function SectionTitle({ n, children, sub }: { n?: string | number; children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-4 mt-12 first:mt-0">
      <h2 className="flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900">
        {n !== undefined && <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-slate-900 px-2 text-sm font-black text-white">{n}</span>}
        {children}
      </h2>
      {sub && <p className="mt-1.5 max-w-3xl text-slate-600">{sub}</p>}
    </div>
  );
}

export function Card({ children, className = '', accent }: { children: ReactNode; className?: string; accent?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 break-inside-avoid ${className}`}>
      {accent && <div className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />}
      {children}
    </div>
  );
}

export function FamilyBadge({ f, className = '' }: { f: Famille; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white ${className}`} style={{ background: FAMILY_COLORS[f] }}>
      {FAMILY_LABELS[f]}
    </span>
  );
}

export function IntentChip({ id, onClick }: { id: IntentionId; onClick?: () => void }) {
  const m = INTENT_META[id];
  return (
    <button
      onClick={onClick ?? (() => navigate(`/cahier/intention/${id}`))}
      className="inline-flex items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-2.5 text-xs font-bold text-white transition hover:brightness-110"
      style={{ background: FAMILY_COLORS[m.famille] }}
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25 text-[10px] font-black">{m.n}</span>
      {m.court}
    </button>
  );
}

/** Liste à puces colorées */
export function Bullets({ items, color = '#0b3fb8', icon }: { items: string[]; color?: string; icon?: 'check' | 'cross' | 'dot' }) {
  return (
    <ul className="space-y-1.5">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2.5 text-[15px] leading-snug text-slate-700">
          <span className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white" style={{ background: color }}>
            {icon === 'check' ? '✓' : icon === 'cross' ? '✕' : ''}
          </span>
          <Rich text={t} />
        </li>
      ))}
    </ul>
  );
}

/** Découpe « a ; b ; c » en liste */
export const splitList = (s: string) =>
  s
    .split(/\s*;\s*/)
    .map((x) => x.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1));

/* ---------- Lecteur compact d'une animation ---------- */

export function MiniPlayer({ play, className = '', autoplay = true, showNote = true }: { play: Play; className?: string; autoplay?: boolean; showNote?: boolean }) {
  const player = usePlayer(play, { autoplay, loop: true, loopPause: 1.4 });
  const [intents, setIntents] = useState(true);
  const desktop = useDesktop();
  const frame = computeFrame(play, player.time);
  const reached = reachedStep(play, player.time);
  const noteIdx = player.time <= 0 ? 0 : frame.stepIndex;
  // remet à zéro quand on change d'animation
  useEffect(() => {
    player.seek(0);
    if (autoplay) player.play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play.id]);
  return (
    <div className={`overflow-hidden rounded-2xl bg-slate-950 shadow-lg ring-1 ring-slate-900/10 ${className}`}>
      <div className="relative aspect-square w-full">
        <Stage play={play} frame={frame} showIntents={intents} className="absolute inset-0 h-full w-full" />
      </div>
      {showNote && (
        <div className="flex min-h-14 items-start gap-2 border-t border-white/10 px-3 py-2 text-[13px] leading-snug text-slate-200">
          <span className="mt-0.5 shrink-0 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{noteIdx === 0 ? 'Départ' : `${noteIdx}/${play.steps.length - 1}`}</span>
          <span>{play.steps[noteIdx]?.note}</span>
        </div>
      )}
      <div className="flex items-center gap-1 border-t border-white/10 px-2 py-1.5 text-white">
        <button className="btn-icon h-9 w-9 text-white hover:bg-white/10" onClick={player.toggle} title={player.playing ? 'Pause' : 'Lecture'}>
          <Icon name={player.playing ? 'pause' : 'play'} className="h-5 w-5" />
        </button>
        <div className="flex flex-1 items-center gap-1">
          {play.steps.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                player.pause();
                player.seek(stepStartTime(play, i));
              }}
              className={`h-1.5 flex-1 rounded-full transition ${i <= reached ? 'bg-brand-500' : 'bg-white/20'}`}
              title={i === 0 ? 'Départ' : `Étape ${i}`}
            />
          ))}
        </div>
        <label className="ml-1 flex cursor-pointer items-center gap-1 text-[11px] text-slate-300">
          <input type="checkbox" checked={intents} onChange={(e) => setIntents(e.target.checked)} /> Intentions
        </label>
        {desktop && (
          <button className="rounded-md bg-white/10 px-2 py-1 text-xs font-black hover:bg-white/20" onClick={() => navigate(`/voir/${play.id}/3d`)} title="Voir en 3D">
            3D
          </button>
        )}
        <button className="btn-icon h-9 w-9 text-white hover:bg-white/10" onClick={() => navigate(`/voir/${play.id}`)} title="Grand écran">
          <Icon name="fullscreen" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/** Vignette fixe d'une animation (dernière étape) */
export function Thumb({ play, step }: { play: Play; step?: number }) {
  const k = step ?? Math.min(1, play.steps.length - 1);
  const frame = computeRaw(play, stepStartTime(play, k));
  return <Stage play={play} frame={frame} showIntents className="h-full w-full" />;
}
