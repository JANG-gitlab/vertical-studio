import {
  AdditiveBlending,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import { BLUE, NIGHT, flood } from "./palette.js";

const CAMERA_DISTANCE = 1800;
const TILT = { x: -0.34, y: 0.3 };

const RAY_SAMPLES = 36;
const RAY_SCALE = 0.4;

const gearVertex = /* glsl */ `
uniform vec3 uCenter;
varying vec3 vNormalWorld;
varying vec3 vWorld;
varying vec2 vFromCenter;

void main() {
  vNormalWorld = mat3(modelMatrix) * normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vFromCenter = world.xy - uCenter.xy;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const gearFragment = /* glsl */ `
precision highp float;
uniform bool uOcclusion;
uniform vec3 uLamp;
uniform float uPower;
varying vec3 vNormalWorld;
varying vec3 vWorld;
varying vec2 vFromCenter;
${flood}

void main() {
  if (uOcclusion) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  vec3 normal = normalize(vNormalWorld);
  vec3 toLamp = uLamp - vWorld;
  float near = exp(-length(toLamp.xy) / 520.0);
  float side = max(dot(normal, normalize(toLamp)), 0.0) * (1.0 - step(0.6, normal.z));
  float angle = atan(vFromCenter.y, vFromCenter.x) - atan(toLamp.y, toLamp.x);
  float brushed = pow(0.5 + 0.5 * cos(angle * 2.0), 7.0) * step(0.6, normal.z);

  float mask = floodMask(gl_FragCoord.xy);
  vec3 base = mix(mix(${NIGHT}, ${BLUE}, 0.1), mix(${NIGHT}, ${BLUE}, 0.34), mask);
  float lit = side * (0.35 + near * 1.3) + brushed * (0.12 + near * 0.3);
  vec3 color = base + mix(${BLUE}, vec3(1.0), 0.28 * near) * lit * uPower;
  gl_FragColor = vec4(color, 1.0);
}
`;

const screenVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const lampFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uLampUv;
uniform float uAspect;
void main() {
  float reach = length((vUv - uLampUv) * vec2(uAspect, 1.0));
  gl_FragColor = vec4(vec3(exp(-reach * reach * 7.0)), 1.0);
}
`;

const raysFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uLampUv;
void main() {
  vec2 stride = (uLampUv - vUv) / float(${RAY_SAMPLES}) * 0.96;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 place = vUv + stride * jitter;
  float weight = 1.0;
  float sum = 0.0;
  float total = 0.0;
  for (int k = 0; k < ${RAY_SAMPLES}; k += 1) {
    sum += texture2D(uSource, place).r * weight;
    total += weight;
    weight *= 0.985;
    place += stride;
  }
  gl_FragColor = vec4(vec3(sum / total), 1.0);
}
`;

const compositeFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uRays;
uniform vec2 uLampUv;
uniform float uAspect;
uniform float uPower;
uniform bool uHaze;
${flood}

void main() {
  float rays = texture2D(uRays, vUv).r * uPower;
  float reach = length((vUv - uLampUv) * vec2(uAspect, 1.0));
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  if (uHaze) {
    gl_FragColor = vec4(mix(${BLUE}, vec3(1.0), 0.2) * rays * 0.34 + grain / 200.0, 1.0);
    return;
  }
  float mask = floodMask(gl_FragCoord.xy);
  vec3 night = ${NIGHT} + ${BLUE} * rays * 0.75;
  vec3 deep = mix(${NIGHT}, ${BLUE}, 0.42);
  vec3 day = mix(deep, ${BLUE}, smoothstep(0.02, 0.34, rays));
  day += vec3(0.42, 0.44, 0.0) * smoothstep(0.3, 1.0, rays);
  day *= 1.0 - 0.16 * smoothstep(0.5, 1.3, reach);
  gl_FragColor = vec4(mix(night, day, mask) + grain / 160.0, 1.0);
}
`;

const polar = (radius, angle) => new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);

function gearShape(teeth, module, spokes) {
  const pitchRadius = (teeth * module) / 2;
  const root = pitchRadius - module * 1.15;
  const tip = pitchRadius + module * 0.95;
  const step = (Math.PI * 2) / teeth;
  const outline = [];
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const middle = tooth * step;
    outline.push(
      polar(root, middle - step * 0.33),
      polar(pitchRadius, middle - step * 0.235),
      polar(tip, middle - step * 0.12),
      polar(tip, middle + step * 0.12),
      polar(pitchRadius, middle + step * 0.235),
      polar(root, middle + step * 0.33),
    );
  }
  const shape = new Shape(outline);

  const rimInner = root - module * 1.7;
  const hub = Math.max(pitchRadius * 0.2, module * 2);
  const arc = (Math.PI * 2) / spokes;
  for (let spoke = 0; spoke < spokes; spoke += 1) {
    const start = spoke * arc;
    const points = [];
    for (let k = 0; k <= 28; k += 1) {
      const t = k / 28;
      const margin = (module * 1.1) / rimInner;
      points.push(polar(rimInner, start + margin + t * (arc - margin * 2)));
    }
    for (let k = 14; k >= 0; k -= 1) {
      const t = k / 14;
      const margin = (module * 0.9) / hub;
      points.push(polar(hub, start + 0.5 + margin + t * (arc - margin * 2)));
    }
    shape.holes.push(new Path(points));
  }
  const bore = new Path();
  bore.absarc(0, 0, hub * 0.36, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  return shape;
}

export function createMovement(canvas, { pixelRatio }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.autoClear = false;

  const shared = {
    uResolution: { value: new Vector2() },
    uFloodOrigin: { value: new Vector2() },
    uFlood: { value: 0 },
  };

  const lit = {
    ...shared,
    uLampUv: { value: new Vector2() },
    uAspect: { value: 1 },
    uPower: { value: 0 },
    uLamp: { value: new Vector3() },
    uOcclusion: { value: false },
  };
  const source = new WebGLRenderTarget(1, 1);
  const rays = new WebGLRenderTarget(1, 1, { depthBuffer: false });

  const plane = new PlaneGeometry(2, 2);
  const screen = (fragmentShader, uniforms = {}, options = {}) => {
    const pass = new Scene();
    const quad = new Mesh(
      plane,
      new ShaderMaterial({
        vertexShader: screenVertex,
        fragmentShader,
        uniforms: { ...lit, ...uniforms },
        depthTest: false,
        depthWrite: false,
        ...options,
      }),
    );
    quad.frustumCulled = false;
    return pass.add(quad);
  };
  const lampPass = screen(lampFragment);
  const raysPass = screen(raysFragment, { uSource: { value: source.texture } });
  const groundPass = screen(compositeFragment, {
    uRays: { value: rays.texture },
    uHaze: { value: false },
  });
  const hazePass = screen(
    compositeFragment,
    { uRays: { value: rays.texture }, uHaze: { value: true } },
    { blending: AdditiveBlending, transparent: true },
  );

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 100, 5000);
  camera.position.z = CAMERA_DISTANCE;
  const train = new Group();
  train.rotation.set(TILT.x, TILT.y, 0);
  scene.add(train);
  const size = new Vector2();
  let gears = [];

  function buildGear({ x, y, z = 0, teeth, module, spokes = 5, from, ratio, phase }) {
    const depth = module * 1.6;
    const pitchRadius = (teeth * module) / 2;
    const uniforms = {
      ...lit,
      uCenter: { value: new Vector3() },
    };
    const material = new ShaderMaterial({
      vertexShader: gearVertex,
      fragmentShader: gearFragment,
      uniforms,
    });
    const pivot = new Group();
    const wheel = new Mesh(
      new ExtrudeGeometry(gearShape(teeth, module, spokes), { depth, bevelEnabled: false }),
      material,
    );
    const arborRadius = Math.max(pitchRadius * 0.2, module * 2) * 0.36;
    const arbor = new Mesh(new CylinderGeometry(arborRadius, arborRadius, depth * 2.2, 40), material);
    arbor.rotation.x = Math.PI / 2;
    arbor.position.z = depth * 0.6;
    pivot.add(wheel, arbor);
    train.add(pivot);
    return { pivot, wheel, uniforms, home: new Vector3(x, y, z), from, ratio, phase };
  }

  return {
    resize(width, height, layout) {
      renderer.setSize(width, height, false);
      renderer.getDrawingBufferSize(shared.uResolution.value);
      source.setSize(width * RAY_SCALE, height * RAY_SCALE);
      rays.setSize(width * RAY_SCALE, height * RAY_SCALE);
      size.set(width, height);
      lit.uAspect.value = width / height;
      camera.aspect = width / height;
      camera.fov = (2 * Math.atan(height / 2 / CAMERA_DISTANCE) * 180) / Math.PI;
      camera.updateProjectionMatrix();
      gears.forEach(({ pivot, wheel }) => {
        train.remove(pivot);
        wheel.geometry.dispose();
        wheel.material.dispose();
      });
      gears = layout.map(buildGear);
    },
    render({ turn, engage, floodAmount, origin, lamp, power }) {
      lit.uLampUv.value.set(lamp.x / size.x, 1 - lamp.y / size.y);
      lit.uLamp.value.set(lamp.x - size.x / 2, size.y / 2 - lamp.y, -260);
      lit.uPower.value = power;
      shared.uFlood.value = floodAmount;
      shared.uFloodOrigin.value.set(
        origin.x * pixelRatio,
        shared.uResolution.value.y - origin.y * pixelRatio,
      );
      gears.forEach(({ pivot, wheel, uniforms, home, from, ratio, phase }) => {
        const away = 1 - engage;
        pivot.position.set(home.x + from[0] * away, home.y + from[1] * away, home.z);
        wheel.rotation.z = turn * ratio + phase;
        pivot.updateWorldMatrix(true, false);
        uniforms.uCenter.value.setFromMatrixPosition(pivot.matrixWorld);
      });

      lit.uOcclusion.value = true;
      renderer.setRenderTarget(source);
      renderer.clear();
      renderer.render(lampPass, camera);
      renderer.render(scene, camera);
      lit.uOcclusion.value = false;

      renderer.setRenderTarget(rays);
      renderer.render(raysPass, camera);

      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(groundPass, camera);
      renderer.render(scene, camera);
      renderer.render(hazePass, camera);
    },
  };
}
