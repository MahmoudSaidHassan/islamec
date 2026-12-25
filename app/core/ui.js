// Tiny DOM helpers shared by the shell and the cards. No framework.

/** el('div', { class: 'x', text: '…', onClick: fn }, ...children) */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** A card frame: returns { root, body, actions }; `actions` is the header slot after the title. */
export function card({ id, title, actions = [] }) {
  const body = el('div', { class: 'card-body' });
  const actionsEl = el('div', { class: 'card-actions' }, ...actions);
  const root = el(
    'section',
    { class: 'card', id: `card-${id}` },
    el('div', { class: 'card-head' }, el('h2', { class: 'card-title', text: title }), actionsEl),
    body,
  );
  return { root, body, actions: actionsEl };
}

/**
 * Day navigation for date-based cards: ‹ label › . `onChange(newOffset)` is called on each click.
 * Returns the elements to drop into a card's `actions` slot.
 */
export function dayNav(offset, label, onChange) {
  return [
    button('›', () => onChange(offset + 1), { kind: 'icon', title: 'اليوم التالي' }),
    el('span', { class: 'day-nav-label', text: label }),
    button('‹', () => onChange(offset - 1), { kind: 'icon', title: 'اليوم السابق' }),
  ];
}

export function collapsible(label, contentEl, { open = false } = {}) {
  return el('details', { class: 'collapsible', open }, el('summary', { text: label }), el('div', { class: 'collapsible-body' }, contentEl));
}

export function button(label, onClick, { kind = 'default', title } = {}) {
  return el('button', { class: `btn btn-${kind}`, type: 'button', onClick, title }, label);
}

export function toast(text, ms = 2600) {
  let host = document.getElementById('toast-host');
  if (!host) {
    host = el('div', { id: 'toast-host' });
    document.body.append(host);
  }
  const t = el('div', { class: 'toast', text });
  host.append(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 300);
  }, ms);
}

/** Add a stylesheet once (cards bring their own CSS). */
export function ensureStylesheet(href) {
  const url = String(href);
  if ([...document.styleSheets].some((s) => s.href === url)) return;
  if (document.querySelector(`link[href="${url}"]`)) return;
  document.head.append(el('link', { rel: 'stylesheet', href: url }));
}
