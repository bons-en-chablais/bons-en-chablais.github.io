import { useEffect, useState } from 'react';
import { Gallery } from './components/Gallery';
import { Editor } from './components/Editor';
import { Viewer } from './components/Viewer';
import { SharedView } from './components/SharedView';
import { Toaster } from './components/Toast';
import { Roster } from './components/Roster';
import { MatchMode } from './components/MatchMode';
import { PrintSheet } from './components/PrintSheet';
import { loadClubPlaybook } from './lib/club';
import { CahierHub } from './components/cahier/Hub';
import { JoueurPage } from './components/cahier/Joueur';
import { CollectifPage } from './components/cahier/Collectif';
import { GlossairePage, PlanningPage } from './components/cahier/Planning';
import { FichePage, FichesPage, IntentionPage } from './components/cahier/Fiches';
import { SuiviPage } from './components/cahier/Suivi';
import { SeancePage, SeanceRunner, SeancesPage } from './components/cahier/Seances';

type Route =
  | { name: 'cahier'; part: string }
  | { name: 'intention'; id: string }
  | { name: 'fiches' }
  | { name: 'fiche-pratique'; n: number }
  | { name: 'seances' }
  | { name: 'suivi'; tab: string; arg?: string }
  | { name: 'seance'; n: number; direct: boolean }
  | { name: 'gallery' } | { name: 'roster' } | { name: 'match' } | { name: 'print'; id: string } | { name: 'view'; id: string; d3?: boolean } | { name: 'edit'; id: string } | { name: 'shared'; data: string };

const parse = (): Route => {
  const [, a, b, c] = location.hash.replace(/^#/, '').split('/');
  if (a === 'cahier' && b === 'intention' && c) return { name: 'intention', id: c };
  if (a === 'cahier') return { name: 'cahier', part: b ?? '' };
  if (a === 'fiches') return b ? { name: 'fiche-pratique', n: +b } : { name: 'fiches' };
  if (a === 'seances') return b ? { name: 'seance', n: +b, direct: c === 'direct' } : { name: 'seances' };
  if (a === 'suivi') return { name: 'suivi', tab: b ?? '', arg: c };
  if (a === 'voir' && b) return { name: 'view', id: b, d3: c === '3d' };
  if (a === 'editer' && b) return { name: 'edit', id: b };
  if (a === 'partage' && b) return { name: 'shared', data: b };
  if (a === 'equipe') return { name: 'roster' };
  if (a === 'match') return { name: 'match' };
  if (a === 'fiche' && b) return { name: 'print', id: b };
  return { name: 'gallery' };
};

export const navigate = (path: string) => {
  location.hash = path;
};

export function App() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    loadClubPlaybook();
    const onVisible = () => document.visibilityState === 'visible' && loadClubPlaybook();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  return (
    <>
      {route.name === 'gallery' && <Gallery />}
      {route.name === 'cahier' &&
        (route.part === 'joueur' ? <JoueurPage /> : route.part === 'collectif' ? <CollectifPage /> : route.part === 'planning' ? <PlanningPage /> : route.part === 'glossaire' ? <GlossairePage /> : <CahierHub />)}
      {route.name === 'intention' && <IntentionPage id={route.id} />}
      {route.name === 'fiches' && <FichesPage />}
      {route.name === 'fiche-pratique' && <FichePage key={route.n} n={route.n} />}
      {route.name === 'seances' && <SeancesPage />}
      {route.name === 'suivi' && <SuiviPage tab={route.tab} arg={route.arg} />}
      {route.name === 'seance' && (route.direct ? <SeanceRunner key={route.n} n={route.n} /> : <SeancePage n={route.n} />)}
      {route.name === 'view' && <Viewer id={route.id} start3d={route.d3} />}
      {route.name === 'edit' && <Editor key={route.id} id={route.id} />}
      {route.name === 'shared' && <SharedView data={route.data} />}
      {route.name === 'roster' && <Roster />}
      {route.name === 'match' && <MatchMode />}
      {route.name === 'print' && <PrintSheet id={route.id} />}
      <Toaster />
    </>
  );
}
