/* The language of the game. Every word the player sees or hears is in it.json and en.json: sentences with `{placeholders}`,
   and `one` / `other` where the number changes them. Ids stay Italian in every language, because saves and links carry them.
   English is the main language: it gives the shape to the others and is what one gets when in doubt, tests and tools included.
   The language is fixed when a page loads: choosing another one reloads it. */
import type { CreatureId, Tincture } from '../core/types.ts';
import en from './en.json' with { type: 'json' };
import it from './it.json' with { type: 'json' };

interface CreatureWords {
  name: string;
  ability: string;
  /** Feminine noun: the colour adjective agrees with it. */
  fem?: boolean;
}
/** The shape of en.json, which every other language follows: a key missing there does not compile. */
export type Messages = Omit<typeof en, 'creatures'> & { creatures: Record<CreatureId, CreatureWords> };
export type Lang = 'en' | 'it';
export const CATALOGUES: Record<Lang, Messages> = { en, it };
const KEY = 'hornm.lang';

const isLang = (v: unknown): v is Lang => v === 'it' || v === 'en';

/* The choice made on the title page, or else the language of the browser: Italian if it asks for it, or else English */
function detect(): Lang {
  if (typeof document === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch (e) {
    console.warn('Saved language not readable', e);
  }
  return navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en';
}

export const lang: Lang = detect();
export const T: Messages = CATALOGUES[lang];

/** Puts the values where the sentence has `{name}`. A value that is missing is a bug, so it throws. */
export const fill = (sentence: string, values: Record<string, string | number>): string =>
  sentence.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!Object.hasOwn(values, key)) throw new Error(`no value for {${key}} in «${sentence}»`);
    return String(values[key]);
  });

const rules = new Intl.PluralRules(lang);
/** The sentence for `n` things; `{n}` is filled in. `zero`, where there is one, is for none. */
export function plural(
  forms: { one: string; other: string; zero?: string },
  n: number,
  values: Record<string, string | number> = {}
): string {
  const form = n === 0 && forms.zero ? forms.zero : rules.select(n) === 'one' ? forms.one : forms.other;
  return fill(form, { n, ...values });
}

/** «Red Lion», «Aquila al naturale»: the colour agrees with the creature and takes its place in the language. */
export function unitName(cre: CreatureId, tint: Tincture | null): string {
  const { name, fem } = T.creatures[cre];
  return tint
    ? fill(T.unitName, { name, colour: T.tinctures[tint][fem ? 'f' : 'm'] })
    : fill(T.naturalUnitName, { name, colour: T.natural });
}
/** The name the player typed, as a house: «York» becomes «House York». */
export const houseName = (typed: string): string =>
  /^(casa|house)(\s|$)/i.test(typed) ? typed : fill(T.houses.named, { name: typed });

/* Writes the words of the chosen language where the HTML has `{key}` */
const ATTRIBUTES = ['aria-label', 'title', 'placeholder'];

export function translatePage(title?: string): void {
  document.documentElement.lang = lang;
  if (title) document.title = title;
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode())
    if (node.textContent?.includes('{')) node.textContent = fill(node.textContent, T.page);
  for (const name of ATTRIBUTES)
    for (const el of document.body.querySelectorAll(`[${name}*="{"]`))
      el.setAttribute(name, fill(el.getAttribute(name)!, T.page));
}

/** The language buttons ([data-lang]) of the title page. */
export function initLanguage(): void {
  for (const button of document.querySelectorAll<HTMLElement>('[data-lang]')) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    button.addEventListener('click', () => {
      const chosen = button.dataset.lang;
      if (!isLang(chosen) || chosen === lang) return;
      try {
        localStorage.setItem(KEY, chosen);
      } catch (e) {
        console.warn('Language not saved', e);
        return;
      }
      location.reload();
    });
  }
}
