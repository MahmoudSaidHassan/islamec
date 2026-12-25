// Every card the app knows about, in default order. To add a feature: create app/cards/<name>/index.js
// following the card contract (see core/registry.js) and add one import + one entry here.
import duas from './duas/index.js';
import quran from './quran/index.js';
import hadith from './hadith/index.js';

export const cards = [duas, quran, hadith];
