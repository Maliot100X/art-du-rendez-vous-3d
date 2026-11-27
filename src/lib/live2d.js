/**
 * The house hôtesse: a real Live2D (Cubism 4) model rendered with PixiJS,
 * with lip-sync driven by the browser's own speech engine.
 */

import * as PIXI from 'pixi.js';

window.PIXI = PIXI;

const MODEL_URL = '/models/nekomi/Furry.model3.json';

let loading = null;

async function loadModules() {
  if (!loading) {
    loading = import('pixi-live2d-display/cubism4').then((mod) => mod.Live2DModel);
  }
  return loading;
}

function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => /^fr(-|_)/i.test(v.lang) && /female|amélie|audrey|marie|thomas/i.test(v.name)) ||
    voices.find((v) => /^fr(-|_)/i.test(v.lang)) ||
    voices.find((v) => /^en(-|_)/i.test(v.lang)) ||
    null
  );
}

export async function createHost(canvas, { onState } = {}) {
  const Live2DModel = await loadModules();

  const app = new PIXI.Application({
    view: canvas,
    transparent: true,
    antialias: true,
    autoStart: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
    backgroundAlpha: 0,
    resizeTo: canvas.parentElement,
  });

  const model = await Live2DModel.from(MODEL_URL, {
    autoInteract: false,
    idleMotionGroup: 'Idle',
    autoUpdate: true,
  });

  app.stage.addChild(model);

  function fit() {
    const { width, height } = app.screen;
    if (!width || !height) return;
    model.scale.set(1);
    const mh = model.height || 1;
    const mw = model.width || 1;
    const scale = Math.min((height * 0.99) / mh, (width * 1.15) / mw);
    model.scale.set(scale);
    if (model.anchor) {
      model.anchor.set(0.5, 1);
      model.position.set(width * 0.5, height * 1.005);
    } else {
      model.position.set(width * 0.5 - (mw * scale) / 2, height - mh * scale);
    }
  }

  const ro = new ResizeObserver(() => {
    app.resize();
    fit();
  });
  ro.observe(canvas.parentElement);
  fit();

  let speaking = false;
  let mouthRaf = 0;
  let mouthT = 0;
  let current = null;

  function setMouth(v) {
    try {
      model.internalModel.coreModel.setParameterValueById('ParamMouthOpenY', v);
      model.internalModel.coreModel.setParameterValueById('ParamMouthForm', 0.35);
    } catch (e) {
      /* parameter names differ across rigs — ignore */
    }
  }

  function mouthLoop() {
    mouthT += 0.06;
    const v = 0.08 + Math.abs(Math.sin(mouthT * 1.7)) * 0.55 + Math.random() * 0.12;
    setMouth(Math.min(1, v));
    mouthRaf = requestAnimationFrame(mouthLoop);
  }

  function stopMouth() {
    cancelAnimationFrame(mouthRaf);
    mouthRaf = 0;
    setMouth(0);
  }

  function setState(state) {
    if (onState) onState(state);
  }

  function speak(text, { lang = 'fr-FR' } = {}) {
    if (!('speechSynthesis' in window)) {
      setState('idle');
      return false;
    }
    window.speechSynthesis.cancel();

    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice?.lang || lang;
    u.rate = 1.0;
    u.pitch = 1.08;
    u.volume = 1;

    u.onstart = () => {
      speaking = true;
      setState('speaking');
      cancelAnimationFrame(mouthRaf);
      mouthLoop();
    };
    const end = () => {
      speaking = false;
      stopMouth();
      setState('idle');
    };
    u.onend = end;
    u.onerror = end;

    current = u;
    window.speechSynthesis.speak(u);
    return true;
  }

  function stopSpeaking() {
    window.speechSynthesis.cancel();
    stopMouth();
    setState('idle');
  }

  // eyes follow the pointer
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * app.screen.width;
    const y = ((e.clientY - r.top) / r.height) * app.screen.height;
    if (typeof model.focus === 'function') model.focus(x, y);
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const onTap = () => {
    try {
      model.motion('Tap');
    } catch (e) {
      /* no tap motion in this rig */
    }
  };
  canvas.addEventListener('click', onTap);

  // a soft blink of physics before the first message
  setMouth(0);

  return {
    app,
    model,
    speak,
    stopSpeaking,
    get speaking() {
      return speaking;
    },
    resize() {
      app.resize();
      fit();
    },
    destroy() {
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onTap);
      stopSpeaking();
      ro.disconnect();
      try {
        model.destroy();
      } catch (e) {
        /* noop */
      }
      app.destroy(false, { children: true, texture: true, baseTexture: true });
    },
  };
}

export function speechSupported() {
  return 'speechSynthesis' in window;
}
