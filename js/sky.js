// Lighting shared by the two interactive model viewers. All lighting math is linear.
import * as THREE from './lib/three.js';

export const LOOKS = {
  day: {
    panorama: 'day', gain: 1.35, sunU: 1218 / 2048,
    horizon: '#c0d0e0', zenith: '#4278b9', ground: '#849794',
    sunColor: '#fff1d8', sunDir: [0.64, 1.1, 0.76], sunI: 3.65,
    hemiSky: '#c2dfff', hemiGround: '#968368', hemiI: 0.65, exposure: 0.91,
    water: '#176976', lit: 0,
  },
  dusk: {
    panorama: 'dusk', gain: 0.178, sunU: 1211 / 2048,
    horizon: '#b58380', zenith: '#283c72', ground: '#252634',
    sunColor: '#ffad69', sunDir: [-0.58, 0.2, -0.86], sunI: 1.18,
    hemiSky: '#8faaff', hemiGround: '#6b564f', hemiI: 0.55, exposure: 1.1,
    water: '#112638', lit: 1,
  },
};

const skyFragment = /* glsl */ `
uniform vec3 horizon, zenith, ground;
uniform float rotation, gain;
uniform sampler2D panorama;
uniform bool ready;
varying vec3 direction;
void main() {
  vec3 d = normalize(direction);
  // Each map contains just the upper hemisphere. The cube-root encoding
  // preserves cloud highlights in a small, filterable 8-bit texture.
  vec2 uv = vec2(atan(d.x, d.z) / 6.2831853 + rotation, asin(max(0., d.y)) / 1.5707963);
  vec3 rgb = texture2D(panorama, uv).rgb;
  vec3 sky = ready ? 8.0 * gain * rgb * rgb * rgb : mix(horizon, zenith, sqrt(max(d.y, 0.)));
  sky = mix(horizon, sky, smoothstep(-0.02, 0.085, d.y));
  #ifdef REFLECTION
    // Break up the horizon reflected in low-e glass with distant treetops and buildings.
    float a = atan(d.x, d.z) * 18.0;
    float ridge = 0.025 + 0.018 * sin(a * 3.0) + 0.012 * sin(a * 12.0);
    float block = fract(123.45 * sin(floor(a) * 3.7));
    ridge += step(0.61, block) * 0.115 * block;
    vec3 site = mix(ground * (0.4 + 0.45 * block), ground, smoothstep(0., 0.22, -d.y));
    sky = mix(site, sky, smoothstep(ridge - 0.015, ridge + 0.015, d.y));
  #endif
  gl_FragColor = vec4(sky, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createLighting(renderer, scene, materials, invalidate) {
  const sun = new THREE.DirectionalLight();
  const hemi = new THREE.HemisphereLight();
  const fog = new THREE.Fog(0xffffff, 100, 800);
  scene.fog = fog;
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  const size = Math.min(renderer.capabilities.maxTextureSize, window.innerWidth < 800 ? 1536 : 2048);
  sun.shadow.mapSize.set(size, size);
  sun.shadow.bias = -0.00009;
  sun.shadow.normalBias = 0.026;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const sphere = new THREE.SphereGeometry(1, 40, 24);
  const sky = new THREE.Mesh(sphere);
  sky.scale.setScalar(3000);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  const cache = new Map();

  function environment(look) {
    if (cache.has(look)) return cache.get(look);
    const [sx, , sz] = look.sunDir;
    const uniforms = {
      panorama: { value: null }, ready: { value: false },
      rotation: { value: look.sunU - Math.atan2(sx, sz) / (Math.PI * 2) },
      gain: { value: look.gain }, horizon: { value: new THREE.Color(look.horizon) },
      zenith: { value: new THREE.Color(look.zenith) }, ground: { value: new THREE.Color(look.ground) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec3 direction; void main(){ direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: skyFragment,
    });
    const entry = { material, texture: null };
    cache.set(look, entry);
    // Render a reflection probe once per theme. The main camera still sees
    // the actual neighbourhood, including the ground below the horizon.
    function bake() {
      invalidate();
      if (!renderer.extensions.has('EXT_color_buffer_float') &&
          !renderer.extensions.has('EXT_color_buffer_half_float')) return;
      const probe = new THREE.Scene();
      const copy = material.clone();
      copy.uniforms = uniforms;
      copy.defines.REFLECTION = 1;
      const dome = new THREE.Mesh(sphere, copy);
      dome.scale.setScalar(50);
      probe.add(dome);
      const pmrem = new THREE.PMREMGenerator(renderer);
      entry.texture = pmrem.fromScene(probe, 0.012).texture;
      pmrem.dispose();
      copy.dispose();
      if (sky.material === material) scene.environment = entry.texture;
    }
    const url = new URL('../images/sky/' + look.panorama + '.webp', import.meta.url);
    new THREE.TextureLoader().load(url.href, (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      uniforms.panorama.value = tex;
      uniforms.ready.value = true;
      bake();
    }, undefined, bake);
    return entry;
  }

  let look;
  function setTheme(dark) {
    look = dark ? LOOKS.dusk : LOOKS.day;
    const env = environment(look);
    sky.material = env.material;
    scene.environment = env.texture;
    fog.color.set(look.horizon);
    hemi.color.set(look.hemiSky);
    hemi.groundColor.set(look.hemiGround);
    hemi.intensity = look.hemiI;
    sun.color.set(look.sunColor);
    sun.intensity = look.sunI;
    renderer.toneMappingExposure = look.exposure;
    materials.spill.opacity = 0.19 * look.lit;
    materials.spill.visible = !!look.lit;
    materials.lamp.emissiveIntensity = 3.2 * look.lit;
    materials.pool.emissiveIntensity = 0.04 + 0.42 * look.lit;
    materials.water.color.set(look.water);
    materials.glassLit.emissiveIntensity = look.lit;
    materials.cwLit.emissiveIntensity = look.lit;
    return look;
  }

  function placeSun(radius, target) {
    if (!look) return;
    sun.target.position.copy(target);
    sun.position.set(...look.sunDir).setLength(radius * 3).add(target);
    const c = sun.shadow.camera;
    c.left = c.bottom = -radius;
    c.right = c.top = radius;
    c.near = 1;
    c.far = radius * 6;
    c.updateProjectionMatrix();
    fog.near = radius * 1.2;
    fog.far = radius * (look.lit ? 7 : 10);
    renderer.shadowMap.needsUpdate = true;
  }
  return { sky, setTheme, placeSun };
}
