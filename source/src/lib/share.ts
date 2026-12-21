import type { Play } from '../types';

const toB64Url = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64Url = (str: string) => {
  const b = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

const pipe = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());

/** Encode une combinaison dans une chaîne compacte pour un lien de partage. */
export async function encodePlay(play: Play): Promise<string> {
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = play;
  const json = new TextEncoder().encode(JSON.stringify(rest));
  return toB64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

export async function decodePlay(data: string): Promise<Play> {
  const bytes = await pipe(fromB64Url(data), new DecompressionStream('deflate-raw'));
  const obj = JSON.parse(new TextDecoder().decode(bytes));
  return { ...obj, id: 'shared', createdAt: Date.now(), updatedAt: Date.now() } as Play;
}

export async function shareLink(play: Play) {
  const data = await encodePlay(play);
  const base = location.href.split('#')[0];
  return `${base}#/partage/${data}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'combinaison';

export function exportJson(plays: Play[], filename: string) {
  const blob = new Blob([JSON.stringify({ format: 'playbook-handball', version: 1, plays }, null, 2)], { type: 'application/json' });
  downloadBlob(blob, filename);
}

export async function readJsonFile(file: File): Promise<Play[]> {
  const data = JSON.parse(await file.text());
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.plays)) return data.plays;
  if (data?.steps && data?.tokens) return [data];
  throw new Error('Fichier non reconnu');
}
