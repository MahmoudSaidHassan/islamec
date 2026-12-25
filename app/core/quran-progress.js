// Mushaf reading progress: two pages a day, progress-based (a missed day waits, it is never skipped).
// All functions are pure and return new state objects.

export const TOTAL_PAGES = 604;
const PAGES_PER_DAY = 2;

export function initialState() {
  return { page: 1, khatmat: 0, lastDoneKey: null };
}

/** The page numbers to read now: the current page and the next one when it exists. */
export function pagesToRead(state) {
  const pages = [];
  for (let p = state.page; p < state.page + PAGES_PER_DAY && p <= TOTAL_PAGES; p++) pages.push(p);
  return pages;
}

/** Mark today's pages as read; wraps into a new khatma after page 604. */
export function markDone(state, dayKey) {
  let page = state.page + pagesToRead(state).length;
  let khatmat = state.khatmat;
  if (page > TOTAL_PAGES) {
    page = 1;
    khatmat += 1;
  }
  return { page, khatmat, lastDoneKey: dayKey };
}

/** Jump to a page; anything that is not an integer in 1..604 leaves the state untouched. */
export function setPage(state, value) {
  if (!Number.isInteger(value) || value < 1 || value > TOTAL_PAGES) return state;
  return { ...state, page: value };
}

/** Whole-number percentage of the current khatma already read. */
export function progressPercent(state) {
  return Math.round(((state.page - 1) / TOTAL_PAGES) * 100);
}
