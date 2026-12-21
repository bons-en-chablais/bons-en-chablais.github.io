import { useMemo } from 'react';
import type { Play, RosterPlayer } from '../types';
import { usePlaybook, type ClubData } from '../store';

/** Dépôt GitHub du site : le playbook du club y est déposé dans club/playbook.json. */
export const CLUB_REPO = 'bons-en-chablais/bons-en-chablais.github.io';
export const CLUB_FILE = 'club/playbook.json';
export const CLUB_UPLOAD_URL = `https://github.com/${CLUB_REPO}/upload/main/club`;

/** Récupère le playbook officiel publié avec le site. */
const TOKEN_KEY = 'playbook-gh-token';
/** La clé GitHub reste dans ce navigateur uniquement (jamais dans les sauvegardes ni les exports). */
export const getToken = () => localStorage.getItem(TOKEN_KEY) ?? '';
export const setToken = (t: string) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));
export const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';

const toBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

/** Envoie club/playbook.json directement dans le dépôt GitHub (API « contents »). */
export async function publishToGitHub(token: string, json: string): Promise<void> {
  const url = `https://api.github.com/repos/${CLUB_REPO}/contents/${CLUB_FILE}`;
  const headers = { Authorization: `Bearer ${token.trim()}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  let sha: string | undefined;
  const cur = await fetch(`${url}?ref=main`, { headers, cache: 'no-store' });
  if (cur.ok) sha = (await cur.json()).sha;
  else if (cur.status !== 404) throw new Error(explain(cur.status));
  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Playbook du club : mise à jour depuis l’application', content: toBase64(json), branch: 'main', ...(sha ? { sha } : {}) }),
  });
  if (!res.ok) throw new Error(explain(res.status));
}

function explain(status: number) {
  if (status === 401) return 'Clé refusée : elle est invalide ou a expiré.';
  if (status === 403) return 'Clé sans droit d’écriture : cochez « Contents : Read and write » pour ce dépôt.';
  if (status === 404) return 'Dépôt introuvable avec cette clé : choisissez bien le dépôt du club lors de la création.';
  if (status === 409 || status === 422) return 'Conflit avec une autre publication : réessayez dans un instant.';
  return `Erreur GitHub (${status}). Vérifiez votre connexion.`;
}

export async function loadClubPlaybook() {
  try {
    const res = await fetch(`./${CLUB_FILE}`, { cache: 'no-cache' });
    // 404, ou page HTML renvoyée à la place (serveurs qui redirigent tout vers index.html) : pas de playbook club
    if (res.status === 404 || (res.ok && res.headers.get('content-type')?.includes('html'))) {
      usePlaybook.getState().setClub({ plays: [], roster: [] });
      return;
    }
    if (!res.ok) return; // hors ligne ou erreur : on garde la dernière version connue
    const data = await res.json();
    const plays: Play[] = (Array.isArray(data?.plays) ? data.plays : []).filter(
      (p: Play) => p && p.id && Array.isArray(p.tokens) && Array.isArray(p.steps) && p.steps.length > 0,
    );
    const roster: RosterPlayer[] = Array.isArray(data?.roster) ? data.roster : [];
    usePlaybook.getState().setClub({ plays, roster, publishedAt: data?.publishedAt });
  } catch {
    /* hors ligne */
  }
}

export interface Catalog {
  plays: Play[];
  /** combinaisons venant du club (non copiées localement) */
  clubOnly: Set<string>;
  /** identifiants publiés par le club (copie locale ou non) */
  clubIds: Set<string>;
  find: (id: string) => Play | undefined;
}

export function buildCatalog(own: Play[], club: ClubData): Catalog {
  const ownIds = new Set(own.map((p) => p.id));
  const fromClub = club.plays.filter((p) => !ownIds.has(p.id));
  const plays = [...fromClub, ...own];
  const byId = new Map(plays.map((p) => [p.id, p]));
  return { plays, clubOnly: new Set(fromClub.map((p) => p.id)), clubIds: new Set(club.plays.map((p) => p.id)), find: (id) => byId.get(id) };
}

/** Toutes les combinaisons visibles : celles du club puis les miennes (ma copie locale l'emporte). */
export function useCatalog() {
  const own = usePlaybook((s) => s.plays);
  const club = usePlaybook((s) => s.club);
  return useMemo(() => buildCatalog(own, club), [own, club]);
}

/** Effectif affiché : le mien, complété par celui publié par le club. */
export function useRoster() {
  const own = usePlaybook((s) => s.settings.roster);
  const club = usePlaybook((s) => s.club.roster);
  return useMemo(() => {
    const ids = new Set(own.map((r) => r.id));
    return [...own, ...club.filter((r) => !ids.has(r.id))];
  }, [own, club]);
}
