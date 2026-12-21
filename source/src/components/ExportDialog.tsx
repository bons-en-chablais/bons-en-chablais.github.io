import { useState } from 'react';
import type { Play } from '../types';
import { recordVideo, snapshotPng } from '../lib/video';
import { downloadBlob, exportJson, shareLink, slug } from '../lib/share';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { toast } from './Toast';
import { useTokenDisplay } from '../lib/useDisplay';

export function ExportDialog({ play, stepIndex = 0, onClose }: { play: Play; stepIndex?: number; onClose: () => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const name = slug(play.title);
  const display = useTokenDisplay(play);

  const video = async () => {
    setProgress(0);
    try {
      const { blob, ext } = await recordVideo(play, setProgress, 1080, display);
      downloadBlob(blob, `${name}.${ext}`);
      toast(`Vidéo ${ext.toUpperCase()} téléchargée`);
    } catch {
      toast("L'export vidéo n'est pas supporté par ce navigateur");
    }
    setProgress(null);
  };

  const link = async () => {
    const url = await shareLink(play);
    if (navigator.share) {
      try {
        await navigator.share({ title: play.title, text: play.description, url });
        return;
      } catch {
        /* annulé → on copie */
      }
    }
    await navigator.clipboard.writeText(url);
    toast('Lien copié dans le presse-papiers');
  };

  const Item = ({ icon, title, desc, onClick }: { icon: string; title: string; desc: string; onClick: () => void }) => (
    <button onClick={onClick} disabled={progress !== null} className="flex w-full items-start gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-brand-500 hover:bg-brand-50 disabled:opacity-50">
      <span className="rounded-lg bg-brand-50 p-2 text-brand-600">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span>
        <span className="block text-sm font-bold">{title}</span>
        <span className="block text-xs text-slate-500">{desc}</span>
      </span>
    </button>
  );

  return (
    <Modal title="Partager / exporter" onClose={() => progress === null && onClose()}>
      <div className="space-y-2">
        <Item icon="share" title="Lien de partage" desc="Un lien qui contient toute l'animation : vos joueurs l'ouvrent sans compte." onClick={link} />
        <Item icon="video" title="Vidéo (MP4 / WebM)" desc="Enregistre l'animation en temps réel, idéal pour WhatsApp ou les réseaux." onClick={video} />
        <Item
          icon="image"
          title="Image de l'étape affichée"
          desc="Capture PNG de l'étape en cours, pour un support papier."
          onClick={async () => downloadBlob(await snapshotPng(play, stepIndex, 1080, display), `${name}-etape-${stepIndex}.png`)}
        />
        <Item icon="download" title="Fichier .json" desc="Sauvegarde modifiable, réimportable dans l'application." onClick={() => exportJson([play], `${name}.json`)} />
      </div>
      {progress !== null && (
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>Enregistrement de la vidéo…</span>
            <span>{Math.round(progress * 100)} %</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}
    </Modal>
  );
}
