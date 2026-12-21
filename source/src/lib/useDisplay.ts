import { useMemo } from 'react';
import type { Play } from '../types';
import { usePlaybook } from '../store';
import { tokenDisplay } from './tactics';
import { useRoster } from './club';

/** Étiquettes et prénoms à afficher sur les jetons, selon l'effectif et les réglages. */
export function useTokenDisplay(play: Play | undefined, override?: { showNames?: boolean }) {
  const roster = useRoster();
  const mode = usePlaybook((s) => s.settings.labelMode);
  const showNames = usePlaybook((s) => s.settings.showNames);
  const names = override?.showNames ?? showNames;
  return useMemo(() => (play ? tokenDisplay(play, roster, mode, names) : undefined), [play, roster, mode, names]);
}
