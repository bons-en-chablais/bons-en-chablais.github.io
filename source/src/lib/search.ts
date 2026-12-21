import { ATTAQUER, CYCLES, GLOSSAIRE, INTENTIONS, SYSTEMES, TESTS } from '../content/cahier';
import { FICHES, SEANCES } from '../content/fiches';

export interface Hit {
  kind: 'Intention' | 'Fiche' | 'Séance' | 'Système' | 'Dispositif' | 'Cycle' | 'Test' | 'Glossaire';
  titre: string;
  extrait: string;
  path: string;
  /** texte normalisé du titre et du corps */
  t: string;
  b: string;
}

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .replace(/\*+/g, '');

const mk = (kind: Hit['kind'], titre: string, corps: string, path: string): Hit => ({ kind, titre, extrait: corps.replace(/\*+/g, '').slice(0, 110), path, t: norm(titre), b: norm(corps) });

let cache: Hit[] | null = null;
export const index = (): Hit[] =>
  (cache ??= [
    ...INTENTIONS.map((i) => mk('Intention', `${i.n}. ${i.nom}`, `${i.definition} ${i.cible} ${i.reperes.join(' ')} ${i.erreurs.join(' ')}`, `/cahier/intention/${i.id}`)),
    ...FICHES.map((f) => mk('Fiche', `Fiche ${f.n} — ${f.titre}`, `${f.objectif} ${f.dispositif} ${f.deroulement} ${f.consignes} ${f.criteres} ${f.erreurs}`, `/fiches/${f.n}`)),
    ...SEANCES.map((s) => mk('Séance', `Séance ${s.n} — ${s.titre}`, `${s.objectifs} ${s.blocs.map((b) => b.texte).join(' ')}`, `/seances/${s.n}`)),
    ...SYSTEMES.map((s) => mk('Système', s.systeme, Object.values(s).join(' '), '/cahier/collectif')),
    ...ATTAQUER.map((a) => mk('Dispositif', `Attaquer la ${a.dispositif}`, Object.values(a).join(' '), '/cahier/collectif')),
    ...CYCLES.map((c) => mk('Cycle', `Cycle ${c.n} — ${c.nom}`, `${c.theme} ${c.intentions} ${c.collectif} ${c.contenus} ${c.texte}`, '/cahier/planning')),
    ...TESTS.map((t) => mk('Test', t.test, Object.values(t).join(' '), '/cahier/planning')),
    ...GLOSSAIRE.map((g) => mk('Glossaire', g.terme, g.definition, '/cahier/glossaire')),
  ]);

/** Tous les mots de la requête doivent apparaître ; le titre compte plus que le corps. */
export function search(q: string, max = 30): Hit[] {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index()
    .map((h) => {
      let score = 0;
      for (const w of words) {
        if (h.t.startsWith(w) || h.t.includes(' ' + w)) score += 12;
        else if (h.t.includes(w)) score += 8;
        else if (h.b.includes(w)) score += 2;
        else return { h, score: -1 };
      }
      return { h, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.h);
}
