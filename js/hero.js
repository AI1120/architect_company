// Hero scene: an illustrative 14-story office tower and a row of family homes on the waterfront.
// They are built stage by stage on load (foundations, structure, MEP, envelope) with a day/night mood
// tied to the site theme and a draggable split between the complete design model and the as-built state.
import * as THREE from './lib/three.js';
import { fbm, mulberry32, clamp, lerp, smoothstep, easeInOutCubic } from './noise.js';
import { ARCHETYPES, pickWeighted } from './buildings.js';
import { TEX, worldMapped } from './materials.js';
import { createMaterials as landscapeMaterials } from './scene-kit.js';
import { modelRenderer } from './model-renderer.js';
import { createLighting } from './sky.js';
import { finishes, facade } from './studio-detail.js';
import { constructionSite, towerSkin } from './construction-site.js';
import { Kit, archWall, frameWall, wBeam, wColumn, createMaterials, paintMaterials } from './bim.js';

const LAND_Y = 2.5;
const FLOOR = 4.2;
const NF = 14;
const lvl = (f) => LAND_Y + 0.3 + f * FLOOR;
const SHORE = 96;

const LAYER_ENV = 1;
const LAYER_BP = 2;
const MASK_BUILT = (1 << 0) | (1 << LAYER_ENV);

const BUILD_SECONDS = 28;

const PALETTE = {
  day: {
    skyTop: '#4a82bf', skyHorizon: '#d6e3eb', sun: '#fff4e2',
    waterDeep: '#1a4960', waterShallow: '#3a7690', waterSky: '#b6cfdf', glow: '#ffd27a',
    land: '#7d8866', windowLit: '#ffd9a0',
    bpBg: '#e9f1f6', bpLine: '#1d6ea8',
    markWhite: '#f2f2ee', markYellow: '#e8b923', steelDark: '#4a4f57', rail: '#c9ced4', carGlass: '#1c2733',
    hull: '#2b3440', white: '#f1f2f0', sail: '#fbfaf5',
  },
  night: {
    skyTop: '#02050c', skyHorizon: '#192842', sun: '#cbd9ff',
    waterDeep: '#03070d', waterShallow: '#0a1627', waterSky: '#1b2a46', glow: '#ffc56b',
    land: '#151a1c', windowLit: '#ffcf8a',
    bpBg: '#06131f', bpLine: '#4cc0ee',
    markWhite: '#8d9298', markYellow: '#7d6a2e', steelDark: '#2a2e34', rail: '#7d848c', carGlass: '#0b0f15',
    hull: '#12161c', white: '#8a9099', sail: '#9ca3ad',
  },
};

const WATER_VS = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const WATER_FS = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSky;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform vec3 uGlowColor;
uniform float uGlow;
uniform float uTime;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
void main() {
  vec2 p = vWorld.xz;
  vec2 g = vec2(0.0);
  g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 0.045 + uTime * 0.9) * 0.6;
  g += vec2(-0.5, 0.86) * cos(dot(p, vec2(-0.5, 0.86)) * 0.09 + uTime * 1.3) * 0.35;
  g += vec2(0.2, -0.98) * cos(dot(p, vec2(0.2, -0.98)) * 0.21 + uTime * 2.1) * 0.2;
  g += vec2(0.95, 0.31) * cos(dot(p, vec2(0.95, 0.31)) * 0.53 + uTime * 2.9) * 0.1;
  vec3 n = normalize(vec3(-g.x * 0.11, 1.0, -g.y * 0.11));
  vec3 v = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 col = mix(uDeep, uShallow, 0.35 + 0.2 * g.x);
  col = mix(col, uSky, clamp(fres * 0.9 + 0.08, 0.0, 1.0));
  vec3 r = reflect(-v, n);
  float spec = pow(max(dot(r, normalize(uSunDir)), 0.0), 240.0);
  col += uSunColor * spec * 0.75;
  // Night reflections. Trace the sight line from the camera through this point to the promenade lamp row
  // (z = 92, 20 m spacing) and to the tower's lit face (z = 14); lights there leave broken streaks on the water.
  vec2 cxz = cameraPosition.xz;
  vec2 pxz = vWorld.xz + g * 1.6;
  float den = pxz.y - cxz.y;
  den = abs(den) < 1e-3 ? -1e-3 : den;
  float broken = 0.3 + 0.7 * smoothstep(0.3, 0.9, 0.5 + 0.5 * sin(length(pxz - cxz) * 0.3 + g.x * 4.0 + uTime * 1.5));
  float t = (92.0 - cxz.y) / den;
  float xc = cxz.x + t * (pxz.x - cxz.x);
  float dl = abs(fract((xc + 400.0) / 20.0 + 0.5) - 0.5) * 20.0;
  float streak = exp(-dl * dl / 2.5) * step(1.0, t) * exp(-(t - 1.0) * 3.0) * step(abs(xc), 400.0);
  col += uGlowColor * uGlow * streak * broken * 0.9;
  float t2 = (14.0 - cxz.y) / den;
  float xt = cxz.x + t2 * (pxz.x - cxz.x);
  float tower = smoothstep(24.0, 17.0, abs(xt - 21.0)) * step(1.0, t2) * exp(-(t2 - 1.0) * 1.2);
  col += vec3(0.78, 0.86, 1.0) * uGlow * tower * broken * 0.3;
  float dist = length(cameraPosition - vWorld);
  col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const CITY_VS = /* glsl */ `
attribute vec4 aStyle;
varying vec3 vWorld;
varying vec3 vN;
varying vec3 vColor;
varying vec4 vStyle;
varying vec3 vCenter;
varying float vRadius;
varying float vTop;
void main() {
  #ifdef USE_INSTANCING
    mat4 im = instanceMatrix;
  #else
    mat4 im = mat4(1.0);
  #endif
  vec4 w = modelMatrix * im * vec4(position, 1.0);
  vWorld = w.xyz;
  mat3 m = mat3(im);
  vec3 s2 = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
  vN = normalize(mat3(modelMatrix) * (m * (normal / s2)));
  #ifdef USE_INSTANCING_COLOR
    vColor = instanceColor;
  #else
    vColor = vec3(0.7);
  #endif
  vStyle = aStyle;
  vCenter = (modelMatrix * vec4(im[3].xyz, 1.0)).xyz;
  vRadius = sqrt(s2.x) * 0.5;
  vTop = vCenter.y + sqrt(s2.y);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// Facade types match js/buildings.js. Every pattern has an average so distant facades stay calm instead of shimmering.
const CITY_FS = /* glsl */ `
uniform vec3 uLit;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform float uNight;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
varying vec3 vN;
varying vec3 vColor;
varying vec4 vStyle;
varying vec3 vCenter;
varying float vRadius;
varying float vTop;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  if (length(cameraPosition - vWorld) > uFogFar*.92) discard;
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vWorld);
  float type = floor(vStyle.x + 0.5);
  float litShare = vStyle.y;
  float seed = vStyle.z;
  float crown = mod(vStyle.w, 2.0);
  float green = step(1.5, vStyle.w);
  vec3 base = vColor;
  vec3 sunDir = normalize(uSunDir);
  float diff = max(dot(n, sunDir), 0.0);
  vec3 light = vec3(0.5 + 0.22 * n.y) + uSunColor * diff * 0.75;
  light = mix(light, vec3(0.15, 0.17, 0.23), uNight);
  vec3 r = reflect(-v, n);
  vec3 skyRef = mix(uSkyHorizon, uSkyTop, clamp(r.y * 1.6 + 0.15, 0.0, 1.0));
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 col;
  if (n.y > 0.6) {
    // Roofs: membrane, or planted terraces on housing.
    float planted = green * step(0.25, fract(seed * 7.31));
    col = mix(vec3(0.34, 0.35, 0.37), vec3(0.3, 0.44, 0.25), planted) * light;
  } else if (n.y < -0.6) {
    col = base * 0.25 * light;
  } else {
    #ifdef ROUND
      vec2 dd = vWorld.xz - vCenter.xz;
      float u = atan(dd.y, dd.x) * vRadius;
    #else
      float u = dot(vWorld.xz, normalize(vec2(-n.z, n.x)));
    #endif
    float y = vWorld.y - vCenter.y;
    float floorH = 4.0;
    float bay = 1.6;
    if (type == 1.0) { floorH = 3.1; bay = 7.0; }
    else if (type == 2.0) { floorH = 3.2; bay = 3.2; }
    else if (type == 3.0) { floorH = 4.0; bay = 1.3; }
    else if (type == 6.0) { floorH = 3.8; bay = 2.4; }
    vec2 cell = vec2(u / bay, y / floorH);
    vec2 f = fract(cell);
    vec2 id = floor(cell);
    vec2 fw = fwidth(cell);
    // Each axis fades to its own average once it gets too fine to draw, so distant towers keep their
    // floor-by-floor lighting while sub-pixel mullions blend out.
    vec2 aa = 1.0 - smoothstep(vec2(0.25), vec2(0.7), fw);

    float gx = 1.0; float ax = 1.0;
    float gy = 1.0; float ay = 1.0;
    vec3 solid = base;
    if (type == 0.0) {
      gx = step(0.06, f.x); ax = 0.94; gy = step(0.13, f.y); ay = 0.87;
      solid = mix(base, vec3(0.78), 0.35);
    } else if (type == 1.0) {
      gx = step(0.04, f.x) * step(f.x, 0.96); ax = 0.92; gy = step(0.17, f.y); ay = 0.83;
      solid = mix(base, vec3(0.96), 0.2);
    } else if (type == 2.0) {
      gx = step(0.22, f.x) * step(f.x, 0.78); ax = 0.56; gy = step(0.25, f.y) * step(f.y, 0.85); ay = 0.6;
    } else if (type == 3.0) {
      gx = step(0.34, f.x); ax = 0.66; gy = step(0.08, f.y); ay = 0.92;
      solid = mix(base, vec3(0.93), 0.6);
    } else if (type == 4.0) {
      float shop = step(y, 6.0);
      gx = mix(step(0.05, f.x), step(0.04, fract(u / 4.0)), shop); ax = 0.95;
      gy = mix(step(0.2, f.y), 1.0, shop); ay = mix(0.8, 1.0, shop);
      solid = mix(base, vec3(0.86), 0.2);
    } else if (type == 6.0) {
      gx = step(0.03, f.x); ax = 0.97; gy = step(0.4, f.y); ay = 0.6;
      solid = mix(base, vec3(0.9), 0.5);
    } else {
      gx = 0.0; ax = 0.0;
      solid = base * (0.82 + 0.18 * step(0.5, fract(y * 1.4)));
    }
    float g = mix(ax, gx, aa.x) * mix(ay, gy, aa.y);

    bool home = type == 1.0 || type == 2.0;
    vec3 tint = home ? vec3(.048,.067,.08) : base * .20;
    vec3 dayGlass = mix(tint, skyRef, 0.12 + 0.48 * fres) + uSunColor * pow(max(dot(r, sunDir), 0.0), 60.0) * 0.5;
    // Offices light whole floors in zones of six bays; homes light unit by unit, mostly warm.
    float zoneW = home ? 1.0 : 6.0;
    vec2 zid = vec2(floor(id.x / zoneW), id.y);
    float la = 1.0 - smoothstep(0.45, 1.0, max(fw.y, fw.x / zoneW));
    vec3 cool = vec3(0.82, 0.9, 1.0);
    float warmShare = home ? 0.85 : 0.2;
    float lit = mix(litShare, step(1.0 - litShare, h21(zid + seed * 31.7)), la);
    vec3 litCol = mix(cool, uLit, step(1.0 - warmShare, h21(zid * 1.7 + seed))) * (0.12 + 0.29 * h21(zid * 2.3 + seed * 5.0));
    litCol = mix(mix(cool, uLit, warmShare) * 0.7, litCol, la);
    if (type == 4.0 && y < 6.0) { lit = 1.0; litCol = uLit * 1.2; }
    vec3 darkGlass = vec3(0.015, 0.022, 0.04) + skyRef * 0.2;
    vec3 glass = mix(dayGlass, mix(darkGlass, litCol, lit), uNight);
    col = mix(solid * light, glass, g) * (.68 + .20 * h21(id+seed));

    if (crown > 0.5) {
      float band = smoothstep(4.0, 0.6, vTop - vWorld.y);
      vec3 cc = mix(vec3(0.86, 0.93, 1.0), mix(vec3(0.45, 0.82, 1.0), uLit, step(0.5, fract(seed * 3.1))), step(0.34, fract(seed * 5.7)));
      col += cc * band * uNight * 1.3;
    }
    col *= 0.78 + 0.22 * smoothstep(0.0, 24.0, vWorld.y - 6.0);
  }
  float dist = length(cameraPosition - vWorld);
  col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function prepPalette(src) {
  const out = {};
  for (const [k, v] of Object.entries(src)) {
    if (typeof v === 'string') out[k] = new THREE.Color(v);
    else out[k] = v;
  }
  return out;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Shoreline: a straight seawall in front of the site, gently wandering further out.
function coastZ(x) {
  const away = smoothstep(380, 900, Math.abs(x));
  return SHORE + away * (60 * (fbm(x * 0.0016 + 3.7, 1.3, 4) - 0.5) + 30 * Math.sin(x * 0.0021));
}

// ---------- Office tower: podium, 12-story office tower, concrete core, steel frame ----------
const T = { x0: 0, x1: 42, z0: -14, z1: 14 };
const POD = { x0: -6, x1: 48, z0: -20, z1: 20 };
const CORE = { x0: 16.8, x1: 25.2, z0: -4.67, z1: 4.67 };
const XS = [0, 8.4, 16.8, 25.2, 33.6, 42];
const ZS = [-14, -4.67, 4.67, 14];

function buildTower(k) {
  const Y0 = LAND_Y;
  k.box(0, 'struct', 'concrete', POD.x0 - 1, Y0 - 1.6, POD.z0 - 1, POD.x1 + 1, Y0 + 0.3, POD.z1 + 1);
  for (let f = 0; f <= NF; f++) {
    const y = lvl(f);
    const podium = f <= 1;
    const fp = podium ? POD : T;
    const slab = f <= 2 ? POD : T;
    // ---- Structure ----
    if (f >= 1) {
      k.box(f, 'struct', 'concrete', slab.x0 - 0.2, y - 0.3, slab.z0 - 0.2, slab.x1 + 0.2, y, slab.z1 + 0.2);
      const zl = f <= 2 ? [POD.z0, ...ZS, POD.z1] : ZS;
      const xl = f <= 2 ? [POD.x0, ...XS, POD.x1] : XS;
      for (const z of zl) wBeam(k, f, 'x', slab.x0 + 0.2, slab.x1 - 0.2, z, y - 0.3, 0.6, 0.24);
      for (const x of xl) {
        if (x > CORE.x0 - 0.1 && x < CORE.x1 + 0.1) {
          wBeam(k, f, 'z', slab.z0 + 0.2, CORE.z0, x, y - 0.3, 0.6, 0.24);
          wBeam(k, f, 'z', CORE.z1, slab.z1 - 0.2, x, y - 0.3, 0.6, 0.24);
        } else wBeam(k, f, 'z', slab.z0 + 0.2, slab.z1 - 0.2, x, y - 0.3, 0.6, 0.24);
      }
      for (let j = 0; j < XS.length - 1; j++) {
        const x = (XS[j] + XS[j + 1]) / 2;
        if (x > CORE.x0 && x < CORE.x1) continue;
        wBeam(k, f, 'z', T.z0 + 0.3, T.z1 - 0.3, x, y - 0.3, 0.45, 0.18);
      }
    }
    if (f === NF) break;
    const top = lvl(f + 1) - 0.9;
    const yTop = lvl(f + 1) - 0.3;
    const colX = podium ? [POD.x0, ...XS, POD.x1] : XS;
    const colZ = podium ? [POD.z0, ...ZS, POD.z1] : ZS;
    for (const x of colX) {
      for (const z of colZ) {
        if (x > CORE.x0 - 0.5 && x < CORE.x1 + 0.5 && z > CORE.z0 - 0.5 && z < CORE.z1 + 0.5) continue;
        wColumn(k, f, x, z, y, top, 0.52);
      }
    }
    k.box(f, 'struct', 'concrete', CORE.x0, y, CORE.z0, CORE.x1, yTop, CORE.z0 + 0.4);
    k.box(f, 'struct', 'concrete', CORE.x0, y, CORE.z1 - 0.4, CORE.x1, yTop, CORE.z1);
    k.box(f, 'struct', 'concrete', CORE.x0, y, CORE.z0, CORE.x0 + 0.4, yTop, CORE.z1);
    k.box(f, 'struct', 'concrete', CORE.x1 - 0.4, y, CORE.z0, CORE.x1, yTop, CORE.z1);
    k.box(f, 'struct', 'concrete', 20.8, y, CORE.z0, 21.2, yTop, CORE.z1);

    // ---- MEP: shafts, VAV loop and branches, sprinklers, cable trays, lighting ----
    const up = lvl(f + 1);
    const yc = up - 1.25;
    const ys = up - 1.0;
    k.box(f, 'mep', 'mech', 25.4, y, -3.6, 26.9, up, -1.4);
    k.box(f, 'mep', 'mech', 15.1, y, 1.4, 16.6, up, 3.6);
    k.pipe(f, 'mep', 'plumb', [24.7, y, 4.1], [24.7, up, 4.1], 0.1);
    k.pipe(f, 'mep', 'plumb', [24.2, y, 4.1], [24.2, up, 4.1], 0.1);
    k.pipe(f, 'mep', 'fire', [17.3, y, -4.1], [17.3, up, -4.1], 0.13);
    k.box(f, 'mep', 'elec', 24.5, y, -4.5, 25.0, up, -3.9);
    k.duct(f, 'mep', 'mech', [[12.6, yc, -8.4], [29.4, yc, -8.4], [29.4, yc, 8.4], [12.6, yc, 8.4], [12.6, yc, -8.4]], 0.85, 0.45);
    k.duct(f, 'mep', 'mech', [[26.9, yc, -2.5], [29.4, yc, -2.5]], 0.7, 0.45);
    k.duct(f, 'mep', 'mech', [[15.1, yc, 2.5], [12.6, yc, 2.5]], 0.7, 0.45);
    for (const z of [-8.4, 0, 8.4]) {
      k.duct(f, 'mep', 'mech', [[12.6, yc, z], [1.4, yc, z]], 0.45, 0.32);
      k.duct(f, 'mep', 'mech', [[29.4, yc, z], [40.6, yc, z]], 0.45, 0.32);
    }
    for (const x of [15, 21, 27]) {
      k.duct(f, 'mep', 'mech', [[x, yc, -8.4], [x, yc, -12.6]], 0.45, 0.32);
      k.duct(f, 'mep', 'mech', [[x, yc, 8.4], [x, yc, 12.6]], 0.45, 0.32);
    }
    for (const z of [-11, 11]) k.pipe(f, 'mep', 'fire', [1, ys, z], [41, ys, z], 0.08);
    for (let x = 2; x < 41; x += 3.5) {
      k.pipe(f, 'mep', 'fire', [x, ys, -13.2], [x, ys, -6], 0.04);
      k.pipe(f, 'mep', 'fire', [x, ys, 6], [x, ys, 13.2], 0.04);
    }
    for (const z of [-6.2, 6.2]) k.box(f, 'mep', 'elec', 1, yc + 0.4, z - 0.25, 41, yc + 0.46, z + 0.25);
    for (let x = 3; x < 40; x += 4.2) for (const z of [-10.5, -6.8, 6.8, 10.5]) k.box(f, 'mep', 'light', x - 0.7, top - 0.66, z - 0.08, x + 0.7, top - 0.62, z + 0.08);

    // ---- Architecture: curtain wall with fins, spandrels, ceilings, interiors ----
    towerSkin(k, f, fp, y, up, NF);
    k.box(f, 'arch', 'glow', fp.x0 + 0.4, up - 0.96, fp.z0 + 0.4, fp.x1 - 0.4, up - 0.94, fp.z1 - 0.4);
    if (f === 0) {
      k.box(0,'arch','patina',10,y+3.52,20.32,32,y+3.87,26);
      k.box(0,'arch','cedar',10.1,y+3.46,20.32,31.9,y+3.52,25.9);
      for(const x of [11.2,30.8]) k.cyl(0,'arch','limestone',x,y-.23,25.2,.24,3.7);
      for(const x of [12,18,24,30]) k.box(0,'arch','strip',x,y+3.43,20.68,x+.095,y+3.46,25.53);
      for (const x of [16.4,21,25.6]) {
        k.cyl(0,'arch','glass',x,y,20.34,1.31,2.86);
        k.cyl(0,'arch','patina',x,y+2.86,20.34,1.35,.23);
        k.cyl(0,'arch','metal',x,y,20.34,.085,2.86);
      }
      k.box(0, 'arch', 'wood', 14, y, 6, 22, y + 1.1, 7.2);
      k.box(0, 'arch', 'stone', 13.9, y + 1.1, 5.95, 22.1, y + 1.15, 7.25);
    } else if (f === 1) {
      for (let x = -4; x < 46; x += 6) k.box(1, 'arch', 'white', x, y, 15.6, x + 3.6, y + 0.9, 17.6);
    } else {
      for (let x = 2; x < 40; x += 3) {
        for (const z of [-11.2, -8.4, 8.4, 11.2]) {
          if (x > 13 && x < 29 && Math.abs(z) < 9) continue;
          k.box(f, 'arch', 'white', x, y, z - 0.6, x + 1.6, y + 0.75, z + 0.6);
          k.box(f, 'arch', 'dark', x + 0.5, y + 0.75, z - 0.03, x + 1.1, y + 1.15, z + 0.03);
        }
      }
    }
    if (f === 2) {
      // Podium roof terrace around the tower
      for (const [x0, z0, x1, z1] of [[POD.x0, T.z1 + 0.5, POD.x1, POD.z1], [POD.x0, POD.z0, POD.x1, T.z0 - 0.5], [POD.x0, T.z0 - 0.5, T.x0 - 0.5, T.z1 + 0.5], [T.x1 + 0.5, T.z0 - 0.5, POD.x1, T.z1 + 0.5]]) {
        k.box(2, 'arch', 'timber', x0, y, z0, x1, y + 0.12, z1);
      }
      for (let x = -3; x < 46; x += 7) {
        k.box(2, 'arch', 'concrete', x, y, 16.6, x + 4, y + 0.7, 18.4);
        k.box(2, 'arch', 'green', x + 0.1, y + 0.7, 16.7, x + 3.9, y + 0.8, 18.3);
        }
      k.box(2, 'arch', 'glass', POD.x0 - 0.2, y, POD.z0, POD.x0 - 0.1, y + 1.1, POD.z1);
      k.box(2, 'arch', 'glass', POD.x0, y, POD.z1 + 0.1, POD.x1, y + 1.1, POD.z1 + 0.2);
    }
  }
  // ---- Roof: plant screen with a lit crown, air handlers, cooling, solar ----
  const r = lvl(NF);
  k.box(NF, 'arch', 'roof', T.x0 - 0.2, r, T.z0 - 0.2, T.x1 + 0.2, r + 0.06, T.z1 + 0.2);
  for (const [x0, z0, x1, z1] of [[T.x0 - 0.3, T.z1, T.x1 + 0.3, T.z1 + 0.3], [T.x0 - 0.3, T.z0 - 0.3, T.x1 + 0.3, T.z0], [T.x0 - 0.3, T.z0, T.x0, T.z1], [T.x1, T.z0, T.x1 + 0.3, T.z1]]) {
    k.box(NF, 'arch', 'spandrel', x0, r, z0, x1, r + 1.2, z1);
  }
  for (const [x0, z0, x1, z1] of [[6, 9.6, 36, 9.9], [6, -9.9, 36, -9.6], [6, -9.6, 6.3, 9.6], [35.7, -9.6, 36, 9.6]]) {
    k.box(NF, 'arch', 'patina', x0, r, z0, x1, r + 4.2, z1);
    for (let i=0;i<13;i++) k.box(NF,'arch','bronze',x0-.055,r+.33*i,z0-.055,x1+.055,r+.33*i+.085,z1+.055);
    k.box(NF, 'arch', 'light', x0, r + 4.2, z0, x1, r + 4.35, z1);
  }
  k.box(NF, 'struct', 'concrete', CORE.x0, r, CORE.z0, CORE.x1, r + 4.6, CORE.z1);
  for (const x of [9, 29]) {
    k.box(NF, 'mep', 'equip', x, r + 0.1, -7.5, x + 5.5, r + 3, -2.5);
    for (const dx of [1.4, 4.1]) k.cyl(NF, 'mep', 'dark', x + dx, r + 3, -5, 0.9, 0.08);
  }
  for (const x of [9, 29]) {
    k.box(NF, 'mep', 'equip', x, r + 0.1, 2.5, x + 5.5, r + 2.6, 7.5);
    k.cyl(NF, 'mep', 'mech', x + 2.75, r + 2.6, 5, 1.6, 0.5);
  }
  for (let x = 1.5; x < 41; x += 1.75) for (const z of [11.5, -11.5]) k.tilted(NF, 'mep', 'pv', x, r + 0.5, z, 1.6, 0.04, 1.9, 0.17);
}

// ---------- Family homes: ground floor in cladding, upper floor cantilevered 4 m ----------
function buildHome(k, idx, ox, oz, look) {
  const W = (x) => ox + x;
  const Z = (z) => oz - z;
  const f0 = 20 + idx * 3;
  const G = LAND_Y + 0.2;
  const L1 = LAND_Y + 3.2;
  const RF = LAND_Y + 6.4;
  const hb = (f, layer, mat, x0, y0, z0, x1, y1, z1) => k.box(f, layer, mat, W(x0), y0, Z(z1), W(x1), y1, Z(z0));
  const aX = (f, z, a0, a1, y0, h, ops, mat) => archWall(k, f, 'x', Z(z), W(a0), W(a1), y0, h, ops.map((o) => [W(o[0]), W(o[1]), ...o.slice(2)]), mat);
  const aZ = (f, x, a0, a1, y0, h, ops, mat) => archWall(k, f, 'z', W(x), Z(a1), Z(a0), y0, h, ops.map((o) => [Z(o[1]), Z(o[0]), ...o.slice(2)]), mat);
  const fX = (f, z, a0, a1, y0, h, ops) => frameWall(k, f, 'x', Z(z), W(a0), W(a1), y0, h, ops.map((o) => [W(o[0]), W(o[1]), ...o.slice(2)]));
  const fZ = (f, x, a0, a1, y0, h, ops) => frameWall(k, f, 'z', W(x), Z(a1), Z(a0), y0, h, ops.map((o) => [Z(o[1]), Z(o[0]), ...o.slice(2)]));

  // Garden, drive, pool
  hb(-1, 'site', 'grass', -3, LAND_Y, -24, 19, LAND_Y + 0.04, 12);
  hb(-1, 'site', 'asphalt', 13.5, LAND_Y, -20, 16.5, LAND_Y + 0.06, 0);
  if (look.pool) {
    hb(-1, 'site', 'paving', 1, LAND_Y, -12.5, 12, LAND_Y + 0.14, -2.5);
    hb(-1, 'site', 'pooltile', 1.6, LAND_Y + 0.1, -11.9, 11.4, LAND_Y + 0.12, -3.1);
    hb(-1, 'site', 'water', 1.6, LAND_Y + 0.12, -11.9, 11.4, LAND_Y + 0.2, -3.1);
  }
  hb(-1, 'site', 'green', -3.2, LAND_Y, -24, -2.8, LAND_Y + 1.4, 12);
  k.tree(W(-1), Z(10), 7, 1.8, true);
  k.tree(W(4), Z(-20), 5.5, 1.7, false);

  // Structure
  hb(f0, 'struct', 'concrete', -0.2, LAND_Y, -0.2, 12.2, G, 9.2);
  fX(f0, 0, 0, 12, G, 2.74, [[1.5, 10.5, 0, 2.4]]);
  fX(f0, 9, 0, 12, G, 2.74, [[2, 4, 0.9, 2.4], [7, 9.5, 0.9, 2.4]]);
  fZ(f0, 0, 0, 9, G, 2.74, [[3, 6, 0.9, 2.4]]);
  fZ(f0, 12, 0, 9, G, 2.74, [[2, 7, 0, 2.4]]);
  for (let x = 0.3; x < 16; x += 0.6) hb(f0 + 1, 'struct', 'lvl', x - 0.03, L1 - 0.26, 0, x + 0.03, L1, 9);
  for (const z of [1, 8]) {
    const zz = Z(z);
    wBeam(k, f0 + 1, 'x', W(3), W(16), zz, L1, 0.26, 0.2);
  }
  fX(f0 + 1, 0, 3, 16, L1, 2.9, [[4, 15, 0.9, 2.5]]);
  fX(f0 + 1, 9, 3, 16, L1, 2.9, [[5, 7, 0.9, 2.5], [10, 12, 0.9, 2.5]]);
  fZ(f0 + 1, 3, 0, 9, L1, 2.9, []);
  fZ(f0 + 1, 16, 0, 9, L1, 2.9, [[1.5, 7.5, 0, 2.6]]);
  for (let x = 3.3; x < 16; x += 0.6) hb(f0 + 2, 'struct', 'lvl', x - 0.03, RF - 0.3, 0, x + 0.03, RF - 0.04, 9);

  // Architecture
  aX(f0, 0, -0.15, 12.15, LAND_Y, 3.2, [[1.5, 10.5, 0.2, 2.6]], look.clad);
  aX(f0, 9, -0.15, 12.15, LAND_Y, 3.2, [[2, 4, 1.1, 2.6], [7, 9.5, 1.1, 2.6]], look.clad);
  aZ(f0, 0, 0, 9, LAND_Y, 3.2, [[3, 6, 1.1, 2.6]], look.clad);
  aZ(f0, 12, 0, 9, LAND_Y, 2.9, [[2, 7, 0.2, 2.6]], look.clad);
  hb(f0, 'arch', 'glow', 0.2, L1 - 0.32, 0.2, 11.8, L1 - 0.3, 8.8);
  aX(f0 + 1, 0, 2.85, 16.15, L1, 3.2, [[4, 15, 1.1, 2.7]], look.upper);
  aX(f0 + 1, 9, 2.85, 16.15, L1, 3.2, [[5, 7, 1.1, 2.7], [10, 12, 1.1, 2.7]], look.upper);
  aZ(f0 + 1, 3, 0, 9, L1, 3.2, [], look.upper);
  aZ(f0 + 1, 16, 0, 9, L1, 3.2, [[1.5, 7.5, 0.2, 2.8]], look.upper);
  hb(f0 + 1, 'arch', 'timber', 12.15, L1 - 0.34, -0.15, 16.15, L1 - 0.3, 9.15);
  hb(f0 + 1, 'arch', 'green', -0.15, L1, -0.15, 2.85, L1 + 0.16, 9.15);
  hb(f0 + 1, 'arch', 'glow', 3.2, RF - 0.36, 0.2, 15.8, RF - 0.34, 8.8);
  hb(f0 + 2, 'arch', 'roof', 2.85, RF - 0.04, -0.15, 16.15, RF + 0.02, 9.15);
  for (const [x0, z0, x1, z1] of [[2.85, -0.15, 16.15, 0.15], [2.85, 8.85, 16.15, 9.15], [2.85, 0, 3.15, 9], [15.85, 0, 16.15, 9]]) {
    hb(f0 + 2, 'arch', look.upper, x0, RF, z0, x1, RF + 0.4, z1);
    hb(f0 + 2, 'arch', 'metal', x0 - 0.04, RF + 0.4, z0 - 0.04, x1 + 0.04, RF + 0.44, z1 + 0.04);
  }

  // MEP
  hb(f0, 'mep', 'equip', 13.2, LAND_Y + 0.1, 9.6, 14.4, LAND_Y + 1.1, 10.4);
  hb(f0, 'mep', 'equip', 3.4, G, 7.6, 4.2, G + 1.8, 8.6);
  k.duct(f0, 'mep', 'mech', [[W(3.8), L1 - 0.45, Z(7.2)], [W(11), L1 - 0.45, Z(7.2)]], 0.45, 0.26);
  for (const x of [6, 10]) k.duct(f0, 'mep', 'mech', [[W(x), L1 - 0.45, Z(7.2)], [W(x), L1 - 0.45, Z(1.5)]], 0.25, 0.2);
  k.duct(f0 + 1, 'mep', 'mech', [[W(3.8), RF - 0.6, Z(7.2)], [W(15), RF - 0.6, Z(7.2)]], 0.4, 0.24);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) k.tilted(f0 + 2, 'mep', 'pv', W(4.3 + c * 1.65), RF + 0.35, Z(1.6 + r * 2.5), 1.55, 0.04, 1.9, 0.17);
}

export function createHero({ canvas, container, splitEl, knob, viewButtons = [], onStatus, night = true, reducedMotion = false }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('WebGL is not available; showing the static hero.', err);
    return null;
  }
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const P = { day: prepPalette(PALETTE.day), night: prepPalette(PALETTE.night) };
  const scene = new THREE.Scene();
  let dirty = true;
  const invalidate = () => { dirty = true; };
  canvas.addEventListener('webglcontextrestored', invalidate);
  const landscape = landscapeMaterials();
  const lighting = createLighting(renderer,scene,landscape,invalidate);
  lighting.sky.layers.set(LAYER_ENV);
  const fog = scene.fog;
  const bpFog = new THREE.Fog(0x000000, 400, 2600);
  const bpBackground = new THREE.Color();
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 12000);
  const paintSite = small ? () => renderer.render(scene,camera) : modelRenderer(renderer,scene,camera,landscape.water);

  const sunDir = new THREE.Vector3();
  const shared = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSunDir: { value: sunDir },
    uFogColor: { value: fog.color },
    uFogNear: { value: fog.near },
    uFogFar: { value: fog.far },
  };
  const m4 = new THREE.Matrix4();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const qI = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);

  // ---------- Materials ----------
  const mat = {
    land: new THREE.MeshStandardMaterial({ roughness: 1 }),
    car: new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.45 }),
    carGlass: new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0.6 }),
    markWhite: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
    markYellow: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
    steelDark: new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.6 }),
    rail: new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.7 }),
    hull: new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2 }),
    white: new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    sail: new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }),
  };
  worldMapped(mat.land, TEX.grass(), 40);
  worldMapped(mat.white, TEX.render(), 4);
  // Building materials shared with the Building design viewer.
  const km = createMaterials();
  paintMaterials(km, 'light');
  km.glow = new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.9, emissive: new THREE.Color('#fff0d8'), emissiveIntensity: 0 });
  km.osb.color.set('#c9a06a');
  Object.assign(km, finishes(), { glass:facade(), shade:worldMapped(new THREE.MeshStandardMaterial({
    color:'#beb5a3',emissive:'#ffd8a6',roughness:.87 }),TEX.fabric(),.95) });
  km.spandrel.color.set('#304657');
  km.steel.color.set('#9f5030');
  km.concrete.color.set('#bab9b2');
  km.mullion.color.set('#243039');
  km.paving.color.set('#afa899');
  // Hidden-line style with the same instance transforms as the fully assembled model.
  const designMat = new THREE.ShaderMaterial({
    uniforms:{ paper:{value:bpBackground}, ink:{value:new THREE.Color()} },
    vertexShader:`
      varying vec2 panelUV;
      varying float tint;
      void main() {
        vec4 p=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          n=normalize(mat3(instanceMatrix)*n);
        #endif
        tint=.17-.11*dot(n,normalize(vec3(-.28,.8,.34)));
        panelUV=uv;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 paper, ink;
      varying vec2 panelUV;
      varying float tint;
      void main(){
        vec2 width=max(fwidth(panelUV),vec2(.00001));
        vec2 dist=min(panelUV,1.-panelUV)/width;
        float line=1.-smoothstep(.05,1.08,min(dist.x,dist.y));
        gl_FragColor=vec4(mix(paper,ink,mix(tint,.86,line)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const glowMap = glowTexture();

  function addEnv(obj) {
    obj.traverse((o) => o.layers.set(LAYER_ENV));
    scene.add(obj);
    return obj;
  }
  const shadowy = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  function box(w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    return shadowy(mesh);
  }

  // ---------- Sky uniforms for water and distant buildings ----------
  const skyU = {
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uSunColor: { value: new THREE.Color() },
    uSunDir: shared.uSunDir,
    uNight: shared.uNight,
    uTime: shared.uTime,
  };
  const waterU = {
    uDeep: { value: new THREE.Color() },
    uShallow: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() },
    uSunColor: skyU.uSunColor,
    uGlowColor: { value: new THREE.Color() },
    uGlow: { value: 0 },
    ...shared,
  };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), new THREE.ShaderMaterial({ uniforms: waterU, vertexShader: WATER_VS, fragmentShader: WATER_FS }));
  water.rotation.x = -Math.PI / 2;
  addEnv(water);
  // ---------- Land north of the shoreline ----------
  {
    const shape = new THREE.Shape();
    const xs = [];
    for (let x = -6000; x <= 6000; x += 40) xs.push(x);
    shape.moveTo(xs[0], -coastZ(xs[0]));
    for (const x of xs) shape.lineTo(x, -coastZ(x));
    shape.lineTo(6000, 7000);
    shape.lineTo(-6000, 7000);
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 30, bevelEnabled: false, curveSegments: 1 }), mat.land);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = LAND_Y - 30;
    mesh.receiveShadow = true;
    addEnv(mesh);
  }

  // ---------- Waterfront: seawall, promenade, street, cross streets, plaza ----------
  const site = new THREE.Group();
  scene.add(site);
  const flat = (material, x0, z0, x1, z1, h = 0.06, y = LAND_Y) => site.add(box(x1 - x0, h, z1 - z0, (x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, material));
  site.add(box(900, LAND_Y + 4, 2.2, 0, (LAND_Y - 4) / 2, SHORE - 0.1, km.concrete));
  flat(km.paving, -450, 84, 450, SHORE - 1.2, 0.08);
  flat(km.asphalt, -2000, 68, 2000, 82, 0.06);
  flat(km.paving, -2000, 64, 2000, 68, 0.12);
  flat(km.paving, -2000, 82, 2000, 84, 0.12);
  for (const z of [74.85, 75.15]) flat(mat.markYellow, -2000, z - 0.06, 2000, z + 0.06, 0.02, LAND_Y + 0.06);
  for (const z of [69.6, 80.4]) flat(mat.markWhite, -2000, z - 0.07, 2000, z + 0.07, 0.02, LAND_Y + 0.06);
  for (let i = 0; i < 8; i++) flat(mat.markWhite, 16 + i * 1.1, 68.4, 16.55 + i * 1.1, 81.6, 0.02, LAND_Y + 0.06);
  for (const cx of [-24, 56]) {
    flat(km.asphalt, cx - 6.5, -2000, cx + 6.5, 68, 0.06);
    flat(mat.markYellow, cx - 0.08, -2000, cx + 0.08, 64, 0.02, LAND_Y + 0.06);
  }
  flat(km.paving, -17.5, -100, 49.5, 64, 0.08);
  site.add(box(900, 1.05, 0.08, 0, LAND_Y + 1.1, SHORE - 1.0, mat.rail));
  const rail = new Kit();
  for (let x = -440; x <= 440; x += 2.5) rail.box(-1,'site','metal',x,LAND_Y,SHORE-1.03,x+.06,LAND_Y+1.16,SHORE-.97);
  site.add(rail.build(km).root);
  // Plaza: fountain, benches, bike racks in front of the podium
  flat(km.stone, 6, 34, 30, 46, 0.3);
  flat(km.water, 6.6, 34.6, 29.4, 45.4, 0.04, LAND_Y + 0.3);
  for (let x = -12; x < 46; x += 8) flat(km.wood, x, 54, x + 3, 54.6, 0.45);
  site.traverse((o) => o.layers.set(LAYER_ENV));

  // ---------- City: commercial core, residential neighbourhoods ----------
  const cityU = {
    uLit: { value: new THREE.Color() },
    uSkyTop: skyU.uTop,
    uSkyHorizon: skyU.uHorizon,
    uSunColor: skyU.uSunColor,
    ...shared,
  };
  const cityMat = new THREE.ShaderMaterial({ uniforms: cityU, vertexShader: CITY_VS, fragmentShader: CITY_FS });
  const cityRoundMat = new THREE.ShaderMaterial({ uniforms: cityU, vertexShader: CITY_VS, fragmentShader: CITY_FS, defines: { ROUND: 1 } });
  cityMat.extensions.derivatives = true;
  cityRoundMat.extensions.derivatives = true;
  const beaconPos = [];
  const clusters = [
    { kind: 'cbd', x: 320, z: -420, s: 260, w: 0.45 },
    { kind: 'north', x: -264, z: -420, s: 220, w: 0.3 },
    { kind: 'water', x: 260, z: -220, s: 300, w: 0.25 },
  ];
  {
    const rnd = mulberry32(42);
    const parts = [];
    const GRID = 64;
    const used = new Set();
    const HEIGHT = {
      office: [80, 160], round: [120, 220], taper: [140, 250], residential: [40, 120],
      twin: [50, 110], block: [16, 32], terrace: [18, 30],
    };
    const build = (arche, x, z, H) => {
      const top = ARCHETYPES[arche](rnd, parts, x, LAND_Y, z, 34 + rnd() * 16, 34 + rnd() * 16, H);
      if (top - LAND_Y > 150) beaconPos.push(x, top + 1.5, z);
    };
    const claim = (gx, gz) => {
      const key = gx + ':' + gz;
      if (used.has(key)) return false;
      used.add(key);
      return true;
    };
    const cx = Math.round(320 / GRID);
    const cz = Math.round(-420 / GRID);
    [[0, 0, 'taper', 230], [1, -1, 'round', 170], [-1, 1, 'office', 190], [1, 1, 'office', 150]].forEach(([dx, dz, a, H]) => {
      claim(cx + dx, cz + dz);
      build(a, (cx + dx) * GRID, (cz + dz) * GRID, H);
    });
    // Lower mixed-use blocks at the water, a few taller buildings farther inland.
    // Keep the foreground clear for the four houses, plaza and tower.
    for (let gz=-7;gz<=0;gz++) for(let gx=-4;gx<=9;gx++) {
      if (gz===0 && gx<4 || gz===-1 && gx<4 || !claim(gx,gz)) continue;
      const h=rnd(), near=gz>=-2;
      const arche = h<.25 ? 'terrace' : h<.63 ? 'block' : h<.87 ? 'residential' : 'office';
      const height = near ? 9+rnd()*17 : (arche==='office' ? 45+rnd()*63 : 14+rnd()*32);
      if (rnd()>.13) build(arche,gx*GRID,gz*GRID,height);
    }
    const lots = small ? 85 : 145;
    let placed = 0;
    let guard = 0;
    while (placed < lots && guard++ < 30000) {
      const r = rnd();
      const c = r < clusters[0].w ? clusters[0] : r < clusters[0].w + clusters[1].w ? clusters[1] : clusters[2];
      const x = c.x + (rnd() + rnd() + rnd() - 1.5) * c.s * 1.3;
      const z = c.z + (rnd() + rnd() + rnd() - 1.5) * c.s * 1.3;
      const gx = Math.round(x / GRID);
      const gz = Math.round(z / GRID);
      const lx = gx * GRID;
      const lz = gz * GRID;
      if (Math.hypot(x, z) > 830) continue;
      if (lz > -128 && !(lx >= 256 && lz <= 0) && !(lx >= 128 && lz <= -64)) continue;
      if (!claim(gx, gz)) continue;
      const d = Math.hypot(x - c.x, z - c.z) / c.s;
      let arche;
      if (c.kind === 'cbd') {
        if (d < 0.38) arche = pickWeighted(rnd, [['office', 0.55], ['round', 0.18], ['taper', 0.27]]);
        else if (d < 0.85) arche = pickWeighted(rnd, [['office', 0.4], ['residential', 0.4], ['twin', 0.2]]);
        else arche = pickWeighted(rnd, [['residential', 0.4], ['block', 0.4], ['terrace', 0.2]]);
      } else if (c.kind === 'north') {
        arche = pickWeighted(rnd, [['residential', 0.45], ['twin', 0.15], ['block', 0.3], ['office', 0.1]]);
      } else {
        arche = pickWeighted(rnd, [['terrace', 0.3], ['residential', 0.3], ['block', 0.4]]);
      }
      const [h0, h1] = HEIGHT[arche];
      const core = c.kind === 'cbd' ? Math.exp(-d * d * 1.6) : c.kind === 'north' ? 0.5 * Math.exp(-d * d * 2) : 0;
      build(arche, gx * GRID, gz * GRID, lerp(h0, h1, Math.pow(rnd(), 1.3)) * (0.6 + core * 0.45) * (c.kind === 'water' ? 0.45 : 0.85));
      placed++;
    }
    const geoBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const geoRound = new THREE.CylinderGeometry(0.5, 0.5, 1, 28, 1).translate(0, 0.5, 0);
    const geoTaper = new THREE.CylinderGeometry(0.7071 * 0.62, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0).toNonIndexed();
    geoTaper.computeVertexNormals();
    const geoSpire = new THREE.ConeGeometry(0.5, 1, 8).translate(0, 0.5, 0);
    const col = new THREE.Color();
    const cityMesh = (geo, material, list) => {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(geo, material, list.length);
      const style = new Float32Array(list.length * 4);
      list.forEach((p, i) => {
        q.setFromAxisAngle(UP, p.yaw);
        m4.compose(v3.set(p.x, p.y, p.z), q, s3.set(p.w, p.h, p.d));
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, col.set(p.color));
        style.set([p.type, p.lit, rnd(), p.flags], i * 4);
      });
      geo.setAttribute('aStyle', new THREE.InstancedBufferAttribute(style, 4));
      mesh.frustumCulled = false;
      addEnv(mesh);
    };
    cityMesh(geoBox, cityMat, parts.filter((p) => p.kind === 'box'));
    cityMesh(geoTaper, cityMat, parts.filter((p) => p.kind === 'taper'));
    cityMesh(geoRound, cityRoundMat, parts.filter((p) => p.kind === 'round'));
    cityMesh(geoSpire, cityRoundMat, parts.filter((p) => p.kind === 'spire'));
  }

  // City streets on the 64 m block grid, with pools of street light at night.
  let streetLightMat = null;
  const streetU = {
    uAsphalt: { value: new THREE.Color() },
    uWalk: { value: new THREE.Color() },
    uLot: { value: new THREE.Color() },
    uPark: { value: new THREE.Color() },
    uLamp: { value: new THREE.Color('#ffc27a') },
    ...shared,
  };
  {
    const streetMat = new THREE.ShaderMaterial({
      uniforms: streetU,
      vertexShader: WATER_VS,
      fragmentShader: /* glsl */ `
        uniform vec3 uAsphalt; uniform vec3 uWalk; uniform vec3 uLot; uniform vec3 uPark; uniform vec3 uLamp;
        uniform float uNight; uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;
        varying vec3 vWorld;
        float ds(float v) { return abs(fract(v / 64.0) - 0.5) * 64.0; }
        void main() {
          float dx = ds(vWorld.x);
          float dz = ds(vWorld.z);
          float d = min(dx, dz);
          vec2 cell = floor(vWorld.xz / 64.0 + 0.5);
          float park = step(0.84, fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453));
          vec3 col = mix(uLot, uPark, park);
          col = mix(col, uWalk, step(d, 9.5));
          col = mix(col, uAsphalt, step(d, 7.0));
          float along = dx < dz ? vWorld.z : vWorld.x;
          col = mix(col, vec3(0.78, 0.74, 0.6) * (1.0 - uNight * 0.6), step(d, 0.16) * step(0.5, fract(along / 8.0)));
          float pool = 1.0 - smoothstep(0.0, 13.0, length(vec2(d - 7.5, mod(along, 32.0) - 16.0)));
          col += uLamp * pool * uNight * 0.057 * step(d, 16.0);
          float dist = length(cameraPosition - vWorld);
          col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, dist));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4000, 2520), streetMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(300, LAND_Y + 0.04, -1350);
    addEnv(plane);
    // The neighbourhood east of the homes, north of their back gardens.
    const plane2 = new THREE.Mesh(new THREE.PlaneGeometry(2240, 120), streetMat);
    plane2.rotation.x = -Math.PI / 2;
    plane2.position.set(1182, LAND_Y + 0.04, -36);
    addEnv(plane2);
    const pts = [];
    const near = (x, z) => clusters.some((c) => Math.hypot(x - c.x, z - c.z) < c.s * 1.45);
    for (let k = -8; k < 9; k++) {
      const line = (k + 0.5) * 64;
      for (let t = -476; t < -96; t += 32) {
        if (near(line, t)) pts.push(line + 7.5, LAND_Y + 8, t);
        const zl = (-(k + 4) + 0.5) * 64;
        const xt = -232 + (t + 476) * 1.55;
        if (zl < -96 && near(xt, zl)) pts.push(xt, LAND_Y + 8, zl + 7.5);
      }
    }
    for (let x = -1000; x <= 1000; x += 30) pts.push(x, LAND_Y + 9, 65.5);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    streetLightMat = new THREE.PointsMaterial({ map: glowMap, size: 9, color: 0xffc27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const sl = new THREE.Points(g, streetLightMat);
    sl.frustumCulled = false;
    addEnv(sl);
  }

  // ---------- The buildings, as one coordinated model ----------
  const kit = new Kit();
  buildTower(kit);
  const LOOKS = [
    { clad: 'cladding', upper: 'render', pool: true },
    { clad: 'wood', upper: 'render', pool: false },
    { clad: 'render', upper: 'cladding', pool: true },
    { clad: 'cladding', upper: 'wood', pool: false },
  ];
  [64, 92, 120, 148].forEach((ox, i) => buildHome(kit, i, ox, 44, LOOKS[i]));
  // The mat, columns and beams have different erection dates. Split their
  // instancing batches once, retaining the exact same transforms for comparison.
  for (const item of kit.items) {
    if (item.f < 0 || item.f >= NF || item.layer !== 'struct') continue;
    const e = item.m.elements;
    if (e[5] > 2.5) item.f += 100;
  }
  const built = kit.build(km);
  scene.add(built.root);
  const siteFloor = built.floors.get(-1);
  if (siteFloor) siteFloor.group.traverse(o => o.layers.set(LAYER_ENV));
  const reveal = [];
  const schedule = (f, l) => {
    if (f >= 100) return .095 + (f-100)*.033;
    if (f < 20) {
      if (l === 'struct') return f===0 ? .065 : .118 + (f-1)*.033;
      if (l === 'mep') return .237 + f*.033;
      return .464 + f*.032;
    }
    const idx = Math.floor((f-20)/3);
    const lv = (f-20)%3;
    const base = .105 + idx*.053;
    if (l === 'struct') return base + lv*.057;
    if (l === 'mep') return base + .2 + lv*.049;
    return base + .32 + lv*.05;
  };
  for (const [f, {layers}] of built.floors) {
    if (f < 0) continue;
    for (const l of ['struct','mep','arch']) {
      const g = layers[l];
      if (!g.children.length) continue;
      const t = schedule(f,l);
      // Bring up posts, then the beams supporting the next deck. Each steel
      // section comprises two flanges and a web, always erected as one member.
      const span = f >= 100 ? .008 : f > NF ? 0 :
        l === 'struct' ? (f === 0 ? 0 : .013) : l === 'mep' ? .019 : .024;
      const batches = g.children.map(mesh => ({
        mesh, full: mesh.count, step: mesh.material === km.steel ? 3 : 1,
      }));
      reveal.push({ g, t, f, l, span, batches, fraction: -1 });
    }
  }
  const worksite = constructionSite({materials:km,landscape,addEnv,lvl,levels:NF,podium:POD,tower:T});

  // ---------- Promenade lights ----------
  const lampPos = [];
  const poles = [];
  for (let x = -400; x <= 400; x += 20) {
    lampPos.push(x, LAND_Y + 5.6, 92);
    poles.push(x);
  }
  {
    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 5.6, 6), mat.rail, poles.length);
    poles.forEach((x, i) => {
      m4.compose(v3.set(x, LAND_Y + 2.8, 92), qI, s3.set(1, 1, 1));
      pm.setMatrixAt(i, m4);
    });
    pm.frustumCulled = false;
    addEnv(pm);
  }
  const lampGeo = new THREE.BufferGeometry();
  lampGeo.setAttribute('position', new THREE.Float32BufferAttribute(lampPos, 3));
  const lampMat = new THREE.PointsMaterial({ map: glowMap, size: 9, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const haloMat = new THREE.PointsMaterial({ map: glowMap, size: 34, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const lamps = new THREE.Points(lampGeo, lampMat);
  const halos = new THREE.Points(lampGeo, haloMat);
  lamps.frustumCulled = halos.frustumCulled = false;
  addEnv(lamps);
  addEnv(halos);
  const avGeo = new THREE.BufferGeometry();
  avGeo.setAttribute('position', new THREE.Float32BufferAttribute(beaconPos, 3));
  const avMat = new THREE.PointsMaterial({ map: glowMap, size: 24, color: 0xff3b2f, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const avLights = new THREE.Points(avGeo, avMat);
  avLights.frustumCulled = false;
  addEnv(avLights);

  // ---------- Traffic on the waterfront street ----------
  const VEHICLES = [
    { share: 0.5, body: [4.5, 0.8, 1.8, 0.68], cab: [2.2, 0.62, 1.62, 1.38, -0.25] },
    { share: 0.26, body: [4.8, 1.0, 1.95, 0.8], cab: [2.9, 0.72, 1.82, 1.66, -0.3] },
    { share: 0.12, body: [5.4, 1.9, 2.0, 1.25], cab: [1.0, 0.75, 2.04, 1.75, 2.0] },
    { share: 0.12, body: [12, 2.6, 2.55, 1.75], cab: [11.4, 0.9, 2.6, 2.15, 0] },
  ];
  const rndCar = mulberry32(99);
  const carColors = ['#d9dee4', '#2a2e35', '#8e1f1f', '#1f3f72', '#c9c3b6', '#5e6671', '#e6e8eb', '#3f5a43'].map((c) => new THREE.Color(c));
  const cars = [];
  for (const lane of [{ z: 78, dir: 1 }, { z: 72, dir: -1 }]) {
    for (let k = 0; k < 22; k++) {
      let r = rndCar();
      let type = VEHICLES[0];
      for (const t of VEHICLES) {
        if ((r -= t.share) <= 0) {
          type = t;
          break;
        }
      }
      cars.push({ x: -1600 + k * 145 + rndCar() * 90, z: lane.z, dir: lane.dir, speed: 11 + rndCar() * 5, type });
    }
  }
  const carMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat.car, cars.length);
  const cabMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat.carGlass, cars.length);
  for (const m of [carMesh, cabMesh]) {
    m.frustumCulled = false;
    m.castShadow = true;
    scene.add(m);
  }
  cars.forEach((c, i) => carMesh.setColorAt(i, carColors[Math.floor(rndCar() * carColors.length)]));
  const tailN = cars.filter((c) => c.dir > 0).length;
  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tailN * 3), 3));
  const headGeo = new THREE.BufferGeometry();
  headGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((cars.length - tailN) * 3), 3));
  const tailMat = new THREE.PointsMaterial({ map: glowMap, size: 5, color: 0xff4636, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const headMat = new THREE.PointsMaterial({ map: glowMap, size: 7, color: 0xfff1d6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const tails = new THREE.Points(tailGeo, tailMat);
  const heads = new THREE.Points(headGeo, headMat);
  tails.frustumCulled = heads.frustumCulled = false;
  addEnv(tails);
  addEnv(heads);
  function updateTraffic(dt) {
    const tp = tailGeo.attributes.position.array;
    const hp = headGeo.attributes.position.array;
    let ti = 0;
    let hi = 0;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      c.x += c.dir * c.speed * dt;
      if (c.x > 1600) c.x -= 3200;
      else if (c.x < -1600) c.x += 3200;
      const road = LAND_Y + 0.06;
      const [bl, bh, bw, by] = c.type.body;
      const [cl, ch, cw, cy, co] = c.type.cab;
      m4.compose(v3.set(c.x, road + by, c.z), qI, s3.set(bl, bh, bw));
      carMesh.setMatrixAt(i, m4);
      m4.compose(v3.set(c.x + c.dir * co, road + cy, c.z), qI, s3.set(cl, ch, cw));
      cabMesh.setMatrixAt(i, m4);
      const lx = c.dir > 0 ? c.x - bl / 2 : c.x - Math.max(bl / 2, co + cl / 2);
      if (c.dir > 0) {
        tp[ti++] = lx; tp[ti++] = road + 0.75; tp[ti++] = c.z;
      } else {
        hp[hi++] = lx; hp[hi++] = road + 0.75; hp[hi++] = c.z;
      }
    }
    carMesh.instanceMatrix.needsUpdate = true;
    cabMesh.instanceMatrix.needsUpdate = true;
    tailGeo.attributes.position.needsUpdate = true;
    headGeo.attributes.position.needsUpdate = true;
  }

  // ---------- Sailboats in the harbor ----------
  function hull(len, beam, depth, material) {
    const s = new THREE.Shape();
    s.moveTo(-len / 2, -beam / 2);
    s.lineTo(len * 0.28, -beam / 2);
    s.quadraticCurveTo(len / 2, -beam * 0.3, len / 2, 0);
    s.quadraticCurveTo(len / 2, beam * 0.3, len * 0.28, beam / 2);
    s.lineTo(-len / 2, beam / 2);
    s.closePath();
    return shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, -depth * 0.45, 0), material));
  }
  const boats = [];
  {
    const rndB = mulberry32(5);
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 13);
    sailShape.lineTo(-5.4, 0);
    sailShape.closePath();
    for (let i = 0; i < 5; i++) {
      const sb = new THREE.Group();
      sb.add(hull(11, 3.6, 1.8, mat.white));
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 15, 6), mat.rail);
      mast.position.set(1, 8.3, 0);
      sb.add(mast);
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), mat.sail);
      sail.position.set(0.9, 1.6, 0);
      const jibSail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), mat.sail);
      jibSail.scale.set(-0.7, 0.85, 1);
      jibSail.position.set(1.2, 1.6, 0.05);
      sb.add(sail, jibSail);
      sb.traverse((o) => { o.castShadow = true; });
      sb.position.set(60 + rndB() * 320, 0, 130 + rndB() * 70);
      sb.rotation.y = rndB() * Math.PI * 2;
      scene.add(sb);
      boats.push({ obj: sb, heading: sb.rotation.y, phase: rndB() * 10, speed: 1.2 + rndB() * 1.2 });
    }
  }
  function updateBoats(dt, t) {
    for (const b of boats) {
      b.heading += Math.sin(t * 0.05 + b.phase) * dt * 0.02;
      b.obj.rotation.y = b.heading;
      b.obj.position.x += Math.cos(b.heading) * b.speed * dt;
      b.obj.position.z -= Math.sin(b.heading) * b.speed * dt;
      b.obj.rotation.z = Math.sin(t * 0.8 + b.phase) * 0.04 + 0.08;
      b.obj.position.y = Math.sin(t * 1.1 + b.phase) * 0.12;
      if (Math.hypot(b.obj.position.x - 220, (b.obj.position.z - 165) * 2.5) > 190) b.heading = Math.atan2(b.obj.position.z - 165, 220 - b.obj.position.x);
    }
  }

  // ---------- Design-model layer: survey grid, gridlines, levels and dimension strings ----------
  const bpLineColor = new THREE.Color();
  const gridMat = new THREE.LineBasicMaterial({ color: bpLineColor, transparent: true, opacity: 0.16, fog: true });
  const gridMajorMat = new THREE.LineBasicMaterial({ color: bpLineColor, transparent: true, opacity: 0.34, fog: true });
  const dimMat = new THREE.LineBasicMaterial({ color: bpLineColor, transparent: true, opacity: 0.95 });
  const bpLines = (arr, material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(g, material);
    l.layers.set(LAYER_BP);
    l.frustumCulled = false;
    scene.add(l);
  };
  {
    const minor = [];
    const major = [];
    for (let k = -1600; k <= 1600; k += 20) {
      const arr = k % 100 === 0 ? major : minor;
      arr.push(k, LAND_Y + 0.2, -1600, k, LAND_Y + 0.2, 1600, -1600, LAND_Y + 0.2, k, 1600, LAND_Y + 0.2, k);
    }
    bpLines(minor, gridMat);
    bpLines(major, gridMajorMat);
    const d = [];
    const seg = (x1, y1, z1, x2, y2, z2) => d.push(x1, y1, z1, x2, y2, z2);
    const roofTop = lvl(NF) + 4.35;
    const xH = POD.x0 - 8;
    const zF = POD.z1 + 2;
    seg(xH, LAND_Y, zF, xH, roofTop, zF);
    for (let f = 0; f <= NF; f++) seg(xH - 1.2, lvl(f), zF, xH + 1.2, lvl(f), zF);
    seg(xH - 2, roofTop, zF, T.x0, roofTop, zF);
    const yW = roofTop + 8;
    seg(T.x0, yW, T.z1, T.x1, yW, T.z1);
    for (const x of XS) {
      seg(x, roofTop + 1, T.z1, x, yW + 4, T.z1);
      seg(x - 0.8, yW - 0.8, T.z1, x + 0.8, yW + 0.8, T.z1);
    }
    for (const x of XS) seg(x, LAND_Y + 0.25, T.z1 + 30, x, LAND_Y + 0.25, T.z0 - 30);
    for (const z of ZS) seg(T.x0 - 30, LAND_Y + 0.25, z, T.x1 + 30, LAND_Y + 0.25, z);
    bpLines(d, dimMat);
  }
  const labels = [];
  function makeLabel(text, height, pos, rotation = 0) {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const font = '500 56px "IBM Plex Mono", ui-monospace, monospace';
    ctx.font = font;
    c.width = Math.ceil(ctx.measureText(text).width) + 24;
    c.height = 80;
    ctx.font = font;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 12, 42);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: bpLineColor, transparent: true, depthTest: false, fog: false, rotation }));
    sp.scale.set((height * c.width) / c.height, height, 1);
    sp.position.copy(pos);
    sp.layers.set(LAYER_BP);
    scene.add(sp);
    labels.push(sp);
  }
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load('500 56px "IBM Plex Mono"').catch(() => null) : Promise.resolve();
  Promise.race([fontReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
    const roofTop = lvl(NF) + 4.35;
    invalidate();
    // Scene units are metres; blueprint labels read in feet and inches.
    const ftin = (m) => {
      const t = Math.round(m * 39.3701);
      return `${Math.floor(t / 12)}'-${t % 12}"`;
    };
    makeLabel('OFFICE TOWER · 14 STORIES', 3.4, new THREE.Vector3(21, roofTop + 18, T.z1));
    makeLabel(`HEIGHT ${ftin(roofTop - LAND_Y)}`, 2.6, new THREE.Vector3(POD.x0 - 11, (LAND_Y + roofTop) / 2, POD.z1 + 2), Math.PI / 2);
    makeLabel(`ROOF +${ftin(lvl(NF))}`, 2.0, new THREE.Vector3(POD.x0 - 15, lvl(NF), POD.z1 + 2));
    makeLabel(`LEVEL 7 +${ftin(lvl(7))}`, 2.0, new THREE.Vector3(POD.x0 - 15.5, lvl(7), POD.z1 + 2));
    makeLabel(`GROUND +${ftin(LAND_Y + 0.3)}`, 2.0, new THREE.Vector3(POD.x0 - 15.5, LAND_Y + 1.4, POD.z1 + 2));
    makeLabel(`${ftin(42)} · GRID ${ftin(8.4)}`, 2.2, new THREE.Vector3(21, roofTop + 10.4, T.z1));
    'ABCDEF'.split('').forEach((ch, i) => makeLabel(ch, 2.2, new THREE.Vector3(XS[i], roofTop + 13.6, T.z1)));
    makeLabel(`STEEL FRAME · CONCRETE CORE · ${ftin(4.2)} FLOOR TO FLOOR`, 2.0, new THREE.Vector3(21, lvl(9), T.z1 + 3));
    makeLabel('WOOD-FRAME HOMES · 2,400 SF EACH', 2.0, new THREE.Vector3(120, LAND_Y + 11, 44));
    applyMood(easeInOutCubic(moodT));
  });

  // ---------- Mood (day/night) ----------
  const cMix = new THREE.Color();
  const mix = (k, n) => cMix.copy(P.day[k]).lerp(P.night[k], n);
  function applyMood(n) {
    shared.uNight.value = n;
    skyU.uTop.value.copy(mix('skyTop', n));
    skyU.uHorizon.value.copy(mix('skyHorizon', n));
    skyU.uSunColor.value.copy(mix('sun', n));
    const L = lighting.setTheme(n >= .5);
    lighting.placeSun(92, new THREE.Vector3(22,28,0));
    fog.near = 155;
    fog.far = n>=.5 ? 720 : 850;
    shared.uFogNear.value=fog.near;
    shared.uFogFar.value=fog.far;
    sunDir.set(...L.sunDir).normalize();
    renderer.setClearColor(fog.color);
    km.shade.emissiveIntensity = .25*n;
    km.glass.opacity = lerp(.61,.34,n);
    km.strip.emissiveIntensity = lerp(.19,2.9,n);
    invalidate();
    waterU.uDeep.value.copy(mix('waterDeep', n));
    waterU.uShallow.value.copy(mix('waterShallow', n));
    waterU.uSky.value.copy(mix('waterSky', n));
    waterU.uGlowColor.value.copy(mix('glow', n));
    for (const k of ['land', 'markWhite', 'markYellow', 'steelDark', 'rail', 'carGlass', 'hull', 'white', 'sail']) mat[k].color.copy(mix(k, n));
    cityU.uLit.value.copy(mix('windowLit', n));
    streetU.uAsphalt.value.copy(cMix.set('#5a5e64').lerp(new THREE.Color('#111318'), n));
    streetU.uWalk.value.copy(cMix.set('#a9a69e').lerp(new THREE.Color('#1c1f24'), n));
    streetU.uLot.value.copy(cMix.set('#8e8f86').lerp(new THREE.Color('#15181d'), n));
    streetU.uPark.value.copy(cMix.set('#6f8a55').lerp(new THREE.Color('#0f1712'), n));
    lampMat.color.copy(mix('glow', n));
    haloMat.color.copy(mix('glow', n));
    bpBackground.copy(mix('bpBg', n));
    bpFog.color.copy(bpBackground);
    bpLineColor.copy(mix('bpLine', n));
    for (const m of [gridMat, gridMajorMat, dimMat]) m.color.copy(bpLineColor);
    for (const l of labels) l.material.color.copy(bpLineColor);
    designMat.uniforms.ink.value.copy(bpLineColor);
  }

  // The schedule is a pure function of the timeline position. A backward seek
  // restores both permanent layers and temporary works, even after handover.
  const panel = container.closest('#construction');
  const time = panel.querySelector('#build-time');
  const progress = panel.querySelector('#build-progress');
  const play = panel.querySelector('#build-play');
  const stages = [...panel.querySelectorAll('[data-step]')];
  const angleButtons = [...panel.querySelectorAll('[data-angle]')];
  let build = reducedMotion ? .4 : 0;
  let playing = !reducedMotion;
  let lightsOn = 0, trafficOn = 0;
  let lastStatus = '', lastPct = -1;
  let deck = 0, closed = 0, installed = 0;
  function syncPlay() {
    play.textContent = playing ? 'Pause' : build >= 1 ? 'Replay' : 'Play';
  }
  function updateConstruction(p) {
    const done = { struct:0, mep:0, arch:0 };
    let highest = 0;
    for (const r of reveal) {
      const { g, t, f, l, span } = r;
      const fraction = p >= t ? 1 : span ? clamp(1 + (p-t)/span,0,1) : 0;
      if (fraction !== r.fraction) {
        g.visible = fraction > 0;
        if (g.visible) {
          for (const { mesh, full, step } of r.batches) {
            mesh.count = fraction === 1 ? full : Math.floor(full*fraction/step)*step;
          }
        }
        r.fraction = fraction;
      }
      if (f >= 100 && g.visible) highest = Math.max(highest,f-100+1);
      if (f < 20 && p >= t) done[l]++;
    }
    deck = Math.max(0,done.struct-1);
    closed = done.arch;
    installed = done.mep;
    worksite(p,deck,closed,lvl(highest));
    renderer.shadowMap.needsUpdate = true;
    lightsOn = smoothstep(.43,.93,p);
    trafficOn = 1;
    const pct = p === 1 ? 100 : Math.min(99, Math.round(100*p));
    const stage = p<.095?0:p<.55?1:p<.7?2:p<.945?3:4;
    const status = [
      p<.065 ? 'Foundation · Reinforcing steel and column starters' : 'Foundation · Concrete mat',
      'Steel frame and core · Level ' + highest + ' of ' + NF,
      'Ductwork and piping · ' + Math.min(installed,NF) + ' of ' + NF + ' levels',
      'Curtain wall · ' + Math.min(closed,NF) + ' of ' + NF + ' levels enclosed',
      'Completed design · 14-story office and four homes',
    ][stage];
    if (status !== lastStatus || pct !== lastPct) time.setAttribute('aria-valuetext',pct+'% · '+status);
    if (status !== lastStatus) {
      lastStatus = status;
      onStatus?.(status);
      for (const [i,b] of stages.entries()) {
        if (i === stage) b.setAttribute('aria-current','step');
        else b.removeAttribute('aria-current');
      }
    }
    if (pct!==lastPct) {
      lastPct = pct;
      progress.textContent = pct + '%';
      time.value = pct;
      time.style.setProperty('--position',pct+'%');
    }
    invalidate();
  }
  function seek(p) {
    build=clamp(p,0,1);
    playing=false;
    if (splitTarget>=.995) setView(0);
    syncPlay();
    updateConstruction(build);
  }
  time.addEventListener('input',()=>seek(time.valueAsNumber/100));
  for (const b of stages) b.addEventListener('click',()=>seek(Number(b.dataset.step)/100));
  play.addEventListener('click',()=>{
    if (build>=1) seek(0);
    if (splitTarget>=.995) setView(0);
    playing=!playing;
    syncPlay();
    invalidate();
  });
  syncPlay();

  // ---------- Split view ----------
  let split = 0;
  let splitTarget = 0;
  let dragging = false;
  function syncSplitUI() {
    invalidate();
    container.style.setProperty('--split', `${(split * 100).toFixed(2)}%`);
    splitEl.classList.toggle('is-hidden', split < 0.005 || split > 0.995);
    const pct = Math.round(split * 100);
    knob.setAttribute('aria-valuenow', String(pct));
    knob.setAttribute('aria-valuetext', `${pct}% design model`);
  }
  function syncButtons(v) {
    for (const b of viewButtons) b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.view) - v) < 0.01));
  }
  function setView(v) {
    invalidate();
    splitTarget = clamp(v, 0, 1);
    if (splitTarget === 1) {
      playing = false;
      syncPlay();
    }
    syncButtons(splitTarget);
    if (reducedMotion) {
      split = splitTarget;
      syncSplitUI();
    }
  }
  for (const b of viewButtons) {
    b.addEventListener('click', () => {
      setView(Number(b.dataset.view));
    });
  }
  const splitFromEvent = (e) => {
    const r = container.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width, 0.03, 0.97);
  };
  knob.addEventListener('pointerdown', (e) => {
    dragging = true;
    knob.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  knob.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    split = splitTarget = splitFromEvent(e);
    syncButtons(-1);
    syncSplitUI();
  });
  const endDrag = () => { dragging = false; };
  knob.addEventListener('pointerup', endDrag);
  knob.addEventListener('pointercancel', endDrag);
  knob.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.1 : 0.04;
    let v = splitTarget;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v -= step;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v += step;
    else if (e.key === 'Home') v = 0;
    else if (e.key === 'End') v = 1;
    else return;
    e.preventDefault();
    setView(v);
  });

  // Camera distances are in metres. The detail lens follows the active work
  // face, while the overview eases from the foundation to the skyline.
  const target = new THREE.Vector3();
  let elapsed = 0, angle = 'overview';
  const size = { w: 1, h: 1 };
  for (const button of angleButtons) button.addEventListener('click', () => {
    angle = button.dataset.angle;
    for (const b of angleButtons) b.setAttribute('aria-pressed',String(b===button));
    invalidate();
  });
  function updateCamera() {
    const pos = Math.max(smoothstep(.025,.36,build), smoothstep(0,.35,split));
    const end = smoothstep(.93,1,build);
    const narrow = clamp(1.43-camera.aspect,0,.7);
    const rig = (x,y,z,r,a,h) => {
      target.set(x,y,z);
      camera.position.set(x + r*Math.sin(a)*Math.cos(h),y+r*Math.sin(h),z+r*Math.cos(a)*Math.cos(h));
    };
    if (angle==='coast') {
      rig(51,24,16,211 + narrow*90,-.86,.24);
    } else if (angle==='aerial') {
      rig(19,14+pos*17,2,145+narrow*27,-.51,.92);
    } else if (angle==='detail') {
      const point = build<.55 ? deck-1 : build<.7 ? installed-1 : closed-1;
      const floor = clamp(point,0,NF-1);
      if (build<.095) rig(9,3,11,47+narrow*19,-.62,.66);
      else if (build>.93) rig(15,10,17,57+narrow*14,-.58,.106);
      else rig(6,lvl(floor)+1.7,13,47+narrow*14,-.64,.18);
    } else {
      rig(20,5+pos*34-end*7,2,113+pos*58-end*32+narrow*24,-.61,.56-pos*.384-end*.088);
    }
    camera.lookAt(target);
    lighting.sky.position.copy(camera.position);
  }
  function resize() {
    const w=container.clientWidth, h=container.clientHeight;
    if (!w || !h) return;
    size.w=w;
    size.h=h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt((small ? 610000 : 1300000)/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=38;
    camera.updateProjectionMatrix();
    invalidate();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  // ---------- Render: the design model shows the complete building; as-built shows progress ----------
  function render() {
    const { w, h } = size;
    const sx = Math.round(w * split);
    renderer.setScissorTest(true);
    if (sx < w) {
      renderer.setScissor(sx, 0, w - sx, h);
      scene.fog = fog;
      scene.background = null;
      scene.overrideMaterial = null;
      camera.layers.mask = MASK_BUILT;
      paintSite();
    }
    if (sx > 0) {
      for (const r of reveal) {
        r.g.visible = true;
        if (r.fraction < 1) for (const batch of r.batches) {
          batch.current = batch.mesh.count;
          batch.mesh.count = batch.full;
        }
      }
      // Do not bake temporary work or the design overlay into the site shadows.
      renderer.shadowMap.enabled = false;
      renderer.setScissor(0, 0, sx, h);
      scene.fog = bpFog;
      scene.background = bpBackground;
      scene.overrideMaterial = designMat;
      camera.layers.set(0);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      scene.background = null;
      camera.layers.set(LAYER_BP);
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = true;
      renderer.shadowMap.enabled = true;
      scene.fog = fog;
      for (const r of reveal) {
        r.g.visible = r.fraction > 0;
        if (r.fraction < 1) for (const batch of r.batches) batch.mesh.count = batch.current;
      }
    }
    renderer.setScissorTest(false);
  }

  // ---------- Loop ----------
  let moodT = night ? 1 : 0;
  let moodTarget = moodT;
  applyMood(moodT);
  updateConstruction(build);
  updateTraffic(0);
  const clock = new THREE.Clock();
  let raf = 0;
  let onScreen = true;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .15);
    if (!dirty && !playing && moodT===moodTarget && split===splitTarget) return;
    dirty=false;
    elapsed += dt;
    shared.uTime.value = elapsed;
    if (moodT !== moodTarget) {
      moodT = moodT < moodTarget ? Math.min(moodTarget, moodT + dt / 1.4) : Math.max(moodTarget, moodT - dt / 1.4);
      applyMood(easeInOutCubic(moodT));
    }
    if (playing) {
      build = Math.min(1,build+dt/BUILD_SECONDS);
      if (build===1) {
        playing=false;
        syncPlay();
      }
      updateConstruction(build);
    }
    if (!reducedMotion && playing) {
      updateTraffic(dt);
      updateBoats(dt,elapsed);
    }
    const n = shared.uNight.value;
    lampMat.opacity = n;
    haloMat.opacity = n * 0.25;
    if (streetLightMat) streetLightMat.opacity = n * 0.36;
    waterU.uGlow.value = n * (0.4 + 0.6 * lightsOn);
    km.light.emissiveIntensity = lerp(0.25, 2.4, n) * Math.max(lightsOn, 0.15);
    km.glow.emissiveIntensity = n * .46 * lightsOn;
    const blink = reducedMotion ? 1 : Math.sin(elapsed * 3.2) > 0.2 ? 1 : 0.15;
    avMat.opacity = n * blink;
    tailMat.opacity = (0.12 + 0.88 * n) * trafficOn;
    headMat.opacity = (0.12 + 0.88 * n) * trafficOn;
    if (!dragging && split !== splitTarget) {
      split += (splitTarget - split) * Math.min(1, dt * 5);
      if (Math.abs(split - splitTarget) < 1e-3) split = splitTarget;
      syncSplitUI();
    }
    updateCamera();
    render();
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
  new IntersectionObserver((entries) => {
    onScreen = entries[0].isIntersecting;
    if (onScreen && !document.hidden) start();
    else stop();
  }).observe(container);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (onScreen) start();
  });
  syncSplitUI();
  start();

  return {
    setNight(isNight) {
      moodTarget = isNight ? 1 : 0;
      if (reducedMotion) {
        moodT = moodTarget;
        applyMood(moodT);
      }
    },
    setView,
  };
}
