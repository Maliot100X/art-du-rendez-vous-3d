import { brand, stats, houseRules } from '../data/site.js';
import { createHeroScene } from '../lib/hero3d.js';

const markup = `
<div class="view-inner">
  <section class="hero" id="hero">
    <div class="hero-photo" aria-hidden="true">
      <img src="/img/hero-bar.webp" alt="" fetchpriority="high" />
    </div>
    <div class="hero-haze" aria-hidden="true"></div>

    <div class="hero-copy">
      <span class="eyebrow">${brand.address} · depuis ${brand.founded}</span>
      <h1 class="hero-title">
        <span class="line"><span>Le café</span></span>
        <span class="line"><span>comme un</span></span>
        <span class="line"><span><em>rendez-vous.</em></span></span>
      </h1>

      <div class="hero-sub">
        <p class="lede">
          Un café-bar de quartier, torréfaction maison, bières belges et vins au verre.
          Trente-deux places, une terrasse chauffée, et une carte qui se feuillette comme un livre.
        </p>
      </div>

      <div class="hero-actions">
        <a class="btn btn-solid" href="#/carte"><span>Ouvrir la carte</span></a>
        <a class="btn btn-ghost" href="#/hotesse"><span>Parler à l’hôtesse</span></a>
      </div>

      <div class="hero-meta">
        ${stats
          .map(
            (s) => `<div><b>${s.value}</b><span>${s.label}</span></div>`
          )
          .join('')}
      </div>
    </div>

    <div class="hero-stage" id="heroStage" aria-hidden="true">
      <div class="stage-caption"><b>La tasse</b>porcelaine · temps réel</div>
    </div>

    <div class="scroll-cue"><span>Faites défiler</span><i></i></div>
  </section>

  <div class="band" aria-hidden="true">
    <div class="band-track">
      ${Array.from({ length: 2 })
        .map(
          () =>
            `<span>Torréfaction maison</span><span>Bières belges</span><span>Terrasse chauffée</span><span>Ouvert dès 7h30</span><span>Depuis ${brand.founded}</span>`
        )
        .join('')}
    </div>
  </div>

  <div class="home-body">
    <section class="block">
      <div class="block-head reveal">
        <div>
          <span class="eyebrow">Trois raisons d’entrer</span>
          <h2>Le comptoir, la salle, la terrasse.</h2>
        </div>
        <p>
          On commande au comptoir, on s’assoit où l’on veut. Le matin pour le café,
          le midi pour un verre, le soir pour rester un peu plus longtemps.
        </p>
      </div>

      <div class="cards">
        <article class="card reveal" data-tilt>
          <span class="num">01</span>
          <img src="/img/espresso.webp" alt="Expresso avec latte art sur un comptoir de marbre vert" loading="lazy" />
          <h3>Le café</h3>
          <p>Torréfié chez nous tous les mardis. Expresso, latte, cappuccino chantilly — et un irish coffee pour les jours gris.</p>
        </article>
        <article class="card reveal" data-tilt>
          <span class="num">02</span>
          <img src="/img/drinks.webp" alt="Trois boissons de la maison sur un plateau doré" loading="lazy" />
          <h3>Le bar</h3>
          <p>Quatorze bières, trois vins au verre, sept liqueurs. L’apéritif commence à 17h et vient avec trois olives.</p>
        </article>
        <article class="card reveal" data-tilt>
          <span class="num">03</span>
          <img src="/img/interior.webp" alt="Salle du café à l’heure dorée" loading="lazy" />
          <h3>La maison</h3>
          <p>Trente-deux places, des tables de marbre, du laiton et des journaux. Personne ne vous presse.</p>
        </article>
      </div>
    </section>

    <section class="block">
      <div class="split">
        <div class="split-media reveal">
          <img src="/img/interior.webp" alt="Intérieur chaleureux de l’Art du Rendez-Vous" loading="lazy" />
        </div>
        <div class="split-copy reveal">
          <span class="eyebrow">La salle</span>
          <h3>Un endroit où l’on reste plus longtemps que prévu.</h3>
          <p class="lede">
            Lumière basse, boiseries vertes, un long comptoir en laiton. On y vient pour un
            expresso de trois euros et on y reste pour la conversation.
          </p>
          <blockquote class="quote">« ${brand.lines[1]} »</blockquote>
          <div class="hero-actions">
            <a class="btn btn-ghost" href="#/visite"><span>Horaires & adresse</span></a>
          </div>
        </div>
      </div>
    </section>

    <section class="block">
      <div class="block-head reveal">
        <div>
          <span class="eyebrow">La maison, en quatre lignes</span>
          <h2>Ce que nous demandons, et rien de plus.</h2>
        </div>
        <p>Le reste est une question de bon sens : commandez au comptoir, et laissez la place aux suivants quand la salle est pleine.</p>
      </div>
      <ul class="rules reveal">
        ${houseRules.map((r) => `<li>${r}</li>`).join('')}
      </ul>
    </section>

    <footer class="site-foot">
      <div><strong>${brand.name}</strong><br />${brand.address} · ${brand.city}</div>
      <div>Ouvert dès 7h30 · ${brand.phone}</div>
      <div>© ${new Date().getFullYear()} · fait à la maison</div>
    </footer>
  </div>
</div>
`;

export default {
  id: 'accueil',
  mount(root, gsap) {
    root.innerHTML = markup;

    let hero = null;
    const stage = root.querySelector('#heroStage');
    try {
      hero = createHeroScene(stage);
    } catch (e) {
      console.warn('[hero] 3d unavailable', e);
    }

    const lines = root.querySelectorAll('.hero-title .line > span');
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.fromTo(
      lines,
      { yPercent: 118, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 1.15, stagger: 0.09 },
      0.05
    )
      .fromTo(
        root.querySelector('.hero-copy .eyebrow'),
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.1
      )
      .fromTo(
        root.querySelector('.hero-sub'),
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.9 },
        0.4
      )
      .fromTo(
        root.querySelectorAll('.hero-actions .btn'),
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 },
        0.55
      )
      .fromTo(
        root.querySelector('.hero-meta'),
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.68
      )
      .fromTo(stage, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.6 }, 0.15);

    // reveals on scroll
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          gsap.to(entry.target, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' });
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );
    root.querySelectorAll('.reveal').forEach((el) => {
      gsap.set(el, { opacity: 0, y: 28 });
      io.observe(el);
    });

    // subtle 3d tilt on the cards
    const cleanups = [];
    root.querySelectorAll('[data-tilt]').forEach((card) => {
      const move = (e) => {
        const r = card.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      };
      const leave = () => {
        card.style.transform = '';
      };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      cleanups.push(() => {
        card.removeEventListener('pointermove', move);
        card.removeEventListener('pointerleave', leave);
      });
    });

    // pause the heavy canvases when the hero leaves the viewport
    const heroIO = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          hero?.start();
        } else {
          hero?.stop();
        }
      },
      { threshold: 0.05 }
    );
    heroIO.observe(root.querySelector('#hero'));

    return {
      pause() {
        hero?.stop();
      },
      resume() {
        hero?.start();
      },
      destroy() {
        io.disconnect();
        heroIO.disconnect();
        tl.kill();
        cleanups.forEach((fn) => fn());
        hero?.destroy();
      },
    };
  },
};
