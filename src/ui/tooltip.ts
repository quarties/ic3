import type { TooltipModel } from './format';

export interface Tooltip {
  /** Show the tooltip on hover over `target`, with its `data-tip`: a text or a TooltipModel in JSON. */
  attach(target: HTMLElement): void;
  /** Hide the tooltip if it shows for `target`. Call it before `target` leaves the page. */
  release(target: HTMLElement): void;
}

/** Elements of a TooltipModel. Only textContent: texts from the API are data, never HTML. */
function render(doc: Document, model: TooltipModel): HTMLElement[] {
  const node = (tag: string, className: string, ...children: (Node | string)[]) => {
    const el = doc.createElement(tag);
    el.className = className;
    el.append(...children);
    return el;
  };
  const row = (cell: 'th' | 'td', values: (string | number)[]) =>
    node('tr', '', ...values.map((v) => node(cell, '', String(v))));

  const legs = model.legs.map((leg) => {
    const box = node('div', 'ic3-leg');
    if (leg.title) box.append(node('div', 'ic3-title', leg.title));
    box.append(node('div', 'ic3-sec', `Zwykłe ${leg.free}`));
    if (leg.rows.length) {
      const head = row('th', ['', ...leg.columns]);
      const body = leg.rows.map((r) => row('td', [r.label, ...r.cells.map((n) => n || '–')]));
      box.append(node('table', '', head, ...body));
    }
    if (leg.special) {
      box.append(node('div', 'ic3-sec', `Specjalne ${leg.special}`), node('div', 'ic3-items', leg.types.join(' · ')));
    }
    return box;
  });
  return [...legs, node('div', 'ic3-time', model.time)];
}

/** Tooltip in <body>. The native `title` attribute does not show on ebilet.intercity.pl. */
export function createTooltip(doc: Document = document, win: Window = window): Tooltip {
  let el: HTMLDivElement | null = null;
  /** The element that the tooltip shows for now. */
  let owner: HTMLElement | null = null;

  function show(target: HTMLElement) {
    const text = target.dataset.tip;
    if (!text) return;
    if (!el) {
      el = doc.createElement('div');
      el.className = 'ic3-tip';
      doc.body.appendChild(el);
    }
    owner = target;
    if (text.startsWith('{')) el.replaceChildren(...render(doc, JSON.parse(text) as TooltipModel));
    else el.textContent = text;
    el.style.display = 'block';
    const r = target.getBoundingClientRect();
    let top = r.bottom + 6;
    if (top + el.offsetHeight > win.innerHeight - 8) top = r.top - el.offsetHeight - 6;
    el.style.left = `${Math.max(8, Math.min(r.left, win.innerWidth - el.offsetWidth - 8))}px`;
    el.style.top = `${Math.max(8, top)}px`;
  }

  function hide() {
    owner = null;
    if (el) el.style.display = 'none';
  }

  return {
    attach(target) {
      target.addEventListener('mouseenter', () => show(target));
      target.addEventListener('mouseleave', hide);
    },
    release(target) {
      if (owner === target) hide();
    },
  };
}
