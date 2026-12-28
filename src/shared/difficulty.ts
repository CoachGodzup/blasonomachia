/* The computer's difficulty, chosen on the title page or in the battle menu ([data-diff] buttons). */
import { closest } from './dom.ts';
import { read, write } from './storage.ts';

/** How often the computer picks its best move. */
const LEVELS: Record<string, number> = { facile: 0.25, normale: 0.6, difficile: 1 };
const KEY = 'hornm.campioni.diff';

export function initDifficulty(apply: (level: number) => void = () => {}): void {
  const set = (name: string): void => {
    if (!Object.hasOwn(LEVELS, name)) name = 'normale';
    apply(LEVELS[name]);
    write(KEY, name);
    document
      .querySelectorAll<HTMLElement>('[data-diff]')
      .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.diff === name)));
  };
  document.addEventListener('click', e => {
    const b = closest(e, '[data-diff]');
    if (b?.dataset.diff) set(b.dataset.diff);
  });
  set(read(KEY) || 'normale');
}
