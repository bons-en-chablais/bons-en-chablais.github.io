import { usePlaybook } from '../store';
import type { LabelMode } from '../types';

/** Choix de ce qui est écrit sur les jetons. */
export function LabelSelect({ className, roster }: { className: string; roster?: boolean }) {
  const mode = usePlaybook((s) => s.settings.labelMode);
  const setSettings = usePlaybook((s) => s.setSettings);
  return (
    <select className={className} value={mode} onChange={(e) => setSettings({ labelMode: e.target.value as LabelMode })} title="Ce qui est écrit sur les joueurs">
      <option value="poste" className="text-slate-900">
        Postes
      </option>
      <option value="123" className="text-slate-900">
        Numéros 1-2-3
      </option>
      {(roster || mode === 'numero') && (
        <option value="numero" className="text-slate-900">
          Maillots
        </option>
      )}
    </select>
  );
}
