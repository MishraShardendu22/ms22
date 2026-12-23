/** Floats per particle, in the order of `ATTRIBUTES`. */
export const ATTRIBUTES = [
  ["aSwastik", 4],
  ["aSwastikNormal", 3],
  ["aOm", 4],
  ["aOmNormal", 3],
  ["aCloud", 3],
  ["aTunnel", 3],
  ["aTraits", 4],
] as const;

export const STRIDE = ATTRIBUTES.reduce((sum, [, size]) => sum + size, 0);

/**
 * Moves every particle on the GPU. The page only sends a few numbers a frame,
 * so scrolling stays smooth however many particles there are.
 */
export const VERTEX_SHADER = `
precision highp float;

attribute vec4 aSwastik;       // position, surface kind
attribute vec3 aSwastikNormal;
attribute vec4 aOm;
attribute vec3 aOmNormal;
attribute vec3 aCloud;         // place in the loose cloud
attribute vec3 aTunnel;        // place in the tunnel the viewer flies through
attribute vec4 aTraits;        // delay, colour flip point, size, drift phase

uniform vec2 uScreen;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uRatio;
uniform float uTime;
uniform float uBuild;
uniform float uMorph;
uniform float uCalm;
uniform vec3 uPointer;         // x, y, force
uniform mat3 uTurn;
uniform mat3 uCloudTurn;
uniform vec3 uGround;
uniform vec3 uPigments[6];

varying vec3 vColor;
varying float vSize;

const float PI = 3.14159265;
const float EYE = 4.2;         // viewer distance; smaller is stronger perspective
const float FLIGHT = 7.0;
const float SWIRL = 1.1;
const float STAGGER = 0.3;     // spread of departure points
const float PUSH_RADIUS = 90.0;
const float MAX_DOT = 7.0;     // largest dot radius in CSS pixels
const float STRENGTH = 0.48;   // most a dot may stand out, so text stays readable

float ease(float p) {
  float q = 2.0 - 2.0 * p;
  return p < 0.5 ? 4.0 * p * p * p : 1.0 - q * q * q / 2.0;
}

void main() {
  // How whole the current shape is: the swastik first, then the Om.
  float q = clamp(uMorph * (1.0 + STAGGER) - aTraits.x * STAGGER, 0.0, 1.0);
  bool isOm = q > 0.5;
  float whole = uMorph > 0.0
    ? (isOm ? ease(q * 2.0 - 1.0) : 1.0 - ease(q * 2.0))
    : ease(clamp(uBuild * (1.0 + STAGGER) - aTraits.x * STAGGER, 0.0, 1.0));
  vec4 shape = isOm ? aOm : aSwastik;
  vec3 normal = uTurn * (isOm ? aOmNormal : aSwastikNormal);
  vec3 place = uTurn * shape.xyz;

  vec3 loose;
  if (q > 0.0 && uCalm < 0.5) {
    loose = aTunnel + vec3(0.0, 0.0, uMorph * FLIGHT);
  } else {
    vec2 span = uScreen / uRadius * 0.85;
    loose = vec3(aCloud.xy * span * (EYE - aCloud.z) / EYE, aCloud.z);
  }
  vec3 offset = (uCloudTurn * loose - place) * (1.0 - whole);
  float swirl = uCalm > 0.5 ? 0.0 : sin(PI * whole) * SWIRL;
  float c = cos(swirl);
  float s = sin(swirl);
  place += vec3(offset.x * c - offset.y * s, offset.x * s + offset.y * c, offset.z);

  // Particles that have flown past the viewer are behind the screen.
  if (EYE - place.z < 0.25) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }

  float scale = EYE / (EYE - place.z);
  float drift = 3.0 - 2.4 * whole;
  vec2 at = uCenter + place.xy * uRadius * scale
    + vec2(sin(uTime * 1.1 + aTraits.w), cos(uTime * 0.9 + aTraits.w)) * drift;
  vec2 away = at - uPointer.xy;
  float distance = max(length(away), 0.001);
  float near = max(0.0, 1.0 - distance / PUSH_RADIUS);
  at += away / distance * near * near * PUSH_RADIUS * 0.35 * uPointer.z;

  float grain = clamp(uRadius / 170.0, 1.0, 1.8);
  vSize = min(MAX_DOT, aTraits.z * scale * grain) * 2.0 * uRatio;
  // One extra pixel leaves room for the soft edge.
  gl_PointSize = vSize + 1.0;

  float light = clamp(mix(
    0.55 + place.z * 0.13,
    0.42 + normal.z * 0.48 + place.z * 0.12,
    whole
  ), 0.0, 1.0);
  int kind = int(shape.w + (uMorph > aTraits.y ? 3.0 : 0.0) + 0.5);
  vColor = mix(uGround, uPigments[kind], STRENGTH * (0.2 + 0.8 * light));

  vec2 clip = at / uScreen * 2.0 - 1.0;
  // Brighter dots cover dimmer ones.
  gl_Position = vec4(clip.x, -clip.y, 0.9 - light * 1.8, 1.0);
}
`;

export const FRAGMENT_SHADER = `
precision mediump float;

varying vec3 vColor;
varying float vSize;

void main() {
  float d = length(gl_PointCoord - 0.5) * (vSize + 1.0);
  float alpha = clamp(vSize * 0.5 - d + 0.5, 0.0, 1.0);
  if (alpha < 0.05) discard;
  gl_FragColor = vec4(vColor, alpha);
}
`;
