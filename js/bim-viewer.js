// Building design viewer: a coordinated model of an example home and office on a real South Florida lot,
// drawn as three discipline layers (architectural, structural, MEP) that can be switched off, with floors
// that pull apart. Same sky, sun and landscape as the Project types viewer: midday in the light theme,
// dusk with lit interiors in the dark theme. The models are in js/bim/ and are built the first time they are shown.
import * as THREE from './lib/three.js';
import { clamp, lerp, easeInOutCubic } from './noise.js';
import { TEX, worldMapped, makeEnvironment } from './materials.js';
import { Kit as SiteKit, createMaterials as createSiteMaterials, createShared } from './scene-kit.js';
import { Kit } from './bim.js';
import { LOOKS, SKY_VS, SKY_FS } from './sky.js';
import buildHome from './bim/home.js';
import buildOffice from './bim/office.js';

const LAYERS = ['arch', 'struct', 'mep'];
const BUILDERS = { home: buildHome, office: buildOffice };

// Materials for the coordinated model, by the names the builders use. Architecture and site use the same
// finishes as the Project types viewer. Structure and MEP keep the usual coordination colours (steel red,
// lumber tan; HVAC blue, plumbing green, fire red, electrical yellow) but with real surface finishes.
function createBimMaterials(M) {
  const std = (color, roughness = 0.85, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const B = {
    // Architecture
    render: M.stucco,
    cladding: worldMapped(std('#3a3c3f', 0.72), TEX.cladding(), 1.2),
    timber: M.deck,
    fence: worldMapped(std('#8a6a4d', 0.85), TEX.cladding(), 0.8),
    interior: std('#ebe8e1', 0.92, 0, { emissive: '#ffcf96', emissiveIntensity: 0 }),
    mullion: M.frame,
    metal: M.alum,
    spandrel: M.spandrel,
    roof: M.roofFlat,
    glass: std('#4f6f7b', 0.04, 0.55, { transparent: true, opacity: 0.5, depthWrite: false }),
    green: worldMapped(std('#617b3c', 1), TEX.leaf(), 1.2),
    pooltile: worldMapped(std('#d9e6e4', 0.5), TEX.paving(), 0.5),
    water: std('#2aa3c0', 0.04, 0.1, { transparent: true, opacity: 0.82, depthWrite: false, emissive: '#1a9ec2', emissiveIntensity: 0 }),
    fabric: worldMapped(std('#8b9096', 0.95), TEX.fabric(), 0.4),
    wood: worldMapped(std('#9a6f4c', 0.6), TEX.lumber(), 0.8),
    white: std('#f4f3ef', 0.5),
    dark: std('#2a2c30', 0.6),
    stone: worldMapped(std('#e6e1d6', 0.45), TEX.render(), 1),
    light: std('#fff6e4', 0.4, 0, { emissive: '#ffe0b0', emissiveIntensity: 0 }),
    // Site pieces drawn with the coordinated model (drives, terraces, pools)
    grass: M.grass,
    paving: M.paver,
    asphalt: M.asphalt,
    plinth: M.concrete,
    trunk: M.bark,
    leaf: M.hedge,
    carpaint: M.carBody,
    tyre: M.rubber,
    carglass: M.carGlass,
    // Structure
    steel: std('#9a4129', 0.55, 0.35),
    framing: worldMapped(std('#dcc296', 0.8), TEX.lumber(), 0.8),
    lvl: worldMapped(std('#c99558', 0.7), TEX.lumber(), 0.6),
    osb: worldMapped(std('#cfa46a', 0.9), TEX.osb(), 1.2),
    concrete: worldMapped(std('#bab6ae', 0.9), TEX.concrete(), 2.4),
    // MEP
    mech: worldMapped(std('#7fb2d0', 0.38, 0.6), TEX.metal(), 1),
    equip: worldMapped(std('#cfd6db', 0.5, 0.4), TEX.louvre(), 0.6),
    plumb: std('#2f9a6a', 0.42, 0.25),
    fire: std('#c3322d', 0.42, 0.25),
    elec: std('#dfa61c', 0.5, 0.3),
    pv: M.pv,
  };
  // Every Project types finish is also available to the builders by its own name (stucco, cw, frame, roofTile...).
  return { ...M, ...B };
}

export function createBuildingViewer({ canvas, stage, labelsEl, dark = true, reducedMotion = false }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('WebGL is not available for the building viewer.', err);
    return null;
  }
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // shadows re-render only when something moves or a layer changes

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 5000);
  const fog = new THREE.Fog(0xffffff, 200, 1200);
  scene.fog = fog;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.04;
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

  const M = createSiteMaterials();
  const S = createShared();
  const mats = createBimMaterials(M);
  const models = {};
  function ensure(id) {
    if (!models[id]) {
      const k = new Kit();
      const siteGroup = new THREE.Group();
      const site = new SiteKit(siteGroup, M, S, id === 'home' ? 4101 : 4202);
      const spec = BUILDERS[id]({ k, site, M: mats });
      const built = k.build(mats);
      site.finish();
      built.root.add(siteGroup);
      built.root.position.set(-spec.center.x, 0, -spec.center.z);
      built.root.visible = false;
      scene.add(built.root);
      models[id] = { ...spec, ...built, top: Math.max(...built.floors.keys()) };
    }
    return models[id];
  }

  // ---------- Callouts ----------
  let labelEls = [];
  function makeLabels(model) {
    labelsEl.textContent = '';
    labelEls = model.labels.map((l) => {
      const el = document.createElement('span');
      el.className = `callout callout--${l.layer}`;
      el.textContent = l.text;
      labelsEl.appendChild(el);
      return el;
    });
  }

  // ---------- State ----------
  const state = { building: 'home', layers: { arch: true, struct: true, mep: true }, explode: 0, explodeTarget: 0 };
  const cam = { target: new THREE.Vector3(0, 3, 0), dist: 36, theta: 2.35, phi: 0.42 };
  let isDark = dark;
  let flight = null;
  let elapsed = 0;
  let lastInteract = -10;
  const size = { w: 1, h: 1 };

  function applyLayers() {
    const m = models[state.building];
    for (const { layers } of m.floors.values()) {
      for (const l of LAYERS) layers[l].visible = state.layers[l];
    }
    renderer.shadowMap.needsUpdate = true;
  }
  function applyExplode() {
    const m = models[state.building];
    const t = easeInOutCubic(state.explode);
    for (const [f, { group }] of m.floors) group.position.y = f > 0 ? f * m.gap * t : 0;
    renderer.shadowMap.needsUpdate = true;
  }
  function frameView(m) {
    const a = camera.aspect;
    const extra = a < 0.9 ? 1.5 : a < 1.3 ? 1.2 : 1;
    const e = state.explodeTarget;
    const y = m.view.y ?? m.center.y * 0.9;
    return {
      target: new THREE.Vector3(0, y + e * m.gap * m.top * 0.5, 0),
      dist: m.view.dist * extra * (1 + e * (0.15 + m.top * 0.06)),
      theta: m.view.theta,
      phi: m.view.phi,
    };
  }
  function flyTo(view) {
    flight = { from: { target: cam.target.clone(), dist: cam.dist, theta: cam.theta, phi: cam.phi }, to: view, t: 0, d: reducedMotion ? 0.001 : 1.2 };
  }
  function placeSun() {
    const m = models[state.building];
    if (!m) return;
    const L = isDark ? LOOKS.dusk : LOOKS.day;
    const dir = new THREE.Vector3(...L.sunDir).normalize();
    sun.target.position.set(0, 0, 0);
    sun.position.copy(dir).multiplyScalar(m.R * 3);
    const c = sun.shadow.camera;
    c.left = c.bottom = -m.R;
    c.right = c.top = m.R;
    c.near = 1;
    c.far = m.R * 6;
    c.updateProjectionMatrix();
    // Midday air is clear: distant trees and houses keep their colour. Dusk haze closes in.
    fog.near = m.R * (isDark ? 2.5 : 4);
    fog.far = m.R * (isDark ? 16 : 30);
    renderer.shadowMap.needsUpdate = true;
  }
  function setBuilding(id, animate = true) {
    if (!BUILDERS[id]) return;
    ensure(id);
    for (const [k, m] of Object.entries(models)) m.root.visible = k === id;
    state.building = id;
    const m = models[id];
    placeSun();
    makeLabels(m);
    applyLayers();
    applyExplode();
    const view = frameView(m);
    if (animate) flyTo(view);
    else Object.assign(cam, view, { target: view.target.clone() });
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
    mats.light.emissiveIntensity = 0.35 + L.lit * 2.6;
    mats.glass.opacity = d ? 0.32 : 0.5; // clearer at dusk, so lit interiors read through the glazing
    mats.interior.emissiveIntensity = L.lit * 0.32; // warm bounce from the room lights on walls and ceilings
    mats.water.emissiveIntensity = L.lit * 0.5;
    placeSun();
  }

  // ---------- Input ----------
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    drag = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    cam.theta -= (e.clientX - drag.x) * 0.006;
    cam.phi = clamp(cam.phi + (e.clientY - drag.y) * 0.005, 0.04, 1.45);
    drag.x = e.clientX;
    drag.y = e.clientY;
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
  function zoom(f) {
    flight = null;
    const base = models[state.building].view.dist;
    cam.dist = clamp(cam.dist * f, base * 0.25, base * 2.2);
    lastInteract = elapsed;
  }

  // ---------- Loop ----------
  function resize() {
    size.w = Math.max(stage.clientWidth, 1);
    size.h = Math.max(stage.clientHeight, 1);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  const v = new THREE.Vector3();
  function updateLabels() {
    const m = models[state.building];
    const t = easeInOutCubic(state.explode);
    m.labels.forEach((l, i) => {
      const el = labelEls[i];
      if (!el) return;
      v.set(l.pos[0], l.pos[1] + (l.f > 0 ? l.f * m.gap * t : 0), l.pos[2]).add(m.root.position).project(camera);
      const off = !state.layers[l.layer] || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      el.classList.toggle('is-off', off);
      if (off) return;
      el.style.transform = `translate(${((v.x * 0.5 + 0.5) * size.w).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * size.h - 12).toFixed(1)}px) translate(-50%, -100%)`;
    });
  }

  const clock = new THREE.Clock();
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    if (state.explode !== state.explodeTarget) {
      const step = reducedMotion ? 1 : dt / 0.9;
      state.explode = state.explode < state.explodeTarget ? Math.min(state.explodeTarget, state.explode + step) : Math.max(state.explodeTarget, state.explode - step);
      applyExplode();
    }
    if (flight) {
      flight.t += dt;
      const k = easeInOutCubic(clamp(flight.t / flight.d, 0, 1));
      cam.target.lerpVectors(flight.from.target, flight.to.target, k);
      cam.dist = lerp(flight.from.dist, flight.to.dist, k);
      cam.theta = flight.from.theta + (((flight.to.theta - flight.from.theta + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
      cam.phi = lerp(flight.from.phi, flight.to.phi, k);
      if (k >= 1) flight = null;
    } else if (!reducedMotion && !drag && elapsed - lastInteract > 6) {
      cam.theta += dt * 0.04;
    }
    if (!reducedMotion && M.water.normalMap) {
      M.water.normalMap.offset.x += dt * 0.012;
      M.water.normalMap.offset.y += dt * 0.007;
    }
    const cp = Math.cos(cam.phi);
    camera.position.set(cam.target.x + cam.dist * Math.sin(cam.theta) * cp, cam.target.y + cam.dist * Math.sin(cam.phi), cam.target.z + cam.dist * Math.cos(cam.theta) * cp);
    camera.lookAt(cam.target);
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
    updateLabels();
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
  new IntersectionObserver((entries) => {
    onScreen = entries[0].isIntersecting;
    if (onScreen && !document.hidden) start();
    else stop();
  }, { rootMargin: '100px' }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (onScreen) start();
  });

  setBuilding('home', false);
  setTheme(dark);
  frame();
  stop();

  return {
    setBuilding,
    setLayer(layer, on) {
      state.layers[layer] = on;
      applyLayers();
    },
    setExplode(on) {
      state.explodeTarget = on ? 1 : 0;
      flyTo(frameView(models[state.building]));
    },
    zoom,
    setTheme,
  };
}
