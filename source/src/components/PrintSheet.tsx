import type { Play } from '../types';
import { usePlaybook } from '../store';
import { stepFrame } from '../lib/engine';
import { FORCES, defaultPhase, phaseLabel } from '../lib/tactics';
import { useTokenDisplay } from '../lib/useDisplay';
import { Stage, tokenColor } from './Stage';
import { Icon } from './Icon';
import { navigate } from '../App';
import { useCatalog, useRoster } from '../lib/club';

/** Fiche imprimable (ou PDF via « Imprimer → Enregistrer en PDF ») : une vignette par étape + consignes. */
export function PrintSheet({ id }: { id: string }) {
  const plays = useCatalog().plays;
  const club = usePlaybook((s) => s.settings.clubName);
  const list = id === 'match' ? plays.filter((p) => p.inMatch) : id === 'tout' ? plays : plays.filter((p) => p.id === id);

  return (
    <div className="min-h-full bg-slate-200 print:bg-white">
      <div className="no-print sticky top-0 z-10 flex items-center gap-2 bg-white px-3 py-2 shadow">
        <button className="btn-icon" onClick={() => (history.length > 1 ? history.back() : navigate('/'))} title="Retour">
          <Icon name="back" />
        </button>
        <span className="flex-1 font-bold">
          {list.length} fiche{list.length > 1 ? 's' : ''} · format A4
        </span>
        <button className="btn-primary" onClick={() => window.print()}>
          <Icon name="print" className="h-4 w-4" /> Imprimer / PDF
        </button>
      </div>
      <div className="mx-auto max-w-[210mm] space-y-6 py-6 print:space-y-0 print:py-0">
        {list.map((p) => (
          <Sheet key={p.id} play={p} club={club} />
        ))}
        {list.length === 0 && <p className="p-10 text-center text-slate-500">Rien à imprimer.</p>}
      </div>
    </div>
  );
}

function Sheet({ play, club }: { play: Play; club: string }) {
  const display = useTokenDisplay(play);
  const roster = useRoster();
  const assigned = play.tokens
    .map((t) => ({ t, r: roster.find((r) => r.id === play.assignments?.[t.id]) }))
    .filter((x): x is { t: (typeof play.tokens)[number]; r: (typeof roster)[number] } => !!x.r);
  const force = FORCES.find((f) => f.id === (play.force ?? '6c6'));
  const cols = play.steps.length <= 4 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <article className="sheet bg-white p-[10mm] shadow-lg print:shadow-none">
      <header className="flex items-start gap-4 border-b-2 border-slate-900 pb-3">
        <div className="flex-1">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            {club} · {phaseLabel(play.phase ?? defaultPhase(play.category))} · {force?.label}
          </div>
          <h1 className="text-2xl font-black leading-tight">{play.title}</h1>
          {play.description && <p className="mt-1 text-sm text-slate-700">{play.description}</p>}
        </div>
        {play.code && (
          <div className="rounded-lg border-2 border-slate-900 px-3 py-1 text-center">
            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Annonce</div>
            <div className="text-xl font-black">{play.code}</div>
          </div>
        )}
      </header>

      {assigned.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {assigned.map(({ t, r }) => (
            <span key={t.id} className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: tokenColor(t) }} />
              <b>{t.label}</b> {r.name}
              {r.number ? ` (#${r.number})` : ''}
            </span>
          ))}
        </div>
      )}

      <div className={`mt-3 grid ${cols} gap-3`}>
        {play.steps.map((s, i) => (
          <figure key={s.id} className="break-inside-avoid">
            <div className="overflow-hidden rounded-lg border border-slate-300">
              <Stage play={play} frame={stepFrame(play, i)} display={display} light className="w-full" />
            </div>
            <figcaption className="mt-1 text-xs leading-snug">
              <b>{i === 0 ? 'Départ' : `Étape ${i}`}</b>
              {s.note ? ` — ${s.note}` : ''}
            </figcaption>
          </figure>
        ))}
      </div>

      <footer className="mt-3 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
        Légende : trait plein = course · zigzag = dribble · pointillés = passe · orange = tir · barre ⊥ = écran · cercles = attaquants · rouges = défenseurs
      </footer>
    </article>
  );
}
