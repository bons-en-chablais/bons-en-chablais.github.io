import type { Frame, Play } from '../types';
import { ARMS, COURT_H, COURT_W, PATHS, TOKEN_R, VIEW } from './court';
import { computeFrame, frameIntents, stepFrame, totalDuration } from './engine';
import { INTENT_META, intentColor } from './intentions';
import { tokenColor } from '../components/Stage';
import type { TokenDisplay } from './tactics';
import { drawingOpacity, drawingPath, isFilled } from './drawings';

const NOSE = new Path2D(`M${TOKEN_R - 0.08} -0.34 L${TOKEN_R + 0.3} 0 L${TOKEN_R - 0.08} 0.34 Z`);

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Terrain (en mètres) : sert à la vidéo et à la texture du sol en 3D. */
export function paintCourt(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const g = ctx.createLinearGradient(0, 0, 0, COURT_H);
  g.addColorStop(0, '#3b82c4');
  g.addColorStop(1, '#2f6fb0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, COURT_W, COURT_H);
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = '#c0504d';
  ctx.fill(new Path2D(PATHS.nineArea));
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2a5f9e';
  ctx.fill(new Path2D(PATHS.sixMeters));

  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 0.08;
  ctx.lineCap = 'round';
  ctx.strokeRect(0, 0, COURT_W, COURT_H);
  ctx.stroke(new Path2D(PATHS.sixMeters));
  ctx.stroke(new Path2D(PATHS.sevenMeters));
  ctx.stroke(new Path2D(PATHS.fourMeters));
  ctx.setLineDash([0.35, 0.3]);
  ctx.stroke(new Path2D(PATHS.nineMeters));
  ctx.setLineDash([]);
  ctx.lineWidth = 0.16;
  ctx.stroke(new Path2D(PATHS.goal));
}

export function paintDrawings(ctx: CanvasRenderingContext2D, play: Play, stepIndex: number, t: number, still = false) {
  // tracés (zones, lignes, flèches, textes)
  for (const d of play.drawings ?? []) {
    const o = drawingOpacity(d, stepIndex, t, !still);
    if (o <= 0) continue;
    ctx.save();
    ctx.globalAlpha = o;
    ctx.strokeStyle = d.color;
    ctx.fillStyle = d.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (d.type === 'texte') {
      ctx.font = `800 0.62px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 0.14;
      ctx.strokeStyle = d.color === '#0f172a' ? '#fff' : '#0f172a';
      ctx.strokeText(d.text ?? '', d.points[0].x, d.points[0].y);
      ctx.fillText(d.text ?? '', d.points[0].x, d.points[0].y);
    } else {
      const path = drawingPath(d);
      if (path) {
        const p2 = new Path2D(path);
        ctx.setLineDash(d.dashed ? [0.35, 0.25] : []);
        if (isFilled(d.type)) {
          ctx.globalAlpha = o * 0.24;
          ctx.fill(p2);
          ctx.globalAlpha = o;
          ctx.lineWidth = 0.08;
        } else ctx.lineWidth = 0.14;
        ctx.stroke(p2);
        if (d.type === 'fleche') {
          const [a, b] = d.points;
          const an = Math.atan2(b.y - a.y, b.x - a.x);
          ctx.setLineDash([]);
          ctx.translate(b.x, b.y);
          ctx.rotate(an);
          ctx.beginPath();
          ctx.moveTo(0.1, 0);
          ctx.lineTo(-0.4, -0.25);
          ctx.lineTo(-0.4, 0.25);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
}

/** Dessine une frame sur un canvas (utilisé pour l'export vidéo / image). */
export function drawFrame(ctx: CanvasRenderingContext2D, play: Play, frame: Frame, size: number, header = 0, display?: TokenDisplay, still = false, showIntents = false) {
  const s = size / VIEW.w;
  ctx.save();
  ctx.fillStyle = '#0b1e3f';
  ctx.fillRect(0, 0, size, size + header);

  if (header) {
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${header * 0.42}px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(play.title, header * 0.35, header * 0.4);
    const note = play.steps[frame.t < 0.02 && frame.stepIndex > 0 ? frame.stepIndex - 1 : frame.stepIndex]?.note;
    if (note) {
      ctx.fillStyle = '#cbd5e1';
      // la consigne rétrécit pour tenir sur une ligne
      let fs = header * 0.24;
      ctx.font = `500 ${fs}px ${FONT}`;
      const maxW = size - header * 0.7;
      const w = ctx.measureText(note).width;
      if (w > maxW) {
        fs = Math.max(header * 0.16, (fs * maxW) / w);
        ctx.font = `500 ${fs}px ${FONT}`;
      }
      ctx.fillText(note, header * 0.35, header * 0.78, maxW);
    }
  }

  ctx.translate(0, header);
  ctx.scale(s, s);
  ctx.translate(-VIEW.x, -VIEW.y);

  paintCourt(ctx);
  paintDrawings(ctx, play, frame.stepIndex, frame.t, still);

  for (const t of play.tokens) {
    const p = frame.positions[t.id];
    if (!p) continue;
    const color = tokenColor(t);
    ctx.save();
    ctx.translate(p.x, p.y);
    const face = frame.facing?.[t.id];
    if (t.kind !== 'cone' && face !== undefined) {
      ctx.save();
      ctx.rotate(face);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const arms = new Path2D(ARMS);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.24;
      ctx.stroke(arms);
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.13;
      ctx.stroke(arms);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.06;
      ctx.fill(NOSE);
      ctx.stroke(NOSE);
      ctx.restore();
    }
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 0.15 * s;
    ctx.shadowOffsetY = 0.08 * s;
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    if (t.kind === 'cone') {
      ctx.moveTo(0, -0.5);
      ctx.lineTo(0.45, 0.35);
      ctx.lineTo(-0.45, 0.35);
      ctx.closePath();
    } else if (t.kind === 'goalkeeper') ctx.roundRect(-TOKEN_R, -TOKEN_R, TOKEN_R * 2, TOKEN_R * 2, 0.18);
    else ctx.arc(0, 0, TOKEN_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();
    if (t.kind !== 'cone') {
      const label = display?.label(t) ?? t.label;
      const fs = label.length >= 3 ? 0.38 : label.length === 2 ? 0.46 : 0.56;
      ctx.fillStyle = '#fff';
      ctx.font = `800 ${fs}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.03);
      const name = display?.name(t);
      if (name) {
        ctx.font = `700 0.42px ${FONT}`;
        ctx.lineWidth = 0.12;
        ctx.strokeStyle = '#0f172a';
        ctx.strokeText(name, 0, TOKEN_R + 0.42);
        ctx.fillText(name, 0, TOKEN_R + 0.42);
      }
    }
    ctx.restore();
  }

  if (showIntents) {
    const intents = frameIntents(play, frame);
    for (const [id, it] of Object.entries(intents ?? {})) {
      const p = frame.positions[id];
      if (!p) continue;
      const label = INTENT_META[it].court;
      const w = label.length * 0.24 + 0.5;
      ctx.save();
      ctx.translate(p.x, p.y - TOKEN_R - 0.48);
      ctx.fillStyle = intentColor(it);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -0.3, w, 0.6, 0.3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `800 0.36px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.02);
      ctx.restore();
    }
  }

  if (frame.ball) {
    ctx.save();
    ctx.translate(frame.ball.x, frame.ball.y);
    ctx.scale(frame.ballScale, frame.ballScale);
    const bg = ctx.createRadialGradient(-0.09, -0.09, 0.02, 0, 0, 0.3);
    bg.addColorStop(0, '#fffbe6');
    bg.addColorStop(0.6, '#facc15');
    bg.addColorStop(1, '#ca8a04');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.arc(0, 0, 0.27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

const pickMime = () =>
  ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

/** Enregistre l'animation en vidéo (MP4 si le navigateur le permet, sinon WebM). */
export async function recordVideo(play: Play, onProgress: (p: number) => void, size = 1080, display?: TokenDisplay, showIntents = false): Promise<{ blob: Blob; ext: string }> {
  const header = Math.round(size * 0.12);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size + header;
  const ctx = canvas.getContext('2d')!;
  const mime = pickMime();
  const stream = canvas.captureStream(60);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((r) => (rec.onstop = () => r()));

  const total = totalDuration(play);
  const hold = 0.8;
  drawFrame(ctx, play, stepFrame(play, 0), size, header, display, true, showIntents);
  rec.start(250);

  await new Promise<void>((resolve) => {
    const start = performance.now();
    const tick = (now: number) => {
      const el = (now - start) / 1000 - hold;
      const t = Math.min(total, Math.max(0, el));
      drawFrame(ctx, play, computeFrame(play, t), size, header, display, false, showIntents);
      onProgress(Math.min(1, (el + hold) / (total + hold * 2)));
      if (el >= total + hold) return resolve();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  return { blob: new Blob(chunks, { type: mime.split(';')[0] }), ext: mime.includes('mp4') ? 'mp4' : 'webm' };
}

export function snapshotPng(play: Play, stepIndex: number, size = 1080, display?: TokenDisplay): Promise<Blob> {
  const header = Math.round(size * 0.12);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size + header;
  drawFrame(canvas.getContext('2d')!, play, stepFrame(play, stepIndex), size, header, display, true);
  return new Promise((r) => canvas.toBlob((b) => r(b!), 'image/png'));
}
