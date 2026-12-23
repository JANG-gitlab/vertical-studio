import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  LinearFilter,
  Matrix3,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import field from "../../assets/eliacube-field.webp";
import { BLUE, NIGHT } from "./palette.js";

const REST = { rotation: [0.3035, -0.6694, -0.1602], distance: 7.0058 };
const RADIUS = 0.13;
const BULGE = 0.055;
const SEGMENTS = 36;
const SKIRT = 0.16;
const FIELD_RANGE = 0.16;

const FACES = [
  { channel: [1, 0, 0], u: [1, 0, 0], v: [0, 1, 0] },
  { channel: [0, 1, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { channel: [0, 0, 1], u: [1, 0, 0], v: [0, 0, -1] },
  { channel: [1, 0, 0], u: [-1, 0, 0], v: [0, 1, 0] },
  { channel: [0, 1, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { channel: [0, 0, 1], u: [1, 0, 0], v: [0, 0, 1] },
];

const faceVertex = /* glsl */ `
attribute vec2 place;
attribute float skirt;
uniform vec3 uEye;
uniform mat3 uBasis;
varying vec2 vPlace;
varying float vSkirt;
varying vec3 vPoint;
varying vec3 vRay;
varying vec3 vBody;
varying vec3 vNormalFace;
varying vec3 vNormalView;

void main() {
  vPlace = place;
  vSkirt = skirt;
  vPoint = position;
  vRay = position - uEye;
  vBody = uBasis * (position + vec3(0.0, 0.0, 1.0));
  vNormalFace = normal;
  vNormalView = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const faceFragment = /* glsl */ `
precision highp float;
uniform sampler2D uField;
uniform vec3 uChannel;
uniform float uTime;
uniform float uGlow;
uniform vec3 uEye;
uniform vec2 uSheen;
uniform bool uClosed;
varying vec2 vPlace;
varying float vSkirt;
varying vec3 vPoint;
varying vec3 vRay;
varying vec3 vBody;
varying vec3 vNormalFace;
varying vec3 vNormalView;

float signedField(vec2 place) {
  return (dot(texture2D(uField, place * 0.5 + 0.5).rgb, uChannel) - 0.5) * ${(FIELD_RANGE * 2).toFixed(2)};
}

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 p) {
  vec3 cell = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(cell), hash(cell + vec3(1, 0, 0)), f.x),
        mix(hash(cell + vec3(0, 1, 0)), hash(cell + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(cell + vec3(0, 0, 1)), hash(cell + vec3(1, 0, 1)), f.x),
        mix(hash(cell + vec3(0, 1, 1)), hash(cell + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

vec3 swirl(vec3 p) {
  float turn = 0.7 / (0.5 + length(p.xy)) + uTime * 0.12;
  p.xy = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xy;
  p.z += uTime * 0.09;
  return p;
}

float clouds(vec3 p) {
  p = swirl(p);
  return noise(p * 2.3) * 0.62 + noise(p * 5.1 + 3.7) * 0.38;
}

void main() {
  if (uClosed && (vSkirt > 0.0 || !gl_FrontFacing)) discard;
  vec3 normal = normalize(vNormalFace);
  vec3 eye = normalize(vRay);
  vec3 ray = refract(eye, normal, 0.72);

  float surface = signedField(vPlace);
  float soft = max(fwidth(surface), 0.0008);
  float band = smoothstep(-soft, soft, surface);

  float light = 0.0;
  if (band < 0.999) {
    vec3 mist;
    for (int k = 0; k < 3; k += 1) {
      vec3 inside = vPoint + ray * (0.06 + float(k) * 0.33) + vec3(0.0, 0.0, 1.0);
      mist[k] = noise(swirl(inside) * 2.9);
    }
    float clear = 1.0;
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int k = 0; k < 14; k += 1) {
      float depth = (float(k) + 0.35 + jitter * 0.3) * 0.055;
      vec3 inside = vPoint + ray * depth;
      vec2 place = vPlace + (inside.xy - vPoint.xy);
      float wall = smoothstep(-0.012, 0.02, signedField(clamp(place, -1.0, 1.0))) * exp(-depth * 3.2);
      clear *= 1.0 - wall * 0.24;
      vec3 fromHeart = inside + vec3(0.0, 0.0, 1.0);
      float heart = 1.0 / (0.55 + dot(fromHeart, fromHeart) * 0.95);
      float cloud = mix(mix(mist.x, mist.y, min(depth * 2.6, 1.0)), mist.z, clamp(depth * 2.6 - 1.0, 0.0, 1.0));
      light += clear * heart * (0.45 + cloud * 1.1);
    }
    light = light / 14.0;
    float offAxis = length(cross(vPoint + vec3(0.0, 0.0, 1.0), ray));
    light += clear * exp(-offAxis * offAxis * 11.0) * 0.55;
    light *= uGlow;
  }

  vec3 pale = vec3(0.80, 0.86, 1.0);
  vec3 body = mix(${NIGHT}, ${BLUE}, smoothstep(0.0, 0.36, light));
  body = mix(body, vec3(0.30, 0.42, 1.0), smoothstep(0.28, 0.62, light));
  body = mix(body, pale, smoothstep(0.5, 1.05, light));

  float veil = clouds(vPoint * 1.6 + 4.0);
  vec3 thorn = mix(${NIGHT}, ${BLUE}, 0.05 + 0.2 * veil * uGlow + 0.22 * smoothstep(0.05, 0.0, surface) * uGlow);
  vec3 color = mix(body, thorn, band * 0.96);

  float border = 1.0 - max(abs(vPlace.x), abs(vPlace.y));
  float facing = -dot(eye, normal);
  vec3 toEye = normalize(uEye + vec3(0.0, 0.0, 1.0));
  float front = 0.0;
  for (int k = 0; k < 4; k += 1) {
    vec2 corner = vec2(k < 2 ? -1.0 : 1.0, k == 0 || k == 2 ? -1.0 : 1.0);
    float turned = smoothstep(0.55, 1.0, dot(normalize(vec3(corner, 1.0)), toEye));
    front += turned * exp(-length(corner - vPlace) * 1.6);
  }
  float travel = pow(0.5 + 0.5 * sin(dot(vBody, vec3(1.9, 2.6, 1.5)) - uTime * 1.3), 6.0);
  float heat = 0.3 + front * 1.5 + travel * 0.4;
  float line = exp(-border / 0.018) + exp(-border / 0.075) * 0.32;
  color += mix(vec3(0.35, 0.45, 1.0), vec3(1.0), clamp(heat, 0.0, 1.0)) * line * heat * uGlow;

  vec3 normalView = normalize(vNormalView);
  float window = smoothstep(0.93, 0.99, dot(normalView, normalize(vec3(uSheen.x - 0.42, 0.62 - uSheen.y, 0.72))));
  color += vec3(0.75, 0.82, 1.0) * window * 0.22;
  color += vec3(0.35, 0.45, 1.0) * pow(1.0 - clamp(facing, 0.0, 1.0), 3.0) * 0.5 * uGlow;

  if (!gl_FrontFacing) {
    vec3 fromHeart = vPoint + vec3(0.0, 0.0, 1.0);
    float lit = 1.0 / (0.3 + dot(fromHeart, fromHeart));
    color = mix(${BLUE}, pale, clamp(lit - 0.35, 0.0, 1.0)) * (0.35 + lit) * (1.0 - band * 0.85);
  }
  color = mix(color, mix(${NIGHT}, ${BLUE}, 0.55), step(0.001, vSkirt));
  gl_FragColor = vec4(color, 1.0);
}
`;

const dither = /* glsl */ `
float dither() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 200.0;
}
`;

const sourceFragment = /* glsl */ `
precision highp float;
${dither}
varying vec2 vPlace;
uniform float uSource;
void main() {
  float reach = length(vPlace);
  float edge = max(1.0 - reach * reach, 0.0);
  float core = 0.0016 / (reach * reach + 0.0007);
  float bloom = exp(-reach * 13.0) * 1.5 + exp(-reach * 4.6) * 0.55;
  vec3 energy = vec3(0.75, 0.82, 1.0) * core + vec3(0.16, 0.24, 1.0) * bloom;
  vec3 color = (1.0 - exp(-energy * uSource)) * edge * edge * edge;
  color = max(color + dither() * edge, 0.0);
  gl_FragColor = vec4(color, max(color.r, max(color.g, color.b)));
}
`;

const spriteVertex = (scale) => /* glsl */ `
varying vec2 vPlace;
void main() {
  vPlace = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(position.xy * ${scale.toFixed(2)}, 0.0, 1.0);
  gl_Position.z = gl_Position.w * 0.9999;
}
`;

const shadowFragment = /* glsl */ `
precision highp float;
varying vec2 vPlace;
uniform float uShadow;
void main() {
  float fall = smoothstep(1.0, 0.35, length(vPlace));
  float alpha = fall * fall * uShadow;
  gl_FragColor = vec4(${NIGHT} * alpha, alpha);
}
`;

const haloFragment = /* glsl */ `
precision highp float;
${dither}
varying vec2 vPlace;
uniform float uGlow;
uniform vec3 uHaze;
void main() {
  float reach = length(vPlace);
  float edge = max(1.0 - reach * reach, 0.0);
  float fall = exp(-reach * 5.4) * edge * edge * edge * 1.1;
  vec3 color = max(uHaze * fall * uGlow * 0.62 + dither() * edge, 0.0);
  gl_FragColor = vec4(color, color.b);
}
`;

function surfacePoint(x, y, depth) {
  const inner = 1 - RADIUS;
  const point = new Vector3(
    Math.min(inner, Math.max(-inner, x)),
    Math.min(inner, Math.max(-inner, y)),
    inner,
  );
  const normal = new Vector3(x, y, 1).sub(point).normalize();
  point.addScaledVector(normal, RADIUS - depth);
  point.z += BULGE * (1 - x * x) * (1 - y * y) - 1;
  normal.x += 2 * BULGE * x * (1 - y * y);
  normal.y += 2 * BULGE * y * (1 - x * x);
  return { point, normal: normal.normalize() };
}

function buildFace() {
  const ticks = [];
  const bend = 8;
  for (let k = 0; k <= bend; k += 1) ticks.push(-1 + (RADIUS * k) / bend);
  for (let k = 1; k < SEGMENTS; k += 1) ticks.push((-1 + RADIUS) * (1 - (2 * k) / SEGMENTS));
  for (let k = 0; k <= bend; k += 1) ticks.push(1 - RADIUS + (RADIUS * k) / bend);

  const attributes = { position: [], normal: [], place: [], skirt: [] };
  const indices = [];
  const push = (x, y, depth) => {
    const { point, normal } = surfacePoint(x, y, depth);
    attributes.position.push(...point);
    attributes.normal.push(...normal);
    attributes.place.push(x, y);
    attributes.skirt.push(depth > 0 ? 1 : 0);
    return attributes.skirt.length - 1;
  };

  const side = ticks.length;
  ticks.forEach((y) => ticks.forEach((x) => push(x, y, 0)));
  for (let row = 0; row < side - 1; row += 1) {
    for (let column = 0; column < side - 1; column += 1) {
      const a = row * side + column;
      indices.push(a, a + 1, a + side, a + 1, a + side + 1, a + side);
    }
  }

  const edges = [
    (t) => [t, -1],
    (t) => [1, t],
    (t) => [-t, 1],
    (t) => [-1, -t],
  ];
  edges.forEach((edge) => {
    let previous;
    ticks.forEach((t) => {
      const current = [push(...edge(t), 0.0001), push(...edge(t), SKIRT)];
      if (previous) indices.push(previous[0], previous[1], current[0], current[0], previous[1], current[1]);
      previous = current;
    });
  });

  const geometry = new BufferGeometry();
  Object.entries(attributes).forEach(([name, values]) => {
    const itemSize = { place: 2, skirt: 1 }[name] ?? 3;
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), itemSize));
  });
  geometry.setIndex(indices);
  return geometry;
}

export async function createCube(canvas, { pixelRatio, haze = [0.2, 0.3, 1] }) {
  const texture = await new TextureLoader().loadAsync(field.src);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(pixelRatio);
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.z = REST.distance;

  const uniforms = {
    uField: { value: texture },
    uTime: { value: 0 },
    uGlow: { value: 1 },
    uHaze: { value: new Vector3(...haze) },
    uSheen: { value: new Vector2() },
    uShadow: { value: 0 },
    uSource: { value: 0 },
    uClosed: { value: false },
  };

  const sprite = (scale, fragmentShader, options) => {
    const mesh = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        vertexShader: spriteVertex(scale),
        fragmentShader,
        uniforms,
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
        ...options,
      }),
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  sprite(2.2, shadowFragment).renderOrder = 1;
  sprite(7.4, haloFragment, { blending: AdditiveBlending }).renderOrder = 2;
  const source = sprite(5.2, sourceFragment, { blending: AdditiveBlending, depthTest: false });
  source.renderOrder = 3;

  const body = new Group();
  scene.add(body);

  const geometry = buildFace();
  const faces = FACES.map(({ channel, u, v }) => {
    const axisU = new Vector3(...u);
    const axisV = new Vector3(...v);
    const normal = new Vector3().crossVectors(axisU, axisV);
    const eye = new Vector3();
    const basis = new Matrix4().makeBasis(axisU, axisV, normal);
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        vertexShader: faceVertex,
        fragmentShader: faceFragment,
        uniforms: {
          ...uniforms,
          uChannel: { value: new Vector3(...channel) },
          uEye: { value: eye },
          uBasis: { value: new Matrix3().setFromMatrix4(basis) },
        },
        side: DoubleSide,
      }),
    );
    mesh.applyMatrix4(basis);
    body.add(mesh);
    return { mesh, normal, eye };
  });

  renderer.initTexture(texture);
  await renderer.compileAsync(scene, camera);

  const size = new Vector2();
  const [restX, restY, restZ] = REST.rotation;

  return {
    resize(width, height) {
      size.set(width, height);
      renderer.setSize(width, height, false);
    },
    render({ x, y, unit, turnX, turnY, sourcePower, gaps, sheen, glow, time }) {
      const focal = (2 * unit * REST.distance) / size.y;
      const projection = camera.projectionMatrix;
      camera.aspect = size.x / size.y;
      camera.updateProjectionMatrix();
      projection.elements[0] = focal / camera.aspect;
      projection.elements[5] = focal;
      projection.elements[8] = 1 - (2 * x) / size.x;
      projection.elements[9] = (2 * y) / size.y - 1;
      camera.projectionMatrixInverse.copy(projection).invert();

      const widestGap = Math.max(...gaps);
      uniforms.uClosed.value = widestGap < 0.001;
      uniforms.uTime.value = time;
      uniforms.uGlow.value = glow * (0.94 + 0.08 * Math.sin((time * Math.PI * 2) / 4.8));
      uniforms.uSheen.value.set(sheen.x, sheen.y);
      uniforms.uShadow.value = 0.5 * (1 - widestGap);

      body.rotation.set(restX + turnX, restY + turnY, restZ);
      uniforms.uSource.value = sourcePower * Math.min(1, widestGap * 5);
      source.visible = uniforms.uSource.value > 0.001;
      faces.forEach(({ mesh, normal, eye }, index) => {
        const gap = gaps[index];
        mesh.visible = gap < 1;
        mesh.position.copy(normal).multiplyScalar(1 + gap * 5);
        mesh.updateWorldMatrix(true, false);
        mesh.worldToLocal(eye.copy(camera.position));
        const overEdge = Math.max(0, Math.abs(eye.x) - 1) + Math.max(0, Math.abs(eye.y) - 1);
        if (widestGap < 0.001 && eye.z + overEdge < 0) mesh.visible = false;
      });
      renderer.render(scene, camera);
    },
  };
}
