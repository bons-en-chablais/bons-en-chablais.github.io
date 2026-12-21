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

type Route = { name: 'gallery' } | { name: 'roster' } | { name: 'match' } | { name: 'print'; id: string } | { name: 'view'; id: string } | { name: 'edit'; id: string } | { name: 'shared'; data: string };

const parse = (): Route => {
  const [, a, b] = location.hash.replace(/^#/, '').split('/');
  if (a === 'voir' && b) return { name: 'view', id: b };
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
      {route.name === 'view' && <Viewer id={route.id} />}
      {route.name === 'edit' && <Editor key={route.id} id={route.id} />}
      {route.name === 'shared' && <SharedView data={route.data} />}
      {route.name === 'roster' && <Roster />}
      {route.name === 'match' && <MatchMode />}
      {route.name === 'print' && <PrintSheet id={route.id} />}
      <Toaster />
    </>
  );
}
