/**
 * A real, lit, three-dimensional menu book.
 * Every spread is drawn to a canvas, wrapped onto paper, and turned by hand.
 * On phones it becomes a single tall page — same paper, one page at a time.
 */

import * as THREE from 'three';
import { spreads as SPREADS, sectionToSpread } from '../data/site.js';
import { drawPage, loadFonts, PAGE_RATIO } from './pages.js';

const PW = 1.5;
const PH = PW * PAGE_RATIO;
const MAX_ANISO = 8;

function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function bend(geometry, side, amount) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = side === 'left' ? (x + PW) / PW : x / PW;
    const curve = side === 'left' ? u : 1 - u; // 1 at the spine
    pos.setZ(i, -amount * curve * curve);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function pageGeometry(side, amount = 0.038) {
  const g = new THREE.PlaneGeometry(PW, PH, 28, 2);
  g.translate(side === 'left' ? -PW / 2 : PW / 2, 0, 0);
  bend(g, side, amount);
  return g;
}

// flattened page list, used by the phone layout
const PAGES = SPREADS.flatMap((spread, i) => [
  { spec: spread.left, spread: i, side: 'left' },
  { spec: spread.right, spread: i, side: 'right' },
]);

/**
 * The back of a sheet is seen from behind, so its texture has to be sampled
 * mirrored — otherwise the page would flash reversed text as it lifts.
 */
function backFaceMaterial(map) {
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.94,
    metalness: 0,
    side: THREE.BackSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D( map, vec2( 1.0 - vMapUv.x, vMapUv.y ) );
        diffuseColor *= sampledDiffuseColor;
      #endif
      `
    );
  };
  return mat;
}

export async function createBook(container, { onSpread } = {}) {
  await loadFonts();

  const compact = window.innerWidth < 720;
  const texW = compact ? 780 : 1180;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 2 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), MAX_ANISO);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  // ---- lights -------------------------------------------------------------
  scene.add(new THREE.AmbientLight(0xfff4e0, 1.05));
  const key = new THREE.DirectionalLight(0xfff0d2, 2.05);
  key.position.set(2.4, 3.6, 3.2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffd9a0, 0.55);
  fill.position.set(-3, 1.4, 2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0x9fd0b0, 0.3);
  rim.position.set(0, -2, -3);
  scene.add(rim);

  // ---- the book -----------------------------------------------------------
  const book = new THREE.Group();
  scene.add(book);

  const coverMat = new THREE.MeshStandardMaterial({ color: 0x0c2b1e, roughness: 0.72, metalness: 0.06 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.34, metalness: 0.72 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95 });

  const boardW = compact ? PW + 0.14 : PW * 2 + 0.16;
  const boardX = compact ? 0 : 0;

  const cover = new THREE.Mesh(new THREE.BoxGeometry(boardW, PH + 0.16, 0.09), coverMat);
  cover.position.set(boardX, 0, -0.13);
  book.add(cover);

  const coverRim = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.04, PH + 0.2, 0.02), goldMat);
  coverRim.position.set(boardX, 0, -0.176);
  book.add(coverRim);

  const stack = new THREE.Mesh(new THREE.BoxGeometry(boardW - 0.14, PH + 0.02, 0.06), edgeMat);
  stack.position.set(boardX, 0, -0.078);
  book.add(stack);

  // the spine only exists when both pages are shown
  if (!compact) {
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.07, PH + 0.16, 0.12), coverMat);
    spine.position.z = -0.11;
    book.add(spine);
  }

  // ---- page textures ------------------------------------------------------
  const texCache = new Map();

  function textureFor(spreadIdx, side) {
    const key = `${spreadIdx}:${side}`;
    if (texCache.has(key)) return texCache.get(key);
    const spec = SPREADS[spreadIdx][side];
    const pageNo = spreadIdx * 2 + (side === 'left' ? 2 : 3);
    const canvas = drawPage(spec, { width: texW, pageNo });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  }

  function textureForPage(pageIdx) {
    const p = PAGES[pageIdx];
    return textureFor(p.spread, p.side);
  }

  const paperMat = (tex) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.94,
      metalness: 0,
      transparent: true,
      side: THREE.FrontSide,
    });

  let index = 0; // spread index (desktop)
  let pageIdx = 0; // page index (compact)

  // ---- desktop pages ------------------------------------------------------
  const leftMat = paperMat(textureFor(0, 'left'));
  const rightMat = paperMat(textureFor(0, 'right'));

  const leftPage = new THREE.Mesh(pageGeometry('left'), leftMat);
  leftPage.position.z = 0.012;
  book.add(leftPage);

  const rightPage = new THREE.Mesh(pageGeometry('right'), rightMat);
  rightPage.position.z = 0.012;
  book.add(rightPage);

  // ---- compact (phone) page ----------------------------------------------
  const singleGeo = new THREE.PlaneGeometry(PW, PH, 28, 2);
  singleGeo.translate(-PW / 2, 0, 0);
  const singleMat = paperMat(textureForPage(0));
  const singlePage = new THREE.Mesh(singleGeo, singleMat);
  singlePage.position.set(PW / 2, 0, 0.012);

  const singlePivot = new THREE.Group();
  singlePivot.position.set(-PW / 2, 0, 0.016);
  const singleFlipGeo = new THREE.PlaneGeometry(PW, PH, 28, 2);
  singleFlipGeo.translate(PW / 2, 0, 0);
  const singleFrontMat = paperMat(textureForPage(0));
  const singleBackMat = backFaceMaterial(textureForPage(0));
  const singleSheet = new THREE.Mesh(singleFlipGeo, singleFrontMat);
  const singleSheetBack = new THREE.Mesh(singleFlipGeo, singleBackMat);
  singleSheet.position.z = 0.0006;
  singleSheetBack.position.z = -0.0006;
  singlePivot.add(singleSheet, singleSheetBack);
  singlePivot.visible = false;

  book.add(singlePage, singlePivot);
  singlePage.visible = compact;
  singlePivot.visible = false;
  if (compact) {
    leftPage.visible = false;
    rightPage.visible = false;
  }

  // ---- turning sheet (desktop) -------------------------------------------
  const flipGeo = new THREE.PlaneGeometry(PW, PH, 28, 2);
  flipGeo.translate(-PW / 2, 0, 0);
  const frontMat = paperMat(textureFor(1, 'left'));
  const backMat = backFaceMaterial(textureFor(0, 'right'));

  const flipPivot = new THREE.Group();
  flipPivot.visible = false;
  flipPivot.position.z = 0.014;
  book.add(flipPivot);

  const flipFront = new THREE.Mesh(flipGeo, frontMat);
  flipFront.position.z = 0.0006;
  const flipBack = new THREE.Mesh(flipGeo, backMat);
  flipBack.position.z = -0.0006;
  flipPivot.add(flipFront, flipBack);

  // warm glow behind the book
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 256;
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(201,162,75,0.22)');
  grad.addColorStop(0.55, 'rgba(201,162,75,0.07)');
  grad.addColorStop(1, 'rgba(201,162,75,0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(PW * 3.4, PH * 1.9),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(glowCanvas),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.position.z = -0.34;
  book.add(glow);

  // ---- layout -------------------------------------------------------------
  function resize() {
    const rect = container.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;

    const tan = Math.tan((camera.fov * Math.PI) / 180 / 2);
    if (compact) {
      const distV = (PH * 1.06) / 2 / tan;
      const distH = (PW * 1.1) / 2 / (tan * camera.aspect);
      const dist = Math.max(distV, distH) * 1.04;
      camera.position.set(0, dist * 0.05, dist);
      camera.lookAt(0, 0, 0);
      book.rotation.x = -0.06;
    } else {
      const distV = (PH * 1.02) / 2 / tan;
      const distH = (PW * 1.14) / 2 / (tan * camera.aspect);
      const dist = Math.max(distV, distH) * 1.16;
      camera.position.set(0, dist * 0.17, dist);
      camera.lookAt(0, 0.05, 0);
      book.rotation.x = -0.2;
    }
    camera.updateProjectionMatrix();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---- turning ------------------------------------------------------------
  let flipping = false;
  let dir = 0;
  let progress = 0;
  let paused = false;
  const DURATION = 860;
  let last = performance.now();
  let raf = 0;
  let alive = true;
  let pointerTilt = 0;
  let tilt = 0;
  let dragging = false;

  /** desktop sheet: 0 = lying on the right, 1 = lying on the left */
  function setTurn(turn) {
    flipPivot.rotation.y = Math.PI * (1 - turn);
    flipPivot.position.z = 0.014 + Math.sin(turn * Math.PI) * 0.06;

    const pos = flipGeo.attributes.position;
    const amp = 0.19 * Math.sin(turn * Math.PI);
    for (let i = 0; i < pos.count; i++) {
      const u = Math.abs(pos.getX(i)) / PW;
      pos.setZ(i, -amp * Math.sin(u * Math.PI * 0.95));
    }
    pos.needsUpdate = true;
    flipGeo.computeVertexNormals();
  }

  /** phone sheet: sweeps from flat to fully turned away to the left */
  function setSingleTurn(p) {
    singlePivot.rotation.y = -Math.PI * p;
    singlePivot.position.z = 0.016 + Math.sin(p * Math.PI) * 0.05;
    const pos = singleFlipGeo.attributes.position;
    const amp = 0.16 * Math.sin(p * Math.PI);
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / PW;
      pos.setZ(i, -amp * Math.sin(u * Math.PI * 0.95));
    }
    pos.needsUpdate = true;
    singleFlipGeo.computeVertexNormals();
  }

  function notify() {
    if (!onSpread) return;
    if (compact) onSpread(PAGES[pageIdx].spread, SPREADS[PAGES[pageIdx].spread]);
    else onSpread(index, SPREADS[index]);
  }

  function begin(nextDir) {
    if (flipping) return false;

    if (compact) {
      const target = pageIdx + nextDir;
      if (target < 0 || target >= PAGES.length) return false;
      flipping = true;
      dir = nextDir;
      progress = 0;

      singleFrontMat.map = textureForPage(pageIdx);
      singleBackMat.map = textureForPage(pageIdx);
      singleMat.map = textureForPage(target);
      [singleFrontMat, singleBackMat, singleMat].forEach((m) => {
        m.needsUpdate = true;
      });

      singlePivot.visible = true;
      setSingleTurn(nextDir > 0 ? 0 : 1);
      return true;
    }

    if (nextDir > 0 ? index >= SPREADS.length - 1 : index <= 0) return false;

    flipping = true;
    dir = nextDir;
    progress = 0;
    flipPivot.visible = true;

    if (dir > 0) {
      frontMat.map = textureFor(index + 1, 'left');
      backMat.map = textureFor(index, 'right');
      rightMat.map = textureFor(index + 1, 'right');
    } else {
      frontMat.map = textureFor(index, 'left');
      backMat.map = textureFor(index - 1, 'right');
      leftMat.map = textureFor(index - 1, 'left');
    }
    [frontMat, backMat, leftMat, rightMat].forEach((m) => {
      m.needsUpdate = true;
    });

    setTurn(dir > 0 ? 0 : 1);
    return true;
  }

  function commit() {
    if (compact) {
      pageIdx += dir;
      singleMat.map = textureForPage(pageIdx);
      singleMat.needsUpdate = true;
      singlePivot.visible = false;
      singlePivot.rotation.y = 0;
    } else {
      index += dir;
      leftMat.map = textureFor(index, 'left');
      rightMat.map = textureFor(index, 'right');
      leftMat.needsUpdate = true;
      rightMat.needsUpdate = true;
      flipPivot.visible = false;
      flipPivot.rotation.y = 0;
      setTurn(0);
    }
    flipping = false;
    dir = 0;
    notify();
  }

  function next() {
    return begin(1);
  }
  function prev() {
    return begin(-1);
  }

  function goTo(target) {
    if (flipping) return;
    const current = compact ? pageIdx : index;
    if (target === current) return;
    const step = target > current ? 1 : -1;
    const run = () => {
      if ((compact ? pageIdx : index) === target || !begin(step)) return;
      const wait = () => {
        if (flipping) requestAnimationFrame(wait);
        else if ((compact ? pageIdx : index) !== target) run();
      };
      requestAnimationFrame(wait);
    };
    run();
  }

  function goToSpread(i) {
    goTo(compact ? i * 2 : i);
  }

  function goToSection(id) {
    if (compact) {
      const target = PAGES.findIndex((p) => p.spec.type === 'section' && p.spec.id === id);
      if (target < 0) return false;
      goTo(target);
      return true;
    }
    const s = sectionToSpread[id];
    if (s === undefined) return false;
    goTo(s);
    return true;
  }

  // ---- input --------------------------------------------------------------
  const el = renderer.domElement;
  let downX = null;
  let downY = null;
  let moved = 0;

  const onDown = (e) => {
    dragging = true;
    downX = e.clientX;
    downY = e.clientY;
    moved = 0;
  };
  const onMove = (e) => {
    const rect = el.getBoundingClientRect();
    pointerTilt = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    if (downX !== null) moved = Math.max(moved, Math.abs(e.clientX - downX));
  };
  const onUp = (e) => {
    if (downX === null) return;
    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
    } else if (moved < 10) {
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      if (nx < 0.32) prev();
      else if (nx > 0.68) next();
    }
    dragging = false;
    downX = null;
    downY = null;
  };
  const onLeave = () => {
    dragging = false;
    downX = null;
    pointerTilt = 0;
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointerleave', onLeave);

  // ---- loop ---------------------------------------------------------------
  function frame(now) {
    if (!alive || paused) return;
    const dt = Math.min(64, now - last);
    last = now;

    if (flipping) {
      progress += dt / DURATION;
      if (progress >= 1) {
        progress = 1;
        if (compact) setSingleTurn(dir > 0 ? 1 : 0);
        else setTurn(dir > 0 ? 1 : 0);
        commit();
      } else {
        const p = easeInOut(progress);
        if (compact) setSingleTurn(dir > 0 ? p : 1 - p);
        else setTurn(dir > 0 ? p : 1 - p);
      }
    }

    const targetTilt = pointerTilt * 0.08;
    tilt += (targetTilt - tilt) * 0.06;
    if (!dragging && !compact) book.rotation.y = -0.1 + tilt;

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    next,
    prev,
    goTo,
    goToSpread,
    goToSection,
    get index() {
      return index;
    },
    get spread() {
      return SPREADS[index];
    },
    get count() {
      return SPREADS.length;
    },
    resize,
    pause() {
      paused = true;
      cancelAnimationFrame(raf);
    },
    resume() {
      if (!paused) return;
      paused = false;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointerleave', onLeave);
      texCache.forEach((t) => t.dispose());
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      el.remove();
    },
  };
}
