import { useState } from 'react';
import type { RosterPlayer } from '../types';
import { usePlaybook } from '../store';
import { POSTES } from '../lib/tactics';
import { uid } from '../lib/templates';
import { Icon } from './Icon';
import { toast } from './Toast';
import { navigate } from '../App';

const POSTE_LABELS: Record<string, string> = {
  AG: 'Ailier gauche',
  ARG: 'Arrière gauche',
  DC: 'Demi-centre',
  ARD: 'Arrière droit',
  AD: 'Ailier droit',
  PV: 'Pivot',
  G: 'Gardien',
  DEF: 'Défenseur',
};

const empty = (): RosterPlayer => ({ id: uid(), name: '', number: '', positions: [] });

/** Page « Mon équipe » : l'effectif du club, utilisé pour nommer les joueurs dans les combinaisons. */
export function Roster() {
  const roster = usePlaybook((s) => s.settings.roster);
  const upsert = usePlaybook((s) => s.upsertPlayer);
  const remove = usePlaybook((s) => s.removePlayer);
  const clubRoster = usePlaybook((s) => s.club.roster).filter((c) => !roster.some((r) => r.id === c.id));
  const [draft, setDraft] = useState<RosterPlayer>(empty);
  const editing = roster.some((r) => r.id === draft.id);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    upsert({ ...draft, name: draft.name.trim(), number: draft.number.trim() });
    toast(editing ? 'Joueur modifié' : `${draft.name.trim()} ajouté à l'effectif`);
    setDraft(empty());
  };

  const toggle = (p: string) =>
    setDraft((d) => ({ ...d, positions: d.positions.includes(p) ? d.positions.filter((x) => x !== p) : [...d.positions, p] }));

  const sorted = [...roster].sort((a, b) => (parseInt(a.number) || 999) - (parseInt(b.number) || 999));

  return (
    <div className="min-h-full">
      <header className="flex items-center gap-2 bg-gradient-to-br from-brand-600 to-brand-900 px-4 py-4 text-white">
        <button className="btn-icon text-white hover:bg-white/10" onClick={() => navigate('/')} title="Retour">
          <Icon name="back" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold">Mon équipe</h1>
          <p className="text-sm text-blue-100">{roster.length} joueur{roster.length > 1 ? 's' : ''} · utilisés pour nommer les joueurs dans les combinaisons</p>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 p-4 md:grid-cols-[340px_1fr]">
        <form onSubmit={save} className="h-fit space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-extrabold">{editing ? 'Modifier le joueur' : 'Ajouter un joueur'}</h2>
          <div className="grid grid-cols-[1fr_80px] gap-2">
            <div>
              <label className="label">Prénom / nom</label>
              <input className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="ex. Lucas" autoFocus />
            </div>
            <div>
              <label className="label">N°</label>
              <input className="input" inputMode="numeric" maxLength={3} value={draft.number} onChange={(e) => setDraft({ ...draft, number: e.target.value })} placeholder="7" />
            </div>
          </div>
          <div>
            <label className="label">Postes</label>
            <div className="flex flex-wrap gap-1.5">
              {POSTES.map((p) => (
                <button
                  type="button"
                  key={p}
                  title={POSTE_LABELS[p]}
                  onClick={() => toggle(p)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${draft.positions.includes(p) ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Le premier poste choisi sert à l’attribution automatique.</p>
          </div>
          <div className="flex gap-2">
            {editing && (
              <button type="button" className="btn-ghost" onClick={() => setDraft(empty())}>
                Annuler
              </button>
            )}
            <button className="btn-primary flex-1" disabled={!draft.name.trim()}>
              <Icon name={editing ? 'edit' : 'plus'} className="h-4 w-4" /> {editing ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>

        <section>
          {sorted.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center text-slate-500">
              <p className="font-semibold">Aucun joueur pour l’instant.</p>
              <p className="mt-1 text-sm">Ajoutez votre effectif : vous pourrez ensuite afficher les prénoms et les numéros sur les schémas, et chaque joueur suivra « son » rôle en mode focus.</p>
            </div>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {sorted.map((r) => (
                <li key={r.id} className={`flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ${draft.id === r.id ? 'ring-brand-500' : 'ring-slate-200'}`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-lg font-black text-white">{r.number || '–'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{r.name}</div>
                    <div className="flex flex-wrap gap-1">
                      {r.positions.map((p) => (
                        <span key={p} className="rounded bg-slate-100 px-1.5 text-[11px] font-bold text-slate-600">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button className="btn-icon h-8 w-8" title="Modifier" onClick={() => setDraft({ ...r })}>
                    <Icon name="edit" className="h-4 w-4" />
                  </button>
                  <button
                    className="btn-icon h-8 w-8 hover:bg-red-50 hover:text-red-600"
                    title="Retirer"
                    onClick={() => confirm(`Retirer ${r.name} de l’effectif ?`) && remove(r.id)}
                  >
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {clubRoster.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-sm font-extrabold text-emerald-700">Effectif publié par le club ({clubRoster.length})</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {clubRoster.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-black text-white">{r.number || '–'}</span>
                    <span className="font-bold">{r.name}</span>
                    <span className="ml-auto text-[11px] font-bold text-emerald-700">{r.positions.join(', ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
