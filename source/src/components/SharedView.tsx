import { useEffect, useState } from 'react';
import type { Play } from '../types';
import { decodePlay } from '../lib/share';
import { usePlaybook } from '../store';
import { PlayViewer } from './Viewer';
import { Icon } from './Icon';
import { toast } from './Toast';
import { navigate } from '../App';

export function SharedView({ data }: { data: string }) {
  const [play, setPlay] = useState<Play | null>(null);
  const [error, setError] = useState(false);
  const importPlays = usePlaybook((s) => s.importPlays);

  useEffect(() => {
    decodePlay(data).then(setPlay, () => setError(true));
  }, [data]);

  if (error)
    return (
      <div className="p-10 text-center">
        <p className="font-semibold">Ce lien de partage est invalide ou incomplet.</p>
        <button className="btn-primary mt-4" onClick={() => navigate('/')}>
          Ouvrir le playbook
        </button>
      </div>
    );
  if (!play) return null;
  return (
    <PlayViewer
      play={play}
      actions={
        <button
          className="btn bg-white/10 text-white hover:bg-white/20"
          onClick={() => {
            importPlays([play]);
            toast('Ajoutée à votre playbook');
            navigate('/');
          }}
        >
          <Icon name="plus" className="h-4 w-4" /> <span className="hidden sm:inline">Ajouter à mon playbook</span>
        </button>
      }
    />
  );
}
