import type { Play } from '../types';
import { usePlaybook } from '../store';
import { defaultPhase, phaseLabel } from '../lib/tactics';
import { Icon } from './Icon';
import { navigate } from '../App';
import { useCatalog } from '../lib/club';

/**
 * Mode match : écran sombre et gros boutons pour le banc de touche.
 * Seules les combinaisons « au programme » apparaissent, avec leur nom de code bien visible.
 */
export function MatchMode() {
  const { plays, clubOnly } = useCatalog();
  const update = usePlaybook((s) => s.updatePlay);
  const selected = plays.filter((p) => p.inMatch);
  const groups: [string, Play[]][] = [
    ['Attaque', selected.filter((p) => p.category === 'attaque')],
    ['Défense', selected.filter((p) => p.category === 'defense')],
  ];

  return (
    <div className="min-h-full bg-slate-950 text-white">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-white/10 bg-slate-950/90 px-3 py-3 backdrop-blur">
        <button className="btn-icon text-white hover:bg-white/10" onClick={() => navigate('/')} title="Retour">
          <Icon name="back" />
        </button>
        <h1 className="flex-1 text-xl font-black">
          <Icon name="star" filled className="mr-1.5 inline h-5 w-5 text-amber-400" />
          Mode match
        </h1>
        {selected.length > 0 && (
          <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => navigate('/fiche/match')}>
            <Icon name="print" className="h-4 w-4" /> <span className="hidden sm:inline">Imprimer le programme</span>
          </button>
        )}
      </header>

      <main className="mx-auto max-w-6xl p-4">
        {selected.length === 0 ? (
          <div className="mt-10 text-center text-slate-400">
            <p className="text-lg font-bold text-white">Aucune combinaison au programme.</p>
            <p className="mt-1">Choisissez celles du prochain match (★) :</p>
            <ul className="mx-auto mt-6 max-w-md space-y-2 text-left">
              {plays.filter((p) => !clubOnly.has(p.id)).map((p) => (
                <li key={p.id}>
                  <button className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 hover:bg-white/10" onClick={() => update(p.id, (d) => void (d.inMatch = true))}>
                    <Icon name="star" className="h-5 w-5 text-amber-400" />
                    <span className="font-semibold">{p.title}</span>
                    {p.code && <span className="ml-auto text-xs font-black text-amber-300">{p.code}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          groups.map(
            ([label, list]) =>
              list.length > 0 && (
                <section key={label} className="mb-8">
                  <h2 className={`mb-3 text-sm font-black uppercase tracking-widest ${label === 'Attaque' ? 'text-blue-300' : 'text-violet-300'}`}>{label}</h2>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    {list.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => navigate(`/voir/${p.id}`)}
                        className={`flex min-h-36 flex-col rounded-2xl p-4 text-left ring-1 transition active:scale-[.98] ${label === 'Attaque' ? 'bg-blue-950/60 ring-blue-500/30 hover:bg-blue-900/60' : 'bg-red-950/50 ring-red-500/30 hover:bg-red-900/50'}`}
                      >
                        <span className="text-3xl font-black leading-none tracking-tight text-amber-300 sm:text-4xl">{p.code || '—'}</span>
                        <span className="mt-2 text-base font-bold leading-tight">{p.title}</span>
                        <span className="mt-auto pt-3 text-xs text-slate-400">
                          {phaseLabel(p.phase ?? defaultPhase(p.category))}
                          {p.force && p.force !== '6c6' ? ` · ${p.force.replace('c', ' c ')}` : ''} · {p.steps.length - 1} étapes
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              ),
          )
        )}
      </main>
    </div>
  );
}
