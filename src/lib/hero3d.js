/**
 * Home stage — a real-time porcelain cup on polished stone.
 * PMREM studio environment, shadow-casting key light, floating beans,
 * brass rings, steam and dust. Scroll dollies the camera in.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* ---------------------------------------------------------------- textures */

function makeCremaTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(size * 0.44, size * 0.4, 18, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#bd8449');
  g.addColorStop(0.5, '#8f5c30');
  g.addColorStop(0.85, '#5b3418');
  g.addColorStop(1, '#3a2110');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // rosetta
  ctx.save();
  ctx.translate(size / 2, size * 0.52);
  ctx.fillStyle = 'rgba(248,239,219,0.94)';
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const w = size * 0.2 * (1 - t * 0.74);
    const y = -size * 0.21 + t * size * 0.4;
    ctx.beginPath();
    ctx.ellipse(0, y, w, size * 0.052 * (1 - t * 0.28), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.3);
  ctx.quadraticCurveTo(size * 0.05, -size * 0.1, 0, size * 0.27);
  ctx.quadraticCurveTo(-size * 0.05, -size * 0.1, 0, -size * 0.3);
  ctx.fill();
  ctx.restore();

  for (let i = 0; i < 3200; i++) {
    const r = Math.sqrt(Math.random()) * size * 0.49;
    const a = Math.random() * Math.PI * 2;
    const x = size / 2 + Math.cos(a) * r;
    const y = size / 2 + Math.sin(a) * r;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(58,32,12,0.16)' : 'rgba(255,238,210,0.09)';
    ctx.fillRect(x, y, 1.7, 1.7);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function steamSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,249,236,0.5)');
  g.addColorStop(0.35, 'rgba(255,249,236,0.16)');
  g.addColorStop(1, 'rgba(255,249,236,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function radialAlpha(size = 256, inner = 0.18, mid = 0.55) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#fff');
  g.addColorStop(inner, 'rgba(255,255,255,0.95)');
  g.addColorStop(mid, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/* --------------------------------------------------------------- geometry */

function cupProfile() {
  const p = [];
  const push = (x, y) => p.push(new THREE.Vector2(x, y));
  // foot
  push(0.0, 0.0);
  push(0.205, 0.0);
  push(0.222, 0.012);
  push(0.226, 0.03);
  push(0.285, 0.052);
  // outer wall, gently flared
  push(0.335, 0.1);
  push(0.408, 0.3);
  push(0.452, 0.47);
  push(0.478, 0.62);
  push(0.494, 0.685);
  push(0.5, 0.7);
  // rim lip
  push(0.484, 0.704);
  push(0.468, 0.694);
  // inner wall
  push(0.458, 0.615);
  push(0.436, 0.48);
  push(0.398, 0.31);
  push(0.35, 0.18);
  push(0.255, 0.132);
  push(0.0, 0.126);
  return p;
}

function beanGeometry() {
  const g = new THREE.SphereGeometry(1, 22, 16);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const crease = Math.exp(-Math.pow(v.x * 9, 2)) * 0.16;
    p.setXYZ(i, v.x, v.y * 0.64 - Math.sign(v.y) * 0, v.z * 0.8 * (1 - crease * (1 - Math.abs(v.y))));
  }
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------- main */

export function createHeroScene(container) {
  const isSmall = window.innerWidth < 800;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.6 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);

  // studio environment gives the glaze and brass something real to reflect
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromScene(new RoomEnvironment(renderer), 0.06);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const group = new THREE.Group();
  scene.add(group);

  // ---- materials ---------------------------------------------------------
  const porcelain = new THREE.MeshPhysicalMaterial({
    color: 0xf8f0dd,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.15,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xfff4dd),
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd6ab55,
    roughness: 0.16,
    metalness: 1,
    envMapIntensity: 1.6,
  });
  const cremaMat = new THREE.MeshPhysicalMaterial({
    map: makeCremaTexture(),
    roughness: 0.34,
    metalness: 0,
    clearcoat: 0.7,
    clearcoatRoughness: 0.25,
    envMapIntensity: 0.9,
  });

  const CUP_H = 0.7;
  const RIM = 0.5;
  const BASE_Y = -0.6;

  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupProfile(), 120), porcelain);
  cup.position.y = BASE_Y;
  cup.castShadow = true;
  cup.receiveShadow = true;
  group.add(cup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM - 0.016, 0.0065, 8, 140), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = BASE_Y + CUP_H - 0.004;
  group.add(rim);

  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.455, 96), cremaMat);
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = BASE_Y + CUP_H - 0.078;
  group.add(coffee);

  // handle — a swept tube, more convincing than a torus slice
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 0.16, 0),
    new THREE.Vector3(0.64, 0.2, 0),
    new THREE.Vector3(0.74, 0.03, 0),
    new THREE.Vector3(0.66, -0.13, 0),
    new THREE.Vector3(0.46, -0.16, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 56, 0.038, 20, false), porcelain);
  handle.position.y = BASE_Y + 0.33;
  handle.castShadow = true;
  group.add(handle);

  // saucer
  const saucerProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.3, 0.0),
    new THREE.Vector2(0.36, 0.008),
    new THREE.Vector2(0.5, 0.028),
    new THREE.Vector2(0.72, 0.075),
    new THREE.Vector2(0.84, 0.13),
    new THREE.Vector2(0.865, 0.168),
    new THREE.Vector2(0.845, 0.185),
    new THREE.Vector2(0.75, 0.14),
    new THREE.Vector2(0.44, 0.062),
    new THREE.Vector2(0.3, 0.045),
    new THREE.Vector2(0, 0.045),
  ];
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerProfile, 120), porcelain);
  saucer.position.y = BASE_Y - 0.005;
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  group.add(saucer);

  const saucerRim = new THREE.Mesh(new THREE.TorusGeometry(0.858, 0.0055, 8, 140), goldMat);
  saucerRim.rotation.x = Math.PI / 2;
  saucerRim.position.y = BASE_Y + 0.172;
  group.add(saucerRim);

  // shadow catcher: draws only the cast shadow, everything else stays clear
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.5, transparent: true, depthWrite: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = BASE_Y + 0.001;
  floor.receiveShadow = true;
  scene.add(floor);

  // soft contact pool under the saucer
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: radialAlpha(512, 0.08, 0.3),
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = BASE_Y + 0.0015;
  scene.add(contact);

  // ---- floating beans ----------------------------------------------------
  const beanMat = new THREE.MeshStandardMaterial({
    color: 0x40220f,
    roughness: 0.42,
    metalness: 0.06,
    envMapIntensity: 0.7,
  });
  const beanGeo = beanGeometry();
  const beans = [];
  const BEANS = isSmall ? 6 : 11;
  for (let i = 0; i < BEANS; i++) {
    const b = new THREE.Mesh(beanGeo, beanMat);
    const a = (i / BEANS) * Math.PI * 2 + Math.random() * 0.6;
    const r = 1.35 + Math.random() * 0.9;
    b.scale.setScalar(0.05 + Math.random() * 0.035);
    b.userData = {
      a,
      r,
      y: -0.25 + Math.random() * 1.25,
      speed: 0.06 + Math.random() * 0.09,
      rot: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(0.5),
      bob: Math.random() * Math.PI * 2,
    };
    b.castShadow = true;
    beans.push(b);
    group.add(b);
  }

  // ---- brass rings -------------------------------------------------------
  const halos = new THREE.Group();
  halos.position.z = -0.9;
  group.add(halos);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.004, 8, 220),
    new THREE.MeshBasicMaterial({ color: 0xe2bd72, transparent: true, opacity: 0.26, depthWrite: false })
  );
  halo.rotation.set(0.12, 0.1, 0);
  halo.position.y = 0.12;
  halos.add(halo);

  const halo2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.92, 0.0025, 8, 220),
    new THREE.MeshBasicMaterial({ color: 0x9fd0ae, transparent: true, opacity: 0.1, depthWrite: false })
  );
  halo2.rotation.set(-0.2, 0.2, 0.35);
  halo2.position.y = 0.2;
  halos.add(halo2);

  // ---- steam -------------------------------------------------------------
  const STEAM = isSmall ? 34 : 64;
  const steamGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(STEAM * 3);
  const seeds = new Float32Array(STEAM);
  const speeds = new Float32Array(STEAM);
  for (let i = 0; i < STEAM; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 1] = Math.random() * 1.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    seeds[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.2 + Math.random() * 0.32;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const steam = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({
      size: isSmall ? 0.22 : 0.26,
      map: steamSprite(),
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  );
  steam.position.y = BASE_Y + CUP_H - 0.02;
  group.add(steam);

  // ---- dust in the light -------------------------------------------------
  const DUST = isSmall ? 90 : 180;
  const dustGeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    const r = 0.9 + Math.random() * 2.2;
    const a = Math.random() * Math.PI * 2;
    dpos[i * 3] = Math.cos(a) * r;
    dpos[i * 3 + 1] = (Math.random() - 0.35) * 3.2;
    dpos[i * 3 + 2] = Math.sin(a) * r * 0.6 - 0.4;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      size: 0.028,
      color: 0xffd89a,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(dust);

  // ---- lights ------------------------------------------------------------
  scene.add(new THREE.AmbientLight(0xc9dfd0, 0.5));

  const key = new THREE.SpotLight(0xfff3da, 90, 18, 0.62, 0.55, 1.6);
  key.position.set(2.7, 4.6, 3.1);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 12;
  key.shadow.bias = -0.0006;
  key.shadow.radius = 4;
  scene.add(key);

  const warm2 = new THREE.PointLight(0xffb05c, 22, 10, 2);
  warm2.position.set(-2.6, 1.1, 1.4);
  scene.add(warm2);

  const rimLight = new THREE.DirectionalLight(0x9fd8b4, 1.3);
  rimLight.position.set(-2.2, 1.6, -3.2);
  scene.add(rimLight);

  const rimLight2 = new THREE.DirectionalLight(0xffd18a, 0.7);
  rimLight2.position.set(3.2, 0.6, -2.4);
  scene.add(rimLight2);

  // ---- layout ------------------------------------------------------------
  let fit = 1;
  function resize() {
    const rect = container.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const narrow = w < 560;
    fit = narrow ? 1.02 : 1.1;
    group.scale.setScalar(fit);
    camera.position.set(0, narrow ? 0.72 : 0.6, narrow ? 4.9 : 4.2);
    camera.lookAt(0, narrow ? 0.02 : 0.0, 0);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---- interaction -------------------------------------------------------
  let px = 0;
  let py = 0;
  let tx = 0;
  let ty = 0;
  const onPointer = (e) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const scroller = container.closest('.view');
  let scrollP = 0;
  const onScroll = () => {
    if (!scroller) return;
    scrollP = Math.min(1, Math.max(0, scroller.scrollTop / (window.innerHeight * 0.9)));
  };
  scroller?.addEventListener('scroll', onScroll, { passive: true });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let alive = true;
  let last = performance.now();
  let t = 0;

  function frame(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;

    px += (tx - px) * 0.05;
    py += (ty - py) * 0.05;

    const narrow = group.scale.x < 1.06;
    const baseY = narrow ? 0.72 : 0.6;
    camera.position.x = px * 0.42;
    camera.position.y = baseY - py * 0.2 - scrollP * 0.3;
    camera.position.z = (narrow ? 4.9 : 4.2) - scrollP * 1.1;
    camera.lookAt(0, scrollP * 0.12, 0);

    if (!reduced) {
      group.rotation.y = t * 0.075 + px * 0.3 + scrollP * 0.25;
      group.position.y = Math.sin(t * 0.7) * 0.022;
      halos.rotation.z = t * 0.06;
      halo2.rotation.z = 0.35 - t * 0.04;

      beans.forEach((b) => {
        const d = b.userData;
        d.a += d.speed * dt;
        b.position.set(
          Math.cos(d.a) * d.r,
          d.y + Math.sin(t * 0.6 + d.bob) * 0.075,
          Math.sin(d.a) * d.r * 0.65
        );
        b.rotation.x += d.rot.x * dt;
        b.rotation.y += d.rot.y * dt;
        b.rotation.z += d.rot.z * dt;
      });

      const pos = steamGeo.attributes.position;
      for (let i = 0; i < STEAM; i++) {
        let y = pos.getY(i) + speeds[i] * dt;
        if (y > 1.55) y = 0;
        const s = seeds[i];
        pos.setX(i, Math.sin(t * speeds[i] * 2.1 + s) * (0.05 + y * 0.14) + (s - 3) * 0.015);
        pos.setZ(i, Math.cos(t * speeds[i] * 1.6 + s) * (0.05 + y * 0.11));
        pos.setY(i, y);
      }
      pos.needsUpdate = true;

      dust.rotation.y = t * 0.018;
      dust.position.y = Math.sin(t * 0.3) * 0.09;
    }

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    start() {
      if (!alive) return;
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
    },
    resize,
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      scroller?.removeEventListener('scroll', onScroll);
      envRT.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            if (m.alphaMap) m.alphaMap.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
