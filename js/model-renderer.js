// Use the scene colour and depth buffers for contact shading and reflections.
// No second render of the buildings is needed. The direct path also supports
// older GPUs without floating-point targets or multisample depth resolve.
import * as THREE from './lib/three.js';

const composite = /* glsl */ `
uniform sampler2D sceneRGB, sceneDepth, waves;
uniform vec2 pixel, slope, clip, flow;
uniform mat4 cameraWorld;
varying vec2 tex;

float distanceAt(vec2 uv) {
  return clip.x / (1. - texture2D(sceneDepth, uv).x * clip.y);
}
vec3 positionAt(vec2 uv) {
  return vec3((2. * uv - 1.) * slope, -1.) * distanceAt(uv);
}

// Opposing sample pairs cancel the slope of flat surfaces. Only nearby
// geometry occludes a point, never a foreground object across a deep gap.
float occlusion(vec3 p, vec3 n, vec2 offset, float radius) {
  vec3 d = positionAt(tex + offset) - p;
  float len = max(0.001, length(d));
  return max(0., dot(d, n) / len - 0.075) * (1. - smoothstep(0., radius, len));
}
float contact(vec3 p, vec3 n) {
  float radius = min(3.6, -p.z * 0.047);
  float angle = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.005837)))) * 6.283;
  vec2 v = vec2(cos(angle), sin(angle));
  vec2 scale = 0.5 * radius / (-p.z * slope);
  float shade = 0.;
  for (int i = 0; i < 7; i++) {
    float t = (float(i) + 1.) / 7.;
    vec2 sampleStep = v * (pixel * 1.3 + scale * t * t);
    shade += occlusion(p, n, sampleStep, radius) + occlusion(p, n, -sampleStep, radius);
    v = mat2(-0.737, 0.676, -0.676, -0.737) * v;
  }
  return max(0.43, 1.0 - shade * 0.15);
}

// March the reflected view ray up the screen, then refine its intersection.
// Off-screen rays retain the sky reflection from the water material.
vec3 reflection(vec3 p, vec3 base) {
  vec3 world = (cameraWorld * vec4(p, 1.)).xyz;
  vec2 wave = texture2D(waves, world.xz / 6. + flow).rg - 0.5;
  wave += 0.42 * (texture2D(waves, world.zx / 1.4 - flow).rg - 0.5);
  vec3 n = normalize(vec3(wave.x * .052, 1., wave.y * .052) * mat3(cameraWorld));
  vec3 ray = reflect(normalize(p), n);
  float previous = 0.;
  for (int i = 1; i <= 22; i++) {
    float travel = -p.z * (float(i * i) * 0.004 + 0.008);
    vec3 q = p + ray * travel;
    vec2 uv = 0.5 - 0.5 * q.xy / (q.z * slope);
    if (any(greaterThan(abs(uv - .5), vec2(.5)))) break;
    float delta = -q.z - distanceAt(uv);
    if (delta > 0. && delta < 1. + (travel - previous) * 1.5) {
      for (int j = 0; j < 4; j++) {
        float mid = (travel + previous) * .5;
        q = p + ray * mid;
        uv = 0.5 - 0.5 * q.xy / (q.z * slope);
        if (-q.z > distanceAt(uv)) travel = mid;
        else previous = mid;
      }
      vec4 reflected = texture2D(sceneRGB, uv);
      float fade = 1. - smoothstep(.41,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
      float fresnel = pow(1. - clamp(dot(n, -normalize(p)), 0., 1.), 3.);
      return mix(base, reflected.rgb * vec3(.74,.86,.90), fade * reflected.a * (.23 + .71 * fresnel));
    }
    previous = travel;
  }
  return base;
}

void main() {
  vec4 sampleRGB = texture2D(sceneRGB, tex);
  vec3 p = positionAt(tex);
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  vec3 rgb = sampleRGB.rgb;
  if (sampleRGB.a < 0.25) rgb = reflection(p, rgb);
  else if (p.z > -340.) rgb *= contact(p, n);
  gl_FragColor = vec4(rgb, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Keep the multisampled targets within a predictable memory budget even on high-DPI displays.
export function sizeViewer(renderer, width, height) {
  const budget = window.innerWidth < 800 ? 650000 : 1400000;
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / (width * height)));
  renderer.setDrawingBufferSize(width, height, ratio);
}

export function modelRenderer(renderer, scene, camera, water) {
  const gl = renderer.getContext();
  const simple = () => renderer.render(scene, camera);
  if (!renderer.capabilities.isWebGL2 || !renderer.extensions.has('EXT_color_buffer_float')) return simple;
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
  if (!samples.includes(4)) return simple;

  const buffer = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, samples: 4,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const uniforms = {
    sceneRGB: { value: buffer.texture }, sceneDepth: { value: buffer.depthTexture },
    waves: { value: water.normalMap }, flow: { value: water.normalMap.offset },
    cameraWorld: { value: camera.matrixWorld },
    slope: { value: new THREE.Vector2() }, pixel: { value: new THREE.Vector2() },
    clip: { value: new THREE.Vector2(camera.near, 1 - camera.near / camera.far) },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 tex; void main(){tex = uv; gl_Position = vec4(position.xy, 0., 1.);}',
    fragmentShader: composite,
  }));
  quad.frustumCulled = false;
  const screen = new THREE.OrthographicCamera();
  const size = new THREE.Vector2();
  return () => {
    renderer.getDrawingBufferSize(size);
    buffer.setSize(size.x, size.y);
    uniforms.pixel.value.set(1 / size.x, 1 / size.y);
    uniforms.slope.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quad, screen);
  };
}
