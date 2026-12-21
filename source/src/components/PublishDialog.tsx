import { useState } from 'react';
import { usePlaybook } from '../store';
import { CLUB_FILE, CLUB_UPLOAD_URL, TOKEN_URL, getToken, loadClubPlaybook, publishToGitHub, setToken, useCatalog } from '../lib/club';
import { downloadBlob } from '../lib/share';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { toast } from './Toast';

/**
 * Publication du playbook officiel : on télécharge club/playbook.json,
 * puis on le dépose sur GitHub. Tous les appareils le chargent au démarrage.
 */
export function PublishDialog({ onClose }: { onClose: () => void }) {
  const { plays, clubIds } = useCatalog();
  const roster = usePlaybook((s) => s.settings.roster);
  const clubRoster = usePlaybook((s) => s.club.roster);
  // par défaut : ce qui est déjà publié + mes créations (pas les exemples)
  const [picked, setPicked] = useState(() => new Set(plays.filter((p) => clubIds.has(p.id) || !p.id.startsWith('exemple-')).map((p) => p.id)));
  const [withRoster, setWithRoster] = useState(clubRoster.length > 0);
  const [done, setDone] = useState(false);

  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const [token, setTokenState] = useState(getToken);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const build = () => {
    const list = plays.filter((p) => picked.has(p.id));
    const byId = new Map([...clubRoster, ...roster].map((r) => [r.id, r]));
    const data = { format: 'playbook-handball', version: 1, publishedAt: Date.now(), plays: list, roster: withRoster ? [...byId.values()] : [] };
    return JSON.stringify(data);
  };

  const download = () => {
    downloadBlob(new Blob([build()], { type: 'application/json' }), 'playbook.json');
    setDone(true);
    toast('playbook.json téléchargé');
  };

  const publish = async () => {
    setBusy(true);
    setError('');
    try {
      await publishToGitHub(token, build());
      setToken(remember ? token.trim() : '');
      setSent(true);
      toast('Playbook publié : en ligne pour tout le club dans 1 à 2 minutes');
      setTimeout(loadClubPlaybook, 90_000);
    } catch (e) {
      setError(e instanceof TypeError ? 'Pas de connexion à GitHub.' : (e as Error).message);
    }
    setBusy(false);
  };

  return (
    <Modal title="Publier le playbook du club" onClose={onClose}>
      <p className="text-sm text-slate-600">
        Les combinaisons choisies seront visibles par <b>tous ceux qui ouvrent le site</b>, sur tous les appareils, avec le badge <b className="text-emerald-600">CLUB</b>.
      </p>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="label mb-0">
            1. Combinaisons à publier ({picked.size}/{plays.length})
          </span>
          <button className="text-xs font-semibold text-brand-600 hover:underline" onClick={() => setPicked(picked.size === plays.length ? new Set() : new Set(plays.map((p) => p.id)))}>
            {picked.size === plays.length ? 'Tout décocher' : 'Tout cocher'}
          </button>
        </div>
        <ul className="max-h-56 space-y-1 overflow-auto rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
          {plays.map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white">
                <input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
                <span className="flex-1 truncate font-medium">{p.title}</span>
                {p.code && <span className="text-[11px] font-black text-amber-600">{p.code}</span>}
                <span className={`text-[10px] font-bold uppercase ${p.category === 'attaque' ? 'text-brand-600' : 'text-red-600'}`}>{p.category === 'attaque' ? 'Att.' : 'Déf.'}</span>
              </label>
            </li>
          ))}
        </ul>
        <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={withRoster} onChange={(e) => setWithRoster(e.target.checked)} />
          <span>
            Inclure l’effectif (prénoms et numéros)
            <span className="block text-xs text-amber-700">Attention : le site est public, les prénoms seront visibles par n’importe qui.</span>
          </span>
        </label>
      </div>

      <div className="mt-5 space-y-2 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
        <span className="label text-emerald-900">2. Publier directement</span>
        <input type="password" autoComplete="off" className="input" placeholder="Clé d’accès GitHub (github_pat_…)" value={token} onChange={(e) => setTokenState(e.target.value)} />
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Garder la clé sur cet appareil
        </label>
        <button className="btn-primary w-full" disabled={!picked.size || token.trim().length < 20 || busy} onClick={publish}>
          <Icon name="upload" className="h-4 w-4" /> {busy ? 'Envoi…' : 'Publier maintenant'}
        </button>
        {error && <p className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">{error}</p>}
        {sent && <p className="rounded-lg bg-white p-2 text-sm font-semibold text-emerald-700">✓ Envoyé. Le site se met à jour dans 1 à 2 minutes.</p>}
        <details className="text-xs text-slate-600">
          <summary className="cursor-pointer font-bold text-emerald-800">Où trouver la clé (une seule fois)</summary>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>
              Ouvrez{' '}
              <a className="font-bold text-brand-600 underline" href={TOKEN_URL} target="_blank" rel="noreferrer">
                la page de création de clé GitHub
              </a>{' '}
              avec le compte du club.
            </li>
            <li>Durée : 1 an. Accès : <b>Only select repositories</b> → bons-en-chablais.github.io.</li>
            <li>Permissions → Repository : <b>Contents = Read and write</b>. Rien d’autre.</li>
            <li>Créez la clé, copiez-la ici. Ne la partagez avec personne : elle donne le droit de modifier le site.</li>
          </ol>
        </details>
      </div>

      <div className={`mt-5 space-y-2 text-sm ${done ? '' : 'opacity-60'}`}>
        <span className="label">Sans clé : télécharger puis déposer à la main</span>
        <button className="btn-soft w-full" disabled={!picked.size} onClick={download}>
          <Icon name="download" className="h-4 w-4" /> Télécharger playbook.json
        </button>
        <a className="btn w-full bg-slate-900 text-white hover:bg-slate-700" href={CLUB_UPLOAD_URL} target="_blank" rel="noreferrer">
          <Icon name="upload" className="h-4 w-4" /> Ouvrir la page d’envoi GitHub
        </a>
        <ol className="list-decimal space-y-1 pl-5 text-slate-600">
          <li>Connectez-vous avec le compte du club.</li>
          <li>Glissez le fichier <code className="rounded bg-slate-100 px-1">playbook.json</code> téléchargé dans la page.</li>
          <li>
            Cliquez sur <b>Commit changes</b>. Le playbook est en ligne pour tous en 1 à 2 minutes (fichier <code className="rounded bg-slate-100 px-1">{CLUB_FILE}</code>).
          </li>
        </ol>
      </div>
    </Modal>
  );
}
