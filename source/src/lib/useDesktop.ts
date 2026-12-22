import { useEffect, useState } from 'react';

/** Ordinateur : grand écran et souris. La 3D y est proposée, pas sur téléphone. */
const QUERY = '(min-width: 900px) and (hover: hover) and (pointer: fine)';

export function useDesktop() {
  const [desktop, setDesktop] = useState(() => matchMedia(QUERY).matches);
  useEffect(() => {
    const m = matchMedia(QUERY);
    const on = () => setDesktop(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return desktop;
}
