import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Frame, Play, Token } from '../types';
import { VIEW } from '../lib/court';
import { paintCourt, paintDrawings } from '../lib/video';
import { frameHolder, frameIntents, isShotTarget } from '../lib/engine';
import { drawingOpacity } from '../lib/drawings';
import { INTENT_META, intentColor } from '../lib/intentions';
import type { TokenDisplay } from '../lib/tactics';
import { tokenColor } from './Stage';

/** « coach », « dessus », « gardien », « cote » ou l'identifiant d'un joueur (vue dans ses yeux). */
export type CameraView = string;

interface Props {
  play: Play;
  frame: Frame;
  display?: TokenDisplay;
  showIntents?: boolean;
  focusId?: string | null;
  view: CameraView;
}

/* Terrain : x (0..20) → X centré, y (0..20, but en haut) → Z. */
const wx = (x: number) => x - 10;
const wz = (y: number) => y - 10;

const PRESETS: Record<string, { pos: [number, number, number]; at: [number, number, number] }> = {
  coach: { pos: [0, 11, 14], at: [0, 0, -3] },
  dessus: { pos: [0, 24, 0.2], at: [0, 0, -0.6] },
  gardien: { pos: [0, 3.2, -13], at: [0, 0.6, -3] },
  cote: { pos: [17, 8, -1], at: [0, 0, -4] },
};

type Posture = 'garde' | 'attente' | 'porteur' | 'gardien';
type V = [number, number, number];
/** [épaule, coude, main] pour le bras gauche (-z) puis droit (+z) ; le joueur regarde vers +x. */
const POSTURES: Record<Posture, [V[], V[]]> = {
  garde: [
    [[0, 1.45, -0.24], [0.08, 1.34, -0.66], [0.38, 1.72, -0.74]],
    [[0, 1.45, 0.24], [0.08, 1.34, 0.66], [0.38, 1.72, 0.74]],
  ],
  attente: [
    [[0, 1.45, -0.24], [0.14, 1.14, -0.42], [0.52, 1.2, -0.3]],
    [[0, 1.45, 0.24], [0.14, 1.14, 0.42], [0.52, 1.2, 0.3]],
  ],
  porteur: [
    [[0, 1.45, -0.24], [0.22, 1.2, -0.46], [0.58, 1.32, -0.34]],
    [[0, 1.45, 0.24], [-0.06, 1.62, 0.62], [0.2, 1.96, 0.55]],
  ],
  gardien: [
    [[0, 1.45, -0.24], [0, 1.55, -0.72], [0.14, 1.98, -0.92]],
    [[0, 1.45, 0.24], [0, 1.55, 0.72], [0.14, 1.98, 0.92]],
  ],
};
const BALL_IN_HAND = new THREE.Vector3(0.24, 2.08, 0.55);
const UP = new THREE.Vector3(0, 1, 0);

/** Cylindre tendu entre deux points (bras, jambes). */
function limb(a: V, b: V, r: number, mat: THREE.Material) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat);
  m.position.copy(va).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}

const ball3 = (v: V, r: number, mat: THREE.Material) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
  m.position.set(...v);
  return m;
};

/** Étiquette toujours face à la caméra. */
function makeSprite(text: string, bg: string, height: number) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  const font = '800 44px system-ui, "Segoe UI", sans-serif';
  ctx.font = font;
  c.width = Math.ceil(ctx.measureText(text).width) + 40;
  c.height = 64;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(2, 2, c.width - 4, c.height - 4, 30);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }));
  s.scale.set((c.width / c.height) * height, height, 1);
  s.renderOrder = 10;
  return s;
}

interface Model {
  root: THREE.Group;
  body: THREE.Group;
  arms: Partial<Record<Posture, THREE.Group>>;
  legs: THREE.Group[];
  ring?: THREE.Mesh;
  tags: THREE.Group;
  intent: THREE.Group;
  intentKey: string;
  mats: THREE.Material[];
  last?: { x: number; y: number };
  phase: number;
}

function makePlayer(t: Token, label: string, name: string | undefined): Model {
  const color = tokenColor(t);
  const jersey = new THREE.MeshLambertMaterial({ color });
  const skin = new THREE.MeshLambertMaterial({ color: '#e8b894' });
  const dark = new THREE.MeshLambertMaterial({ color: '#111827' });
  const white = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const root = new THREE.Group();
  const body = new THREE.Group();
  const tags = new THREE.Group();
  const intent = new THREE.Group();
  root.add(body, tags, intent);
  const model: Model = { root, body, arms: {}, legs: [], tags, intent, intentKey: '', mats: [jersey, skin, dark, white], phase: 0 };

  if (t.kind === 'cone') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 18), jersey);
    cone.position.y = 0.3;
    body.add(cone);
    return model;
  }

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.28, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 32), new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.visible = false;
  root.add(ring);
  model.ring = ring;

  // jambes (pivot à la hanche pour la foulée)
  for (const side of [-0.14, 0.14]) {
    const leg = new THREE.Group();
    leg.position.set(0, 0.92, side);
    leg.add(limb([0, 0, 0], [0, -0.46, 0], 0.1, dark), limb([0, -0.46, 0], [0, -0.86, 0], 0.08, skin), ball3([0.07, -0.88, 0], 0.1, white));
    body.add(leg);
    model.legs.push(leg);
  }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.38, 6, 16), jersey);
  torso.position.y = 1.23;
  torso.scale.set(0.8, 1, 1.2);
  body.add(torso);
  // tête, cheveux côté dos, yeux côté face : on voit où le joueur regarde
  body.add(ball3([0, 1.77, 0], 0.17, skin), ball3([-0.04, 1.83, 0], 0.165, dark), ball3([0.16, 1.79, -0.06], 0.028, dark), ball3([0.16, 1.79, 0.06], 0.028, dark));

  const postures: Posture[] = t.kind === 'goalkeeper' ? ['gardien', 'porteur'] : ['garde', 'attente', 'porteur'];
  for (const p of postures) {
    const g = new THREE.Group();
    for (const [s, e, h] of POSTURES[p]) g.add(limb(s, e, 0.075, jersey), limb(e, h, 0.06, skin), ball3(h, 0.085, skin), ball3(e, 0.072, jersey), ball3(s, 0.1, jersey));
    g.visible = false;
    body.add(g);
    model.arms[p] = g;
  }

  const num = makeSprite(label, color, 0.46);
  num.position.y = 2.35;
  tags.add(num);
  if (name) {
    const s = makeSprite(name, 'rgba(15,23,42,.85)', 0.34);
    s.position.y = 2.76;
    tags.add(s);
  }
  return model;
}

function makeGoal() {
  const g = new THREE.Group();
  const red = new THREE.MeshLambertMaterial({ color: '#dc2626' });
  const white = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const bar = (a: V, b: V) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const n = Math.max(1, Math.round(va.distanceTo(vb) / 0.2));
    for (let i = 0; i < n; i++) {
      const p = va.clone().lerp(vb, i / n);
      const q = va.clone().lerp(vb, (i + 1) / n);
      g.add(limb([p.x, p.y, p.z], [q.x, q.y, q.z], 0.06, i % 2 ? white : red));
    }
  };
  const z = -10;
  bar([-1.5, 0, z], [-1.5, 2, z]);
  bar([1.5, 0, z], [1.5, 2, z]);
  bar([-1.5, 2, z], [1.5, 2, z]);

  const pts: number[] = [];
  const line = (...p: number[]) => pts.push(...p);
  for (let x = -1.5; x <= 1.501; x += 0.25) line(x, 0, z - 1, x, 2, z - 1, x, 2, z - 1, x, 2, z);
  for (let y = 0; y <= 2.001; y += 0.25) line(-1.5, y, z - 1, 1.5, y, z - 1, -1.5, y, z - 1, -1.5, y, z, 1.5, y, z - 1, 1.5, y, z);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.45 })));
  return g;
}

const PPM = 56; // pixels par mètre pour la texture du sol

function floorLayer(y: number, transparent: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(VIEW.w * PPM);
  canvas.height = Math.round(VIEW.h * PPM);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(PPM, PPM);
  ctx.translate(-VIEW.x, -VIEW.y);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(VIEW.w, VIEW.h), new THREE.MeshBasicMaterial({ map, transparent, depthWrite: !transparent }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(wx(VIEW.x + VIEW.w / 2), y, wz(VIEW.y + VIEW.h / 2));
  return { canvas, ctx, map, mesh };
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      (mat as THREE.MeshBasicMaterial).map?.dispose();
      mat.dispose();
    }
  });
}

interface World {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  players: THREE.Group;
  models: Map<string, Model>;
  ball: THREE.Mesh;
  ballShadow: THREE.Mesh;
  overlay: ReturnType<typeof floorLayer>;
  overlayKey: string;
  render: () => void;
}

export default function Stage3D({ play, frame, display, showIntents, focusId, view }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const [failed, setFailed] = useState(false);
  const [generation, setGeneration] = useState(0);

  // scène (une fois)
  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1e3f');
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 3;
    controls.maxDistance = 45;

    scene.add(new THREE.HemisphereLight('#ffffff', '#33415c', 2.1));
    const sun = new THREE.DirectionalLight('#ffffff', 1.4);
    sun.position.set(6, 14, 8);
    scene.add(sun);

    const floor = floorLayer(0, false);
    paintCourt(floor.ctx);
    floor.map.needsUpdate = true;
    const overlay = floorLayer(0.01, true);
    scene.add(floor.mesh, overlay.mesh, makeGoal());

    const players = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), new THREE.MeshLambertMaterial({ color: '#facc15', emissive: '#5c4303' }));
    const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false }));
    ballShadow.rotation.x = -Math.PI / 2;
    scene.add(players, ball, ballShadow);

    const render = () => renderer.render(scene, camera);
    controls.addEventListener('change', render);
    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    world.current = { renderer, scene, camera, controls, players, models: new Map(), ball, ballShadow, overlay, overlayKey: '', render };
    resize();
    setGeneration((g) => g + 1);

    return () => {
      ro.disconnect();
      controls.dispose();
      disposeTree(scene);
      renderer.dispose();
      renderer.domElement.remove();
      world.current = null;
    };
  }, []);

  // joueurs (quand la combinaison ou les étiquettes changent)
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    disposeTree(w.players);
    w.players.clear();
    w.models.clear();
    for (const t of play.tokens) {
      const m = makePlayer(t, display?.label(t) ?? t.label, display?.name(t));
      w.players.add(m.root);
      w.models.set(t.id, m);
    }
  }, [play, display, generation]);

  // caméra
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const preset = PRESETS[view];
    w.controls.enabled = !!preset;
    w.camera.fov = preset ? 45 : 75;
    if (preset) {
      w.camera.position.set(...preset.pos);
      w.controls.target.set(...preset.at);
      w.controls.update();
    }
    w.camera.updateProjectionMatrix();
    w.render();
  }, [view, generation]);

  // image courante
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const holder = frameHolder(play, frame);
    const inHand = !!holder && frame.ballScale <= 1.001;
    const intents = showIntents ? frameIntents(play, frame) : {};

    for (const t of play.tokens) {
      const m = w.models.get(t.id);
      const p = frame.positions[t.id];
      if (!m) continue;
      m.root.visible = !!p;
      if (!p) continue;
      m.root.position.set(wx(p.x), 0, wz(p.y));
      const face = frame.facing?.[t.id];
      if (face !== undefined) m.body.rotation.y = -face;

      const has = inHand && holder === t.id;
      const posture: Posture = has ? 'porteur' : t.kind === 'goalkeeper' ? 'gardien' : t.team === 'A' ? 'attente' : 'garde';
      for (const k in m.arms) m.arms[k as Posture]!.visible = k === posture;

      // foulée : les jambes balancent quand le joueur se déplace
      const moved = m.last ? Math.hypot(p.x - m.last.x, p.y - m.last.y) : 0;
      m.last = { x: p.x, y: p.y };
      const running = moved > 0.004 && moved < 0.6;
      if (running) m.phase += moved * 3.6;
      const swing = running ? Math.sin(m.phase) * Math.min(0.75, moved * 14) : 0;
      m.legs.forEach((leg, i) => (leg.rotation.z = i ? -swing : swing));

      if (m.ring) m.ring.visible = focusId === t.id;
      // « dans les yeux » : on ne voit ni son propre corps, ni les étiquettes collées à la caméra
      const eye = !PRESETS[view] ? frame.positions[view] : undefined;
      m.root.visible = view !== t.id;
      m.tags.visible = m.intent.visible = !eye || Math.hypot(p.x - eye.x, p.y - eye.y) > 3;

      const it = intents[t.id];
      const key = it && view !== t.id ? it : '';
      if (key !== m.intentKey) {
        m.intentKey = key;
        disposeTree(m.intent);
        m.intent.clear();
        if (key && it) {
          const s = makeSprite(INTENT_META[it].court, intentColor(it), 0.4);
          s.position.y = display?.name(t) ? 3.14 : 2.82;
          m.intent.add(s);
        }
      }
    }

    // ballon
    const target = new THREE.Vector3();
    const hm = holder ? w.models.get(holder) : undefined;
    if (inHand && hm) {
      target.copy(BALL_IN_HAND).applyAxisAngle(UP, hm.body.rotation.y).add(hm.root.position);
    } else if (frame.ball) {
      const lift = Math.max(0, (frame.ballScale - 1) / 0.45);
      const grounded = frame.ballScale <= 1.001;
      target.set(wx(frame.ball.x), grounded ? (isShotTarget(frame.ball) ? 0.9 : 0.16) : 1.5 + lift * 1.2, wz(frame.ball.y));
    }
    const visible = (inHand && !!hm) || !!frame.ball;
    w.ball.visible = w.ballShadow.visible = visible;
    if (w.ball.position.distanceTo(target) < 1.6) w.ball.position.lerp(target, 0.5);
    else w.ball.position.copy(target);
    w.ballShadow.position.set(w.ball.position.x, 0.025, w.ball.position.z);

    // tracés au sol (redessinés seulement quand ils changent)
    const key = (play.drawings ?? []).map((d) => drawingOpacity(d, frame.stepIndex, frame.t, true).toFixed(2)).join();
    if (key !== w.overlayKey) {
      w.overlayKey = key;
      const { ctx, canvas, map } = w.overlay;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      paintDrawings(ctx, play, frame.stepIndex, frame.t);
      map.needsUpdate = true;
    }

    // vue « dans les yeux » d'un joueur
    if (!PRESETS[view]) {
      const m = w.models.get(view);
      if (m) {
        const a = -m.body.rotation.y;
        const fx = Math.cos(a);
        const fz = Math.sin(a);
        const { x, z } = m.root.position;
        w.camera.position.set(x + fx * 0.15, 1.95, z + fz * 0.15);
        w.camera.lookAt(x + fx * 5, 1.15, z + fz * 5);
      }
    }
    w.render();
  }, [play, frame, display, showIntents, focusId, view, generation]);

  if (failed) return <p className="p-8 text-center text-sm text-slate-300">La 3D n'est pas disponible sur cet ordinateur (WebGL désactivé).</p>;
  return <div ref={host} className="absolute inset-0 overflow-hidden rounded-xl" role="img" aria-label={`Vue 3D : ${play.title}`} />;
}
