/* The coats of arms of the battle: the small shield on the tower and the achievements of the result screen. */
import { COMP, FORMS } from '../core/company.ts';
import type { Side, Tincture } from '../core/types.ts';
import { tokenSvgUrl, tokenUrl } from '../shared/assets.ts';
import { CHIEF_LOOKS, band, type Area, type Spot } from '../shared/chief.ts';
import { esc } from '../shared/dom.ts';
import { LOOKS, SHIELD_PATH, drawingOf } from '../shared/heraldry.ts';
import { layoutOf } from '../shared/shield.ts';
import achievement from '../../assets/victory/molony-achievement.png';
import mantling from '../../assets/victory/molony-mantling.png';
import crown from '../../assets/victory/corona.png';
import coronet from '../../assets/victory/corona-ducale.svg';
import feathers from '../../assets/victory/piume.svg';
import whiteFlag from '../../assets/victory/braccio-bandiera.svg';
import skeleton from '../../assets/victory/scheletro.svg';
import hands from '../../assets/victory/mani.svg';
import ribbon from '../../assets/kenney/ui/nastro.svg';

const TORSES = import.meta.glob<string>('../../assets/victory/torse-*.svg', {
  eager: true,
  query: '?url',
  import: 'default'
});
/** The twisted cloth under the crest: silver and a tincture. Silver on silver would not show: it takes black. */
const torseOf = (t: Tincture | 'pari') => TORSES[`../../assets/victory/torse-${t === 'argento' ? 'nero' : t}.svg`];

const chiefOf = (side: Side) => {
  const { capo } = COMP[side];
  return capo && CHIEF_LOOKS[capo];
};

export function armsSvg(side: Side, id: string): string {
  const { forma, fields } = COMP[side],
    per = FORMS[forma].figures,
    K = chiefOf(side),
    layout = layoutOf(forma, !!K),
    beasts = layout.fields.flatMap(f => f.beasts);
  return `<clipPath id="${id}"><path d="${SHIELD_PATH}"/></clipPath><g clip-path="url(#${id})">${layout.fields.map(({ area: [x, y, w, h] }, i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${LOOKS[fields[i].bg].hex}"/>`).join('')}
    ${beasts
      .map(([x, y, z], k) => {
        const f = fields[Math.floor(k / per)];
        // the single large figure of the plain shield is the vector drawing
        const href = (beasts.length === 1 ? tokenSvgUrl : tokenUrl)(drawingOf(f.cre, f.donna), f.animal);
        return `<image preserveAspectRatio="none" href="${href}" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}"/>`;
      })
      .join('')}<path d="${layout.cut}" stroke="#3a2a12" stroke-width="5"/>${K ? band(K) : ''}</g>
    <path d="${SHIELD_PATH}" fill="none" stroke="#3a2a12" stroke-width="22"/><path d="${SHIELD_PATH}" fill="none" stroke="#e9b93c" stroke-width="12"/>`;
}
/* Stemma dentro l'achievement di Robin S. Taylor (PNG 522×659, disegnato qui in coordinate 960×1212):
   scudo nuovo sopra quello originale, poi di nuovo la punta dell'elmo, il cercine col cimiero e il motto su un nastro Kenney.
   ovResto taglia via dall'originale il cimiero (braccio, giglio, cercine) e il cartiglio del motto.
   I lambrecchini rossi dell'achievement sono ritinti con la maschera del PNG derivato. */
function achievementFrame(o: {
  label: string;
  motto: string;
  /** What fills the mantling, over the whole drawing. */
  mantle: string;
  /** What is drawn on the shield, clipped to its shape. */
  shield: string;
  torse: Tincture | 'pari';
  /** What stands on the torse, which covers it from y 300 down. */
  crest: string;
  /** Where the drawing starts, for the tall crests. */
  top?: number;
  /** Everything around the shield in grey. */
  grey?: boolean;
}): string {
  const img = `<image href="${achievement}" width="960" height="1212"/>`,
    shield = 'M230 556 H734 V800 C734 965 610 1085 482 1138 C354 1085 230 965 230 800 Z',
    grey = o.grey ? ' filter="url(#ovGrey)"' : '',
    dark = o.grey ? ' filter="url(#ovDark)"' : '';
  const top = o.top ?? 165;
  return `<svg class="ov-arms" viewBox="0 ${top} 960 ${1260 - top}" role="img" aria-label="${esc(o.label)}">
    <defs><clipPath id="ovShield"><path d="${shield}"/></clipPath><clipPath id="ovHelm"><path d="M380 520 H585 L546 552 Q520 566 481 602 Q442 566 418 552 Z"/></clipPath><clipPath id="ovResto"><path d="M0 0 H350 V320 H605 V0 H960 V1112 H0 Z"/></clipPath><mask id="ovMantle" maskUnits="userSpaceOnUse" x="0" y="0" width="960" height="1212"><image href="${mantling}" width="960" height="1212"/></mask><filter id="ovGrey" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/></filter><filter id="ovDark" color-interpolation-filters="sRGB"><feColorMatrix values=".12 .3 .08 0 0 .12 .3 .08 0 0 .12 .3 .08 0 .02 0 0 0 1 0"/></filter></defs>
    <g clip-path="url(#ovResto)"><g${grey}>${img}</g><g mask="url(#ovMantle)">${o.mantle}</g></g>
    <g clip-path="url(#ovShield)">${o.shield}</g>
    <path d="${shield}" fill="none" stroke="#3a2a12" stroke-width="18"/><path d="${shield}" fill="none" stroke="${o.grey ? '#aeaeae' : '#e9b93c'}" stroke-width="10"/>
    <g clip-path="url(#ovHelm)"${grey}>${img}</g>
    ${o.crest}<image class="ov-torse" href="${torseOf(o.torse)}" x="358" y="296" width="244" height="50"/>
    <image href="${ribbon}" x="90" y="1072" width="780" height="180" preserveAspectRatio="none"${dark}/>
    <text x="480" y="1170" text-anchor="middle" font-size="${Math.min(54, 1060 / o.motto.length).toFixed(1)}" font-weight="700" fill="#fff1d2" stroke="${o.grey ? '#212121' : '#8e3f38'}" stroke-width="5" paint-order="stroke">${esc(o.motto)}</text></svg>`;
}

/* Sconfitta contro il computer: di nero, allo scheletro d'oro seduto ad annoiarsi, dallo stemma di Derry */
export const defeatSvg = () =>
  achievementFrame({
    label: 'Stemma della sconfitta: uno scheletro d’oro annoiato, su nero',
    motto: 'Gaudium Derriense',
    mantle: '<rect width="960" height="1212" fill="#9a9a9e"/>',
    shield: `<rect x="230" y="556" width="504" height="590" fill="${LOOKS.nero.hex}"/><image class="ov-skeleton" href="${skeleton}" x="352" y="612" width="260" height="432"/>`,
    torse: 'nero',
    crest: `<image href="${whiteFlag}" x="392" y="72" width="140" height="250"/>`,
    top: 60,
    grey: true
  });

/* Pareggio: partito di rosso e d'azzurro, i colori delle due squadre, a due mani che si stringono */
export const drawSvg = () => {
  const { rosso, azzurro } = LOOKS;
  return achievementFrame({
    label: 'Stemma del pareggio: due mani che si stringono, su rosso e azzurro',
    motto: 'Aequo Marte',
    mantle: `<rect width="480" height="1212" fill="${rosso.hex}"/><rect x="480" width="480" height="1212" fill="${azzurro.hex}"/>`,
    shield: `<rect x="230" y="556" width="252" height="590" fill="${rosso.hex}"/><rect x="482" y="556" width="252" height="590" fill="${azzurro.hex}"/><image class="ov-hands" href="${hands}" x="212" y="718" width="540" height="213"/>`,
    torse: 'pari',
    crest: `<image href="${feathers}" x="355" y="116" width="250" height="172"/><image href="${coronet}" x="378" y="223" width="204" height="97"/>`,
    top: 100
  });
};

/* Lo stemma di chi ha vinto; i lambrecchini hanno il colore del primo campo */
export function achievementSvg(side: Side): string {
  const fs = COMP[side].fields,
    count = fs.length as 1 | 2 | 4,
    K = chiefOf(side),
    nome = COMP[side].name;
  const spots = (
    {
      1: [[482, 805, 410]],
      2: [
        [362, 695, 190],
        [372, 905, 170],
        [602, 695, 190],
        [592, 905, 170]
      ],
      4: [
        [358, 675, 165],
        [606, 675, 165],
        [376, 905, 150],
        [588, 905, 150]
      ]
    } satisfies Record<number, Spot[]>
  )[count];
  const area = (
    {
      1: [[230, 556, 504, 590]],
      2: [
        [230, 556, 252, 590],
        [482, 556, 252, 590]
      ],
      4: [
        [230, 556, 252, 239],
        [482, 556, 252, 239],
        [230, 795, 252, 350],
        [482, 795, 252, 350]
      ]
    } satisfies Record<number, Area[]>
  )[count];
  const cut = { 1: '', 2: 'M482 556 V1138', 4: 'M482 556 V1138 M230 795 H734' }[count];
  /* con il capo, campi e figure scendono sotto la fascia (da y 661) */
  const low = (y: number) => (K ? 661 + (y - 556) * 0.82 : y);
  return achievementFrame({
    label: 'Stemma di ' + nome,
    motto: nome,
    mantle: `<rect width="960" height="1212" fill="${LOOKS[fs[0].bg].hex}"/>`,
    torse: fs[0].bg,
    crest: `<image href="${crown}" x="361" y="204" width="238" height="109"/>`,
    shield: `${fs
      .map((f, i) => {
        const [x, y, w, h] = area[i];
        return `<rect x="${x}" y="${low(y)}" width="${w}" height="${h}" fill="${LOOKS[f.bg].hex}"/>`;
      })
      .join('')}${spots
      .map(([x, y, z], k) => {
        const cx = K ? 482 + (x - 482) * 0.92 : x,
          cy = low(y),
          s = K ? z * 0.84 : z,
          f = fs[Math.floor((k * fs.length) / spots.length)];
        // large on the screen: the vector drawing, stretched to the square like the PNG tokens
        return `<image preserveAspectRatio="none" href="${tokenSvgUrl(drawingOf(f.cre, f.donna), f.animal)}" x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}"/>`;
      })
      .join(
        ''
      )}<path d="${cut.replace('795', String(low(795)))}" stroke="#3a2a12" stroke-width="6"/>${K ? `<g transform="translate(138.4 505.6) scale(2.291 1.94)">${band(K)}</g>` : ''}`
  });
}
