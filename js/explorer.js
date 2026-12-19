// Project types viewer: one illustrative building type at a time, modelled at full size on a South Florida site,
// with sky, sun, soft shadows, reflective glass, textured finishes, palms, cars and water.
// The light theme shows the building at midday; the dark theme at dusk, with lit windows and street lights.
// Scenes are in js/scenes/ (one per project type, in PROJECTS order) and are built the first time they are shown.
import * as THREE from './lib/three.js';
import { clamp, lerp, easeInOutCubic } from './noise.js';
import { makeEnvironment } from './materials.js';
import { Kit, createMaterials, createShared } from './scene-kit.js';
import { LOOKS, SKY_VS, SKY_FS } from './sky.js';
import office from './scenes/office.js';
import homes from './scenes/homes.js';
import campus from './scenes/campus.js';
import mixed from './scenes/mixed.js';
import townhomes from './scenes/townhomes.js';
import lowrise from './scenes/lowrise.js';
import residence from './scenes/residence.js';
import renovation from './scenes/renovation.js';

const BUILDERS = [office, homes, campus, mixed, townhomes, lowrise, residence, renovation];

export function createExplorer({ canvas, stage, dark = true, reducedMotion = false }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('WebGL is not available for the project types viewer.', err);
    return null;
  }
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // the sun and the buildings never move, so shadows render only on change

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 5000);
  const fog = new THREE.Fog(0xffffff, 300, 1500);
  scene.fog = fog;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.05;
  scene.add(hemi, sun, sun.target);

  const raw = (c, hex) => c.setStyle(hex, THREE.LinearSRGBColorSpace);
  const skyU = {
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3() },
    uCloud: { value: 0 },
    uCloudLight: { value: 1 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(3000, 32, 16),
    new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false })
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  const envs = {};
  for (const [key, L] of Object.entries(LOOKS)) {
    envs[key] = makeEnvironment(renderer, { ...L.env, panel: 0, sunDir: new THREE.Vector3(...L.sunDir), sun: L.envSun });
  }

  const M = createMaterials();
  const S = createShared();
  const sets = [];
  function ensure(i) {
    if (!sets[i]) {
      const group = new THREE.Group();
      const kit = new Kit(group, M, S, 1000 + i * 77);
      const info = BUILDERS[i](kit);
      kit.finish();
      group.visible = false;
      scene.add(group);
      sets[i] = { group, ...info };
    }
    return sets[i];
  }

  let isDark = dark;
  let current = -1;
  function placeSun() {
    const set = sets[current];
    if (!set) return;
    const L = isDark ? LOOKS.dusk : LOOKS.day;
    const dir = new THREE.Vector3(...L.sunDir).normalize();
    const t = new THREE.Vector3(...set.view.target).setY(0);
    sun.target.position.copy(t);
    sun.position.copy(t).addScaledVector(dir, set.R * 3);
    const c = sun.shadow.camera;
    c.left = c.bottom = -set.R;
    c.right = c.top = set.R;
    c.near = 1;
    c.far = set.R * 6;
    c.updateProjectionMatrix();
    fog.near = set.R * 2.2;
    fog.far = set.R * 15;
    renderer.shadowMap.needsUpdate = true;
  }
  function setTheme(d) {
    isDark = d;
    const L = d ? LOOKS.dusk : LOOKS.day;
    raw(skyU.uTop.value, L.skyTop);
    raw(skyU.uHorizon.value, L.horizon);
    raw(skyU.uGlow.value, L.glow);
    raw(skyU.uSun.value, L.sunColor);
    skyU.uSunDir.value.set(...L.sunDir).normalize();
    skyU.uCloud.value = L.cloud;
    skyU.uCloudLight.value = L.cloudLight;
    raw(fog.color, L.horizon);
    hemi.color.set(L.hemiSky);
    hemi.groundColor.set(L.hemiGround);
    hemi.intensity = L.hemiI;
    sun.color.set(L.sunColor);
    sun.intensity = L.sunI;
    renderer.toneMappingExposure = L.exposure;
    scene.environment = envs[d ? 'dusk' : 'day'];
    M.glassLit.emissiveIntensity = L.lit * 1.3;
    M.cwLit.emissiveIntensity = L.lit * 1.1;
    M.lamp.emissiveIntensity = L.lamps * 4;
    M.pool.emissiveIntensity = 0.05 + L.lit * 0.55;
    M.water.color.set(L.water);
    placeSun();
  }

  // ---------- Camera: orbit around the selected building ----------
  const cam = { target: new THREE.Vector3(), dist: 100, theta: 0.5, phi: 0.4 };
  let flight = null;
  let elapsed = 0;
  let lastInteract = -10;
  const fit = () => (camera.aspect < 0.9 ? 1.5 : camera.aspect < 1.3 ? 1.2 : 1);
  const viewOf = (i) => {
    const v = sets[i].view;
    return { target: new THREE.Vector3(...v.target), dist: v.dist * fit(), theta: v.theta, phi: v.phi };
  };
  const lerpAngle = (a, b, t) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  };
  function flyTo(view, d = 1.4) {
    flight = { from: { target: cam.target.clone(), dist: cam.dist, theta: cam.theta, phi: cam.phi }, to: view, t: 0, d: reducedMotion ? 0.001 : d };
  }
  function applyCamera() {
    const cp = Math.cos(cam.phi);
    camera.position.set(
      cam.target.x + cam.dist * Math.sin(cam.theta) * cp,
      cam.target.y + cam.dist * Math.sin(cam.phi),
      cam.target.z + cam.dist * Math.cos(cam.theta) * cp
    );
    camera.lookAt(cam.target);
    sky.position.copy(camera.position);
  }

  function show(i) {
    ensure(i);
    sets.forEach((s, k) => {
      if (s) s.group.visible = k === i;
    });
    current = i;
    placeSun();
  }
  let swapTimer = 0;
  function select(i, fly) {
    if (i === current) {
      if (fly) flyTo(viewOf(i));
      return;
    }
    clearTimeout(swapTimer);
    if (!fly || reducedMotion || current < 0) {
      show(i);
      Object.assign(cam, viewOf(i));
      flight = null;
      return;
    }
    // Fade out, swap the scene, then glide in to the new building's view.
    stage.classList.add('is-swapping');
    swapTimer = setTimeout(() => {
      show(i);
      const v = viewOf(i);
      Object.assign(cam, { target: v.target.clone(), dist: v.dist * 1.3, theta: v.theta - 0.5, phi: v.phi + 0.12 });
      flyTo(v, 1.8);
      stage.classList.remove('is-swapping');
    }, 260);
  }
  function zoom(f) {
    flight = null;
    const base = sets[current] ? sets[current].view.dist * fit() : 100;
    cam.dist = clamp(cam.dist * f, base * 0.35, base * 2.2);
    lastInteract = elapsed;
  }

  // ---------- Input ----------
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a')) return;
    drag = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    cam.theta -= dx * 0.006;
    cam.phi = clamp(cam.phi + dy * 0.004, 0.06, 1.25);
    flight = null;
    lastInteract = elapsed;
  });
  const endDrag = () => {
    drag = null;
    stage.classList.remove('is-dragging');
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.08 : 0.92);
  }, { passive: false });

  // ---------- Resize / loop ----------
  function resize() {
    const w = Math.max(stage.clientWidth, 1);
    const h = Math.max(stage.clientHeight, 1);
    const before = fit();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    cam.dist *= fit() / before;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  const clock = new THREE.Clock();
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    if (flight) {
      flight.t += dt;
      const k = easeInOutCubic(clamp(flight.t / flight.d, 0, 1));
      cam.target.lerpVectors(flight.from.target, flight.to.target, k);
      cam.dist = lerp(flight.from.dist, flight.to.dist, k);
      cam.theta = lerpAngle(flight.from.theta, flight.to.theta, k);
      cam.phi = lerp(flight.from.phi, flight.to.phi, k);
      if (k >= 1) flight = null;
    } else if (!reducedMotion && !drag && elapsed - lastInteract > 6) {
      cam.theta += dt * 0.03;
    }
    if (!reducedMotion) {
      M.water.normalMap.offset.x += dt * 0.012;
      M.water.normalMap.offset.y += dt * 0.007;
    }
    applyCamera();
    renderer.render(scene, camera);
  }
  function start() {
    if (raf) return;
    clock.getDelta();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  let onScreen = false;
  const io = new IntersectionObserver((entries) => {
    onScreen = entries[0].isIntersecting;
    if (onScreen && !document.hidden) start();
    else stop();
  }, { rootMargin: '100px' });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (onScreen) start();
  });

  setTheme(dark);
  return {
    select,
    overview() {
      if (current >= 0) flyTo(viewOf(current));
    },
    zoom,
    setTheme,
  };
}
