import { useState } from 'react';
import { CYCLE_DETAILLE, CYCLES, GLOSSAIRE, GRILLE, OSSATURE, PERIODISATION, SOURCES, TESTS } from '../../content/cahier';
import { navigate } from '../../App';
import { Icon } from '../Icon';
import { CahierShell, Card, PartHero, Rich, SectionTitle } from './ui';
import { currentCycle } from './Hub';

const CYCLE_COLORS = ['#64748b', '#1F6FB2', '#C0392B', '#0f766e', '#6d4aff', '#1E8449', '#ca8a04'];

/** Transforme « fiche 3 », « Fiches 10 et 11 », « fiche 1 + fiche 9 » en liens */
export function FicheLinks({ text }: { text: string }) {
  const parts = text.split(/(fiches?\s+\d+(?:\s*(?:et|,|\+)\s*(?:fiche\s+)?\d+)*)/gi);
  return (
    <>
      {parts.map((p, i) =>
        /^fiches?\s+\d/i.test(p) ? (
          <span key={i} className="inline-flex flex-wrap gap-1 align-middle">
            {[...p.matchAll(/\d+/g)].map((m) => (
              <button key={m[0]} onClick={() => navigate(`/fiches/${m[0]}`)} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-1.5 py-0.5 text-xs font-bold text-white hover:bg-brand-600">
                <Icon name="play" className="h-2.5 w-2.5" /> Fiche {m[0]}
              </button>
            ))}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function PlanningPage() {
  const cur = currentCycle();
  const [open, setOpen] = useState<number | null>(cur?.n ?? 1);
  const total = CYCLES.reduce((s, c) => s + c.semaines, 0);
  const sel = CYCLES.find((c) => c.n === open);
  return (
    <CahierShell active="/cahier/planning">
      <PartHero kicker="Partie 3" title="Le planning" color="#0f766e">
        <Rich text={PERIODISATION} />
      </PartHero>

      <SectionTitle n="3.1" sub="Chaque cycle suit la même ossature.">
        Logique de périodisation
      </SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {OSSATURE.map((o, i) => (
          <div key={o.etape} className="relative rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-teal-700">Étape {i + 1}</span>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">
                {o.seances} séance{o.seances === '1' ? '' : 's'}
              </span>
            </div>
            <h3 className="mt-1 text-lg font-black text-slate-900">{o.etape}</h3>
            <p className="mt-1 text-sm text-slate-600">
              <FicheLinks text={o.contenu} />
            </p>
            {i < OSSATURE.length - 1 && <Icon name="chevron" className="absolute -right-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 text-slate-300 lg:block" />}
          </div>
        ))}
      </div>

      <SectionTitle n="3.2" sub={`${total} semaines de travail, de la reprise mi-août à la fin de saison. Cliquez sur un cycle.`}>
        Le planning de la saison
      </SectionTitle>
      <div className="flex h-16 overflow-hidden rounded-2xl shadow-sm ring-1 ring-slate-200">
        {CYCLES.map((c) => (
          <button
            key={c.n}
            onClick={() => setOpen(c.n)}
            className={`relative flex min-w-0 flex-col justify-center px-2 text-left text-white transition ${open === c.n ? 'brightness-110' : 'opacity-80 hover:opacity-100'}`}
            style={{ flex: c.semaines, background: CYCLE_COLORS[c.n] }}
            title={`Cycle ${c.n} — ${c.nom}`}
          >
            <span className="truncate text-[10px] font-bold uppercase tracking-wider text-white/75">{c.periode}</span>
            <span className="truncate text-sm font-black">
              {c.n} · {c.nom}
            </span>
            {cur?.n === c.n && <span className="absolute right-1 top-1 rounded bg-amber-400 px-1 text-[9px] font-black text-amber-950">EN COURS</span>}
            {open === c.n && <span className="absolute inset-x-0 bottom-0 h-1 bg-white" />}
          </button>
        ))}
      </div>
      {sel && (
        <div className="mt-4 grid gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl text-xl font-black text-white" style={{ background: CYCLE_COLORS[sel.n] }}>
                {sel.n}
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {sel.periode} · {sel.semaines} semaines
                </div>
                <h3 className="text-2xl font-black text-slate-900">{sel.nom}</h3>
              </div>
            </div>
            <p className="mt-3 leading-relaxed text-slate-700">
              <Rich text={sel.texte} />
            </p>
          </div>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            {(
              [
                ['Thème', sel.theme],
                ['Intentions prioritaires', sel.intentions],
                ['Collectif', sel.collectif],
                ['Évaluation', sel.evaluation],
                ['Contenus dominants', sel.contenus],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 p-3">
                <dt className="text-[11px] font-black uppercase tracking-wider text-slate-400">{k}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <SectionTitle n="3.3">{CYCLE_DETAILLE.titre}</SectionTitle>
      <div className="space-y-2">
        {CYCLE_DETAILLE.semaines.map((s) => (
          <div key={s.sem} className="grid items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 md:grid-cols-[80px_1fr_1fr_1fr_1fr]">
            <div className="flex items-center gap-2 md:block">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Semaine</div>
              <div className="text-3xl font-black text-[#C0392B]">{s.sem}</div>
            </div>
            <Cell k="Séance A" v={s.a} />
            <Cell k="Séance B" v={s.b} />
            <Cell k="Situation clé" v={s.situation} />
            <div className="rounded-xl bg-amber-50 p-3">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-700">Objectif match</div>
              <p className="mt-0.5 text-sm font-bold text-amber-950">{s.objectif}</p>
            </div>
          </div>
        ))}
      </div>

      <SectionTitle n="3.4" sub="Repères seniors, niveau départemental.">
        La batterie de tests
      </SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TESTS.map((t) => (
          <Card key={t.test} accent="#0f766e">
            <h3 className="text-lg font-black text-slate-900">{t.test}</h3>
            <p className="mt-1 text-sm text-slate-600">{t.protocole}</p>
            <div className="mt-3 inline-flex rounded-xl bg-teal-600 px-3 py-1.5 text-lg font-black text-white">{t.repere}</div>
            <p className="mt-3 text-xs text-slate-500">
              <b className="text-slate-700">Renseigne :</b> {t.renseigne}
            </p>
          </Card>
        ))}
      </div>

      <SectionTitle n="3.5" sub="Pour chaque joueur, entourez le niveau observé (1 = débutant, 4 = expert).">
        Grille d’observation individuelle
      </SectionTitle>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-white">
              <th className="bg-slate-900 px-4 py-3">Critère</th>
              {['#fca5a5', '#fdba74', '#86efac', '#22c55e'].map((c, i) => (
                <th key={i} className="px-4 py-3 text-slate-900" style={{ background: c }}>
                  Niveau {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {GRILLE.map((g) => (
              <tr key={g.critere}>
                <td className="px-4 py-3 font-black text-slate-900">{g.critere}</td>
                {g.niveaux.map((n, i) => (
                  <td key={i} className="px-4 py-3 text-slate-700">
                    {n}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn-soft mt-3 print:hidden" onClick={() => window.print()}>
        <Icon name="print" className="h-4 w-4" /> Imprimer
      </button>
    </CahierShell>
  );
}

function Cell({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">{k}</div>
      <p className="mt-0.5 text-sm text-slate-700">
        <FicheLinks text={v} />
      </p>
    </div>
  );
}

/* ---------- Glossaire ---------- */

export function GlossairePage() {
  const [q, setQ] = useState('');
  const n = q.trim().toLowerCase();
  const list = [...GLOSSAIRE].sort((a, b) => a.terme.localeCompare(b.terme, 'fr')).filter((g) => !n || `${g.terme} ${g.definition}`.toLowerCase().includes(n));
  return (
    <CahierShell active="/cahier/glossaire">
      <PartHero kicker="Annexes" title="Glossaire" color="#334155">
        Le vocabulaire commun du club : les mêmes mots à l’entraînement, au temps mort et dans le vestiaire.
      </PartHero>
      <label className="relative mb-5 block max-w-md">
        <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="input pl-9" placeholder="Chercher un mot…" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <dl className="grid gap-3 sm:grid-cols-2">
        {list.map((g) => (
          <div key={g.terme} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <dt className="text-lg font-black text-slate-900">{g.terme}</dt>
            <dd className="mt-0.5 text-sm leading-relaxed text-slate-600">{g.definition}</dd>
          </div>
        ))}
      </dl>
      <SectionTitle>Sources consultées</SectionTitle>
      <ul className="space-y-1.5 text-sm text-slate-600">
        {SOURCES.map((s) => (
          <li key={s} className="flex gap-2">
            <span className="text-slate-400">—</span>
            <Rich text={s} />
          </li>
        ))}
      </ul>
    </CahierShell>
  );
}
