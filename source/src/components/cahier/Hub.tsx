import { CYCLES, FAMILLES, INTENTIONS, INTRO_JOUEUR } from '../../content/cahier';
import { FICHES, SEANCES } from '../../content/fiches';
import { FAMILY_COLORS } from '../../lib/intentions';
import { navigate } from '../../App';
import { Icon } from '../Icon';
import { CahierShell, CourtLines, Rich } from './ui';

/** Cycle de la saison en cours selon la date (null pendant l'intersaison). */
export function currentCycle(d = new Date()) {
  const m = d.getMonth() + 1;
  const n = m === 8 ? (d.getDate() >= 15 ? 0 : null) : m === 9 || m === 10 ? 1 : m === 11 || m === 12 ? 2 : m === 1 ? 3 : m === 2 || m === 3 ? 4 : m === 4 ? 5 : m === 5 || m === 6 ? 6 : null;
  return n === null ? null : CYCLES.find((c) => c.n === n) ?? null;
}

const PARTS = [
  { n: 1, path: '/cahier/joueur', title: 'Le joueur', icon: 'user', text: 'Les 9 intentions défensives, l’arbre de décision, l’organisation individuelle et le un contre un.', color: '#1F6FB2' },
  { n: 2, path: '/cahier/collectif', title: 'Le collectif', icon: 'users', text: 'Principes défensifs, systèmes (0-6, 1-5, 3-3…), comment attaquer chaque dispositif, la transition.', color: '#6d4aff' },
  { n: 3, path: '/cahier/planning', title: 'Le planning', icon: 'calendar', text: 'La saison en 7 cycles, un cycle détaillé, la batterie de tests et la grille d’observation.', color: '#0f766e' },
  { n: 4, path: '/fiches', title: 'Les fiches pratiques', icon: 'layers', text: `${FICHES.length} exercices animés : dispositif, consignes, variables, critères de réussite.`, color: '#C0392B' },
  { n: 5, path: '/seances', title: 'Les séances', icon: 'clock', text: `${SEANCES.length} séances de 90 minutes prêtes à l’emploi, avec un mode « terrain » chronométré.`, color: '#ca8a04' },
  { n: 6, path: '/suivi', title: 'Le suivi', icon: 'target', text: 'Appel à chaque séance, grille d’observation et tests, joueur par joueur. Reste sur votre appareil.', color: '#0f766e' },
];

export function CahierHub() {
  const cycle = currentCycle();
  return (
    <CahierShell active="/cahier">
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b3fb8] via-[#1e1b4b] to-slate-950 px-6 py-10 text-white shadow-xl sm:px-12 sm:py-14">
        <CourtLines />
        <div className="relative max-w-3xl">
          <div className="text-xs font-bold uppercase tracking-[0.25em] text-white/70">Handball seniors · niveau départemental · saison 2026-2027</div>
          <h1 className="mt-2 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
            Cahier des
            <br />
            fondamentaux
          </h1>
          <p className="mt-4 text-lg text-white/85">
            <Rich text={INTRO_JOUEUR.replace(/\*\*/g, '')} />
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button className="btn bg-white text-slate-900 hover:bg-slate-100" onClick={() => navigate('/cahier/joueur')}>
              Commencer par le joueur <Icon name="chevron" className="h-4 w-4" />
            </button>
            <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => navigate('/fiches')}>
              <Icon name="play" className="h-4 w-4" /> Voir les fiches animées
            </button>
          </div>
        </div>
      </section>

      {cycle && (
        <button onClick={() => navigate('/cahier/planning')} className="mb-8 flex w-full items-center gap-4 rounded-2xl bg-amber-50 p-4 text-left ring-1 ring-amber-200 transition hover:bg-amber-100">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-xl font-black text-amber-950">{cycle.n}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold uppercase tracking-wider text-amber-700">En ce moment · {cycle.periode}</span>
            <span className="block text-lg font-black text-slate-900">
              Cycle {cycle.n} — {cycle.nom}
            </span>
            <span className="block text-sm text-slate-600">
              Intentions prioritaires : {cycle.intentions} · Collectif : {cycle.collectif}
            </span>
          </span>
          <Icon name="chevron" className="h-5 w-5 text-amber-700" />
        </button>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PARTS.map((p) => (
          <button key={p.n} onClick={() => navigate(p.path)} className="group relative overflow-hidden rounded-2xl bg-white p-6 text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="absolute -right-4 -top-6 text-[110px] font-black leading-none opacity-[0.06]" style={{ color: p.color }}>
              {p.n}
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: p.color }}>
              <Icon name={p.icon} className="h-5 w-5" />
            </span>
            <div className="mt-4 text-xs font-bold uppercase tracking-widest text-slate-400">Partie {p.n}</div>
            <h2 className="text-xl font-black text-slate-900">{p.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p.text}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold" style={{ color: p.color }}>
              Ouvrir <Icon name="chevron" className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}
        <button onClick={() => navigate('/cahier/glossaire')} className="group flex flex-col justify-center rounded-2xl border-2 border-dashed border-slate-300 p-6 text-left transition hover:border-slate-400 hover:bg-white">
          <Icon name="list" className="h-6 w-6 text-slate-400" />
          <h2 className="mt-2 text-lg font-black text-slate-900">Glossaire et sources</h2>
          <p className="text-sm text-slate-600">Le vocabulaire commun du club : aide, couverture, distance de combat, PIDA…</p>
        </button>
      </div>

      <h2 className="mb-4 mt-12 text-2xl font-black tracking-tight text-slate-900">Les 9 intentions en un coup d’œil</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {FAMILLES.map((f) => (
          <div key={f.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="px-5 py-4 text-white" style={{ background: FAMILY_COLORS[f.id] }}>
              <div className="text-lg font-black uppercase tracking-wide">{f.nom}</div>
              <div className="text-sm text-white/85">{f.resume}</div>
            </div>
            <div className="divide-y divide-slate-100">
              {INTENTIONS.filter((i) => i.famille === f.id).map((i) => (
                <button key={i.id} onClick={() => navigate(`/cahier/intention/${i.id}`)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black text-white" style={{ background: FAMILY_COLORS[f.id] }}>
                    {i.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-slate-900">{i.nom}</span>
                    <span className="block truncate text-xs text-slate-500">{i.cible}</span>
                  </span>
                  <Icon name="chevron" className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </CahierShell>
  );
}
