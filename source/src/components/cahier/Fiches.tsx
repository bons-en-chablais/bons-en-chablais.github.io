import { useMemo, useState } from 'react';
import { FAMILLES, INTENTIONS } from '../../content/cahier';
import { FICHES, MODE_EMPLOI_FICHES, SEANCES } from '../../content/fiches';
import { fichePlay } from '../../content/fichePlays';
import type { Famille, Fiche } from '../../content/types';
import { FAMILY_COLORS, INTENT_META } from '../../lib/intentions';
import { usePlaybook } from '../../store';
import { uid } from '../../lib/templates';
import { navigate } from '../../App';
import { Icon } from '../Icon';
import type { Play } from '../../types';
import { recordVideo } from '../../lib/video';
import { downloadBlob, slug } from '../../lib/share';
import { useTokenDisplay } from '../../lib/useDisplay';
import { toast } from '../Toast';
import { Bullets, CahierShell, Card, FamilyBadge, IntentChip, MiniPlayer, PartHero, Rich, Thumb, splitList } from './ui';

const ficheColor = (f: Fiche) => (f.intention ? FAMILY_COLORS[INTENT_META[f.intention].famille] : '#6d4aff');
const ficheTag = (f: Fiche) => (f.intention ? INTENT_META[f.intention].court : f.theme ?? 'Collectif');

/* ---------- Page d'une intention ---------- */

export function IntentionPage({ id }: { id: string }) {
  const idx = INTENTIONS.findIndex((i) => i.id === id);
  const it = INTENTIONS[idx];
  if (!it)
    return (
      <CahierShell active="/cahier/joueur">
        <p>Intention introuvable.</p>
      </CahierShell>
    );
  const color = FAMILY_COLORS[it.famille];
  const prev = INTENTIONS[idx - 1];
  const next = INTENTIONS[idx + 1];
  return (
    <CahierShell active="/cahier/joueur">
      <button className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900" onClick={() => navigate('/cahier/joueur')}>
        <Icon name="back" className="h-4 w-4" /> Le joueur
      </button>
      <section className="relative mb-6 overflow-hidden rounded-3xl px-6 py-8 text-white shadow-xl sm:px-10" style={{ background: `linear-gradient(135deg, ${color}, #0f172a)` }}>
        <div className="absolute -right-6 -top-10 text-[200px] font-black leading-none text-white/10">{it.n}</div>
        <div className="relative">
          <FamilyBadge f={it.famille} className="bg-white/20!" />
          <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">{it.nom}</h1>
          <p className="mt-2 max-w-2xl text-lg text-white/90">{it.definition}</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold">
            <Icon name="target" className="h-4 w-4" /> Je réponds à : {it.repondA}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Card accent="#16a34a">
            <h2 className="mb-3 text-sm font-black uppercase tracking-widest text-emerald-700">Repères de réussite</h2>
            <Bullets items={it.reperes} color="#16a34a" icon="check" />
          </Card>
          <Card accent={color}>
            <h2 className="mb-3 text-sm font-black uppercase tracking-widest" style={{ color }}>
              Prérequis
            </h2>
            <div className="flex flex-wrap gap-2">
              {it.prerequis.map((p) => (
                <span key={p} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">
                  {p}
                </span>
              ))}
            </div>
          </Card>
          <Card accent="#dc2626">
            <h2 className="mb-3 text-sm font-black uppercase tracking-widest text-red-700">Erreurs fréquentes</h2>
            <Bullets items={it.erreurs} color="#dc2626" icon="cross" />
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">
              <b>Erreur n°1 à corriger :</b> {it.erreurN1}
            </p>
          </Card>
        </div>
        <div className="space-y-3">
          {it.fiches.map((n) => {
            const play = fichePlay(n);
            const f = FICHES.find((x) => x.n === n)!;
            return (
              <div key={n}>
                {play && <MiniPlayer play={play} />}
                <button onClick={() => navigate(`/fiches/${n}`)} className="mt-2 flex w-full items-center gap-3 rounded-xl bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-black text-white">{n}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Fiche pratique</span>
                    <span className="block truncate font-bold text-slate-900">{f.titre}</span>
                  </span>
                  <Icon name="chevron" className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <nav className="mt-10 flex justify-between gap-3">
        {prev ? (
          <button className="btn-soft" onClick={() => navigate(`/cahier/intention/${prev.id}`)}>
            <Icon name="back" className="h-4 w-4" /> {prev.n}. {prev.nom}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button className="btn-soft" onClick={() => navigate(`/cahier/intention/${next.id}`)}>
            {next.n}. {next.nom} <Icon name="chevron" className="h-4 w-4" />
          </button>
        )}
      </nav>
    </CahierShell>
  );
}

/* ---------- Liste des fiches ---------- */

type FicheFilter = 'tout' | Famille | 'collectif';

export function FichesPage() {
  const [filter, setFilter] = useState<FicheFilter>('tout');
  const list = useMemo(
    () => FICHES.filter((f) => filter === 'tout' || (filter === 'collectif' ? !f.intention : f.intention && INTENT_META[f.intention].famille === filter)),
    [filter],
  );
  return (
    <CahierShell active="/fiches">
      <PartHero kicker="Partie 4" title="Les fiches pratiques" color="#C0392B">
        <Rich text={MODE_EMPLOI_FICHES} />
      </PartHero>
      <div className="mb-5 flex flex-wrap gap-2">
        {(
          [
            ['tout', 'Toutes', '#0f172a'],
            ...FAMILLES.map((f) => [f.id, f.nom, FAMILY_COLORS[f.id]]),
            ['collectif', 'Collectif', '#6d4aff'],
          ] as [FicheFilter, string, string][]
        ).map(([v, l, c]) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className="chip"
            style={filter === v ? { background: c, color: '#fff' } : { background: '#fff', color: '#334155', boxShadow: 'inset 0 0 0 1px #e2e8f0' }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((f) => {
          const play = fichePlay(f.n);
          const color = ficheColor(f);
          return (
            <button key={f.n} onClick={() => navigate(`/fiches/${f.n}`)} className="group overflow-hidden rounded-2xl bg-white text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="relative aspect-square overflow-hidden bg-slate-900">
                {play && (
                  <div className="absolute inset-0">
                    <Thumb play={play} />
                  </div>
                )}
                <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base font-black text-slate-900 shadow">{f.n}</span>
                <span className="absolute bottom-3 left-3 rounded-full px-2.5 py-0.5 text-xs font-black text-white shadow" style={{ background: color }}>
                  {ficheTag(f)}
                </span>
                <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 opacity-0 shadow transition group-hover:opacity-100">
                  <Icon name="play" className="h-4 w-4" />
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-black leading-snug text-slate-900">{f.titre}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{f.objectif}</p>
              </div>
            </button>
          );
        })}
      </div>
    </CahierShell>
  );
}

/* ---------- Une fiche ---------- */

export function FichePage({ n }: { n: number }) {
  const f = FICHES.find((x) => x.n === n);
  const addPlay = usePlaybook((s) => s.addPlay);
  if (!f)
    return (
      <CahierShell active="/fiches">
        <p>Fiche introuvable.</p>
      </CahierShell>
    );
  const play = fichePlay(n);
  const color = ficheColor(f);
  const seances = SEANCES.filter((s) => s.blocs.some((b) => b.fiche === n));
  const prev = FICHES.find((x) => x.n === n - 1);
  const next = FICHES.find((x) => x.n === n + 1);

  const copy = () => {
    if (!play) return;
    const now = Date.now();
    const id = uid();
    addPlay({ ...structuredClone(play), id, title: `Fiche ${n} — ${f.titre}`, createdAt: now, updatedAt: now });
    toast('Copiée dans votre playbook : vous pouvez la modifier');
    navigate(`/editer/${id}`);
  };

  return (
    <CahierShell active="/fiches">
      <button className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900" onClick={() => navigate('/fiches')}>
        <Icon name="back" className="h-4 w-4" /> Toutes les fiches
      </button>
      <header className="mb-6 flex flex-wrap items-start gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl font-black text-white shadow-lg" style={{ background: color }}>
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {f.intention ? <IntentChip id={f.intention} /> : <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-black text-violet-700">{f.theme}</span>}
            {play?.force && <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">{play.force.replace('c', ' c ')}</span>}
          </div>
          <h1 className="mt-1.5 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{f.titre}</h1>
        </div>
        <div className="flex gap-2 print:hidden">
          <button className="btn-soft" onClick={() => window.print()} title="Imprimer la fiche">
            <Icon name="print" className="h-4 w-4" />
          </button>
          {play && <VideoButton play={play} name={`fiche-${n}-${f.titre}`} />}
          {play && (
            <button className="btn-soft" onClick={copy}>
              <Icon name="copy" className="h-4 w-4" /> <span className="hidden sm:inline">Copier dans mon playbook</span>
            </button>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start print:hidden">{play && <MiniPlayer play={play} />}</div>
        {play && (
          <div className="hidden break-inside-avoid grid-cols-3 gap-2 print:grid">
            {play.steps.slice(1).map((s, i) => (
              <figure key={s.id}>
                <div className="aspect-square overflow-hidden rounded-lg bg-slate-900">
                  <Thumb play={play} step={i + 1} />
                </div>
                <figcaption className="mt-1 text-[10px] leading-tight text-slate-600">
                  <b>{i + 1}.</b> {s.note}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        <div className="space-y-4">
          <div className="rounded-2xl p-5 text-white shadow-sm" style={{ background: color }}>
            <div className="text-xs font-black uppercase tracking-widest text-white/75">Objectif</div>
            <p className="mt-1 text-lg font-bold leading-snug">
              <Rich text={f.objectif} />
            </p>
          </div>
          <Block title="Dispositif" icon="users" text={f.dispositif} />
          <Block title="Déroulement" icon="play" text={f.deroulement} />
          <Card>
            <h2 className="mb-2.5 flex items-center gap-2 text-sm font-black uppercase tracking-widest text-slate-500">
              <Icon name="target" className="h-4 w-4" /> Consignes
            </h2>
            <Bullets items={splitList(f.consignes)} color={color} />
          </Card>
          {f.variables && (
            <Card>
              <h2 className="mb-2.5 text-sm font-black uppercase tracking-widest text-slate-500">Variables</h2>
              <Variables text={f.variables} />
            </Card>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
              <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-emerald-700">Critères de réussite</h2>
              <p className="text-[15px] font-semibold text-emerald-950">
                <Rich text={f.criteres} />
              </p>
            </div>
            <div className="rounded-2xl bg-red-50 p-5 ring-1 ring-red-200">
              <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-red-700">Erreurs</h2>
              <Bullets items={splitList(f.erreurs.replace(/, /g, ' ; '))} color="#dc2626" icon="cross" />
            </div>
          </div>
          {seances.length > 0 && (
            <Card>
              <h2 className="mb-2.5 text-sm font-black uppercase tracking-widest text-slate-500">Utilisée dans les séances</h2>
              <div className="flex flex-wrap gap-2">
                {seances.map((s) => (
                  <button key={s.n} onClick={() => navigate(`/seances/${s.n}`)} className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-xs font-black text-white">{s.n}</span>
                    {s.titre}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      <nav className="mt-10 flex justify-between gap-3 print:hidden">
        {prev ? (
          <button className="btn-soft" onClick={() => navigate(`/fiches/${prev.n}`)}>
            <Icon name="back" className="h-4 w-4" /> Fiche {prev.n}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button className="btn-soft" onClick={() => navigate(`/fiches/${next.n}`)}>
            Fiche {next.n} <Icon name="chevron" className="h-4 w-4" />
          </button>
        )}
      </nav>
    </CahierShell>
  );
}

/** Enregistre l'animation en vidéo (MP4/WebM) pour l'envoyer à l'équipe. */
function VideoButton({ play, name }: { play: Play; name: string }) {
  const [pct, setPct] = useState<number | null>(null);
  const display = useTokenDisplay(play);
  const go = async () => {
    setPct(0);
    try {
      const { blob, ext } = await recordVideo(play, setPct, 1080, display, true);
      downloadBlob(blob, `${slug(name)}.${ext}`);
      toast(`Vidéo ${ext.toUpperCase()} téléchargée`);
    } catch {
      toast("L'export vidéo n'est pas supporté par ce navigateur");
    }
    setPct(null);
  };
  return (
    <button className="btn-soft" onClick={go} disabled={pct !== null} title="Télécharger l'animation en vidéo">
      <Icon name="video" className="h-4 w-4" />
      <span className="hidden sm:inline">{pct === null ? 'Vidéo' : `${Math.round(pct * 100)} %`}</span>
    </button>
  );
}

function Block({ title, icon, text }: { title: string; icon: string; text: string }) {
  return (
    <Card>
      <h2 className="mb-2 flex items-center gap-2 text-sm font-black uppercase tracking-widest text-slate-500">
        <Icon name={icon} className="h-4 w-4" /> {title}
      </h2>
      <p className="text-[15px] leading-relaxed text-slate-700">
        <Rich text={text} />
      </p>
    </Card>
  );
}

/** « Plus facile, … ; plus difficile, … » → deux colonnes */
function Variables({ text }: { text: string }) {
  const easy = /plus facile,?\s*([^;]+)/i.exec(text)?.[1];
  const hard = /plus difficile,?\s*([^;]+(?:;[^;]+)*)/i.exec(text)?.[1];
  if (!easy && !hard) return <p className="text-[15px] text-slate-700">{text}</p>;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {easy && (
        <div className="rounded-xl bg-sky-50 p-3">
          <div className="text-xs font-black uppercase text-sky-700">▼ Plus facile</div>
          <p className="mt-1 text-sm text-slate-700">{easy.trim().replace(/\.$/, '')}</p>
        </div>
      )}
      {hard && (
        <div className="rounded-xl bg-orange-50 p-3">
          <div className="text-xs font-black uppercase text-orange-700">▲ Plus difficile</div>
          <p className="mt-1 text-sm text-slate-700">{hard.trim().replace(/\.$/, '')}</p>
        </div>
      )}
    </div>
  );
}
