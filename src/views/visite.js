import { brand, houseRules } from '../data/site.js';

const markup = `
<div class="view-inner">
  <section class="visit-hero">
    <img src="/img/interior.webp" alt="La salle de l’Art du Rendez-Vous à l’heure dorée" />
    <div class="inner">
      <span class="eyebrow">Nous trouver</span>
      <h1>${brand.address}<br /><em style="font-style:italic;color:var(--gold-soft)">${brand.city}</em></h1>
      <p class="lede" style="margin-top:18px">
        Sur la place, à côté du kiosque à journaux. L’arrêt de tram est devant la porte,
        et un parking se trouve à quatre-vingts mètres.
      </p>
    </div>
  </section>

  <div class="visit-grid">
    <section class="panel">
      <h3>Horaires</h3>
      <div class="hours">
        ${brand.hours
          .map(
            (h) => `<div class="hours-row"><span>${h.day}</span><span class="leader"></span><b>${h.open} — ${h.close}</b></div>`
          )
          .join('')}
      </div>
      <p class="lede" style="margin-top:20px;font-size:12.5px">
        Dernière commande vingt minutes avant la fermeture. Le dimanche, la cuisine s’arrête à 19h30.
      </p>
    </section>

    <section class="panel">
      <h3>Nous joindre</h3>
      <address>
        <strong>${brand.name}</strong>
        ${brand.address}<br />
        ${brand.city}
      </address>
      <div class="link-row">
        <a href="tel:${brand.phone.replace(/\s/g, '')}">${brand.phone} <span>↗</span></a>
        <a href="mailto:${brand.email}">${brand.email} <span>↗</span></a>
        <a href="${brand.instagram}" target="_blank" rel="noopener">Instagram <span>↗</span></a>
      </div>
    </section>

    <section class="panel">
      <h3>Bon à savoir</h3>
      <ul class="rules" style="padding:0;margin:0">
        ${houseRules.map((r) => `<li>${r}</li>`).join('')}
      </ul>
    </section>
  </div>

  <div class="map-strip">
    <div>
      <h4>Un plan, une réservation, une question ?</h4>
      <p>Nous ne prenons pas de réservation en ligne : un appel suffit. Pour les groupes de plus de huit personnes, prévenez-nous la veille — nous dressons la grande table du fond.</p>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a class="btn btn-solid" href="${brand.maps}" target="_blank" rel="noopener"><span>Ouvrir le plan</span></a>
      <a class="btn btn-ghost" href="tel:${brand.phone.replace(/\s/g, '')}"><span>Appeler</span></a>
    </div>
  </div>

  <footer class="site-foot">
    <div><strong>${brand.name}</strong><br />${brand.tagline}</div>
    <div>Torréfaction maison · depuis ${brand.founded}</div>
    <div>© ${new Date().getFullYear()}</div>
  </footer>
</div>
`;

export default {
  id: 'visite',
  mount(root, gsap) {
    root.innerHTML = markup;

    gsap.fromTo(
      root.querySelectorAll('.visit-hero .eyebrow, .visit-hero h1, .visit-hero .lede'),
      { opacity: 0, y: 26 },
      { opacity: 1, y: 0, duration: 1, stagger: 0.09, ease: 'power3.out' }
    );
    gsap.fromTo(
      root.querySelectorAll('.panel, .map-strip'),
      { opacity: 0, y: 26 },
      { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, delay: 0.15, ease: 'power3.out' }
    );
    gsap.fromTo(
      root.querySelector('.visit-hero img'),
      { scale: 1.14 },
      { scale: 1.04, duration: 2.2, ease: 'power2.out' }
    );

    return { destroy() {} };
  },
};
