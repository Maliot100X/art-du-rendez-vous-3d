/**
 * Ambient stage — one persistent WebGL scene living behind every tab.
 * Deep green fog, slow brass rings, drifting gold dust, pointer parallax.
 * Kept deliberately cheap: no shadows, no post, capped DPR.
 */

import * as THREE from 'three';

export function createAmbient(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05100b, 0.028);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
  camera.position.set(0, 0, 9);

  const gold = new THREE.MeshStandardMaterial({
    color: 0xc9a24b,
    metalness: 1,
    roughness: 0.28,
    emissive: 0x2a1c05,
    transparent: true,
    opacity: 0.55,
  });

  const rings = new THREE.Group();
  scene.add(rings);

  const specs = [
    { r: 4.6, tube: 0.014, x: -1.6, y: 0.7, z: -2.6, rx: 0.55, ry: 0.25, op: 0.62, spin: 0.05 },
    { r: 6.2, tube: 0.009, x: 2.6, y: -1.4, z: -4.4, rx: 1.25, ry: 0.55, op: 0.42, spin: -0.035 },
    { r: 3.1, tube: 0.012, x: 3.4, y: 2.0, z: -2.2, rx: 0.35, ry: 1.15, op: 0.4, spin: 0.08 },
    { r: 7.6, tube: 0.007, x: -3.4, y: 0.1, z: -6.5, rx: 1.45, ry: 0.1, op: 0.3, spin: -0.02 },
  ];

  const ringMeshes = specs.map((s) => {
    const mat = gold.clone();
    mat.opacity = s.op;
    const m = new THREE.Mesh(new THREE.TorusGeometry(s.r, s.tube, 6, 220), mat);
    m.position.set(s.x, s.y, s.z);
    m.rotation.set(s.rx, s.ry, 0);
    m.userData.spin = s.spin;
    rings.add(m);
    return m;
  });

  // dust field -----------------------------------------------------------
  const COUNT = window.innerWidth < 760 ? 420 : 900;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 22;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 13;
    pos[i * 3 + 2] = -2 - Math.random() * 12;
    seed[i] = Math.random() * Math.PI * 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  const sprite = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,226,164,0.95)');
    g.addColorStop(0.4, 'rgba(230,190,110,0.3)');
    g.addColorStop(1, 'rgba(230,190,110,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  const dust = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.09,
      map: sprite,
      color: 0xf0cf8a,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  );
  scene.add(dust);

  // two very soft light blooms so the fog has depth
  const glowMat = (color, op) =>
    new THREE.SpriteMaterial({
      map: sprite,
      color,
      transparent: true,
      opacity: op,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const glowA = new THREE.Sprite(glowMat(0x8fd3a6, 0.2));
  glowA.scale.set(16, 16, 1);
  glowA.position.set(-5, 3, -8);
  scene.add(glowA);
  const glowB = new THREE.Sprite(glowMat(0xffc978, 0.17));
  glowB.scale.set(13, 13, 1);
  glowB.position.set(6, -3, -7);
  scene.add(glowB);

  // layout ---------------------------------------------------------------
  function resize() {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 760 ? 60 : 45;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // interaction ----------------------------------------------------------
  let tx = 0;
  let ty = 0;
  let px = 0;
  let py = 0;
  const onPointer = (e) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 0;
  let last = performance.now();
  let raf = 0;
  let running = true;

  function frame(now) {
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    t += dt;

    px += (tx - px) * 0.03;
    py += (ty - py) * 0.03;

    camera.position.x = px * 0.85;
    camera.position.y = -py * 0.5;
    camera.lookAt(0, 0, 0);

    rings.rotation.y = t * 0.012 + px * 0.06;
    ringMeshes.forEach((m) => {
      m.rotation.z += m.userData.spin * dt;
    });

    const p = geo.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      let y = p.getY(i) + dt * (0.06 + (i % 7) * 0.012);
      if (y > 6.5) y = -6.5;
      const s = seed[i];
      p.setX(i, p.getX(i) + Math.sin(t * 0.3 + s) * dt * 0.08);
      p.setY(i, y);
    }
    p.needsUpdate = true;

    if (!reduced) dust.position.z = Math.sin(t * 0.15) * 0.6;

    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
