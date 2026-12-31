/* The close-up on a blow: when it happens, and what stays in view. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIEW, WHOLE, closeUp } from '../../src/battle/closeup.ts';
import { hexCenter } from '../../src/core/hex.ts';

const PHONE = 0.42; // un telefono in piedi: 375 pixel per tutta la plancia
/* Dove cade un punto sullo schermo, da 0 a 1 */
const seen = (s, p) => [((p.x - s.x) * s.z) / VIEW.w + 0.5, ((p.y - s.y) * s.z) / VIEW.h + 0.5];

test('su uno schermo grande la plancia non si avvicina', () => {
  assert.equal(closeUp(0.7, WHOLE, hexCenter(4, 4), [hexCenter(3, 4)]), null);
  assert.equal(closeUp(1.2, WHOLE, hexCenter(4, 4), [hexCenter(3, 4)]), null);
});

test('un colpo da un capo all’altro della plancia si guarda da lontano', () => {
  assert.equal(closeUp(PHONE, WHOLE, { x: 60, y: 300 }, [{ x: 860, y: 300 }]), null);
});

test('in mezzo alla plancia il nemico toccato resta sotto il dito, anche passando da un nemico all’altro', () => {
  const [me, foe, other] = [hexCenter(3, 4), hexCenter(4, 4), hexCenter(3, 3)];
  const near = closeUp(PHONE, WHOLE, foe, [me]);
  assert.ok(near.z * PHONE > 0.9, 'abbastanza vicino da leggere i numeri');
  const same = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} ≠ ${b}`));
  same(seen(near, foe), seen(WHOLE, foe));
  same(seen(closeUp(PHONE, near, other, [me]), other), seen(near, other));
});

test('chi colpisce e chi è colpito restano sempre in vista, senza uscire dalla plancia', () => {
  let shots = 0;
  const cells = [];
  for (let q = -4; q < 12; q++)
    for (let r = 0; r < 9; r++) {
      const p = hexCenter(q, r);
      if (p.x > VIEW.x && p.x < VIEW.x + VIEW.w && p.y > VIEW.y && p.y < VIEW.y + VIEW.h) cells.push(p);
    }
  for (const foe of cells)
    for (const me of cells) {
      const s = closeUp(PHONE, WHOLE, foe, [me]);
      if (!s) continue;
      shots++;
      for (const v of [...seen(s, foe), ...seen(s, me)]) assert.ok(v > 0 && v < 1, JSON.stringify({ foe, me, s }));
      const [w, h] = [VIEW.w / s.z / 2, VIEW.h / s.z / 2];
      assert.ok(s.x - w > VIEW.x - 1e-6 && s.x + w < VIEW.x + VIEW.w + 1e-6);
      assert.ok(s.y - h > VIEW.y - 1e-6 && s.y + h < VIEW.y + VIEW.h + 1e-6);
    }
  assert.ok(shots > 100);
});
