import * as THREE from "three";
import { RoundedBoxGeometry } from "/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createRng, noise2D, lerp, smoothstep, TAU, clamp } from "/core/runtime/motion.js";
import { cuts } from "./timeline.mjs";
import { halo } from "./optics.mjs";
import { glow } from "./sky.mjs";

const V = (...v) => new THREE.Vector3(...v);
const paint = (color, metalness = 0.12, roughness = 0.53) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });
const luminous = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const shell = paint(0xf2f1e9),
  fabric = paint(0xc1cbd5, 0.04, 0.75),
  rubber = paint(0x142237);
const orange = paint(0xf06414),
  metal = paint(0x8799b3, 0.61, 0.34),
  gold = paint(0xffac21, 0.43, 0.29);
const yellow = luminous(0xffca24),
  led = luminous(0x97fcff);
const sphere = new THREE.SphereGeometry(1, 36, 24);
function add(group, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  group.add(obj);
  return obj;
}
const group = (base, ...pos) => add(base, new THREE.Group(), ...pos);
function piece(g, geo, mat, ...pos) {
  const m = add(g, new THREE.Mesh(geo, mat), ...pos);
  m.castShadow = m.receiveShadow = mat.isMeshStandardMaterial === true;
  return m;
}
function ell(g, mat, w, h, d, ...pos) {
  const m = piece(g, sphere, mat, ...pos);
  m.scale.set(w, h, d);
  return m;
}
function box(g, mat, w, h, d, r, ...pos) {
  return piece(g, new RoundedBoxGeometry(w, h, d, 2, r), mat, ...pos);
}
function pipe(g, mat, a, b, r) {
  const A = V(...a),
    B = V(...b),
    d = B.clone().sub(A);
  const m = piece(
    g,
    new THREE.CylinderGeometry(r, r, d.length(), 24),
    mat,
    ...A.addScaledVector(d, 0.5).toArray(),
  );
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
function disk(g, mat, r, h, ...pos) {
  return piece(g, new THREE.CylinderGeometry(r, r, h, 40), mat, ...pos);
}

// Gold-coated visor with a distant ridge, sun and the lamp reflected in the glass.
const visor = new THREE.ShaderMaterial({
  vertexShader: `
  varying vec3 n,v;
  void main(){
    n=normalMatrix*normal;
    vec4 pos=modelViewMatrix*vec4(position,1.);
    v=pos.xyz;
    gl_Position=projectionMatrix*pos;
  }`,
  fragmentShader: `
  varying vec3 n,v;
  void main(){
    vec3 N=normalize(n);
    vec3 I=normalize(v);
    vec3 r=reflect(I,N);
    float edge=1.-clamp(dot(N,-I),0.,1.);
    float land=0.028*sin(14.*r.x)+0.011*cos(r.x*42.)+0.08*r.x;
    vec3 sky=mix(vec3(0.074,0.034,0.021),vec3(0.85,0.31,0.023),0.1+0.52*abs(r.y));
    vec3 ground=mix(vec3(1.,0.72,0.24),vec3(0.42,0.13,0.03),clamp(-r.y*1.67,0.,1.));
    vec3 c=mix(ground,sky,smoothstep(land-0.088,land+0.016,r.y));
    c+=vec3(1.,0.64,0.23)*(0.47*exp(-abs(land-r.y)*23.)+0.61*pow(edge,2.));
    c+=vec3(1.,0.82,0.45)*(pow(max(0.,dot(r,normalize(vec3(-0.7,0.6,0.34)))),15.)*0.65);
    c+=vec3(1.,0.99,0.81)*pow(max(0.,dot(r,normalize(vec3(-0.7,0.6,0.34)))),160.);
    c+=vec3(1.,0.7,0.23)*pow(max(0.,dot(r,normalize(vec3(.87,-.05,.25)))),65.);
    gl_FragColor=vec4(c,1.);
  }`,
});

function explorer(scene) {
  const pilot = group(scene, -0.433, 0, 0.01);
  pilot.rotation.y = 0.49;
  const torso = group(pilot, 0, 0.93, 0);
  box(torso, fabric, 0.564, 0.65, 0.411, 0.138, 0, 0.237, 0);
  box(torso, shell, 0.618, 0.37, 0.478, 0.132, 0, 0.427, 0);
  // Oxygen pack, insulated hoses, fasteners, gauges and glove cuffs.
  box(torso, rubber, 0.54, 0.699, 0.269, 0.061, 0, 0.28, -0.226);
  box(torso, shell, 0.529, 0.73, 0.242, 0.055, 0, 0.308, -0.328);
  box(torso, metal, 0.388, 0.37, 0.034, 0.016, 0, 0.37, -0.45);
  for (let i = 0; i < 7; i++) box(torso, rubber, 0.287, 0.012, 0.022, 0.005, 0, 0.22 + i * 0.044, -0.465);
  box(torso, orange, 0.492, 0.063, 0.261, 0.014, 0, 0.099, -0.329);
  box(torso, rubber, 0.572, 0.097, 0.428, 0.044, 0, 0.022, 0);
  box(torso, metal, 0.163, 0.081, 0.041, 0.013, 0, 0.026, 0.222);
  box(torso, rubber, 0.347, 0.217, 0.118, 0.035, 0, 0.382, 0.228);
  box(torso, shell, 0.314, 0.193, 0.067, 0.027, 0, 0.382, 0.273);
  box(torso, rubber, 0.258, 0.067, 0.023, 0.009, 0, 0.417, 0.303);
  for (let j = -2; j <= 2; j++)
    box(torso, j < 1 ? led : orange, 0.032, 0.022, 0.015, 0.004, 0.046 * j, 0.418, 0.318);
  for (let j = -1; j <= 1; j++)
    box(torso, j ? metal : orange, 0.063, 0.03, 0.026, 0.007, 0.088 * j, 0.332, 0.314);
  const arms = [];
  for (const side of [-1, 1]) {
    const line = new THREE.CatmullRomCurve3([
      V(side * 0.15, 0.182, 0.181),
      V(side * 0.235, 0.19, 0.269),
      V(side * 0.307, 0.13, 0.2),
      V(side * 0.306, 0.034, -0.096),
      V(side * 0.238, 0.12, -0.31),
    ]);
    piece(torso, new THREE.TubeGeometry(line, 32, 0.026, 10, false), metal);
    ell(torso, gold, 0.055, 0.055, 0.037, side * 0.15, 0.182, 0.207);
    const arm = group(torso, side * 0.337, 0.477, 0);
    arm.rotation.z = side * 0.19;
    arms.push(arm);
    ell(arm, shell, 0.148, 0.182, 0.158, 0, -0.026, 0);
    disk(arm, orange, 0.135, 0.057, 0, -0.128, 0);
    ell(arm, fabric, 0.125, 0.184, 0.128, 0, -0.235, 0);
    for (let i = 0; i < 4; i++)
      disk(arm, i === 1 ? metal : rubber, 0.11 - 0.007 * i, 0.022, 0, -0.314 - i * 0.027, 0);
    const elbow = group(arm, 0, -0.363, 0);
    elbow.rotation.x = side > 0 ? -0.48 : -0.36;
    ell(elbow, shell, 0.117, 0.174, 0.115, 0, -0.143, 0);
    disk(elbow, metal, 0.094, 0.06, 0, -0.282, 0);
    disk(elbow, orange, 0.097, 0.038, 0, -0.268, 0);
    ell(elbow, shell, 0.086, 0.115, 0.092, 0, -0.377, 0.017);
    ell(elbow, fabric, 0.04, 0.067, 0.045, -side * 0.067, -0.367, 0.075);
    const leg = group(pilot, side * 0.159, 0.887, side * 0.029);
    leg.rotation.z = side * 0.085;
    leg.rotation.y = side * 0.18;
    ell(leg, fabric, 0.159, 0.285, 0.178, 0, -0.13, 0);
    box(leg, shell, 0.116, 0.172, 0.193, 0.029, side * 0.134, -0.183, -0.025);
    for (let i = 0; i < 5; i++) disk(leg, i % 2 ? metal : rubber, 0.132, 0.025, 0, -0.321 - i * 0.03, 0);
    ell(leg, shell, 0.123, 0.116, 0.052, 0, -0.392, 0.114);
    ell(leg, shell, 0.145, 0.205, 0.148, 0, -0.588, 0);
    disk(leg, orange, 0.137, 0.053, 0, -0.635, 0);
    disk(leg, rubber, 0.125, 0.052, 0, -0.704, 0);
    box(leg, fabric, 0.288, 0.187, 0.405, 0.072, 0, -0.771, 0.054);
    box(leg, rubber, 0.303, 0.072, 0.429, 0.028, 0, -0.863, 0.064);
  }
  disk(torso, metal, 0.277, 0.072, 0, 0.576, 0);
  disk(torso, rubber, 0.26, 0.066, 0, 0.621, 0);
  const head = group(torso, 0, 0.65, 0);
  ell(head, shell, 0.344, 0.326, 0.332, 0, 0.217, 0);
  ell(head, rubber, 0.332, 0.296, 0.303, 0, 0.212, 0.07);
  ell(head, gold, 0.322, 0.277, 0.265, 0, 0.207, 0.133);
  ell(head, visor, 0.307, 0.258, 0.269, 0, 0.208, 0.15);
  for (const s of [-1, 1]) {
    disk(head, rubber, 0.13, 0.092, s * 0.329, 0.216, -0.005).rotation.z = TAU / 4;
    disk(head, fabric, 0.105, 0.048, s * 0.373, 0.216, -0.005).rotation.z = TAU / 4;
    disk(head, orange, 0.053, 0.05, s * 0.384, 0.216, -0.005).rotation.z = TAU / 4;
    box(head, rubber, 0.143, 0.083, 0.144, 0.019, s * 0.184, 0.458, 0.129);
    box(head, led, 0.108, 0.053, 0.027, 0.012, s * 0.184, 0.459, 0.201);
  }
  return (u, t) => {
    const look = smoothstep(0.38, 0.92, u);
    head.rotation.order = "YXZ";
    head.rotation.y = 0.34 - 0.5 * look + Math.sin(t * 2.35) * 0.018;
    head.rotation.x = 0.22 - 1.09 * look;
    torso.rotation.x = -0.09 * look + 0.018 * Math.sin(t * 2.8);
    arms[0].rotation.x = -0.1 - 0.07 * look;
    arms[1].rotation.x = -0.35 + 0.29 * look;
  };
}

function terrain(scene) {
  const random = createRng("regolith");
  const ground = group(scene);
  const pits = Array.from({ length: 36 }, () => [
    random() * 13 - 6.5,
    1.2 - random() * 10,
    random() * 0.47 + 0.08,
  ]);
  function height(x, z) {
    const d = Math.hypot(x, z);
    const ridge = smoothstep(6, 16, -z);
    let h =
      (0.103 * noise2D(x * 0.87, z * 1.25) + 0.04 * noise2D(3 * x, 3 * z) + 0.016 * noise2D(15 * x, 16 * z)) *
      (1 + 3 * ridge);
    h += ridge * (0.86 + 1.02 * noise2D(x * 0.29, z * 0.24, 72) + 0.163 * noise2D(x, z));
    for (const [a, b, r] of pits) {
      const v = Math.hypot(a - x, b - z) / r;
      if (v < 1.4) h += r * (0.16 * Math.exp(-((v - 1) ** 2) * 42) - 0.29 * Math.max(0, 1 - v * v));
    }
    return smoothstep(0.79, 2.1, d) * h;
  }
  const grid = new THREE.PlaneGeometry(2, 2, 296, 236);
  const positions = grid.attributes.position;
  for (let j = 0; j < positions.count; j++) {
    const a = positions.getX(j),
      b = positions.getY(j);
    const x = a * (4 + 14 * a * a),
      z = 3.9 - 4.3 * (b + 1) ** 2.45;
    positions.setXYZ(j, x, height(x, z), z);
    grid.attributes.uv.setXY(j, x, -z);
  }
  grid.computeVertexNormals();
  const rock = paint(0x817f82, 0.05, 0.98);
  const pixels = Uint8Array.from({ length: 512 * 512 * 4 }, (_, i) =>
    i % 4 === 3 ? 255 : random() * 136 + 119,
  );
  for (let i = 0; i < pixels.length; i += 4) pixels[i + 2] = pixels[i + 1] = pixels[i];
  const tex = new THREE.DataTexture(pixels, 512, 512);
  tex.repeat.set(0.78, 0.78);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  rock.map = tex;
  piece(ground, grid, rock).castShadow = false;
  const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), paint(0x696970), 620);
  stones.castShadow = stones.receiveShadow = true;
  const pebble = new THREE.Object3D();
  for (let i = 0; i < stones.count; i++) {
    let x = random() * 14 - 7,
      z = 1.46 - random() * 9;
    if (Math.hypot(x, z) < 0.96) z -= 2.1;
    const r = 0.017 + random() ** 6 * 0.18;
    pebble.position.set(x, height(x, z), z);
    pebble.scale.set(r, r * (0.23 + random() * 0.59), r * 0.83);
    pebble.rotation.set(random() * 0.47, random() * TAU, random() * 0.24);
    pebble.updateMatrix();
    stones.setMatrixAt(i, pebble.matrix);
  }
  ground.add(stones);
  return ground;
}

function beacon(scene) {
  const base = group(scene, 0.644, 0, 0.096);
  for (let j = 0; j < 3; j++) {
    const foot = group(base);
    foot.rotation.y = (j * TAU) / 3 + 0.27;
    pipe(foot, metal, [0, 0.56, 0], [0, 0.04, 0.358], 0.034);
    pipe(foot, orange, [0, 0.42, 0.096], [0, 0.26, 0.205], 0.038);
    pipe(foot, metal, [0, 0.215, 0], [0, 0.196, 0.25], 0.016);
    disk(foot, rubber, 0.068, 0.061, 0, 0.031, 0.356);
  }
  disk(base, rubber, 0.051, 0.97, 0, 0.699, 0);
  for (let j = 0; j < 4; j++) disk(base, shell, 0.055, 0.108, 0, 0.453 + 0.199 * j, 0);
  disk(base, gold, 0.074, 0.18, 0, 1.053, 0);
  disk(base, rubber, 0.147, 0.173, 0, 1.162, 0);
  disk(base, orange, 0.158, 0.063, 0, 1.177, 0);
  disk(base, yellow, 0.16, 0.044, 0, 1.242, 0);
  const bulb = ell(base, luminous(0xfffdd3), 0.143, 0.155, 0.143, 0, 1.362, 0);
  for (let j = 0; j < 4; j++) {
    const arm = group(base);
    arm.rotation.y = (TAU * j) / 4 + 0.81;
    pipe(arm, metal, [0, 1.244, 0.16], [0, 1.434, 0.16], 0.009);
  }
  const light = add(base, new THREE.PointLight(0xffae31, 2.4, 3.5), 0, 1.37, 0);
  return { bulb, light };
}

export function station(renderer) {
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(36, 1, 0.03, 60);
  const sun = add(scene, new THREE.DirectionalLight(0xffedd8, 3.74), -5, 3.8, 2.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -3.75,
    right: 3.75,
    top: 3.75,
    bottom: -3.75,
    near: 0.2,
    far: 16,
  });
  sun.shadow.normalBias = 0.008;
  sun.shadow.bias = -0.00015;
  add(scene, new THREE.HemisphereLight(0xd8eaff, 0x878baf, 0.64));
  add(scene, new THREE.DirectionalLight(0x82bfff, 2.62), 3, 2, -4);
  const pose = explorer(scene),
    { bulb, light } = beacon(scene);
  const soil = terrain(scene);
  return (st, t, globes) => {
    const { isPortrait: p, W, H, ctx: c } = st;
    const u = clamp((t - cuts.ground.start) / cuts.ground.seconds);
    const up = t >= cuts.home.start;
    soil.visible = !up;
    pose(u, t);
    light.intensity = 2.5 + 0.62 * Math.sin(5.3 * t);
    camera.aspect = W / H;
    if (up) {
      const age = t - cuts.home.start;
      const e = {
        x: W * (p ? 0.474 : 0.403) + 7 * Math.sin(age * 0.48),
        y: H * (p ? 0.315 : 0.367) - 4 * Math.sin(age * 0.54),
        r: p ? 307 : 266,
        tilt: 0.191,
        yaw: -4.11 + age * 0.928,
        roll: -0.22,
        sun: [-0.69, 0.37, 0.59],
        time: t,
      };
      halo(c, e, true);
      globes(st, null, e);
      camera.fov = p ? 61 : 38;
      camera.position.set(0.068, 0.052, p ? -1.69 : -1.31);
      const a = ((p ? 58 : 62.5) * TAU) / 360;
      camera.lookAt(0.068, 0.052 + Math.sin(a), camera.position.z + Math.cos(a));
    } else {
      const look = smoothstep(0.53, 1, u);
      camera.fov = p ? 44 : 32;
      camera.position.set(lerp(0.86, -0.21, u), 1.21 - 0.76 * u, lerp(5.32, 3.49, u) + (p ? 0.42 : 0));
      camera.lookAt(-0.027, 1.11 + 0.43 * look, -0.02);
    }
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    c.drawImage(renderer.domElement, 0, 0);
    const point = bulb.getWorldPosition(V()).project(camera);
    const px = (W * (1 + point.x)) / 2,
      py = (H * (1 - point.y)) / 2;
    const radius = (up ? 317 : 181 + 123 * u) * (p ? 1.15 : 1) * (1 + 0.086 * Math.sin(5.3 * t));
    glow(c, px, py, radius, [
      [0, "#fffde6ef"],
      [0.21, "#fff491cd"],
      [0.36, "#ffbf2e7a"],
      [0.62, "#ffa21c26"],
      [1, "#fc8c0400"],
    ]);
  };
}
