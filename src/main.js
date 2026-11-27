import './style.css';
import gsap from 'gsap';

import home from './views/home.js';
import carte from './views/carte.js';
import hotesse from './views/hotesse.js';
import visite from './views/visite.js';
import { brand } from './data/site.js';
import { createAmbient } from './lib/ambient.js';

const views = { accueil: home, carte, hotesse, visite };

const hosts = document.getElementById('views');
const nav = document.getElementById('nav');
const tabsEl = document.querySelector('.tabs');
const pill = document.querySelector('.tab-pill');
const sheet = document.getElementById('sheet');
const burger = document.getElementById('burger');
const boot = document.getElementById('boot');
const chip = document.getElementById('openChip');

const cache = new Map();
let currentName = null;
let token = 0;
let pendingSection = null;
let warmPromise = null;

/* ---------------------------------------------------------------- nav pill */
function movePill(name) {
  const link = tabsEl?.querySelector(`[data-tab="${name}"]`);
  if (!link || !pill) return;
  pill.style.width = `${link.offsetWidth}px`;
  pill.style.transform = `translateX(${link.offsetLeft - 5}px)`;
}

function syncNav(name) {
  document.querySelectorAll('[data-tab]').forEach((a) => {
    a.classList.toggle('is-active', a.dataset.tab === name);
    if (a.dataset.tab === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  movePill(name);
  const titles = {
    accueil: `${brand.name} — ${brand.tagline}`,
    carte: `La Carte — ${brand.name}`,
    hotesse: `Nekomi, l’hôtesse — ${brand.name}`,
    visite: `Visite & horaires — ${brand.name}`,
  };
  document.title = titles[name] || brand.name;
}

/* ------------------------------------------------------------- open status */
function openStatus() {
  if (!chip) return null;
  const now = new Date();
  const day = now.getDay(); // 0 sun
  const row = brand.hours[day === 0 ? 3 : day === 5 ? 1 : day === 6 ? 2 : 0];
  const toMin = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h === 0 && m === 0 ? 24 * 60 : h * 60 + m;
  };
  const mins = now.getHours() * 60 + now.getMinutes();
  const open = toMin(row.open);
  const close = toMin(row.close);
  return { isOpen: mins >= open && mins < close, close: row.close, open: row.open };
}

function paintChip() {
  const s = openStatus();
  if (!s || !chip) return;
  chip.classList.toggle('is-closed', !s.isOpen);
  chip.querySelector('b').textContent = s.isOpen ? 'Ouvert' : 'Fermé';
  chip.querySelector('span').textContent = s.isOpen ? `jusqu’à ${s.close}` : `ouvre à ${s.open}`;
}

/* -------------------------------------------------------------------- router */
function routeFromHash() {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
  return views[raw] ? raw : 'accueil';
}

async function show(name) {
  name = views[name] ? name : 'accueil';
  if (name === currentName) return;

  const myToken = ++token;

  const prev = cache.get(currentName);
  if (prev) {
    prev.api?.pause?.();
    prev.el.classList.remove('is-active');
  }

  currentName = name;
  syncNav(name);
  closeSheet();

  let entry = cache.get(name);

  if (!entry && name === 'carte' && warmPromise) {
    entry = await warmPromise;
    if (myToken !== token) return;
  }

  if (!entry) {
    const el = document.createElement('section');
    el.className = 'view';
    el.dataset.view = name;
    el.setAttribute('aria-label', name);
    hosts.appendChild(el);

    try {
      const api = await views[name].mount(el, gsap);
      entry = { el, api };
      cache.set(name, entry);
    } catch (e) {
      console.error(`[view:${name}]`, e);
      el.innerHTML = `<div class="view-inner" style="padding:120px 24px"><h1 class="display" style="font-size:40px">Un instant.</h1><p class="lede">Cette page n’a pas pu s’ouvrir. Rechargez le site.</p></div>`;
      entry = { el, api: {} };
      cache.set(name, entry);
    }

    if (myToken !== token) {
      // the visitor moved on while this page was being built
      return;
    }
  }

  entry.el.classList.add('is-active');
  entry.api?.resume?.();
  entry.el.scrollTop = entry.el.dataset.visited ? entry.el.scrollTop : 0;
  entry.el.dataset.visited = '1';

  gsap.fromTo(entry.el, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });

  if (name === 'carte' && pendingSection) {
    const section = pendingSection;
    pendingSection = null;
    setTimeout(() => entry.api?.goToSection?.(section), 420);
  }
}

function go(name) {
  if (location.hash === `#/${name}`) return;
  location.hash = `#/${name}`;
}

window.addEventListener('hashchange', () => show(routeFromHash()));

/* --------------------------------------------------------------- mobile sheet */
function closeSheet() {
  if (!sheet || sheet.hidden) return;
  sheet.hidden = true;
  burger?.setAttribute('aria-expanded', 'false');
}

burger?.addEventListener('click', () => {
  const open = sheet.hidden;
  sheet.hidden = !open;
  burger.setAttribute('aria-expanded', String(open));
});

sheet?.addEventListener('click', (e) => {
  if (e.target.closest('a')) closeSheet();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSheet();
});

/* ---------------------------------------------------------------- chrome */
let ticking = false;
hosts.addEventListener(
  'scroll',
  (e) => {
    const el = e.target;
    if (!el.classList?.contains('view')) return;
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      nav.classList.toggle('is-stuck', el.scrollTop > 12);
      ticking = false;
    });
  },
  true
);

window.addEventListener('resize', () => {
  if (currentName) movePill(currentName);
});

window.addEventListener('load', () => {
  if (currentName) movePill(currentName);
});

/* --------------------------------------------------------------- global api */
window.ARV = {
  go,
  goToSection(section) {
    pendingSection = section;
    if (currentName === 'carte') {
      cache.get('carte')?.api?.goToSection?.(section);
      pendingSection = null;
    } else {
      go('carte');
    }
  },
};

/* ------------------------------------------------------------------- start */
const ambientCanvas = document.getElementById('ambient');
if (ambientCanvas) {
  try {
    createAmbient(ambientCanvas);
  } catch (e) {
    console.warn('[ambient] 3d unavailable', e);
    ambientCanvas.style.display = 'none';
  }
}

paintChip();
setInterval(paintChip, 60_000);

show(routeFromHash()).then(() => {
  movePill(currentName);
  setTimeout(() => {
    boot.classList.add('is-done');
    document.body.classList.add('is-ready');
  }, 500);
});

// warm the heaviest page in the background so the first visit is instant
function warmCarte() {
  if (warmPromise) return warmPromise;
  if (cache.has('carte')) {
    warmPromise = Promise.resolve(cache.get('carte'));
    return warmPromise;
  }
  warmPromise = (async () => {
    const el = document.createElement('section');
    el.className = 'view';
    el.dataset.view = 'carte';
    el.setAttribute('aria-label', 'carte');
    hosts.appendChild(el);
    try {
      const api = await carte.mount(el, gsap);
      const entry = { el, api };
      cache.set('carte', entry);
      api.pause?.();
      return entry;
    } catch (e) {
      console.warn('[warm] carte failed', e);
      el.remove();
      warmPromise = null;
      return null;
    }
  })();
  return warmPromise;
}

setTimeout(() => {
  if ('requestIdleCallback' in window) requestIdleCallback(warmCarte, { timeout: 4000 });
  else warmCarte();
}, 2600);
