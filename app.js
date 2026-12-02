'use strict';

const finder = document.querySelector('#finder');
const help = document.querySelector('#key-help');
const search = finder.querySelector('input');
const matches = [...finder.querySelectorAll('.match')];
const viewer = document.querySelector('#viewer');
const rows = [...document.querySelectorAll('[data-project]')];
const rail = document.querySelector('.rail');
const picker = document.querySelector('.picker-toggle');
const mobile = matchMedia('(max-width: 680px)');
const previews = new Map();
let chosen = '';
let currentMatch = 0;
let visibleMatches = matches;

if (viewer) {
  const first = viewer.firstElementChild;
  previews.set(first.dataset.slug, first.cloneNode(true));
  for (const template of document.querySelectorAll('template[id^="preview-"]')) {
    const card = template.content.firstElementChild;
    previews.set(card.dataset.slug, card);
  }
}

function setPicker(open) {
  if (!picker) return;
  rail.classList.toggle('open', open);
  picker.setAttribute('aria-expanded', String(open));
}

function choose(slug, updateAddress = true) {
  const item = rows.find(row => row.dataset.project === slug);
  if (!item || !previews.has(slug)) return;
  if (viewer.firstElementChild.dataset.slug !== slug) {
    viewer.replaceChildren(previews.get(slug).cloneNode(true));
  }
  chosen = slug;
  for (const row of rows) {
    if (row === item) row.setAttribute('aria-current', 'true');
    else row.removeAttribute('aria-current');
  }
  const title = viewer.querySelector('h2').textContent;
  document.querySelector('#announcement').textContent = 'Selected project: ' + title;
  if (updateAddress) {
    const address = new URL(location.href);
    if (slug === rows[0].dataset.project) address.searchParams.delete('project');
    else address.searchParams.set('project', slug);
    history.replaceState(null, '', address);
  }
}

function chooseFromAddress() {
  const query = new URL(location.href).searchParams.get('project');
  choose(previews.has(query) ? query : rows[0].dataset.project, false);
}

if (viewer) {
  chooseFromAddress();
  window.addEventListener('popstate', chooseFromAddress);
  picker.addEventListener('click', () => setPicker(!rail.classList.contains('open')));
  for (const row of rows) {
    row.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      // Keyboard activation follows the native link. A pointer click previews the record.
      if (event.detail === 0) return;
      event.preventDefault();
      choose(row.dataset.project);
      if (mobile.matches) {
        setPicker(false);
        picker.focus({preventScroll: true});
      }
    });
  }
  mobile.addEventListener('change', () => setPicker(false));
}

const views = {
  airframe: ['/assets/quadrotor.webp', 'Concept illustration of the four-rotor airframe.', 'Airframe concept'],
  station: ['/assets/ground-station.webp', 'Original Windows Forms ground-station window with a closed port and an empty receive pane.', 'Ground station · port closed'],
};
document.addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (!button) return;
  const figure = button.closest('figure');
  const image = figure.querySelector('img');
  const [src, alt, caption] = views[button.dataset.view];
  image.src = src;
  image.alt = alt;
  figure.querySelector('[data-caption]').textContent = caption;
  figure.classList.toggle('original', button.dataset.view === 'station');
  for (const option of figure.querySelectorAll('[data-view]')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
});

function markResult(index, scroll = false) {
  currentMatch = index;
  for (const match of matches) match.classList.remove('is-current');
  const result = visibleMatches[index];
  if (!result) return;
  result.classList.add('is-current');
  if (scroll) result.scrollIntoView({block: 'nearest'});
}

function filterResults() {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  visibleMatches = matches.filter(match => {
    const text = [match.innerText, match.textContent, match.dataset.terms, match.pathname]
      .join(' ').toLowerCase();
    const show = words.every(word => text.includes(word));
    match.hidden = !show;
    return show;
  });
  const count = visibleMatches.length;
  finder.querySelector('.empty').hidden = count !== 0;
  finder.querySelector('.result-count').textContent = count + (count === 1 ? ' project' : ' projects');
  markResult(0);
}

function openFinder() {
  if (help.open || finder.open) return;
  search.value = '';
  finder.showModal();
  filterResults();
  search.focus();
}
for (const trigger of document.querySelectorAll('[data-find]')) trigger.addEventListener('click', openFinder);
for (const trigger of document.querySelectorAll('[data-help]')) trigger.addEventListener('click', () => help.showModal());
for (const button of document.querySelectorAll('[data-dismiss]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}
for (const dialog of [finder, help]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}
search.addEventListener('input', filterResults);
for (const match of matches) {
  match.addEventListener('focus', () => markResult(visibleMatches.indexOf(match)));
}

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  const key = event.key;
  if (finder.open) {
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (visibleMatches.length) {
        const delta = key === 'ArrowDown' ? 1 : -1;
        const index = (currentMatch + delta + visibleMatches.length) % visibleMatches.length;
        markResult(index, true);
        if (event.target !== search) visibleMatches[index].focus();
      }
    } else if (key === 'Enter' && event.target === search) {
      event.preventDefault();
      visibleMatches[currentMatch]?.click();
    }
    return;
  }
  if (help.open || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
  if (key === '/' || key === '?') {
    event.preventDefault();
    if (key === '/') openFinder();
    else help.showModal();
    return;
  }
  if (!viewer || (mobile.matches && !rail.classList.contains('open'))) return;
  const index = rows.findIndex(row => row.dataset.project === chosen);
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault();
    const delta = key === 'ArrowDown' ? 1 : -1;
    const target = rows[(index + delta + rows.length) % rows.length];
    choose(target.dataset.project);
    target.focus();
  } else if (key === 'Enter' && !event.target.closest('a,button')) {
    event.preventDefault();
    rows[index].click();
  }
});

// Rounded means from the seeded NumPy replication linked beside the experiment.
const sharpe = {
  1: ['−0.01', '+0.01'], 4: ['+1.05', '−0.02'],
  16: ['+1.78', '−0.01'], 64: ['+2.36', '−0.03'],
};
for (const button of document.querySelectorAll('[data-pool]')) {
  button.addEventListener('click', () => {
    const [train, test] = sharpe[button.dataset.pool];
    document.querySelector('#train-sharpe').textContent = train;
    document.querySelector('#test-sharpe').textContent = test;
    for (const option of document.querySelectorAll('[data-pool]')) {
      option.setAttribute('aria-pressed', String(option === button));
    }
  });
}

if (typeof finder.showModal === 'function') document.documentElement.classList.add('enhanced');
