// Pure helpers for laying out a mushaf page: split verses by surah and format verse markers.

/** Split a page's verses into consecutive surah groups. `startsHere` = the surah begins on this page. */
export function groupBySurah(items) {
  const groups = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.chapter === item.chapter) last.items.push(item);
    else groups.push({ chapter: item.chapter, startsHere: item.verse === 1, items: [item] });
  }
  return groups;
}

/** Basmala is printed before every surah except Al-Fatiha (it is verse 1 there) and At-Tawba. */
export function showBasmala(chapter) {
  return chapter !== 1 && chapter !== 9;
}

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';

export function toArabicIndic(n) {
  return String(n).replace(/\d/g, (d) => ARABIC_INDIC[Number(d)]);
}

export function verseMarker(n) {
  return `﴿${toArabicIndic(n)}﴾`;
}
