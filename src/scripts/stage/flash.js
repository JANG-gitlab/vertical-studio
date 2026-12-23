import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from "three";
import { BONE } from "./palette.js";

const vertexShader = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const fragmentShader = /* glsl */ `
precision highp float;
uniform vec2 uCenter;
uniform float uReach;
uniform float uProgress;
uniform float uTime;

float hash(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}

float beam(float turn, float count) {
  float place = turn * count;
  float cell = floor(place);
  float f = fract(place);
  return mix(hash(mod(cell, count)), hash(mod(cell + 1.0, count)), f * f * (3.0 - 2.0 * f));
}

void main() {
  vec2 offset = (gl_FragCoord.xy - uCenter) / uReach;
  float reach = length(offset);
  float turn = atan(offset.y, offset.x) / 6.2831853 + 0.5;
  float beams = beam(fract(turn + uTime * 0.006), 34.0) * beam(fract(turn - uTime * 0.009), 13.0);

  float burst = uProgress * uProgress * uProgress;
  float size = 0.015 + burst * 1.1;
  float strength = smoothstep(0.0, 0.25, uProgress) * 0.7 + burst * 9.0;
  float core = strength * exp(-pow(reach / size, 1.3));
  float rays = strength * 0.9 * pow(beams, 1.5) * exp(-reach / (size * 3.2));
  float whole = smoothstep(0.72, 0.96, uProgress) * 7.0;
  float energy = core + rays + whole;

  vec3 light = 1.0 - exp(-energy * vec3(0.55, 0.65, 1.9));
  float dither = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0;
  vec3 settled = mix(light, ${BONE}, smoothstep(0.86, 1.0, uProgress));
  float cover = max(light.b, smoothstep(0.86, 1.0, uProgress));
  settled += dither * light.b * (1.0 - smoothstep(0.9, 1.0, uProgress));
  gl_FragColor = vec4(clamp(settled, 0.0, cover), cover);
}
`;

export function createFlash(canvas, { pixelRatio }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true });
  renderer.setPixelRatio(pixelRatio);
  const uniforms = {
    uCenter: { value: new Vector2() },
    uReach: { value: 1 },
    uProgress: { value: 0 },
    uTime: { value: 0 },
  };
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const surface = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, premultipliedAlpha: true }),
  );
  surface.frustumCulled = false;
  scene.add(surface);
  let height = 0;

  return {
    resize(stageWidth, stageHeight) {
      height = stageHeight;
      renderer.setSize(stageWidth, stageHeight, false);
      uniforms.uReach.value = Math.hypot(stageWidth, stageHeight) * pixelRatio;
    },
    render({ x, y, progress, time }) {
      canvas.style.visibility = progress > 0 ? "visible" : "hidden";
      if (progress === 0) return;
      uniforms.uCenter.value.set(x, height - y).multiplyScalar(pixelRatio);
      uniforms.uProgress.value = progress;
      uniforms.uTime.value = time;
      renderer.render(scene, camera);
    },
  };
}
