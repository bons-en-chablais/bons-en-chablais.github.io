import { useState } from 'react';
import {
  ACTIONS_FAMILLE,
  ARBRE,
  CHAINE_DEFENSIVE,
  DUEL_GARDIEN,
  DUELS,
  FAMILLES,
  INTENTIONS,
  INTRO_JOUEUR,
  ISSUES_DUEL,
  ORGA_INDIVIDUELLE,
  PREREQUIS_TRANSVERSAUX,
  PRINCIPES_FAMILLE,
  PROFIL_PREREQUIS,
  PROGRESSION_PEDAGOGIQUE,
  UN_C_UN_OFFENSIF,
} from '../../content/cahier';
import type { ArbreNoeud } from '../../content/types';
import { fichePlay } from '../../content/fichePlays';
import { FAMILY_COLORS, INTENT_META } from '../../lib/intentions';
import { navigate } from '../../App';
import { Icon } from '../Icon';
import { Bullets, CahierShell, Card, FamilyBadge, MiniPlayer, PartHero, Rich, SectionTitle } from './ui';

export function JoueurPage() {
  return (
    <CahierShell active="/cahier/joueur">
      <PartHero kicker="Partie 1" title="Le joueur" color="#1F6FB2">
        <Rich text={INTRO_JOUEUR} />
      </PartHero>

      <SectionTitle n="1.1" sub={<Rich text={PROGRESSION_PEDAGOGIQUE} />}>
        Trois familles, neuf intentions
      </SectionTitle>
      <div className="grid gap-5 lg:grid-cols-3">
        {FAMILLES.map((f) => (
          <div key={f.id} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="relative px-5 pb-4 pt-5 text-white" style={{ background: FAMILY_COLORS[f.id] }}>
              <div className="text-2xl font-black uppercase tracking-wide">{f.nom}</div>
              <div className="mt-0.5 text-sm font-semibold text-white/90">{f.resume}</div>
              <div className="mt-2 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">{ACTIONS_FAMILLE[f.id]}</div>
            </div>
            <p className="border-b border-slate-100 px-5 py-3 text-sm leading-relaxed text-slate-600">
              <Rich text={PRINCIPES_FAMILLE[f.id]} />
            </p>
            <div className="flex-1 space-y-2 p-3">
              {INTENTIONS.filter((i) => i.famille === f.id).map((i) => (
                <button key={i.id} onClick={() => navigate(`/cahier/intention/${i.id}`)} className="group flex w-full gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-black text-white" style={{ background: FAMILY_COLORS[f.id] }}>
                    {i.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-black text-slate-900">
                      {i.nom}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500">{i.cible}</span>
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-slate-600">{i.definition}</span>
                  </span>
                  <Icon name="chevron" className="mt-2 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-slate-600" />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <SectionTitle n="1.2" sub="Cliquez sur la situation que vous vivez : l’arbre vous donne l’intention à choisir, et l’animation qui va avec.">
        L’arbre de décision
      </SectionTitle>
      <DecisionTree />

      <SectionTitle n="1.3" sub="Les neuf intentions côte à côte : ce qu’il faut avoir avant, et l’erreur à corriger en premier.">
        Tableau de synthèse
      </SectionTitle>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-900 text-xs uppercase tracking-wider text-white">
            <tr>
              <th className="px-4 py-3">N°</th>
              <th className="px-4 py-3">Intention</th>
              <th className="px-4 py-3">Cible</th>
              <th className="px-4 py-3">Prérequis clé</th>
              <th className="px-4 py-3">Erreur n°1</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {INTENTIONS.map((i) => (
              <tr key={i.id} className="cursor-pointer hover:bg-slate-50" onClick={() => navigate(`/cahier/intention/${i.id}`)}>
                <td className="px-4 py-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black text-white" style={{ background: FAMILY_COLORS[i.famille] }}>
                    {i.n}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-bold text-slate-900">{i.nom}</td>
                <td className="px-4 py-2.5 text-slate-600">{i.cible}</td>
                <td className="px-4 py-2.5 text-slate-600">{i.prerequisCle}</td>
                <td className="px-4 py-2.5 font-medium text-red-700">{i.erreurN1}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SectionTitle n="1.4" sub={<Rich text={CHAINE_DEFENSIVE} />}>
        L’organisation individuelle
      </SectionTitle>
      <ol className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ORGA_INDIVIDUELLE.map((p, i) => (
          <li key={p.titre} className="relative rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <span className="absolute right-4 top-3 text-4xl font-black text-slate-100">{i + 1}</span>
            <h3 className="relative text-lg font-black text-brand-600">{p.titre}</h3>
            <p className="relative mt-1.5 text-sm leading-relaxed text-slate-600">
              <Rich text={p.texte} />
            </p>
          </li>
        ))}
      </ol>

      <SectionTitle n="1.5">Prérequis transversaux du défenseur</SectionTitle>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {PREREQUIS_TRANSVERSAUX.map((l) => (
          <Card key={l.domaine}>
            <div className="text-xs font-black uppercase tracking-widest text-brand-600">{l.domaine}</div>
            <p className="mt-1.5 text-sm font-semibold text-slate-800">{l.prerequis}</p>
            <p className="mt-2 flex gap-1.5 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
              <Icon name="eye" className="h-4 w-4 shrink-0 text-slate-400" /> {l.observe}
            </p>
          </Card>
        ))}
      </div>

      <SectionTitle n="1.6" sub="Le duel est l’unité de base : chaque intention s’y exerce.">
        Le un contre un
      </SectionTitle>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">Situation</th>
              <th className="px-4 py-3">Ce que cherche l’attaquant</th>
              <th className="px-4 py-3">Réponse défensive</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {DUELS.map((d) => (
              <tr key={d.situation}>
                <td className="px-4 py-3 font-bold text-slate-900">{d.situation}</td>
                <td className="px-4 py-3 text-slate-600">{d.cherche}</td>
                <td className="px-4 py-3 text-slate-800">{d.reponse}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mb-3 mt-8 text-lg font-black text-slate-900">Les trois issues du duel</h3>
      <div className="grid gap-3 md:grid-cols-3">
        {ISSUES_DUEL.map((p, i) => (
          <div key={p.titre} className="rounded-2xl p-5 text-white shadow-sm" style={{ background: ['#1E8449', '#1F6FB2', '#C0392B'][i] }}>
            <div className="text-xs font-bold uppercase tracking-widest text-white/70">Risque {['maximal', 'moyen', 'dernier recours'][i]}</div>
            <div className="mt-1 text-lg font-black leading-tight">{p.titre}</div>
            <p className="mt-2 text-sm text-white/90">
              <Rich text={p.texte} />
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card accent="#2563eb">
          <h3 className="text-lg font-black text-slate-900">Le 1c1 offensif : les armes du joueur</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            <Rich text={UN_C_UN_OFFENSIF.armes} />
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            <Rich text={UN_C_UN_OFFENSIF.prerequis} />
          </p>
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm leading-relaxed text-red-900">
            <Rich text={UN_C_UN_OFFENSIF.erreurs} />
          </p>
        </Card>
        <Card accent="#16a34a">
          <h3 className="text-lg font-black text-slate-900">Progression</h3>
          <ol className="mt-3 flex flex-wrap items-center gap-2">
            {UN_C_UN_OFFENSIF.progression.map((p, i) => (
              <li key={p} className="flex items-center gap-2">
                <span className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-900 ring-1 ring-emerald-200">
                  <span className="mr-1.5 text-emerald-600">{i + 1}</span>
                  {p}
                </span>
                {i < UN_C_UN_OFFENSIF.progression.length - 1 && <Icon name="chevron" className="h-4 w-4 text-slate-300" />}
              </li>
            ))}
          </ol>
          <h3 className="mt-6 text-lg font-black text-slate-900">Le duel tireur – gardien</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            <Rich text={DUEL_GARDIEN} />
          </p>
        </Card>
      </div>

      <h3 className="mb-3 mt-8 text-lg font-black text-slate-900">Profil de prérequis minimal (seniors, département)</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PROFIL_PREREQUIS.map((p) => (
          <Card key={p.titre} className="p-4">
            <div className="text-sm font-black text-slate-900">{p.titre}</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              <Rich text={p.texte} />
            </p>
          </Card>
        ))}
      </div>
    </CahierShell>
  );
}

function DecisionTree() {
  const [path, setPath] = useState<number[]>([]);
  const nodes: ArbreNoeud[] = [ARBRE];
  for (const i of path) nodes.push(nodes[nodes.length - 1].choix![i].suite);
  const leaf = nodes[nodes.length - 1];
  const intent = leaf.intention ? INTENTIONS.find((x) => x.id === leaf.intention) : null;
  const play = intent ? fichePlay(intent.fiches[0]) : undefined;

  return (
    <div className="grid gap-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-5 text-white shadow-xl sm:p-7 lg:grid-cols-[1fr_340px]">
      <div>
        {nodes.map((n, depth) =>
          n.question ? (
            <div key={depth} className={depth < nodes.length - 1 ? 'mb-4 opacity-60' : 'mb-2'}>
              <div className="mb-2 text-sm font-bold uppercase tracking-wider text-sky-300">
                {depth + 1}. {n.question}
              </div>
              <div className="flex flex-wrap gap-2">
                {n.choix!.map((c, i) => {
                  const chosen = path[depth] === i;
                  const it = c.suite.intention ? INTENT_META[c.suite.intention] : null;
                  return (
                    <button
                      key={c.reponse}
                      onClick={() => setPath([...path.slice(0, depth), i])}
                      className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${chosen ? 'bg-white text-slate-900 shadow-lg' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                      {c.reponse}
                      {chosen && it && <span className="ml-2 text-xs font-black" style={{ color: FAMILY_COLORS[it.famille] }}>→ {it.court}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null,
        )}
        {intent && (
          <div className="mt-5 rounded-2xl bg-white p-5 text-slate-900">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full text-xl font-black text-white" style={{ background: FAMILY_COLORS[intent.famille] }}>
                {intent.n}
              </span>
              <div>
                <FamilyBadge f={intent.famille} />
                <div className="text-2xl font-black">{leaf.note ?? intent.nom}</div>
              </div>
            </div>
            <p className="mt-3 text-slate-700">{intent.definition}</p>
            <div className="mt-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Repères de réussite</div>
              <Bullets items={intent.reperes} color={FAMILY_COLORS[intent.famille]} icon="check" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={() => navigate(`/cahier/intention/${intent.id}`)}>
                Toute l’intention <Icon name="chevron" className="h-4 w-4" />
              </button>
              <button className="btn-soft" onClick={() => setPath([])}>
                Recommencer
              </button>
            </div>
          </div>
        )}
        {!intent && path.length === 0 && <p className="mt-4 text-sm text-slate-400">Le défenseur se pose toujours la même première question.</p>}
      </div>
      <div className="flex items-center justify-center">
        {play ? (
          <MiniPlayer play={play} className="w-full" />
        ) : (
          <div className="flex aspect-square w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/15 p-6 text-center text-sm text-slate-400">
            <Icon name="play" className="mb-2 h-8 w-8 opacity-40" />
            L’animation de l’intention choisie s’affichera ici.
          </div>
        )}
      </div>
    </div>
  );
}
