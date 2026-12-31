import * as THREE from 'three';
import { makeCar, makeWheel, WHEEL_R, WHEEL_X } from './car';

// The story: a dusty car arrives, a lift raises it, a scanner cleans it, one
// wheel is changed, a green tick appears and the shiny car drives away.
export const DURATION = 11;
const STOP = 2.8;
const LIFT = [2.7, 3.6];
const SCAN = [3.6, 5.3];
const OLD_WHEEL = [5.0, 5.9];
const NEW_WHEEL = [5.7, 6.6];
const WRENCH = [6.3, 7.4];
const TICK = 7.2;
const DOWN = [7.5, 8.3];
const LEAVE = [8.5, DURATION];

const VIEW_HEIGHT = 3.95;
const VIEW_BOTTOM = -0.42;
const LIFT_HEIGHT = 0.78;

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const part = (t, [a, b]) => clamp((t - a) / (b - a), 0, 1);
const ease = (t, span) => smoothstep(t, span[0], span[1]);
const pop = (p) => (p <= 0 ? 0 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2);

// A photo studio with long lamps: this is what the shiny paint reflects
function makeStudio() {
  const studio = new THREE.Scene();
  const wall = (color, side) => new THREE.MeshBasicMaterial({ color, side });
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), wall(new THREE.Color(0.42, 0.42, 0.45), THREE.BackSide)));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(19, 32), wall(new THREE.Color(0.2, 0.18, 0.17), THREE.DoubleSide));
  ground.rotation.x = Math.PI / 2;
  ground.position.y = -2;
  studio.add(ground);
  [[0, 9, 2, 16, 3.2, 9], [0, 5, 13, 22, 1.5, 7], [15, 5, 4, 5, 4, 5], [-15, 5, 4, 5, 4, 4]].forEach(([x, y, z, w, h, power]) => {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wall(new THREE.Color(power, power, power), THREE.DoubleSide));
    lamp.position.set(x, y, z);
    lamp.lookAt(0, 0, 0);
    studio.add(lamp);
  });
  return studio;
}

function clearOut(scene) {
  scene.traverse((o) => {
    o.geometry?.dispose?.();
    [o.material].flat().forEach((m) => {
      m?.map?.dispose?.();
      m?.dispose?.();
    });
  });
}

function softDot(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([at, alpha]) => r.addColorStop(at, `rgba(255,255,255,${alpha})`));
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function sprite(map, color) {
  return new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, toneMapped: false }));
}

function makeLift() {
  const lift = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: '#33363d', roughness: 0.45, metalness: 0.6 });
  const light = new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: 0.3, metalness: 0.85 });
  const orange = new THREE.MeshStandardMaterial({ color: '#ff510d', roughness: 0.4 });
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

  const base = box(1.72, 0.05, 1.4, dark);
  base.position.y = 0.025;
  const plate = new THREE.Group();
  const top = box(1.72, 0.07, 1.4, dark);
  const edge = box(1.74, 0.03, 1.42, orange);
  plate.add(top, edge);
  lift.add(base, plate);

  const arms = [];
  [-0.6, 0.6].forEach((z) => {
    [1, -1].forEach((way) => {
      const arm = box(1.6, 0.07, 0.05, light);
      arm.position.z = z + way * 0.03;
      lift.add(arm);
      arms.push([arm, way]);
    });
  });
  const setHeight = (y) => {
    plate.position.y = y - 0.035;
    const angle = Math.asin(clamp((y - 0.1) / 1.6, 0, 1));
    arms.forEach(([arm, way]) => {
      arm.rotation.z = way * angle;
      arm.position.y = (y + 0.02) / 2;
    });
  };
  return { lift, setHeight };
}

function roundedRect(shape, w, h, r) {
  shape.moveTo(-w, r);
  shape.lineTo(-w, h - r);
  shape.quadraticCurveTo(-w, h, -w + r, h);
  shape.lineTo(w - r, h);
  shape.quadraticCurveTo(w, h, w, h - r);
  shape.lineTo(w, r);
  shape.quadraticCurveTo(w, 0, w - r, 0);
  shape.lineTo(-w + r, 0);
  shape.quadraticCurveTo(-w, 0, -w, r);
  return shape;
}

function makeScanner() {
  const scanner = new THREE.Group();
  const outline = roundedRect(new THREE.Shape(), 1.3, 2.55, 0.35);
  const points = outline.getSpacedPoints(120).map((p) => new THREE.Vector3(0, p.y, p.x));
  const path = new THREE.CatmullRomCurve3(points, true);
  const tube = (r, color, opacity) =>
    new THREE.Mesh(
      new THREE.TubeGeometry(path, 160, r, 12, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: opacity === 1, toneMapped: false }),
    );
  const sheet = new THREE.Mesh(
    new THREE.ShapeGeometry(outline),
    new THREE.MeshBasicMaterial({ color: '#2f9bff', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
  );
  sheet.rotation.y = -Math.PI / 2;
  scanner.add(sheet, tube(0.03, '#1287ff', 1), tube(0.075, '#4db2ff', 0.28), tube(0.14, '#7cc8ff', 0.13));
  scanner.children.forEach((m) => {
    m.userData.full = m.material.opacity;
  });
  scanner.position.y = 0.04;
  return scanner;
}

function makeWrench() {
  const s = new THREE.Shape();
  s.moveTo(-0.05, 0.1);
  s.lineTo(-0.045, 0.72);
  s.bezierCurveTo(-0.16, 0.8, -0.16, 0.98, -0.06, 1.04);
  s.lineTo(-0.06, 0.88);
  s.lineTo(0.06, 0.88);
  s.lineTo(0.06, 1.04);
  s.bezierCurveTo(0.16, 0.98, 0.16, 0.8, 0.045, 0.72);
  s.lineTo(0.05, 0.1);
  s.absarc(0, 0, 0.125, 1.16, Math.PI - 1.16, true);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.065, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 20 });
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 0.95, roughness: 0.22 }));
}

function makeTick() {
  const tick = new THREE.Group();
  const green = new THREE.MeshPhysicalMaterial({ color: '#12a150', roughness: 0.3, clearcoat: 1 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 56), green);
  disc.rotation.x = Math.PI / 2;
  const s = new THREE.Shape();
  [[-0.19, 0.01], [-0.12, 0.08], [-0.05, 0.01], [0.13, 0.18], [0.2, 0.11], [-0.05, -0.14]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const mark = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelSize: 0.01, bevelThickness: 0.01 }),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35 }),
  );
  mark.position.z = 0.04;
  tick.add(disc, mark);
  return tick;
}

// Builds everything once. `draw(t)` shows the story at t seconds.
export function createServiceStop(host) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  let sharp = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(sharp);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.domElement.style.display = 'block';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const studio = makeStudio();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight('#ffffff', 1.3);
  sun.position.set(3, 7, 6);
  scene.add(sun);

  const dot = softDot([[0, 1], [0.35, 0.6], [0.7, 0.16], [1, 0]]);
  const flat = (w, d, color) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: dot, color, transparent: true, depthWrite: false, toneMapped: false }),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  const { car, shell, paint, wheels, wheelZ } = makeCar();
  const newWheel = makeWheel(false);
  car.add(newWheel);
  const wrench = makeWrench();
  car.add(wrench);
  const shadow = flat(5.4, 2.3, '#1c1410');
  shadow.position.y = 0.004;
  const { lift, setHeight } = makeLift();
  const scanner = makeScanner();
  const scanGlow = flat(1.6, 4, '#3aa5ff');
  const tick = makeTick();
  const beam = flat(4.6, 2.4, '#ffd76a');
  scene.add(shadow, lift, scanner, scanGlow, car, tick, beam);

  const puffs = Array.from({ length: 16 }, (_, i) => {
    const s = sprite(dot, i < 10 ? '#a08c74' : '#c9ccd2');
    scene.add(s);
    return s;
  });
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const s = sprite(dot, i % 2 ? '#ffb020' : '#ff6a1f');
    car.add(s);
    return s;
  });

  const camera = new THREE.PerspectiveCamera(13, 1, 1, 60);
  const distance = VIEW_HEIGHT / 2 / Math.tan((13 * Math.PI) / 360);
  camera.position.set(4.6, 4.2, distance);
  let edge = 10;
  const resize = () => {
    const [w, h] = [host.clientWidth, host.clientHeight];
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // The camera stands to the side and above, but the road stays level
    const unit = h / VIEW_HEIGHT;
    camera.setViewOffset(w, h, -camera.position.x * unit, (camera.position.y - (VIEW_BOTTOM + VIEW_HEIGHT / 2)) * unit, w, h);
    edge = w / unit / 2 + 3.2;
  };
  resize();

  const draw = (t) => {
    // Driving
    const arrive = part(t, [0, STOP]);
    const leave = part(t, LEAVE);
    const x = -edge * (1 - arrive) ** 1.8 + (edge + 1) * leave ** 2.1;
    const liftUp = ease(t, LIFT) - ease(t, DOWN);
    const plateY = lerp(0.08, 0.25 + LIFT_HEIGHT, liftUp);
    const up = Math.max(0, plateY - 0.25);
    car.position.set(x, up, 0);
    const after = Math.max(0, t - STOP + 0.35);
    const dive = -0.035 * Math.sin(after * 9) * Math.exp(-after * 3.2) * (after > 0 ? 1 : 0);
    const push = 0.03 * Math.sin(Math.PI * clamp(leave * 2.2, 0, 1));
    const bumps = up > 0.01 ? 0 : Math.sin(x * 5) * 0.008 * (arrive < 1 || leave > 0 ? 1 : 0);
    shell.rotation.z = dive + push;
    shell.position.y = bumps + Math.abs(dive) * 0.2;

    const roll = -x / WHEEL_R;
    wheels.back.rotation.z = roll;
    wheels.backFar.rotation.z = -roll;
    wheels.frontFar.rotation.z = -roll;

    // The old wheel comes off, hops down and rolls away
    const off = part(t, OLD_WHEEL);
    const old = wheels.front;
    old.visible = off < 1;
    const slide = smoothstep(off, 0, 0.35);
    const fall = part(off, [0.3, 0.75]);
    const away = part(off, [0.45, 1]);
    old.position.set(WHEEL_X + away ** 1.4 * 2.6, WHEEL_R - up * fall ** 2 + Math.abs(Math.sin(away * 7)) * 0.12 * (1 - away) * (away > 0.5 ? 1 : 0), wheelZ + slide * 0.75);
    old.rotation.set(0, off > 0 ? 0 : Math.sin(x * 4) * 0.05, roll - (away ** 1.4 * 2.6) / WHEEL_R);
    old.scale.setScalar(1 - smoothstep(off, 0.82, 1));

    // The new wheel flies in while spinning
    const on = part(t, NEW_WHEEL);
    newWheel.visible = on > 0;
    const near = 1 - (1 - on) ** 3;
    newWheel.position.set(WHEEL_X + (1 - near) * 1.3, WHEEL_R + (1 - near) * 1.25, wheelZ + (1 - near) * 1.7);
    newWheel.rotation.set(0, (1 - near) * 1.1, roll + (1 - near) * 11);
    newWheel.scale.setScalar(pop(clamp(on * 2.5, 0, 1)));

    // The wrench tightens it
    const work = part(t, WRENCH);
    wrench.visible = work > 0 && work < 1;
    const turns = smoothstep(work, 0.12, 0.4) + smoothstep(work, 0.44, 0.68) + smoothstep(work, 0.7, 0.88);
    wrench.position.set(WHEEL_X, WHEEL_R, wheelZ + 0.17 + (1 - smoothstep(work, 0, 0.14)) * 0.7);
    wrench.rotation.z = 0.7 - turns * 1.25;
    wrench.scale.setScalar(Math.min(smoothstep(work, 0, 0.12), 1 - smoothstep(work, 0.9, 1)) * 0.95 + 0.001);
    sparks.forEach((s, i) => {
      const p = part(t, [NEW_WHEEL[1] - 0.12, NEW_WHEEL[1] + 0.45]);
      const a = (i / sparks.length) * Math.PI * 2 + (i % 3) * 0.2;
      const r = 0.36 + (1 - (1 - p) ** 2) * (0.35 + (i % 4) * 0.09);
      s.visible = p > 0 && p < 1;
      s.position.set(WHEEL_X + Math.cos(a) * r, WHEEL_R + Math.sin(a) * r - p * p * 0.12, wheelZ + 0.2);
      s.scale.setScalar(0.13 * (1 - p) + 0.01);
    });

    // Scanner from the front to the back of the car
    const scan = part(t, SCAN);
    const scanAt = lerp(2.45, -2.45, smoothstep(scan, 0, 1));
    const scanShow = Math.min(smoothstep(t, SCAN[0] - 0.25, SCAN[0]), 1 - smoothstep(t, SCAN[1], SCAN[1] + 0.25));
    paint.uCleanTo.value = scan > 0 ? scanAt : 3;
    paint.uScan.value = scan > 0 && scan < 1 ? 1 : 0;
    scanner.visible = scanGlow.visible = scanShow > 0;
    scanner.position.x = scanGlow.position.x = scanAt;
    scanner.children.forEach((m) => {
      m.material.opacity = m.userData.full * scanShow;
    });
    scanGlow.position.y = 0.01;
    scanGlow.material.opacity = 0.4 * scanShow;

    // Lift, shadow and lights
    const liftShow = Math.min(pop(part(t, [2.3, 2.75])), 1 - ease(t, [DOWN[1], DOWN[1] + 0.3]));
    lift.visible = liftShow > 0.01;
    lift.scale.set(Math.max(liftShow, 0.01), 1, Math.max(liftShow, 0.01));
    setHeight(plateY);
    shadow.position.x = x;
    shadow.material.opacity = 0.62 - up * 0.25;
    paint.uBrake.value = t > 1.4 && t < STOP + 0.3 ? 1.6 : 0.25;
    const lights = ease(t, [LEAVE[0] - 0.35, LEAVE[0]]);
    paint.uLamp.value = 0.15 + lights * 1.6;
    beam.visible = lights > 0;
    beam.position.set(x + 3.9, 0.012, 0);
    beam.material.opacity = 0.42 * lights;

    // Green tick
    const good = part(t, [TICK, TICK + 0.45]);
    const gone = part(t, [LEAVE[0] - 0.1, LEAVE[0] + 0.3]);
    tick.visible = good > 0 && gone < 1;
    tick.scale.setScalar(Math.max(pop(good) * (1 - gone), 0.001));
    tick.position.set(0, 2.1 + up * 1.02 + gone * 0.3, 0.2);
    tick.rotation.y = 0.28 + (1 - good) * -2.6;

    // Dust behind the wheels on the way in, a little air on the way out
    puffs.forEach((s, i) => {
      const inPart = i < 10;
      const born = inPart ? 0.25 + i * 0.24 : LEAVE[0] + 0.05 + (i - 10) * 0.16;
      const age = (t - born) / 1.1;
      s.visible = age > 0 && age < 1;
      if (!s.visible) return;
      const from = inPart
        ? -edge * (1 - part(born, [0, STOP])) ** 1.8
        : (edge + 1) * part(born, LEAVE) ** 2.1;
      s.position.set(from - 2 - age * 0.5, 0.2 + age * 0.45, 0.4 + (i % 3) * 0.2);
      s.scale.setScalar(0.4 + age * 1.1);
      s.material.opacity = (inPart ? 0.4 : 0.35) * (1 - age);
    });

    renderer.render(scene, camera);
  };

  const dispose = () => {
    clearOut(scene);
    paint.uSign.value.dispose();
    clearOut(studio);
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
  // For slower computers: fewer pixels, same story
  const lighter = () => {
    sharp = Math.max(sharp * 0.75, 0.75);
    renderer.setPixelRatio(sharp);
    resize();
  };
  const ready = renderer.compileAsync(scene, camera);
  return { draw, resize, lighter, ready, dispose };
}

// Plays the story once, then removes everything. Returns a stop function.
export function playServiceStop(host) {
  const show = createServiceStop(host);
  let t = 0;
  let last;
  let frame;
  let slow = 0;
  let done = false;
  const stop = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', show.resize);
    show.dispose();
  };
  const step = (now) => {
    try {
      // A hidden tab pauses the story instead of skipping it
      const gap = now - (last ?? now);
      t += Math.min(gap / 1000, 0.1);
      last = now;
      slow = gap > 28 && gap < 500 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 12) {
        slow = 0;
        show.lighter();
      }
      if (t >= DURATION) return stop();
      show.draw(t);
      frame = requestAnimationFrame(step);
    } catch (err) {
      console.warn('The opening animation was stopped:', err?.message);
      stop();
    }
    return undefined;
  };
  window.addEventListener('resize', show.resize);
  show.ready
    .catch(() => {})
    .then(() => {
      if (!done) frame = requestAnimationFrame(step);
    });
  return stop;
}
