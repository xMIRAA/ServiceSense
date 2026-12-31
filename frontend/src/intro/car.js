import * as THREE from 'three';

// The car is made by code (no model file to download). Its front points to +x.
export const WHEEL_X = 1.27;
export const WHEEL_R = 0.4;
const WHEEL_Z = 0.76;

// Smooth curve through [x, value] points, without bumps between them
function curve(points) {
  const n = points.length;
  const slope = [];
  for (let i = 0; i < n - 1; i++) {
    slope.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  }
  const m = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    const i = points.findIndex((p) => p[0] > x) - 1;
    const h = points[i + 1][0] - points[i][0];
    const t = (x - points[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * points[i][1] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (3 * t2 - 2 * t3) * points[i + 1][1] +
      (t3 - t2) * h * m[i + 1]
    );
  };
}

const belt = curve([[-2, 0.93], [-1.8, 1.0], [-1, 1.01], [0.5, 0.98], [1, 0.97], [1.55, 0.93], [1.85, 0.86], [2, 0.78]]);
const roof = curve([[-2, 0.93], [-1.94, 1.08], [-1.74, 1.38], [-1.35, 1.52], [-0.55, 1.58], [0.05, 1.55], [0.42, 1.38], [1.02, 0.97], [1.55, 0.93], [1.85, 0.86], [2, 0.78]]);
const floor = curve([[-2, 0.4], [-1.8, 0.29], [-1, 0.25], [1, 0.25], [1.8, 0.27], [2, 0.34]]);
const halfWidth = curve([[-2, 0.76], [-1.8, 0.85], [-1.3, 0.9], [0, 0.89], [1.3, 0.89], [1.75, 0.83], [2, 0.7]]);
const mix = THREE.MathUtils.lerp;

// One slice of the body at position x: 10 points from the floor to the roof
function slice(x) {
  const [y0, b, w] = [floor(x), belt(x), halfWidth(x)];
  const h = Math.max(roof(x), b);
  const k = THREE.MathUtils.smoothstep(h - b, 0, 0.4);
  return new THREE.CatmullRomCurve3(
    [
      [0, y0],
      [0.8, y0],
      [0.97, y0 + 0.07],
      [1, mix(y0, b, 0.5)],
      [0.985, b - 0.1],
      [0.935, b],
      [mix(0.82, 0.86, k), mix(b + 0.02, mix(b, h, 0.5), k)],
      [mix(0.64, 0.73, k), mix(b + 0.035, h - 0.07, k)],
      [mix(0.42, 0.56, k), mix(b + 0.045, h, k)],
      [0, mix(b + 0.05, h + 0.025, k)],
    ].map(([z, y]) => new THREE.Vector3(0, y, z * w)),
    false,
    'centripetal',
  );
}

function bodyGeometry() {
  const LONG = 150;
  const HALF = 54;
  const rings = [];
  // Rounded bumpers: the last slices shrink to a point
  const ends = [[0.075, 0], [0.072, 0.5], [0.06, 0.8], [0.035, 0.94]];
  ends.forEach(([dx, s]) => rings.push([-2, -2 - dx, s]));
  for (let i = 0; i <= LONG; i++) rings.push([-2 + (4 * i) / LONG, -2 + (4 * i) / LONG, 1]);
  [...ends].reverse().forEach(([dx, s]) => rings.push([2, 2 + dx, s]));

  const around = HALF * 2;
  const position = [];
  const part = [];
  rings.forEach(([at, x, size]) => {
    const line = slice(at);
    const middle = (floor(at) + belt(at)) / 2;
    for (let j = 0; j < around; j++) {
      const s = j <= HALF ? j / HALF : (around - j) / HALF;
      const p = line.getPoint(s);
      position.push(x, middle + (p.y - middle) * size, (j <= HALF ? 1 : -1) * p.z * size);
      part.push(s * 9);
    }
  });
  const index = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * around + j;
      const b = i * around + ((j + 1) % around);
      index.push(a, a + around, b, b, a + around, b + around);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function doorSign() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 150px "Plus Jakarta Sans", Inter, sans-serif';
  g.fillText('ServiceSense', 512, 132, 960);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

// Windows, lights, doors and dust are painted on the body by the graphics card
function bodyMaterial(paint) {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ff4a00',
    roughness: 0.38,
    metalness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, paint);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float part;\nvarying vec3 vAt;\nvarying float vPart;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;\nvPart = part;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vAt;
        varying float vPart;
        uniform float uCleanTo;
        uniform float uScan;
        uniform float uLamp;
        uniform float uBrake;
        uniform sampler2D uSign;
        float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float cloud(vec3 x) {
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        float inside(float v, float a, float b) { float e = fwidth(v) + 1e-4; return smoothstep(a - e, a + e, v) * (1.0 - smoothstep(b - e, b + e, v)); }
        float line(float v, float at, float w) { float e = fwidth(v); return 1.0 - smoothstep(w, w + e, abs(v - at)); }
        float dust = 0.0;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float arch = min(distance(vAt.xy, vec2(${WHEEL_X}, ${WHEEL_R})), distance(vAt.xy, vec2(-${WHEEL_X}, ${WHEEL_R})));
        if (arch < 0.465 && abs(vAt.z) > 0.42) discard;
        float side = inside(vPart, 1.6, 5.1);
        float x = vAt.x, y = vAt.y;
        // side windows with two posts
        float glass = inside(vPart, 5.3, 6.9) * inside(x, -1.66, 0.8 - (y - 0.98) * 0.3) * (1.0 - inside(x, -0.27, -0.19)) * (1.0 - inside(x, -1.13, -1.06));
        // front and back windows
        glass = max(glass, step(7.25, vPart) * max(inside(x, 0.17, 0.97), inside(x, -1.92, -1.6)));
        float trim = max(inside(arch, 0.0, 0.525) * side, inside(vPart, 0.0, 2.35));
        trim = max(trim, inside(x, 1.88, 3.0) * inside(y, 0.36, 0.52));
        trim = max(trim, inside(x, -3.0, -1.9) * inside(y, 0.34, 0.5));
        float gap = side * step(0.36, y) * max(line(x, 0.76, 0.006), max(line(x, -0.23, 0.006), line(x, -1.0, 0.006)));
        float lamp = inside(x, 1.6, 3.0) * inside(y, 0.7 + (x - 2.0) * 0.06, 0.785) * smoothstep(0.24, 0.27, abs(vAt.z));
        float tail = inside(x, -3.0, -1.78) * inside(y, 0.8, 0.9) * smoothstep(0.2, 0.23, abs(vAt.z));
        float sign = side * texture2D(uSign, vec2((x + 0.8) / 1.5, (y - 0.49) / 0.375)).a * step(-0.8, x) * step(x, 0.7) * step(0.49, y) * step(y, 0.865) * step(0.0, vAt.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), sign);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.022, 0.026), max(max(glass, trim), gap * 0.75));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 1.0), lamp);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.01, 0.01), tail);
        // dust, wiped off where the scanner has passed
        float n = cloud(vAt * 3.0) * 0.55 + cloud(vAt * 8.0) * 0.3 + cloud(vAt * 24.0) * 0.15;
        dust = smoothstep(0.28, 0.72, n + (0.85 - y) * 0.38) * 0.86 * (1.0 - smoothstep(uCleanTo - 0.05, uCleanTo + 0.05, x));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.27, 0.18), dust);
        if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.01);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.05, glass);
        roughnessFactor = mix(roughnessFactor, 0.65, trim);
        roughnessFactor = mix(roughnessFactor, 0.95, dust);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.93, 0.75) * lamp * uLamp + vec3(1.0, 0.03, 0.02) * tail * uBrake;
        totalEmissiveRadiance += vec3(0.05, 0.5, 1.0) * uScan * exp(-pow((x - uCleanTo) / 0.07, 2.0)) * 1.6;`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        material.clearcoat *= (1.0 - dust) * (1.0 - trim * 0.8);`,
      );
  };
  return m;
}

function ringShape(profile, material) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), 56);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, material);
}

// A wheel facing +z. The old one is dull and rusty, the new one is shiny.
export function makeWheel(old) {
  const rubber = new THREE.MeshStandardMaterial({ color: old ? '#3a332c' : '#17181a', roughness: 0.92 });
  const metal = new THREE.MeshStandardMaterial({
    color: old ? '#7d6a58' : '#ffffff',
    roughness: old ? 0.85 : 0.2,
    metalness: old ? 0.3 : 0.75,
    side: THREE.DoubleSide,
  });
  const wheel = new THREE.Group();
  wheel.add(
    ringShape([[0.28, -0.12], [0.36, -0.125], [0.392, -0.1], [WHEEL_R, -0.05], [WHEEL_R, 0.05], [0.392, 0.1], [0.36, 0.125], [0.28, 0.12]], rubber),
    ringShape([[0.265, -0.12], [0.255, 0], [0.27, 0.09], [0.292, 0.122], [0.302, 0.112]], metal),
  );
  const spoke = new THREE.BoxGeometry(0.055, 0.245, 0.035);
  spoke.translate(0, 0.155, 0);
  for (let i = 0; i < 5; i++) {
    [-0.13, 0.13].forEach((turn) => {
      const s = new THREE.Mesh(spoke, metal);
      s.position.z = 0.085;
      s.rotation.z = (i * Math.PI * 2) / 5 + turn;
      wheel.add(s);
    });
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.06, 24), metal);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.09;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.02, 24),
    new THREE.MeshStandardMaterial({ color: old ? '#5b4a3b' : '#ff510d', roughness: 0.4 }),
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.124;
  wheel.add(hub, cap);
  return wheel;
}

export function makeCar() {
  const paint = {
    uCleanTo: { value: 3 },
    uScan: { value: 0 },
    uLamp: { value: 0 },
    uBrake: { value: 0 },
    uSign: { value: doorSign() },
  };
  const car = new THREE.Group();
  const shell = new THREE.Group();
  car.add(shell);
  shell.add(new THREE.Mesh(bodyGeometry(), bodyMaterial(paint)));

  const dark = new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: 0.8 });
  const inner = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.42, 0.84), dark);
  inner.position.y = 0.55;
  shell.add(inner);

  const orange = new THREE.MeshPhysicalMaterial({ color: '#ff4a00', roughness: 0.38, metalness: 0.3, clearcoat: 1 });
  [-1, 1].forEach((s) => {
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), orange);
    mirror.scale.set(0.65, 0.72, 1.05);
    mirror.position.set(0.7, 1.07, s * 0.96);
    shell.add(mirror);
    [0.05, -0.8].forEach((x) => {
      const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.13, 4, 10), dark);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(x - 0.12, 0.885, s * 0.882);
      shell.add(handle);
    });
  });

  // Brakes stay on the car while the wheel is changed
  const steel = new THREE.MeshStandardMaterial({ color: '#b9bec6', metalness: 0.9, roughness: 0.35 });
  const spin = {};
  [['front', WHEEL_X, 1], ['back', -WHEEL_X, 1], ['frontFar', WHEEL_X, -1], ['backFar', -WHEEL_X, -1]].forEach(([name, x, s]) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.025, 40), steel);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(x, WHEEL_R, s * (WHEEL_Z - 0.03));
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.17, 0.07), orange);
    caliper.position.set(x - 0.16, WHEEL_R + 0.03, s * (WHEEL_Z - 0.03));
    const wheel = makeWheel(name === 'front');
    wheel.position.set(x, WHEEL_R, s * WHEEL_Z);
    if (s < 0) wheel.rotation.y = Math.PI;
    spin[name] = wheel;
    car.add(disc, caliper, wheel);
  });
  return { car, shell, paint, wheels: spin, wheelZ: WHEEL_Z };
}
