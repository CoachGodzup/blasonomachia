/* The title page: the way into the editor or straight into a battle, plus sound and difficulty. */
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/pavilion.css';
import '../styles/components.css';
import '../styles/menu.css';
import { T, initLanguage, translatePage } from '../i18n/index.ts';
import { initAudio } from '../shared/audio.ts';
import { initDifficulty } from '../shared/difficulty.ts';
import { drawIcons } from '../shared/icons.ts';

/* Links made when the editor was index.html still carry the shield here */
if (/[#&](stemma|seed)=/.test(location.hash)) location.replace('scudo.html' + location.search + location.hash);

translatePage(T.page.menuTitle);
initLanguage();
drawIcons();
initAudio();
initDifficulty();
