import test from 'node:test';
import assert from 'node:assert/strict';
import { esc, paint } from '../../src/shared/dom.ts';

test('esc escapes the characters that matter in HTML', () => {
  assert.equal(esc(`<a href="x" title='y'>&`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;');
  assert.equal(esc(null), '');
});

const fakeElement = () => {
  let html = '';
  const el = {
    writes: 0,
    get innerHTML() {
      return html;
    },
    set innerHTML(value) {
      html = value;
      el.writes++;
    }
  };
  return el;
};

test('paint rewrites an element only when its html changed, and remembers each element on its own', () => {
  const one = fakeElement(),
    two = fakeElement();
  paint(one, '<b>uno</b>');
  paint(one, '<b>uno</b>');
  assert.equal(one.writes, 1);
  paint(two, '<b>uno</b>');
  assert.equal(two.writes, 1);
  paint(one, '<i>due</i>');
  assert.equal(one.writes, 2);
  assert.equal(one.innerHTML, '<i>due</i>');
  assert.equal(two.innerHTML, '<b>uno</b>');
});
