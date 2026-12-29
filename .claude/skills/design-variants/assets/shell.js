/*
 * The comparison page: toggles, variant tabs, phone frames, "Pick this". The mockup fills in `Mock` and never touches the page itself.
 *
 *   Mock.toggles   [{ key, label, options: [[value, label]], get(), set(v) }]   e.g. theme, language
 *   Mock.dark()    is the mockup dark now? (colours the page around it)
 *   Mock.style()   CSS variables for every phone, e.g. "--ink:#fff;--ground:#000"
 *   Mock.variants  [{ id, name, idea, refs?, baseline?, render(ui) → HTML string }]. baseline: own tab, left out of Compare.
 *                  refs: [[label, url]], shown as "Inspired by" links
 *   Mock.act       { name(data, ui, el) }  runs on a click on [data-act=name]; `data` is the element's dataset
 *   Mock.input     { name(value, data, ui) }  runs on typing in [data-input=name]
 *   Mock.draw()    redraw after a change outside act/input (timers, drags)
 *
 * State shared by all variants belongs in the mockup's own store, so a change in one shows in the others. `ui` is one
 * variant's own object (page stack, open sheet). Redraws patch the DOM in place, so CSS transitions, focus and scroll
 * survive; give an element data-key to have it replaced, and its enter animation played, when the key changes.
 */
(() => {
  const M = window.Mock = { toggles: [], variants: [], act: {}, input: {}, dark: () => false, style: () => '', draw, start, scaleOf };
  const uis = {}, scrolls = {};
  let view = 'all', picked = null, title = '', scale = 1;
  const FRAME = 404, GAP = 28, SIDE = 20;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const seg = (kind, value, opts) => `<div class="sh-seg" role="group">${opts.map(([v, l]) =>
    `<button data-sh="${kind}" data-v="${esc(v)}" aria-pressed="${v === value}">${esc(l)}</button>`).join('')}</div>`;
  const ui = (id) => (uis[id] ??= { id, stack: [] });
  /** On-screen size of one mockup pixel: divide pointer distances by it. */
  function scaleOf() { return scale; }

  function start(name) {
    title = name;
    const q = new URLSearchParams(location.search);
    if (q.get('view')) view = q.get('view');
    else if (innerWidth < 2 * FRAME) view = M.variants[0].id;
    draw();
  }

  function draw() {
    const compare = M.variants.filter((v) => !v.baseline);
    const shown = view === 'all' ? compare : M.variants.filter((v) => v.id === view);
    const fit = (innerWidth - 2 * SIDE - (shown.length - 1) * GAP) / (shown.length * FRAME);
    scale = Math.max(shown.length > 1 ? 0.72 : 0.5, Math.min(1, fit));
    document.body.classList.toggle('sh-dark', !!M.dark());
    const next = document.createElement('div');
    next.innerHTML = `<header class="sh-top"><h1>${esc(title)}</h1>
      ${M.toggles.map((t) => `<div class="sh-tog">${esc(t.label)}${seg(`t:${t.key}`, t.get(), t.options)}</div>`).join('')}
      ${seg('view', view, [['all', 'Compare'], ...M.variants.map((v) => [v.id, v.baseline ? v.name : v.id])])}</header>
      <main class="sh-stage">${shown.map((v) => `<section class="sh-col${picked === v.id ? ' sh-picked' : ''}" data-key="col-${v.id}" style="width:${FRAME * scale}px">
        <div class="sh-cap"><h2>${v.baseline ? '' : `${esc(v.id)}. `}${esc(v.name)}</h2><p>${esc(v.idea)}${v.refs?.length ? `<span class="sh-refs">Inspired by ${v.refs.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(l)}</a>`).join(', ')}</span>` : ''}</p>
        ${v.baseline ? '' : `<button class="sh-pick" data-sh="pick" data-v="${v.id}">${picked === v.id ? 'Picked' : 'Pick this'}</button>`}</div>
        <div class="sh-frame" style="zoom:${scale}"><div class="phone" data-variant="${v.id}" style="${esc(M.style(v))}">${v.render(ui(v.id))}</div></div></section>`).join('')}</main>
      ${picked ? `<div class="sh-note" role="status">Picked ${esc(picked)}. Now tell Claude in the chat.</div>` : ''}`;
    morph($('#shell'), next);
    for (const el of document.querySelectorAll('[data-scroll]')) {
      const k = scrollKey(el);
      if (!el.shRestored) { el.shRestored = true; el.scrollTop = scrolls[k] ?? 0; }
    }
  }
  const scrollKey = (el) => `${el.closest('.phone')?.dataset.variant}/${el.dataset.scroll}`;

  /** Make `a`'s children match `b`'s, keeping every node that is still the same element. */
  function morph(a, b) {
    const want = [...b.childNodes];
    want.forEach((n, i) => {
      const o = a.childNodes[i];
      if (!o) return a.append(n);
      const same = o.nodeType === n.nodeType && o.nodeName === n.nodeName && o.dataset?.key === n.dataset?.key;
      if (!same) return o.replaceWith(n);
      if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
      for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
      if (o.nodeName === 'INPUT') { if (o !== document.activeElement || n.dataset.live !== undefined) o.value = n.getAttribute('value') ?? ''; }
      else morph(o, n);
    });
    while (a.childNodes.length > want.length) a.lastChild.remove();
  }

  document.addEventListener('click', (e) => {
    const sh = e.target.closest('[data-sh]');
    if (sh) {
      const { sh: kind, v } = sh.dataset;
      if (kind === 'view') view = v;
      else if (kind === 'pick') { picked = v; window.brainstorm?.send({ type: 'choice', choice: v, name: M.variants.find((x) => x.id === v).name }); } // only events with `choice` are saved
      else M.toggles.find((t) => `t:${t.key}` === kind).set(v);
      return draw();
    }
    const el = e.target.closest('[data-act]');
    const phone = el?.closest('.phone');
    if (!phone || el.disabled) return;
    const fn = M.act[el.dataset.act];
    if (!fn) return console.error(`No Mock.act.${el.dataset.act}`);
    fn(el.dataset, ui(phone.dataset.variant), el);
    draw();
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]');
    if (!el) return;
    M.input[el.dataset.input](el.value, el.dataset, ui(el.closest('.phone').dataset.variant));
    draw();
  });
  document.addEventListener('scroll', (e) => { if (e.target.dataset?.scroll !== undefined) scrolls[scrollKey(e.target)] = e.target.scrollTop; }, true);
  addEventListener('resize', () => M.variants.length && draw());
})();
