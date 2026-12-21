import { useId } from 'react';
import { ATTAQUER, CHANGER_SYSTEME, INTRO_COLLECTIF, PRINCIPES_COLLECTIFS, PRINCIPES_OFFENSIFS, SUPERIORITE, SYSTEMES, TRANSITION } from '../../content/cahier';
import { navigate } from '../../App';
import { Court } from '../Court';
import { Icon } from '../Icon';
import { CahierShell, Card, PartHero, Rich, SectionTitle } from './ui';

type Pt = [number, number];
const A: Pt[] = [
  [1, 3],
  [4.8, 10.4],
  [10, 11.6],
  [15.2, 10.4],
  [19, 3],
  [10, 7.2],
];
/** Placement type de chaque système (mètres, but en haut) */
const LAYOUTS: { match: RegExp; def: Pt[]; mark?: number[]; att?: boolean; fiche?: number }[] = [
  { match: /tout terrain/i, def: A.map(([x, y]) => [x + (10 - x) * 0.12, y - 1.3] as Pt), att: true, fiche: 14 },
  { match: /H\/H/, def: [[2.6, 2.7], [5, 5.6], [8.3, 6.7], [11.7, 6.7], [15, 5.6], [10, 10.3]], mark: [5], att: true },
  { match: /^0-6/, def: [[2.6, 2.7], [4.3, 5.1], [7.7, 6.7], [12.3, 6.7], [15.7, 5.1], [17.4, 2.7]], fiche: 10 },
  { match: /1-5 \(zone\)/, def: [[2.6, 2.7], [4.6, 5.5], [8.2, 6.7], [11.8, 6.7], [15.4, 5.5], [10, 9.6]], fiche: 12 },
  { match: /1-5 mixte/, def: [[2.6, 2.7], [4.6, 5.5], [8.2, 6.7], [11.8, 6.7], [15.4, 5.5], [10, 10.3]], mark: [5], att: true, fiche: 12 },
  { match: /^3-3/, def: [[4, 3.6], [10, 6.5], [16, 3.6], [6, 9.3], [10, 9.8], [14, 9.3]], fiche: 13 },
  { match: /^4-2/, def: [[7.6, 6.7], [12.4, 6.7], [3.4, 7.6], [7.4, 9.7], [12.6, 9.7], [16.6, 7.6]], fiche: 13 },
  { match: /^5-1/, def: [[10, 6.6], [2.6, 6.2], [5.8, 9.2], [10, 10.2], [14.2, 9.2], [17.4, 6.2]] },
  { match: /^3-2-1/, def: [[3, 3.4], [10, 6.5], [17, 3.4], [6.4, 8.4], [13.6, 8.4], [10, 10.8]] },
  { match: /^2-4/, def: [[3.4, 4], [8, 6.6], [12, 6.6], [16.6, 4], [7.4, 9.4], [12.6, 9.4]] },
];

function SystemDiagram({ name }: { name: string }) {
  const uid = useId().replace(/:/g, '');
  const l = LAYOUTS.find((x) => x.match.test(name));
  if (!l) return null;
  return (
    <svg viewBox="-0.6 -1.4 21.2 13.8" className="block w-full rounded-xl">
      <Court uid={uid} />
      {l.att &&
        A.map(([x, y], i) => (
          <circle key={`a${i}`} cx={x} cy={y} r={0.5} fill="#2563eb" stroke="#fff" strokeWidth={0.08} opacity={0.75} />
        ))}
      {l.def.map(([x, y], i) => (
        <g key={i}>
          {l.mark?.includes(i) && <circle cx={x} cy={y} r={0.85} fill="none" stroke="#facc15" strokeWidth={0.14} strokeDasharray="0.25 0.18" />}
          <circle cx={x} cy={y} r={0.55} fill="#6d4aff" stroke="#fff" strokeWidth={0.1} />
        </g>
      ))}
      <rect x={8.6} y={0.3} width={2.8} height={0.8} rx={0.15} fill="#16a34a" stroke="#fff" strokeWidth={0.08} />
    </svg>
  );
}

const ATT_FICHE: Record<string, number> = { '0-6': 11, '1-5 (zone)': 12, '1-5 mixte': 12, '3-3': 13, '4-2': 13, 'Homme à homme': 14 };

export function CollectifPage() {
  return (
    <CahierShell active="/cahier/collectif">
      <PartHero kicker="Partie 2" title="Le collectif" color="#6d4aff">
        <Rich text={INTRO_COLLECTIF} />
      </PartHero>

      <SectionTitle n="2.1">Les principes collectifs défensifs</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PRINCIPES_COLLECTIFS.map((p, i) => (
          <div key={p.titre} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-sm font-black text-violet-700">{i + 1}</span>
            <div>
              <h3 className="font-black text-slate-900">{p.titre}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
                <Rich text={p.texte} />
              </p>
            </div>
          </div>
        ))}
      </div>

      <SectionTitle n="2.2" sub="Défenseurs en violet, gardien en vert. Un système n’est jamais une fin : c’est le moyen de faire vivre les intentions.">
        Les systèmes défensifs
      </SectionTitle>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SYSTEMES.map((s) => {
          const l = LAYOUTS.find((x) => x.match.test(s.systeme));
          return (
            <Card key={s.systeme} className="flex flex-col p-0">
              <div className="bg-slate-900 p-2">
                <SystemDiagram name={s.systeme} />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-xl font-black text-slate-900">{s.systeme}</h3>
                <p className="mt-1 text-sm text-slate-700">{s.principe}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-emerald-50 p-2">
                    <dt className="font-black uppercase text-emerald-700">Forces</dt>
                    <dd className="mt-0.5 text-slate-700">{s.forces}</dd>
                  </div>
                  <div className="rounded-lg bg-red-50 p-2">
                    <dt className="font-black uppercase text-red-700">Limites</dt>
                    <dd className="mt-0.5 text-slate-700">{s.limites}</dd>
                  </div>
                  <div className="col-span-2 rounded-lg bg-slate-50 p-2">
                    <dt className="font-black uppercase text-slate-500">Prérequis clés</dt>
                    <dd className="mt-0.5 text-slate-700">{s.prerequis}</dd>
                  </div>
                </dl>
                <p className="mt-3 flex-1 text-sm">
                  <span className="font-bold text-violet-700">Quand l’utiliser : </span>
                  <span className="text-slate-700">{s.quand}</span>
                </p>
                {l?.fiche && (
                  <button className="btn-soft mt-3 w-full text-xs" onClick={() => navigate(`/fiches/${l.fiche}`)}>
                    <Icon name="play" className="h-3.5 w-3.5" /> Voir la fiche animée {l.fiche}
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      <div className="mt-4 flex gap-3 rounded-2xl bg-amber-50 p-5 text-amber-950 ring-1 ring-amber-200">
        <Icon name="help" className="h-6 w-6 shrink-0 text-amber-600" />
        <div>
          <h3 className="font-black">Changer de système en cours de match</h3>
          <p className="mt-1 text-sm leading-relaxed">
            <Rich text={CHANGER_SYSTEME} />
          </p>
        </div>
      </div>

      <SectionTitle n="2.3">Attaquer les dispositifs</SectionTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {PRINCIPES_OFFENSIFS.map((p) => (
          <span key={p} className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-brand-700 ring-1 ring-blue-200">
            {p}
          </span>
        ))}
      </div>
      <div className="space-y-3">
        {ATTAQUER.map((a) => {
          const fiche = ATT_FICHE[a.dispositif];
          return (
            <div key={a.dispositif} className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 md:grid-cols-[140px_1fr_1.4fr_1fr]">
              <div>
                <div className="text-2xl font-black text-slate-900">{a.dispositif}</div>
                {fiche && (
                  <button className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline" onClick={() => navigate(`/fiches/${fiche}`)}>
                    <Icon name="play" className="h-3 w-3" /> Fiche {fiche}
                  </button>
                )}
              </div>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">Lecture</div>
                <p className="text-sm text-slate-700">{a.lecture}</p>
              </div>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-emerald-600">Solutions</div>
                <ul className="mt-1 flex flex-wrap gap-1">
                  {a.solutions.split(/\s*;\s*/).map((s) => (
                    <li key={s} className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-red-600">Pièges</div>
                <p className="text-sm text-slate-700">{a.pieges}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {SUPERIORITE.map((s) => (
          <Card key={s.titre} accent="#2563eb">
            <h3 className="text-lg font-black text-slate-900">{s.titre}</h3>
            <p className="mt-1 text-sm text-slate-700">
              <Rich text={s.texte} />
            </p>
          </Card>
        ))}
      </div>

      <SectionTitle n="2.4">La transition</SectionTitle>
      <div className="grid gap-4 md:grid-cols-3">
        {TRANSITION.map((t, i) => (
          <div key={t.titre} className="rounded-2xl p-5 text-white shadow-sm" style={{ background: ['#0b3fb8', '#C0392B', '#0f172a'][i] }}>
            <h3 className="text-lg font-black">{t.titre}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-white/90">
              <Rich text={t.texte} />
            </p>
            {i === 1 && (
              <button className="btn mt-3 bg-white/15 text-xs text-white hover:bg-white/25" onClick={() => navigate('/fiches/15')}>
                <Icon name="play" className="h-3.5 w-3.5" /> Fiche 15 : les trois rideaux
              </button>
            )}
          </div>
        ))}
      </div>
    </CahierShell>
  );
}
