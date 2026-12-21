import { useState } from 'react';
import type { Category, Phase } from '../types';
import { FORCES, PHASES, defaultPhase } from '../lib/tactics';
import { FORMATIONS, createPlay, type Formation } from '../lib/templates';
import { usePlaybook } from '../store';
import { navigate } from '../App';
import { Modal } from './Modal';

export function NewPlayDialog({ defaultCategory, onClose }: { defaultCategory: Category; onClose: () => void }) {
  const add = usePlaybook((s) => s.addPlay);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [formation, setFormation] = useState<Formation>(defaultCategory === 'attaque' ? 'attaque-60' : 'defense-60');
  const [description, setDescription] = useState('');
  const [phase, setPhase] = useState<Phase>(defaultPhase(defaultCategory));
  const [force, setForce] = useState('6c6');
  const [code, setCode] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const play = createPlay(title.trim() || 'Nouvelle combinaison', category, formation, description.trim());
    play.phase = phase;
    play.force = force;
    if (code.trim()) play.code = code.trim().toUpperCase();
    add(play);
    onClose();
    navigate(`/editer/${play.id}`);
  };

  return (
    <Modal title="Nouvelle combinaison" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Nom</label>
          <input className="input" autoFocus placeholder="ex. Croisé arrière gauche" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label">Type</label>
          <div className="grid grid-cols-2 gap-2">
            {(['attaque', 'defense'] as Category[]).map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => {
                  setCategory(c);
                  setPhase(defaultPhase(c));
                  setFormation(c === 'attaque' ? 'attaque-60' : 'defense-60');
                }}
                className={`rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition ${category === c ? (c === 'attaque' ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-red-500 bg-violet-50 text-violet-700') : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}
              >
                {c === 'attaque' ? 'Attaque' : 'Défense'}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="label">Phase</label>
            <select className="input px-2" value={phase} onChange={(e) => setPhase(e.target.value as Phase)}>
              {PHASES.filter((p) => p.category === category).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Rapport</label>
            <select className="input px-2" value={force} onChange={(e) => setForce(e.target.value)}>
              {FORCES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Code</label>
            <input className="input" placeholder="PARIS" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Placement de départ</label>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {FORMATIONS.map((f) => (
              <button
                type="button"
                key={f.id}
                onClick={() => setFormation(f.id)}
                className={`rounded-xl border-2 px-3 py-2 text-left transition ${formation === f.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <div className="text-sm font-bold">{f.label}</div>
                <div className="text-xs text-slate-500">{f.hint}</div>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Description (facultatif)</label>
          <textarea className="input min-h-20" placeholder="Objectif de la combinaison, points clés…" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn-primary">
            Créer et animer
          </button>
        </div>
      </form>
    </Modal>
  );
}
