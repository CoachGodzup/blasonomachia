/* The view of the board: zoom from 1 (all of it) to 3, always inside the edges. */
import type { Point } from '../core/types.ts';
import { $ } from '../shared/dom.ts';
import { VIEW, WHOLE, clamp, closeUp, type Shot } from './closeup.ts';
import { calm } from './effects.ts';

const board = () => $<SVGSVGElement>('board');
const button = (id: string) => $<HTMLButtonElement>(id);

const cam = { z: 1, x: 0, y: 0 };
function applyCam(): void {
  const v = VIEW,
    w = v.w / cam.z,
    h = v.h / cam.z;
  cam.x = clamp(cam.x, v.x + w / 2, v.x + v.w - w / 2);
  cam.y = clamp(cam.y, v.y + h / 2, v.y + v.h - h / 2);
  board().setAttribute('viewBox', [cam.x - w / 2, cam.y - h / 2, w, h].map(n => n.toFixed(1)).join(' '));
  board().classList.toggle('zoomed', cam.z > 1);
  button('zoomIn').disabled = cam.z >= 3;
  button('zoomOut').disabled = button('zoomFit').disabled = cam.z <= 1;
}
export function fitBoard(): void {
  takeOver();
  cam.z = 1;
  applyCam();
}

/* ---------- Da vicino: sugli schermi piccoli, il primo tocco su un nemico avvicina la plancia al colpo ---------- */
const GLIDE_MS = 260;
let near = false, // la plancia si è avvicinata da sola, e da sola tornerà indietro
  frame = 0,
  leaving = 0;
/** The board is moving, or about to: what is under the finger is about to change, so touches wait. */
export const cameraBusy = (): boolean => frame > 0 || leaving > 0;
const markBusy = () => board().classList.toggle('gliding', cameraBusy());
/* Chi usa lo zoom comanda: niente più ritorno automatico */
function takeOver(): void {
  cancelAnimationFrame(frame);
  clearTimeout(leaving);
  near = false;
  frame = leaving = 0;
  markBusy();
}
function glide(to: Shot): void {
  cancelAnimationFrame(frame);
  frame = 0;
  const from = { ...cam },
    t0 = performance.now();
  const step = () => {
    const t = calm.matches ? 1 : Math.min(1, (performance.now() - t0) / GLIDE_MS),
      k = t * (2 - t);
    cam.z = from.z + (to.z - from.z) * k;
    // lo spostamento segue l'ingrandimento, così il punto sotto il dito non scivola via a metà strada
    const m = to.z === from.z ? k : (1 / from.z - 1 / cam.z) / (1 / from.z - 1 / to.z);
    cam.x = from.x + (to.x - from.x) * m;
    cam.y = from.y + (to.y - from.y) * m;
    frame = t < 1 ? requestAnimationFrame(step) : 0;
    applyCam();
    markBusy();
  };
  step();
}
/** Moves closer to a blow about to be struck; not if the player has chosen a zoom of their own. */
export function lookAt(target: Point, others: Point[]): void {
  if (cam.z > 1 && !near) return;
  const shot = closeUp(board().getScreenCTM()!.a / cam.z, cam, target, others);
  if (!shot) return lookAway();
  near = true;
  glide(shot);
}
/** Back to the whole board, after `wait` ms: the time to see the blow land. */
export function lookAway(wait = 0): void {
  if (!near || leaving) return;
  const go = () => {
    near = false;
    leaving = 0;
    glide(WHOLE);
  };
  if (!wait) return go();
  leaving = window.setTimeout(go, wait);
  markBusy();
}
const toBoard = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(board().getScreenCTM()!.inverse());
export function zoomBy(k: number, x?: number, y?: number): void {
  takeOver();
  // il punto sotto il puntatore (o il centro) resta fermo
  const p = x === undefined || y === undefined ? cam : toBoard(x, y),
    z = clamp(cam.z * k, 1, 3),
    f = cam.z / z;
  cam.x = p.x - (p.x - cam.x) * f;
  cam.y = p.y - (p.y - cam.y) * f;
  cam.z = z;
  applyCam();
}
interface Finger {
  x: number;
  y: number;
}
export function initZoom(board: SVGSVGElement): void {
  const fingers = new Map<number, Finger>();
  let start: Finger = { x: 0, y: 0 },
    dragged = false;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  board.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
    },
    { passive: false }
  );
  board.addEventListener('pointerdown', e => {
    if (e.button) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) {
      start = { x: e.clientX, y: e.clientY };
      dragged = false;
    }
  });
  board.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    if (fingers.size === 2) {
      const a = spread();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const b = spread();
      dragged = true;
      zoomBy(b.d / a.d, b.x, b.y);
      return;
    }
    if (!dragged && (cam.z === 1 || Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6)) return;
    if (!dragged) {
      takeOver();
      dragged = true;
      board.setPointerCapture(e.pointerId);
      board.classList.add('panning');
    }
    const a = toBoard(was.x, was.y),
      b = toBoard(e.clientX, e.clientY);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cam.x += a.x - b.x;
    cam.y += a.y - b.y;
    applyCam();
  });
  const lift = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    board.classList.remove('panning');
  };
  for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, lift);
  board.addEventListener(
    'click',
    e => {
      if (dragged) {
        e.stopImmediatePropagation();
        dragged = false;
      }
    },
    true
  ); // trascinare non è cliccare
  $('zoomIn').addEventListener('click', () => zoomBy(1.4));
  $('zoomOut').addEventListener('click', () => zoomBy(1 / 1.4));
  $('zoomFit').addEventListener('click', fitBoard);
}
