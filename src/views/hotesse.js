import { brand } from '../data/site.js';
import { hostReply, quickPrompts } from '../lib/host-brain.js';

const markup = `
<div class="view-inner">
  <div class="hotesse-wrap">
    <div class="avatar-stage" id="avatarStage">
      <span class="avatar-badge" id="avatarBadge"><i></i><span id="avatarState">En ligne</span></span>
      <canvas class="avatar-canvas" id="avatarCanvas"></canvas>
      <div class="avatar-fallback">
        <img src="/img/nekomi-icon.png" alt="Portrait de Nekomi, l’hôtesse" />
      </div>
      <div class="avatar-plate">
        <div>
          <h2>Nekomi</h2>
          <p>Hôtesse · ${brand.name}</p>
        </div>
        <button class="voice-toggle" id="voiceToggle" aria-pressed="true">Voix : oui</button>
      </div>
    </div>

    <section class="chat" aria-label="Conversation avec Nekomi">
      <div class="chat-head">
        <b>Le comptoir</b>
        <span>Réponses instantanées</span>
      </div>

      <div class="chat-log" id="chatLog" role="log" aria-live="polite"></div>

      <div class="chat-quick" id="chatQuick">
        ${quickPrompts.map((p) => `<button type="button">${p}</button>`).join('')}
      </div>

      <form class="chat-form" id="chatForm">
        <input
          id="chatInput"
          type="text"
          autocomplete="off"
          placeholder="Demandez un prix, une bière, la carte…"
          aria-label="Votre message"
        />
        <button type="submit" aria-label="Envoyer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
        </button>
      </form>
    </section>
  </div>
</div>
`;

export default {
  id: 'hotesse',
  async mount(root, gsap) {
    root.innerHTML = markup;

    const stage = root.querySelector('#avatarStage');
    const canvas = root.querySelector('#avatarCanvas');
    const badge = root.querySelector('#avatarBadge');
    const badgeText = root.querySelector('#avatarState');
    const log = root.querySelector('#chatLog');
    const form = root.querySelector('#chatForm');
    const input = root.querySelector('#chatInput');
    const voiceBtn = root.querySelector('#voiceToggle');
    const quick = root.querySelector('#chatQuick');

    let host = null;
    let destroyed = false;
    let voiceOn = true;
    let armed = false; // speech needs a user gesture first

    const arm = () => {
      armed = true;
    };
    root.addEventListener('pointerdown', arm, { once: true });
    root.addEventListener('keydown', arm, { once: true });

    voiceBtn.addEventListener('click', () => {
      voiceOn = !voiceOn;
      voiceBtn.setAttribute('aria-pressed', String(voiceOn));
      voiceBtn.textContent = voiceOn ? 'Voix : oui' : 'Voix : non';
      if (!voiceOn) host?.stopSpeaking();
    });

    function addMessage(text, from = 'bot') {
      const el = document.createElement('div');
      el.className = `msg from-${from}`;
      el.textContent = text;
      log.appendChild(el);
      log.scrollTop = log.scrollHeight;
      return el;
    }

    function addTyping() {
      const el = document.createElement('div');
      el.className = 'msg from-bot';
      el.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
      log.appendChild(el);
      log.scrollTop = log.scrollHeight;
      return el;
    }

    async function respond(text) {
      const typing = addTyping();
      await new Promise((r) => setTimeout(r, 380 + Math.random() * 380));
      typing.remove();

      const { text: reply, action } = hostReply(text);
      addMessage(reply, 'bot');

      if (voiceOn && armed) host?.speak(reply);

      const stillHere = () => location.hash === '#/hotesse';

      if (action?.type === 'book' && action.section) {
        setTimeout(() => {
          if (stillHere()) window.ARV?.goToSection(action.section);
        }, 600);
      }
      if (action?.type === 'visit') {
        // let her finish the sentence before moving the room
        setTimeout(() => {
          if (stillHere()) window.ARV?.go('visite');
        }, 2600);
      }
    }

    function send(text) {
      const clean = text.trim();
      if (!clean) return;
      addMessage(clean, 'user');
      input.value = '';
      respond(clean);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      arm();
      send(input.value);
    });

    quick.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      arm();
      send(btn.textContent);
    });

    // first hello
    gsap.fromTo(
      root.querySelector('.avatar-stage'),
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }
    );
    gsap.fromTo(
      root.querySelector('.chat'),
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.9, delay: 0.1, ease: 'power3.out' }
    );

    logger();
    function logger() {
      addMessage(
        `Bonjour, bienvenue à l’Art du Rendez-Vous. Je suis Nekomi — je connais la carte par cœur. Un prix, une bière, un horaire : demandez.`
      );
    }

    // Load the Live2D rig without blocking the chat
    const stateText = { idle: 'En ligne', speaking: 'Elle parle…', loading: 'Chargement…' };
    badgeText.textContent = stateText.loading;

    try {
      const { createHost } = await import('../lib/live2d.js');
      if (destroyed) return { destroy() {} };
      host = await createHost(canvas, {
        onState: (state) => {
          badge.classList.toggle('is-speaking', state === 'speaking');
          badgeText.textContent = state === 'speaking' ? stateText.speaking : stateText.idle;
        },
      });
      if (destroyed) {
        host.destroy();
        badgeText.textContent = stateText.idle;
      } else {
        badgeText.textContent = stateText.idle;
        // a small nod once the rig is live
        setTimeout(() => {
          try {
            host.model.motion('Idle');
          } catch (e) {
            /* noop */
          }
        }, 400);
      }
    } catch (e) {
      console.warn('[live2d] fallback to portrait', e);
      stage.classList.add('is-fallback');
      badgeText.textContent = stateText.idle;
    }

    return {
      pause() {
        host?.stopSpeaking();
        host?.app?.stop();
      },
      resume() {
        host?.app?.start();
      },
      destroy() {
        destroyed = true;
        root.removeEventListener('pointerdown', arm);
        root.removeEventListener('keydown', arm);
        host?.destroy();
      },
    };
  },
};
