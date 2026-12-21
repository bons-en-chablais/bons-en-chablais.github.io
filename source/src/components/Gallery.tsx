import { useMemo, useRef, useState } from 'react';
import type { Category, Phase, Play } from '../types';
import { PHASES, defaultPhase, phaseLabel } from '../lib/tactics';
import { useTokenDisplay } from '../lib/useDisplay';
import { useCatalog, useRoster } from '../lib/club';
import { PublishDialog } from './PublishDialog';
import { usePlaybook } from '../store';
import { usePlayer } from '../lib/usePlayer';
import { computeFrame, totalDuration } from '../lib/engine';
import { exportJson, readJsonFile, slug } from '../lib/share';
import { Stage } from './Stage';
import { Icon } from './Icon';
import { NewPlayDialog } from './NewPlayDialog';
import { toast } from './Toast';
import { navigate } from '../App';

type Filter = 'tout' | Category | 'club';

export function Gallery() {
  const { plays, clubIds, clubOnly } = useCatalog();
  const ownPlays = usePlaybook((s) => s.plays);
  const [publishing, setPublishing] = useState(false);
  const settings = usePlaybook((s) => s.settings);
  const setSettings = usePlaybook((s) => s.setSettings);
  const importPlays = usePlaybook((s) => s.importPlays);
  const [filter, setFilter] = useState<Filter>('tout');
  const [phase, setPhase] = useState<Phase | null>(null);
  const roster = useRoster();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingHeader, setEditingHeader] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return plays.filter(
      (p) =>
        (filter === 'tout' || (filter === 'club' ? clubIds.has(p.id) : p.category === filter)) &&
        (!phase || (p.phase ?? defaultPhase(p.category)) === phase) &&
        (!n || `${p.title} ${p.description} ${p.code ?? ''} ${p.force ?? ''}`.toLowerCase().includes(n)),
    );
  }, [plays, filter, q, phase, clubIds]);

  const phases = PHASES.filter((ph) => (filter === 'tout' || filter === 'club' || ph.category === filter) && plays.some((p) => (p.phase ?? defaultPhase(p.category)) === ph.id));
  const matchCount = plays.filter((p) => p.inMatch).length;

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const n = importPlays(await readJsonFile(f));
      toast(n ? `${n} combinaison(s) importée(s)` : 'Aucune combinaison valide dans ce fichier');
    } catch {
      toast('Fichier illisible');
    }
  };

  return (
    <div className="min-h-full">
      <header className="relative overflow-hidden bg-gradient-to-br from-brand-600 to-brand-900 pb-16 pt-4 text-white [clip-path:polygon(0_0,100%_0,100%_85%,0_100%)]">
        <nav className="mx-auto mb-4 flex max-w-6xl flex-wrap justify-end gap-2 px-4">
          <button className="btn mr-auto bg-white px-3 py-1.5 text-brand-700 shadow hover:bg-blue-50" onClick={() => navigate('/cahier')}>
            <Icon name="book" className="h-4 w-4" /> Fondamentaux
          </button>
          <button className="btn bg-white/10 px-3 py-1.5 text-white hover:bg-white/20" onClick={() => navigate('/suivi')}>
            <Icon name="target" className="h-4 w-4" /> Suivi
          </button>
          <button className="btn bg-white/10 px-3 py-1.5 text-white hover:bg-white/20" onClick={() => navigate('/seances')}>
            <Icon name="clock" className="h-4 w-4" /> Séances
          </button>
          <button className="btn bg-white/10 px-3 py-1.5 text-white hover:bg-white/20" onClick={() => navigate('/equipe')}>
            <Icon name="users" className="h-4 w-4" /> Mon équipe{roster.length ? ` (${roster.length})` : ''}
          </button>
          <button className="btn bg-amber-400 px-3 py-1.5 text-amber-950 hover:bg-amber-300" onClick={() => navigate('/match')}>
            <Icon name="star" className="h-4 w-4" /> Mode match{matchCount ? ` (${matchCount})` : ''}
          </button>
        </nav>
        <div className="mx-auto max-w-6xl px-5 text-center">
          {editingHeader ? (
            <div className="mx-auto flex max-w-md flex-col gap-2">
              <input className="input text-center text-lg font-bold text-slate-900" value={settings.clubName} onChange={(e) => setSettings({ clubName: e.target.value })} autoFocus />
              <input className="input text-center text-slate-900" value={settings.subtitle} onChange={(e) => setSettings({ subtitle: e.target.value })} />
              <button className="btn mx-auto bg-white/15 text-white hover:bg-white/25" onClick={() => setEditingHeader(false)}>
                Terminé
              </button>
            </div>
          ) : (
            <button className="group" onClick={() => setEditingHeader(true)} title="Personnaliser le titre">
              <h1 className="text-3xl font-black uppercase tracking-tight drop-shadow sm:text-5xl">{settings.clubName}</h1>
              <p className="mt-2 text-base text-blue-100 sm:text-lg">
                {settings.subtitle}
                <Icon name="edit" className="ml-2 inline h-4 w-4 opacity-0 transition group-hover:opacity-70" />
              </p>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto -mt-4 max-w-6xl px-4 pb-16 sm:px-5">
        <div className="flex flex-col items-center gap-4">
          <div className="flex gap-2 rounded-full">
            {(['tout', 'attaque', 'defense', ...(clubIds.size ? ['club'] : [])] as Filter[]).map((f) => (
              <button key={f} onClick={() => (setFilter(f), setPhase(null))} className={`chip ${filter === f ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30' : 'bg-white text-slate-800 shadow-sm hover:bg-slate-50'}`}>
                {f === 'tout' ? 'Tout' : f === 'attaque' ? 'Attaque' : f === 'defense' ? 'Défense' : `Club (${clubIds.size})`}
              </button>
            ))}
          </div>
          {phases.length > 1 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {phases.map((ph) => (
                <button
                  key={ph.id}
                  onClick={() => setPhase(phase === ph.id ? null : ph.id)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${phase === ph.id ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
                >
                  {ph.label}
                </button>
              ))}
            </div>
          )}
          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <label className="relative w-full max-w-xs">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input rounded-xl pl-9" placeholder="Rechercher (nom, code, 7c6…)" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <button className="btn-primary" onClick={() => setCreating(true)}>
              <Icon name="plus" className="h-4 w-4" /> Nouvelle combinaison
            </button>
            <button className="btn-soft" onClick={() => fileRef.current?.click()} title="Importer un fichier .json">
              <Icon name="upload" className="h-4 w-4" /> Importer
            </button>
            <button className="btn-soft" onClick={() => exportJson(ownPlays, 'playbook-complet.json')} title="Sauvegarder mes combinaisons">
              <Icon name="download" className="h-4 w-4" /> Tout exporter
            </button>
            <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => setPublishing(true)} title="Publier le playbook officiel, visible par tout le club">
              <Icon name="share" className="h-4 w-4" /> Publier pour le club
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => (onImport(e.target.files?.[0]), (e.target.value = ''))} />
          </div>
        </div>

        {list.length === 0 ? (
          <div className="mt-16 text-center text-slate-500">
            <p className="text-lg font-semibold">Aucune combinaison ici.</p>
            <button className="btn-primary mt-4" onClick={() => setCreating(true)}>
              <Icon name="plus" className="h-4 w-4" /> Créer ma première combinaison
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <PlayCard key={p.id} play={p} club={clubOnly.has(p.id) ? 'club' : clubIds.has(p.id) ? 'copie' : undefined} />
            ))}
          </div>
        )}
      </main>

      <footer className="pb-8 text-center text-xs text-slate-400">
        Les combinaisons <b>Club</b> sont publiées pour toute l’équipe ; les vôtres sont enregistrées sur cet appareil.
      </footer>
      {publishing && <PublishDialog onClose={() => setPublishing(false)} />}

      {creating && <NewPlayDialog defaultCategory={filter === 'defense' ? 'defense' : 'attaque'} onClose={() => setCreating(false)} />}
    </div>
  );
}

function PlayCard({ play, club }: { play: Play; club?: 'club' | 'copie' }) {
  const player = usePlayer(play, { loop: true, loopPause: 0.6 });
  const update = usePlaybook((s) => s.updatePlay);
  const display = useTokenDisplay(play, { showNames: false });
  const duplicate = usePlaybook((s) => s.duplicatePlay);
  const remove = usePlaybook((s) => s.deletePlay);
  const frame = computeFrame(play, player.time);
  const dur = totalDuration(play);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-xl">
      <button
        className="relative block aspect-[4/3] overflow-hidden bg-[#1e3a5f]"
        onMouseEnter={player.play}
        onMouseLeave={() => (player.pause(), player.seek(0))}
        onClick={() => navigate(`/voir/${play.id}`)}
        aria-label={`Voir ${play.title}`}
      >
        <Stage play={play} frame={frame} showArrows={false} display={display} className="absolute inset-x-0 -top-[6%] w-full" />
        {club && (
          <span
            className="absolute right-3 top-3 rounded-lg bg-emerald-500 px-2 py-1 text-[11px] font-black tracking-wide text-white shadow"
            title={club === 'club' ? 'Publiée par le club pour toute l’équipe' : 'Votre copie modifiée d’une combinaison du club'}
          >
            {club === 'club' ? 'CLUB' : 'CLUB · MA COPIE'}
          </span>
        )}
        {play.code && <span className="absolute left-3 top-3 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-black tracking-wide text-amber-950 shadow">{play.code}</span>}
        <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          <Icon name={player.playing ? 'pause' : 'play'} className="h-3 w-3" />
          {play.steps.length - 1} étape{play.steps.length > 2 ? 's' : ''} · {dur.toFixed(1)} s
        </span>
      </button>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5">
          <span className={`w-fit rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${play.category === 'attaque' ? 'bg-blue-50 text-brand-600' : 'bg-violet-50 text-violet-700'}`}>
            {phaseLabel(play.phase) ?? (play.category === 'attaque' ? 'Attaque' : 'Défense')}
          </span>
          {play.force && play.force !== '6c6' && <span className="rounded-md bg-violet-50 px-2 py-1 text-[11px] font-bold text-violet-700">{play.force.replace('c', ' c ')}</span>}
          {club === 'club' ? (
            play.inMatch && <Icon name="star" className="ml-auto h-5 w-5 text-amber-500" filled />
          ) : (
          <button
            className={`ml-auto rounded-full p-1.5 transition ${play.inMatch ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'}`}
            title={play.inMatch ? 'Retirer du programme du match' : 'Ajouter au programme du match'}
            onClick={() => update(play.id, (d) => void (d.inMatch = !d.inMatch))}
          >
            <Icon name="star" className="h-5 w-5" filled={play.inMatch} />
          </button>
          )}
        </div>
        <h2 className="mt-3 text-xl font-extrabold">{play.title}</h2>
        <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-500">{play.description || <em>Pas de description</em>}</p>
        <div className="mt-4 flex items-center gap-1 border-t border-slate-100 pt-3">
          <button className="btn-primary flex-1 py-1.5" onClick={() => navigate(`/voir/${play.id}`)}>
            <Icon name="play" className="h-4 w-4" /> Voir
          </button>
          <button className="btn-soft flex-1 py-1.5" onClick={() => navigate(`/editer/${play.id}`)}>
            <Icon name="edit" className="h-4 w-4" /> Modifier
          </button>
          <button className="btn-icon" title="Dupliquer" onClick={() => (duplicate(play.id), toast('Combinaison dupliquée'))}>
            <Icon name="copy" className="h-4 w-4" />
          </button>
          <button className="btn-icon" title="Fiche imprimable / PDF" onClick={() => navigate(`/fiche/${play.id}`)}>
            <Icon name="print" className="h-4 w-4" />
          </button>
          <button className="btn-icon" title="Exporter (.json)" onClick={() => exportJson([play], `${slug(play.title)}.json`)}>
            <Icon name="download" className="h-4 w-4" />
          </button>
          {club !== 'club' && (
            <button
              className="btn-icon hover:bg-red-50 hover:text-red-600"
              title={club === 'copie' ? 'Supprimer ma copie (la version du club réapparaît)' : 'Supprimer'}
              onClick={() =>
                confirm(club === 'copie' ? `Supprimer votre copie de « ${play.title} » ? La version publiée par le club réapparaîtra.` : `Supprimer « ${play.title} » ? Cette action est définitive.`) &&
                (remove(play.id), toast('Combinaison supprimée'))
              }
            >
              <Icon name="trash" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
