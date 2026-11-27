import { spreads } from '../data/site.js';
import { createBook } from '../lib/book.js';

const markup = `
<div class="view-inner">
  <div class="carte-wrap">
    <header class="carte-top">
      <div>
        <span class="eyebrow">La carte</span>
        <h1>Tournez les pages, <em>comme au comptoir.</em></h1>
      </div>
      <div class="hint">
        <kbd>←</kbd><kbd>→</kbd> ou glissez le doigt
      </div>
    </header>

    <div class="book-stage" id="bookStage">
      <div class="book-loading" id="bookLoading">Impression de la carte…</div>
      <div class="book-nav">
        <button class="book-arrow" id="bookPrev" aria-label="Page précédente">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M15 5 8 12l7 7"/></svg>
        </button>
        <button class="book-arrow" id="bookNext" aria-label="Page suivante">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="m9 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>

    <div class="carte-bottom" id="carteDots">
      ${spreads.map((s, i) => `<button class="dot${i === 0 ? ' is-active' : ''}" data-spread="${i}"><i></i>${s.label}</button>`).join('')}
    </div>
  </div>
</div>
`;

export default {
  id: 'carte',
  async mount(root, gsap) {
    root.innerHTML = markup;

    const stage = root.querySelector('#bookStage');
    const loading = root.querySelector('#bookLoading');
    const prevBtn = root.querySelector('#bookPrev');
    const nextBtn = root.querySelector('#bookNext');
    const dots = [...root.querySelectorAll('.dot')];

    let book = null;
    let destroyed = false;

    const paint = (index) => {
      dots.forEach((d, i) => d.classList.toggle('is-active', i === index));
      prevBtn.disabled = index === 0;
      nextBtn.disabled = index >= spreads.length - 1;
    };

    try {
      book = await createBook(stage, {
        onSpread: (index) => {
          paint(index);
          gsap.fromTo(
            dots[index],
            { scale: 0.96 },
            { scale: 1, duration: 0.4, ease: 'back.out(2)' }
          );
        },
      });
      if (destroyed) {
        book.destroy();
        return { destroy() {} };
      }
      loading.classList.add('is-done');
      paint(0);
    } catch (e) {
      console.error('[book] failed', e);
      loading.textContent = 'La carte n’a pas pu être imprimée — rechargez la page.';
    }

    const onPrev = () => book?.prev();
    const onNext = () => book?.next();
    prevBtn.addEventListener('click', onPrev);
    nextBtn.addEventListener('click', onNext);

    const onDot = (e) => {
      const i = Number(e.currentTarget.dataset.spread);
      book?.goToSpread(i);
    };
    dots.forEach((d) => d.addEventListener('click', onDot));

    const keyHandler = (e) => {
      if (e.key === 'ArrowRight') book?.next();
      if (e.key === 'ArrowLeft') book?.prev();
    };
    window.addEventListener('keydown', keyHandler);

    gsap.fromTo(
      root.querySelectorAll('.carte-top > *, .carte-bottom'),
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out', delay: 0.1 }
    );

    return {
      goToSection(id) {
        return book ? book.goToSection(id) : false;
      },
      pause() {
        book?.pause();
      },
      resume() {
        book?.resume();
      },
      destroy() {
        destroyed = true;
        book?.destroy();
        prevBtn.removeEventListener('click', onPrev);
        nextBtn.removeEventListener('click', onNext);
        dots.forEach((d) => d.removeEventListener('click', onDot));
        window.removeEventListener('keydown', keyHandler);
      },
    };
  },
};
