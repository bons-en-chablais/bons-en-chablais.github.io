import { useCallback, useEffect, useRef, useState } from 'react';
import type { Play } from '../types';
import { totalDuration } from './engine';

export interface Player {
  time: number;
  playing: boolean;
  speed: number;
  loop: boolean;
  total: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (t: number) => void;
  setSpeed: (s: number) => void;
  setLoop: (l: boolean) => void;
}

/** Lecture basée sur requestAnimationFrame : le temps avance réellement, indépendamment du framerate. */
export function usePlayer(play: Play | undefined, opts?: { autoplay?: boolean; loop?: boolean; loopPause?: number }): Player {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(!!opts?.autoplay);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(opts?.loop ?? false);
  const total = play ? totalDuration(play) : 0;
  const ref = useRef({ time: 0, total, speed, loop, hold: 0 });
  ref.current.total = total;
  ref.current.speed = speed;
  ref.current.loop = loop;
  const loopPause = opts?.loopPause ?? 0.8;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const r = ref.current;
      if (r.hold > 0) {
        r.hold -= dt;
        if (r.hold <= 0) r.time = 0;
      } else {
        r.time += dt * r.speed;
        if (r.time >= r.total) {
          r.time = r.total;
          if (r.loop && r.total > 0) r.hold = loopPause;
          else {
            setTime(r.time);
            setPlaying(false);
            return;
          }
        }
      }
      setTime(r.time);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, loopPause]);

  const seek = useCallback((t: number) => {
    ref.current.time = Math.max(0, Math.min(ref.current.total, t));
    ref.current.hold = 0;
    setTime(ref.current.time);
  }, []);

  const doPlay = useCallback(() => {
    if (ref.current.time >= ref.current.total - 0.001) {
      ref.current.time = 0;
      setTime(0);
    }
    setPlaying(true);
  }, []);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => (playing ? pause() : doPlay()), [playing, pause, doPlay]);

  return { time, playing, speed, loop, total, play: doPlay, pause, toggle, seek, setSpeed, setLoop };
}
