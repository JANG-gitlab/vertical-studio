const rgb = (hex) => [16, 8, 0].map((shift) => ((hex >> shift) & 255) / 255);
const glsl = (hex) => `vec3(${rgb(hex).map((channel) => channel.toFixed(4)).join(", ")})`;

export const BLUE = glsl(0x1f1fff);
export const NIGHT = glsl(0x0a0a1f);
export const BONE = glsl(0xebe7dc);

export const flood = /* glsl */ `
uniform vec2 uResolution;
uniform vec2 uFloodOrigin;
uniform float uFlood;

float floodMask(vec2 fragment) {
  vec2 offset = fragment - uFloodOrigin;
  float reach = length(uResolution);
  float radius = length(offset) / reach;
  float angle = atan(offset.y, offset.x) + radius * 5.5;
  float lobes = 0.5 + 0.5 * sin(angle * 3.0 + 0.6);
  lobes = pow(lobes, 1.6) * 0.62 + (0.5 + 0.5 * sin(angle * 7.0 - 1.1)) * 0.16;
  float front = uFlood * 1.55;
  float field = front - radius - lobes * 0.42 * smoothstep(0.0, 0.25, radius);
  float softness = 1.2 / reach;
  return smoothstep(-softness, softness, field) * step(0.0001, uFlood);
}
`;
