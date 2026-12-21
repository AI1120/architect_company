// The project types use solid shells. Trace each sightline into a shallow room
// behind the glass, so the fit-out shifts relative to the frame during orbit.
// The coordinated models have actual interiors and use clear glazing instead.
import * as THREE from './lib/three.js';

const room = /* glsl */ `
  varying vec2 pane;
  varying vec2 span;
  varying vec3 intoRoom;
  varying float variation;

  vec3 roomLight(vec3 lamp) {
    // Ray-box intersection in units of a room. Long bands repeat in bays.
    vec2 count = max(vec2(1.), floor(span / vec2(5., 3.7) + 0.5));
    vec2 windowUV = pane * count;
    vec2 uv = fract(windowUV);
    vec2 id = floor(windowUV);
    float seed = fract(variation + dot(id, vec2(0.718, 0.317)));
    vec2 size = max(span / count, vec2(1.6, 2.2));
    vec2 slope = intoRoom.xy / (max(abs(intoRoom.z), 0.15) * size);
    vec2 hit = (step(vec2(0.), slope) - uv) / (slope + vec2(0.00001));
    float depth = 3.2 + 2.4 * seed;
    float t = max(0., min(depth, min(hit.x, hit.y)));
    vec2 p = uv + slope * t;
    float ax = min(p.x, 1. - p.x);
    float ay = min(p.y, 1. - p.y);
    float vertical = smoothstep(0.0, 0.18, ay);
    float strength = mix(0.26, 0.76, seed) * (0.46 + 0.54 * vertical);
    if (t >= depth - 0.001) {
      // Back wall, door recesses, shelving and the light at the ceiling edge.
      strength *= 0.56 + 0.44 * smoothstep(0., 0.17, ax);
      if (abs(p.x - 0.28 - seed * 0.44) < 0.115 && p.y < 0.8) strength *= 0.24;
      if (p.y < 0.34 && p.x < 0.44) strength *= 0.28 + 0.24 * fract(p.x * 8.);
      strength += 0.5 * exp(-abs(p.y - 0.93) * 35.);
    } else if (hit.x < hit.y) {
      strength *= 0.53 + 0.26 * smoothstep(0.05, 0.1, fract(t * 0.82));
    } else if (p.y < 0.5) {
      strength = 0.08 + 0.16 * t / depth;
    } else {
      strength = 0.35 + 0.25 * seed;
      if (abs(fract(t * 0.58) - 0.5) < 0.06 && ax > 0.18) strength = 2.8;
    }
    // A second, nearer plane for furniture, in front of the back wall.
    vec2 mid = uv + slope * 1.35;
    if (t > 1.35 && mid.x > 0.08 && mid.x < 0.88) {
      if (mid.y < 0.22 || (mid.y < 0.38 && abs(mid.x - 0.25 - seed * .44) < 0.08)) strength *= 0.21;
      if (abs(mid.y - 0.235) < 0.012) strength *= 0.32;
    }
    float shade = fract(seed * 5.37);
    if (shade > 0.59 && uv.y > 1.0 - (shade - 0.55) * 1.35) {
      strength = (0.45 + 0.26 * seed) * (0.95 + 0.05 * cos(uv.y * 117.));
    }
    float edge = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y));
    vec3 ambience = vec3(0.057, 0.086, 0.105);
    return (ambience + lamp * mix(vec3(1., 0.72, 0.52), vec3(1., 1., 1.), seed))
      * strength * mix(0.34, 1., smoothstep(0., 0.055, edge));
  }
`;

export function facadeGlass(commercial, lit) {
  const m = new THREE.MeshStandardMaterial({
    color: commercial ? '#698794' : '#52646a', metalness: 0.96,
    roughness: 0.115, envMapIntensity: commercial ? 1.1 : 0.85,
    emissive: lit ? '#ffdba9' : '#000000', emissiveIntensity: 0,
  });
  m.customProgramCacheKey = () => 'interior-parallax';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec2 pane;
        varying vec2 span;
        varying vec3 intoRoom;
        varying float variation;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        mat4 frame = modelMatrix;
        #ifdef USE_INSTANCING
          frame = modelMatrix * instanceMatrix;
        #endif
        vec3 across = abs(normal.x) > 0.5 ? -sign(normal.x) * frame[2].xyz : sign(normal.z) * frame[0].xyz;
        if (abs(normal.y) > 0.5) across = frame[0].xyz;
        vec3 up = frame[1].xyz;
        vec3 ray = (frame * vec4(position, 1.)).xyz - cameraPosition;
        span = vec2(length(across), length(up));
        pane = uv;
        intoRoom = vec3(dot(ray, normalize(across)), dot(ray, normalize(up)), dot(ray, normalize(cross(across, up))));
        variation = fract(dot(frame[3].xyz, vec3(0.314, 0.849, 0.713)));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + room)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = roomLight(totalEmissiveRadiance);');
  };
  return m;
}

// Allow a clear view of the coordinated model at normal incidence. The reflected
// sky becomes dominant at grazing angles, as on a real laminated glass panel.
export function visionGlass() {
  const m = new THREE.MeshStandardMaterial({
    color: '#627c87', roughness: 0.095, metalness: 0.82, envMapIntensity: 1.5,
    transparent: true, opacity: 0.45, depthWrite: false,
  });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
      diffuseColor.a = mix(diffuseColor.a, 0.94, rim);
      #include <opaque_fragment>`);
  };
  return m;
}
