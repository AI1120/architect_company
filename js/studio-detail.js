// Shared finishes and planting for the two coordinated studies and the construction model.
// Materials stay on the original floor/discipline so the same details work in section.
import * as THREE from './lib/three.js';
import { TEX, worldMapped } from './materials.js';
import { mulberry32, noise2 } from './noise.js';
import { visionGlass } from './glazing.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const up = V(0, 1, 0);
const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// Vein-cut stone with staggered joints. All courses continue across adjacent objects.
let stoneMap;
function limestone() {
  if (!stoneMap) {
    const n = 512, data = new Uint8Array(n * n * 4);
    const rnd = mulberry32(298);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const row = Math.floor(y / 64), dx = (x + 64 * (row % 2)) % n;
      const v = y + 6 * noise2(x / 95, y / 83) + 2 * noise2(x / 27, y / 42);
      const grain = noise2(x / 30, v * 0.85) * 15 + noise2(x / 83, v * 0.14) * 19;
      const joint = dx % 128 === 0 || y % 64 === 0;
      const tile = noise2(Math.floor(dx / 128) * 12, row * 2);
      const b = 175 + grain + 15 * tile + 11 * rnd() - (rnd() > .981 ? 36 : 0) - (joint ? 65 : 0);
      const i = (y * n + x) * 4;
      data[i] = Math.min(255, b + 12);
      data[i + 1] = Math.min(255, b);
      data[i + 2] = b - 21;
      data[i + 3] = 255;
    }
    stoneMap = new THREE.DataTexture(data, n, n);
    stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping;
    stoneMap.colorSpace = THREE.SRGBColorSpace;
    stoneMap.magFilter = THREE.LinearFilter;
    stoneMap.minFilter = THREE.LinearMipmapLinearFilter;
    stoneMap.generateMipmaps = true;
    stoneMap.anisotropy = 4;
    stoneMap.needsUpdate = true;
  }
  return worldMapped(std(0xffffff, .74), stoneMap, 4.8);
}

// A little variation in the angle and tint of adjacent insulated glass panels.
// Reflect the actual sky probe, leaving the modeled rooms visible behind it.
export function facade() {
  const m = visionGlass();
  m.color.set('#829fa6');
  m.roughness = .078;
  m.metalness = .72;
  const base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'studio-low-e-v1';
  m.onBeforeCompile = shader => {
    base(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 panelPoint;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          panelPoint = (instanceMatrix * vec4(transformed,1.)).xyz;
        #else
          panelPoint = transformed;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 panelPoint;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 pane = vec2((panelPoint.x + panelPoint.z) / 1.5, panelPoint.y / 3.95);
        float tilt = fract(sin(dot(floor(pane), vec2(23.31,9.71))) * 452.1) - .5;
        vec2 bow = sin(fract(pane)*6.283185);
        normal = normalize(normal + vec3(.007*bow.x, .013*bow.y + .038*tilt, 0.));`)
      .replace('#include <opaque_fragment>', `
        outgoingLight *= vec3(0.95,1.,1.025) * (1. + tilt*.20);
        #include <opaque_fragment>`);
  };
  return m;
}

export function finishes() {
  const strip = std('#ffe7bd', .42);
  strip.emissive.set('#ffae59');
  const foliage = new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, vertexColors:true, roughness:.87 });
  return {
    limestone: limestone(),
    cedar: worldMapped(std('#b47849', .64), TEX.lumber(), 1.8),
    bronze: std('#ae7745', .36, .54),
    patina: std('#493e34', .4, .58),
    porcelain: worldMapped(std('#f4f0e5', .76), TEX.render(), 1.5),
    basalt: worldMapped(std('#373934', .74), TEX.concrete(), 1.8),
    linen: worldMapped(std('#e1d6c3', .89), TEX.fabric(), .4),
    strip, foliage,
  };
}

// Instanced, arched leaf fans. Shading deepens at the root of each blade.
const fans = new Map();
function fan(kind) {
  if (fans.has(kind)) return fans.get(kind);
  const grass = kind === 'grass';
  const rnd = mulberry32(grass ? 881 : 938);
  const pos = [], rgb = [], indices = [];
  const count = grass ? 24 : 15;
  const lo = new THREE.Color(grass ? '#506121' : '#164531');
  const hi = new THREE.Color(grass ? '#d0c17a' : '#86ac5d');
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + rnd() * .3, s = Math.sin(a), c = Math.cos(a);
    const reach = .11 + .56 * i / count;
    const height = (.87 + rnd() * .33) * (1 - .49 * i / count);
    const shade = lo.clone().lerp(hi, rnd() * .9);
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, r = reach * (.04 + t ** 1.42);
      const y = height * (t + (.38 + .59 * i / count) * t * (1 - t)) - reach * t ** 4 * .43;
      const w = (grass ? .024 : .092) * Math.pow(Math.sin(t * 2.96 + .18), .7);
      const index = pos.length / 3;
      for (const sign of [-1, 1]) {
        pos.push(c * r + sign * w * s, y + sign * w * .3, s * r - sign * w * c);
        const v = (.18 + .98 * t) * (1 + .09 * sign);
        rgb.push(shade.r * v, shade.g * v, shade.b * v);
      }
      if (j) indices.push(index - 2, index, index + 1, index - 2, index + 1, index - 1);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(rgb,3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  fans.set(kind, shape);
  return shape;
}
export function plant(k, f, x, y, z, scale, kind = 'broad', layer = 'arch') {
  k.shapes[kind] = fan(kind);
  const angle = x * 11.53 + z * 17.61;
  k.push(f, layer, 'foliage', kind, V(x,y,z), new THREE.Quaternion().setFromAxisAngle(up, angle),
    V(scale, scale * (1.06 + .22 * Math.sin(angle)), scale));
}
export function planter(k, f, x, y, z, radius, layer = 'arch') {
  const h = radius * 1.52;
  k.cyl(f, layer, 'basalt', x, y, z, radius * .85, h);
  k.cyl(f, layer, 'bronze', x, y + h * .88, z, radius * .875, .024);
  k.cyl(f, layer, 'patina', x, y + h, z, radius * .79, .014);
  plant(k, f, x, y + h, z, radius * 2.7, 'broad', layer);
}
