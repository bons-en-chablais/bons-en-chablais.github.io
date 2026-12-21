import { useEffect, useMemo, useRef, useState } from 'react';
import { GRILLE, TESTS } from '../../content/cahier';
import { SEANCES } from '../../content/fiches';
import { usePlaybook, type Entrainement, type Observation, type Suivi } from '../../store';
import { downloadBlob } from '../../lib/share';
import { uid } from '../../lib/templates';
import { navigate } from '../../App';
import { Icon } from '../Icon';
import { toast } from '../Toast';
import { CahierShell, Card, PartHero } from './ui';

const today = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-JJ
const fmtDate = (d: string) => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const LEVEL_COLORS = ['#fca5a5', '#fdba74', '#86efac', '#22c55e'];
type Tab = 'presences' | 'joueurs' | 'tests';

/** Dernier niveau observé pour chaque critère (0 = jamais observé). */
const latest = (obs: Observation[] = []) => GRILLE.map((_, i) => [...obs].reverse().find((o) => o.niveaux[i] > 0)?.niveaux[i] ?? 0);

export function SuiviPage({ tab, arg }: { tab: string; arg?: string }) {
  const roster = usePlaybook((s) => s.settings.roster);
  const suivi = usePlaybook((s) => s.suivi);
  const patch = usePlaybook((s) => s.patchSuivi);
  const importSuivi = usePlaybook((s) => s.importSuivi);
  const t: Tab = tab === 'joueurs' || tab === 'tests' ? tab : 'presences';
  const file = useRef<HTMLInputElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  // « Faire l'appel » depuis une séance : #/suivi/appel/4
  useEffect(() => {
    if (tab !== 'appel') return;
    const n = +(arg ?? 0);
    const s = SEANCES.find((x) => x.n === n);
    const d = today();
    const exist = usePlaybook.getState().suivi.trainings.find((x) => x.date === d && x.seance === n);
    if (!exist) {
      const id = uid();
      patch((x) => void x.trainings.unshift({ id, date: d, titre: s ? `Séance ${s.n} — ${s.titre}` : 'Entraînement', seance: s?.n, presents: [] }));
      setOpenId(id);
    } else setOpenId(exist.id);
    navigate('/suivi');
  }, [tab, arg, patch]);

  const exporter = () => {
    downloadBlob(new Blob([JSON.stringify({ roster, suivi }, null, 1)], { type: 'application/json' }), `suivi-joueurs-${today()}.json`);
    toast('Sauvegarde téléchargée');
  };
  const importer = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as { roster?: typeof roster; suivi?: Suivi };
      if (!data.suivi || !Array.isArray(data.suivi.trainings)) throw new Error();
      data.roster?.forEach((p) => usePlaybook.getState().upsertPlayer(p));
      importSuivi(data.suivi);
      toast('Suivi restauré');
    } catch {
      toast('Fichier de suivi invalide');
    }
  };

  return (
    <CahierShell active="/suivi">
      <PartHero kicker="Entraîneur" title="Suivi des joueurs" color="#0f766e">
        Présences, grille d’observation et tests, joueur par joueur. Les données restent sur cet appareil : pensez à la sauvegarde.
      </PartHero>

      {roster.length === 0 ? (
        <Card className="text-center">
          <Icon name="users" className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-2 text-xl font-black text-slate-900">Commencez par créer l’effectif</h2>
          <p className="mt-1 text-sm text-slate-600">Ajoutez vos joueuses et joueurs dans « Mon équipe », ils apparaîtront ici.</p>
          <button className="btn-primary mt-4" onClick={() => navigate('/equipe')}>
            <Icon name="users" className="h-4 w-4" /> Ouvrir Mon équipe
          </button>
          <div className="mt-3">
            <button className="btn-ghost text-sm" onClick={() => file.current?.click()}>
              <Icon name="upload" className="h-4 w-4" /> Restaurer une sauvegarde
            </button>
          </div>
        </Card>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2 print:hidden">
            <div className="flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
              {(
                [
                  ['presences', 'Présences'],
                  ['joueurs', 'Joueurs'],
                  ['tests', 'Tests'],
                ] as [Tab, string][]
              ).map(([k, l]) => (
                <button key={k} onClick={() => navigate(k === 'presences' ? '/suivi' : `/suivi/${k}`)} className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${t === k ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                  {l}
                </button>
              ))}
            </div>
            <span className="flex-1" />
            <button className="btn-soft" onClick={exporter} title="Télécharger une sauvegarde">
              <Icon name="download" className="h-4 w-4" /> <span className="hidden sm:inline">Sauvegarder</span>
            </button>
            <button className="btn-soft" onClick={() => file.current?.click()} title="Restaurer une sauvegarde">
              <Icon name="upload" className="h-4 w-4" /> <span className="hidden sm:inline">Restaurer</span>
            </button>
            <button className="btn-soft" onClick={() => window.print()} title="Imprimer">
              <Icon name="print" className="h-4 w-4" />
            </button>
          </div>
          {t === 'presences' && <Presences openId={openId} setOpenId={setOpenId} />}
          {t === 'joueurs' && <Joueurs />}
          {t === 'tests' && <Tests />}
        </>
      )}
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importer(e.target.files[0])} />
    </CahierShell>
  );
}

/* ---------- Présences ---------- */

function Presences({ openId, setOpenId }: { openId: string | null; setOpenId: (id: string | null) => void }) {
  const roster = usePlaybook((s) => s.settings.roster);
  const { trainings } = usePlaybook((s) => s.suivi);
  const patch = usePlaybook((s) => s.patchSuivi);
  const list = useMemo(() => [...trainings].sort((a, b) => b.date.localeCompare(a.date)), [trainings]);
  const sorted = useMemo(() => [...roster].sort((a, b) => (parseInt(a.number) || 999) - (parseInt(b.number) || 999)), [roster]);
  const cur = list.find((x) => x.id === openId) ?? list[0];

  const add = () => {
    const id = uid();
    patch((d) => void d.trainings.unshift({ id, date: today(), titre: 'Entraînement', presents: [] }));
    setOpenId(id);
  };
  const edit = (id: string, f: (t: Entrainement) => void) => patch((d) => void f(d.trainings.find((x) => x.id === id)!));
  const toggle = (tid: string, pid: string) => edit(tid, (t) => void (t.presents = t.presents.includes(pid) ? t.presents.filter((x) => x !== pid) : [...t.presents, pid]));
  const rate = (pid: string) => (trainings.length ? Math.round((trainings.filter((t) => t.presents.includes(pid)).length / trainings.length) * 100) : 0);

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <aside className="space-y-2">
        <button className="btn-primary w-full" onClick={add}>
          <Icon name="plus" className="h-4 w-4" /> Nouvel entraînement
        </button>
        {list.length === 0 && <p className="rounded-xl bg-white p-4 text-sm text-slate-500 ring-1 ring-slate-200">Aucun entraînement. Créez-en un pour faire l’appel.</p>}
        {list.map((tr) => (
          <button key={tr.id} onClick={() => setOpenId(tr.id)} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 transition ${cur?.id === tr.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white ring-slate-200 hover:bg-slate-50'}`}>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{tr.titre}</span>
              <span className={`text-xs ${cur?.id === tr.id ? 'text-slate-300' : 'text-slate-500'}`}>{fmtDate(tr.date)}</span>
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-black ${cur?.id === tr.id ? 'bg-white/20' : 'bg-emerald-50 text-emerald-700'}`}>
              {tr.presents.length}/{roster.length}
            </span>
          </button>
        ))}
      </aside>

      <section>
        {cur ? (
          <Card>
            <div className="grid gap-2 sm:grid-cols-[1fr_150px_1fr]">
              <input className="input font-bold" value={cur.titre} onChange={(e) => edit(cur.id, (t) => void (t.titre = e.target.value))} />
              <input type="date" className="input" value={cur.date} onChange={(e) => e.target.value && edit(cur.id, (t) => void (t.date = e.target.value))} />
              <select
                className="input"
                value={cur.seance ?? ''}
                onChange={(e) => {
                  const n = +e.target.value || undefined;
                  const s = SEANCES.find((x) => x.n === n);
                  edit(cur.id, (t) => {
                    t.seance = n;
                    if (s && /^(Entraînement|Séance \d+ —)/.test(t.titre)) t.titre = `Séance ${s.n} — ${s.titre}`;
                  });
                }}
              >
                <option value="">Séance du cahier (facultatif)</option>
                {SEANCES.map((s) => (
                  <option key={s.n} value={s.n}>
                    {s.n}. {s.titre}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <h3 className="font-black text-slate-900">
                Appel · {cur.presents.length} présent{cur.presents.length > 1 ? 's' : ''} sur {roster.length}
              </h3>
              <div className="flex gap-1 text-xs font-bold">
                <button className="rounded-lg bg-slate-100 px-2.5 py-1 hover:bg-slate-200" onClick={() => edit(cur.id, (t) => void (t.presents = roster.map((r) => r.id)))}>
                  Tous
                </button>
                <button className="rounded-lg bg-slate-100 px-2.5 py-1 hover:bg-slate-200" onClick={() => edit(cur.id, (t) => void (t.presents = []))}>
                  Aucun
                </button>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {sorted.map((p) => {
                const on = cur.presents.includes(p.id);
                return (
                  <button key={p.id} onClick={() => toggle(cur.id, p.id)} className={`flex items-center gap-3 rounded-xl p-3 text-left ring-1 transition active:scale-[0.99] ${on ? 'bg-emerald-50 ring-emerald-300' : 'bg-white ring-slate-200 hover:bg-slate-50'}`}>
                    <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-black ${on ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{on ? '✓' : p.number || '·'}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-slate-900">{p.name}</span>
                      <span className="text-xs text-slate-500">
                        {p.positions.join(' · ') || 'poste libre'} · {rate(p.id)} % de présence
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap justify-between gap-2 print:hidden">
              {cur.seance ? (
                <button className="btn-soft" onClick={() => navigate(`/seances/${cur.seance}`)}>
                  <Icon name="clock" className="h-4 w-4" /> Voir la séance
                </button>
              ) : (
                <span />
              )}
              <button
                className="btn-ghost text-red-600"
                onClick={() => {
                  if (confirm('Supprimer cet entraînement ?')) {
                    patch((d) => void (d.trainings = d.trainings.filter((x) => x.id !== cur.id)));
                    setOpenId(null);
                  }
                }}
              >
                <Icon name="trash" className="h-4 w-4" /> Supprimer
              </button>
            </div>
          </Card>
        ) : null}

        {trainings.length > 0 && (
          <Card className="mt-4">
            <h3 className="mb-3 font-black text-slate-900">Assiduité sur la saison ({trainings.length} entraînements)</h3>
            <div className="space-y-1.5">
              {[...sorted].sort((a, b) => rate(b.id) - rate(a.id)).map((p) => (
                <div key={p.id} className="flex items-center gap-3 text-sm">
                  <span className="w-32 shrink-0 truncate font-semibold text-slate-700">{p.name}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${rate(p.id)}%`, background: rate(p.id) >= 75 ? '#22c55e' : rate(p.id) >= 50 ? '#f59e0b' : '#ef4444' }} />
                  </div>
                  <span className="w-10 text-right font-black tabular-nums text-slate-900">{rate(p.id)}%</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}

/* ---------- Joueurs : grille d'observation ---------- */

function Joueurs() {
  const roster = usePlaybook((s) => s.settings.roster);
  const suivi = usePlaybook((s) => s.suivi);
  const patch = usePlaybook((s) => s.patchSuivi);
  const sorted = useMemo(() => [...roster].sort((a, b) => (parseInt(a.number) || 999) - (parseInt(b.number) || 999)), [roster]);
  const [id, setId] = useState(sorted[0]?.id);
  const p = roster.find((r) => r.id === id) ?? sorted[0];
  if (!p) return null;
  const obs = suivi.obs[p.id] ?? [];
  const lvl = latest(obs);
  const prev = latest(obs.slice(0, -1));
  const todayObs = obs.find((o) => o.date === today());
  const present = suivi.trainings.filter((t) => t.presents.includes(p.id)).length;

  const setLevel = (ci: number, v: number) =>
    patch((d) => {
      const list = (d.obs[p.id] ??= []);
      let o = list.find((x) => x.date === today());
      if (!o) list.push((o = { date: today(), niveaux: GRILLE.map(() => 0) }));
      o.niveaux[ci] = o.niveaux[ci] === v ? 0 : v;
      if (o.niveaux.every((n) => n === 0)) d.obs[p.id] = list.filter((x) => x !== o);
    });

  const avg = lvl.filter(Boolean).length ? lvl.filter(Boolean).reduce((a, b) => a + b, 0) / lvl.filter(Boolean).length : 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
      <aside className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible print:hidden">
        {sorted.map((r) => {
          const l = latest(suivi.obs[r.id]);
          const m = l.filter(Boolean).length ? l.filter(Boolean).reduce((a, b) => a + b, 0) / l.filter(Boolean).length : 0;
          return (
            <button key={r.id} onClick={() => setId(r.id)} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left ring-1 transition ${p.id === r.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white ring-slate-200 hover:bg-slate-50'}`}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-black ${p.id === r.id ? 'bg-white/20' : 'bg-slate-100 text-slate-600'}`}>{r.number || '·'}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.name}</span>
              {m > 0 && <span className="text-xs font-black tabular-nums opacity-70">{m.toFixed(1)}</span>}
            </button>
          );
        })}
      </aside>

      <section className="space-y-4">
        <Card>
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-2xl font-black text-white">{p.number || '·'}</span>
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-black text-slate-900">{p.name}</h2>
              <p className="text-sm text-slate-500">
                {p.positions.join(' · ') || 'poste libre'} · présent {present}/{suivi.trainings.length} entraînements
              </p>
            </div>
            {avg > 0 && (
              <div className="text-right">
                <div className="text-3xl font-black tabular-nums text-teal-700">{avg.toFixed(1)}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">niveau moyen / 4</div>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <div className="mb-1 flex items-baseline justify-between">
            <h3 className="font-black text-slate-900">Grille d’observation</h3>
            <span className="text-xs text-slate-500">{todayObs ? 'Observation du jour en cours' : 'Touchez un niveau pour noter aujourd’hui'}</span>
          </div>
          <div className="divide-y divide-slate-100">
            {GRILLE.map((g, ci) => (
              <div key={g.critere} className="py-3">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="font-bold text-slate-900">{g.critere}</span>
                  {lvl[ci] > 0 && prev[ci] > 0 && lvl[ci] !== prev[ci] && (
                    <span className={`rounded-full px-1.5 text-[11px] font-black ${lvl[ci] > prev[ci] ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {lvl[ci] > prev[ci] ? '▲' : '▼'} {Math.abs(lvl[ci] - prev[ci])}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1.5 print:gap-1">
                  {g.niveaux.map((txt, ni) => {
                    const v = ni + 1;
                    const on = lvl[ci] === v;
                    return (
                      <button key={v} onClick={() => setLevel(ci, v)} title={txt} className="rounded-lg px-2 py-2 text-left text-[11px] leading-tight transition active:scale-95" style={on ? { background: LEVEL_COLORS[ni], color: '#0f172a', fontWeight: 800, boxShadow: `0 0 0 2px ${LEVEL_COLORS[ni]}` } : { background: '#f1f5f9', color: '#64748b' }}>
                        <span className="mb-0.5 block text-xs font-black">Niveau {v}</span>
                        {txt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          {obs.length > 1 && (
            <p className="mt-2 text-xs text-slate-500">
              {obs.length} observations : {obs.map((o) => fmtDate(o.date)).join(' · ')}
            </p>
          )}
        </Card>

        <Card>
          <h3 className="mb-2 font-black text-slate-900">Notes du coach</h3>
          <textarea className="input min-h-24" placeholder="Points forts, axes de travail, blessures…" value={suivi.notes[p.id] ?? ''} onChange={(e) => patch((d) => void (d.notes[p.id] = e.target.value))} />
        </Card>
      </section>
    </div>
  );
}

/* ---------- Tests : tableau joueurs × tests ---------- */

function Tests() {
  const roster = usePlaybook((s) => s.settings.roster);
  const suivi = usePlaybook((s) => s.suivi);
  const patch = usePlaybook((s) => s.patchSuivi);
  const sorted = useMemo(() => [...roster].sort((a, b) => (parseInt(a.number) || 999) - (parseInt(b.number) || 999)), [roster]);
  const last = (pid: string, test: string) => (suivi.tests[pid]?.[test] ?? []).slice(-1)[0];

  const set = (pid: string, test: string, valeur: string) =>
    patch((d) => {
      const arr = ((d.tests[pid] ??= {})[test] ??= []);
      const e = arr.find((x) => x.date === today());
      if (valeur.trim() === '') {
        d.tests[pid][test] = arr.filter((x) => x !== e);
      } else if (e) e.valeur = valeur;
      else arr.push({ date: today(), valeur });
    });

  return (
    <>
      <p className="mb-3 text-sm text-slate-600">Saisissez les résultats du jour. La valeur précédente reste affichée en gris pour comparer. Repère indiqué sous chaque test.</p>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-900 text-white">
            <tr>
              <th className="px-3 py-3">Joueur</th>
              {TESTS.map((t) => (
                <th key={t.test} className="px-2 py-3 align-top">
                  <div className="text-xs font-black">{t.test}</div>
                  <div className="text-[11px] font-semibold text-teal-300">{t.repere}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map((p) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap px-3 py-2 font-bold text-slate-900">
                  <span className="mr-2 inline-block w-5 text-right text-xs text-slate-400">{p.number}</span>
                  {p.name}
                </td>
                {TESTS.map((t) => {
                  const arr = suivi.tests[p.id]?.[t.test] ?? [];
                  const cur = arr.find((x) => x.date === today());
                  const before = cur ? arr[arr.indexOf(cur) - 1] : last(p.id, t.test);
                  return (
                    <td key={t.test} className="px-2 py-1.5">
                      <input className="input h-9 w-full min-w-16 px-2 text-center font-bold" value={cur?.valeur ?? ''} onChange={(e) => set(p.id, t.test, e.target.value)} placeholder={before ? before.valeur : '—'} />
                      {before && <div className="mt-0.5 text-center text-[10px] text-slate-400">avant : {before.valeur} ({fmtDate(before.date)})</div>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
