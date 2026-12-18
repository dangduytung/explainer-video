import * as THREE from "three";
import { ExplainerStage } from "/core/runtime/stage.js";
import { TAU, clamp, createRng, noise2D, smoothstep } from "/core/runtime/motion.js";

import plan, { amplifyAt, exitGlassAt, shotsByName } from "./timeline.mjs";
import { makeDevices } from "./devices.mjs";
import { makeFiber } from "./fiber.mjs";
import { makeHarbour } from "./harbour.mjs";
import { makeDistrict } from "./district.mjs";

const cover = new URLSearchParams(location.search).get("cover") === "1";
const st = new ExplainerStage({ ...plan.stage, title: document.title, bg: "#142235" });

// Natural Earth 1:50m Land (public domain), simplified and quantized.
// https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/
const coastFile = await fetch(new URL("./coastline.txt", import.meta.url));
if (!coastFile.ok) throw new Error("Cannot load coastline.txt");
const coastPath = await coastFile.text();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, st.W / st.H, 0.05, 100);
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const resize = (w, h) => renderer.setSize(w, h, false);
resize(st.W, st.H);
st.onResize(resize);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rad = Math.PI / 180;
const rng = createRng(308);
const ivory = 0xeff3f7,
  blue = 0x1661ab,
  gold = 0xffac48;
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
const group = (parent, ...xyz) => add(parent, new THREE.Group(), ...xyz);
function solid(parent, geo, mat, ...xyz) {
  const m = add(parent, new THREE.Mesh(geo, mat), ...xyz);
  m.castShadow = m.receiveShadow = mat.isMeshStandardMaterial === true;
  return m;
}
const paint = (color, metalness = 0.12, roughness = 0.37, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...opts });
const ink = (color, opts = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts });
const white = paint(ivory),
  enamel = paint(blue),
  rubber = paint(0x142033, 0.08, 0.61);
const steel = paint(0xb9c5ce, 0.78, 0.25),
  brass = paint(0xf5ab4e, 0.71, 0.29);
const copper = paint(0xe78047, 0.7, 0.26),
  signal = ink(0xfff5bc);
const unitBox = new THREE.BoxGeometry(),
  ball = new THREE.SphereGeometry(1, 20, 12);
function box(parent, mat, w, h, d, ...xyz) {
  const part = solid(parent, unitBox, mat, ...xyz);
  part.scale.set(w, h, d);
  return part;
}
function bead(parent, mat, r, ...xyz) {
  const part = solid(parent, ball, mat, ...xyz);
  part.scale.setScalar(r);
  return part;
}
// Longitudinal parts share a local X axis. The left face is the cut end.
function barrel(parent, mat, a, b, r, endR = r, sides = 64) {
  const part = solid(parent, new THREE.CylinderGeometry(r, endR, b - a, sides), mat, (a + b) / 2);
  part.rotation.z = Math.PI / 2;
  return part;
}
function tube(parent, mat, path, r, n = 64, sides = 8) {
  return solid(parent, new THREE.TubeGeometry(path, n, r, sides, false), mat);
}
function collar(parent, mat, x, r, wire) {
  const lip = solid(parent, new THREE.TorusGeometry(r, wire, 10, 72), mat, x);
  lip.rotation.y = Math.PI / 2;
  return lip;
}
function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  return c;
}
function texture(w, h, draw) {
  const tex = new THREE.CanvasTexture(canvas(w, h, draw));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Broad overhead window, cool side card and dark strip reflected in the metal.
const room = texture(512, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  ["#a9bfd3", "#43536a", "#101824", "#526479", "#253041"].forEach((s, i) => g.addColorStop(i / 4, s));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#fffef6";
  c.fillRect(35, 31, 168, 62);
  c.fillRect(315, 48, 55, 104);
  c.fillStyle = "#c0dffc";
  c.fillRect(210, 149, 160, 10);
});
room.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = room;
const key = add(scene, new THREE.DirectionalLight(0xfff6e8, 2.7), -4, 8, 4);
key.castShadow = true;
key.shadow.mapSize.set(1536, 1536);
Object.assign(key.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6, near: 0.2, far: 22 });
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.00015;
key.shadow.normalBias = 0.007;
const rim = add(scene, new THREE.DirectionalLight(0xb9deff, 4.8), 3, 3, -7);
const fill = add(scene, new THREE.HemisphereLight(0xe3f1ff, 0x586d84, 0.64));
const bloom = texture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [k, v] of [
    [0, 1],
    [0.08, 0.85],
    [0.23, 0.38],
    [0.5, 0.11],
    [1, 0],
  ])
    g.addColorStop(k, "rgba(255,255,255," + v + ")");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
function glint(parent, color, diameter) {
  const s = add(
    parent,
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: bloom,
        color,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    ),
  );
  s.scale.setScalar(diameter / parent.scale.x);
  s.renderOrder = 5;
  return s;
}

// Physical map. R = land, G = continental shelf, B = multiscale ridges.
// The coastline is in equirectangular coordinates at 20 units per degree.
function atlas() {
  const coast = new Path2D(coastPath);
  const c = canvas(4096, 2048, (g, w, h) => {
    g.fillStyle = "black";
    g.fillRect(0, 0, w, h);
    g.scale(w / 7200, h / 3600);
    g.lineJoin = "round";
    for (const [width, green] of [
      [94, 18],
      [54, 39],
      [30, 65],
      [16, 90],
      [8, 120],
      [4, 165],
    ]) {
      g.lineWidth = width;
      g.strokeStyle = "rgb(0," + green + ",0)";
      g.stroke(coast);
    }
    g.fillStyle = "#ffff00";
    g.fill(coast, "evenodd");
    g.setTransform(1, 0, 0, 1, 0, 0);
    // Bake once. Latitude bands near the poles get ice in the surface shader.
    const tile = canvas(1024, 1024, (p, n) => {
      const im = p.createImageData(n, n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let v = 0,
            a = 0.42;
          const u = x + 23 * noise2D(x / 70, y / 70, 78),
            b = y + 21 * noise2D(x / 50, y / 50, 97);
          for (let k = 64; k >= 1; k /= 2) {
            v += a * (1 - Math.abs(noise2D(u / k, b / k, k + 12)));
            a *= 0.76;
          }
          const i = 4 * (y * n + x);
          im.data[i + 2] = (v - 0.51) * 236;
          im.data[i + 3] = 255;
        }
      p.putImageData(im, 0, 0);
    });
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        g.setTransform(i % 2 ? -1 : 1, 0, 0, j ? -1 : 1, (i + (i % 2)) * 1024, j * 2048);
        g.drawImage(tile, 0, 0);
      }
  });
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
const planet = group(scene),
  earth = group(planet),
  R = 3;
function geo(lon, lat, r = R) {
  const a = lon * rad,
    b = lat * rad;
  return V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(r);
}
const vertexShader = `
  varying vec3 n, eye;
  varying vec2 vUv;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;
    eye=-p.xyz;
    vUv=uv;
    gl_Position=projectionMatrix*p;
  }`;
const surface = new THREE.ShaderMaterial({
  uniforms: { atlasMap: { value: atlas() } },
  vertexShader,
  fragmentShader: `
    varying vec3 n,eye;
    varying vec2 vUv;
    uniform sampler2D atlasMap;
    void main(){
      vec3 normalV=normalize(n), viewDir=normalize(eye);
      vec3 sun=normalize(vec3(-.78,.82,.54));
      float light=dot(normalV,sun);
      float facing=clamp(dot(normalV,viewDir),0.,1.);
      vec3 data=texture2D(atlasMap,vUv).rgb;
      float terrain=data.b;
      vec2 relief=vec2(-.00042,.00067);
      float slope=texture2D(atlasMap,vUv-relief).b-texture2D(atlasMap,vUv+relief).b;
      float coast=data.g*(1.-data.r);
      float ice=smoothstep(.36,.45,abs(vUv.y-.5)+.035*terrain);
      vec3 land=mix(vec3(.47,.57,.61),vec3(.89,.92,.92),terrain*.58+ice*.4);
      land+=clamp(slope*.31,-.105,.1);
      vec3 sea=mix(vec3(.027,.12,.22),vec3(.096,.312,.46),terrain*.69);
      sea+=vec3(.065,.33,.36)*coast+vec3(.02,.065,.068)*smoothstep(.04,.09,coast);
      vec3 col=mix(sea,land,data.r);
      float day=smoothstep(-.32,.68,light);
      col*=mix(vec3(.19,.27,.37),vec3(1.11,1.1,1.095),day);
      col+=vec3(.01,.022,.041);
      float glint=pow(max(0.,dot(normalV,normalize(sun+viewDir))),32.);
      col+=vec3(.29,.39,.43)*glint*(1.-data.r)*(.4+terrain*.72);
      // Anti-aliased 15 degree engraved graticule, thinned into the limb.
      vec2 grid=vUv*vec2(24.,12.);
      vec2 lines=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.00001));
      col+=vec3(.11,.15,.17)*(1.-smoothstep(.1,1.,min(lines.x,lines.y)))*facing*(1.-.6*data.r);
      col+=vec3(.12,.28,.41)*pow(1.-facing,3.);
      col=mix(col,vec3(.84,.95,1.),pow(1.-facing,10.)*(.46+.53*day));
      gl_FragColor=vec4(col,1.);
    }`,
});
solid(earth, new THREE.SphereGeometry(R, 192, 128).rotateY(-Math.PI / 2), surface);
const air = solid(
  planet,
  new THREE.SphereGeometry(R * 1.075, 192, 128),
  new THREE.ShaderMaterial({
    vertexShader,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fragmentShader: `
    varying vec3 n,eye;
    void main(){
      float a=dot(normalize(n),normalize(eye));
      float h=max(0.,1.075-1.075*sqrt(max(0.,1.-a*a)));
      float s=.62+.31*dot(normalize(n),normalize(vec3(-1.,1.,0.)));
      gl_FragColor=vec4(.47,.78,1.,s*pow(h/.075,4.8));
    }`,
  }),
);
air.renderOrder = -2;

// Spherical interpolation keeps the route above the surface even on long spans.
const ports = [
  [-74, 40.71],
  [-0.12, 51.5],
  [-9.14, 38.71],
  [-43.17, -22.91],
  [-80.19, 25.76],
  [-17.45, 14.7],
  [3.39, 6.46],
  [-5.93, 54.6],
  [-21.93, 64.15],
  [-66.11, 18.46],
  [-52.71, 47.56],
  [-38.53, -3.73],
  [-6.25, 53.35],
  [-25.67, 37.74],
];
const hubs = ports.map(([lon, lat], i) => {
  const pin = group(earth);
  pin.position.copy(geo(lon, lat, R + 0.023));
  pin.quaternion.setFromUnitVectors(V(0, 0, 1), pin.position.clone().normalize());
  const r = i < 2 ? 0.045 : 0.023;
  bead(pin, ink(i < 2 ? 0xffbe63 : 0xcaf7ff), r);
  solid(pin, new THREE.TorusGeometry(r * 1.7, r * 0.122, 8, 48), ink(ivory));
  glint(pin, i < 2 ? gold : 0x66e5ff, r * 7);
  return pin;
});
const arrival = solid(
  hubs[1],
  new THREE.TorusGeometry(0.078, 0.0035, 6, 64),
  ink(0xffe1a2, { transparent: true, depthWrite: false }),
);
function route(a, b, lift) {
  const va = geo(...ports[a], 1),
    vb = geo(...ports[b], 1);
  const angle = va.angleTo(vb),
    axis = V().crossVectors(va, vb).normalize();
  return new THREE.CatmullRomCurve3(
    Array.from({ length: 65 }, (_, i) => {
      const u = i / 64;
      return va
        .clone()
        .applyAxisAngle(axis, angle * u)
        .multiplyScalar(R + 0.026 + Math.sin(Math.PI * u) * lift);
    }),
  );
}
const routes = [
  [0, 1],
  [0, 10],
  [1, 7],
  [0, 4],
  [1, 2],
  [7, 12],
  [4, 9],
  [2, 13],
  [13, 9],
  [9, 11],
  [2, 5],
  [5, 11],
  [6, 11],
  [3, 11],
  [10, 8],
].map(([a, b], i) => {
  const path = route(a, b, i === 0 ? 0.089 : 0.018 + (i % 4) * 0.011);
  const bundle = group(earth);
  const track = tube(bundle, ink(i === 0 ? gold : 0x80bece), path, i === 0 ? 0.013 : 0.005, 96);
  const head = bead(bundle, signal, i === 0 ? 0.036 : 0.016);
  glint(head, i === 0 ? 0xff9a23 : 0x63e3ff, i === 0 ? 0.39 : 0.16);
  const tail = tube(bundle, ink(i ? 0xc8f5fc : 0xfff5cf), path, i === 0 ? 0.015 : 0.006, 96);
  const shadow = i
    ? null
    : tube(
        bundle,
        ink(0x071724, { transparent: true, opacity: 0.29, depthWrite: false }),
        route(a, b, 0),
        0.009,
        96,
      );
  return { path, bundle, track, head, tail, shadow };
});
function updateRoutes(u) {
  const arrivalTime = 0.78;
  const ring = smoothstep(arrivalTime - 0.056, arrivalTime + 0.094, u);
  arrival.scale.setScalar(1 + ring * 1.4);
  arrival.material.opacity = Math.sin(Math.PI * ring) * 0.87;
  hubs.forEach((h, i) => {
    h.scale.setScalar(i < 2 ? 1 : 0.001 + smoothstep(0.018 * i, 0.018 * i + 0.18, u));
  });
  routes.forEach(({ path, bundle, track, head, tail, shadow }, i) => {
    const growth = i ? smoothstep(i * 0.029, 0.39 + i * 0.029, u) : smoothstep(-0.08, arrivalTime, u);
    const p = growth;
    const section = 8 * 6;
    track.geometry.setDrawRange(0, Math.round(96 * growth) * section);
    if (shadow) shadow.geometry.setDrawRange(0, Math.round(96 * growth) * section);
    const fade = 1 - smoothstep(0.959, 1, p);
    head.visible = p > 0 && fade > 0;
    head.scale.setScalar((i ? 0.016 : 0.036) * Math.max(0.001, fade));
    head.position.copy(path.getPointAt(p));
    const first = Math.max(0, Math.round(96 * p) - Math.round((i ? 6 : 9) * fade));
    tail.visible = p > 0 && p < 1;
    tail.geometry.setDrawRange(first * section, (Math.round(96 * p) - first) * section);
  });
}

// Stepped section. Pull the jacket back to expose helically wound armor,
// a copper sleeve and a smaller core. All layers are closed at the cut face.
const cable = group(scene);
const jacket = group(cable),
  armor = group(cable),
  sleeve = group(cable);
const graphite = paint(0x354659, 0.54, 0.38);
barrel(jacket, white, 0, 21, 1.01);
collar(jacket, white, 0, 0.993, 0.022);
barrel(jacket, enamel, 0.035, 0.066, 1.016);
barrel(jacket, enamel, 0.18, 0.36, 1.015);
barrel(jacket, enamel, 0.4, 0.438, 1.015);
for (let i = 1; i < 7; i++) {
  const x = i * 0.89;
  barrel(jacket, steel, x, x + 0.007, 1.013);
}
// Two flush longitudinal tracer stripes along the outer sheath.
for (const [a, w] of [
  [0.12, 0.078],
  [0.228, 0.019],
]) {
  const stripe = new THREE.CylinderGeometry(1.014, 1.014, 20, 6, 1, true, a, w);
  solid(jacket, stripe, enamel, 10.45).rotation.z = Math.PI / 2;
}
barrel(armor, rubber, 0, 5, 0.847);
collar(armor, graphite, 0, 0.816, 0.025);
collar(armor, steel, -0.004, 0.774, 0.011);
const wireMats = [steel, paint(0x667886, 0.66, 0.32), paint(0xd1dae0, 0.64, 0.32)];
for (let i = 0; i < 42; i++) {
  const path = new THREE.CatmullRomCurve3(
    Array.from({ length: 16 }, (_, j) => {
      const x = j * 0.18,
        a = (i * TAU) / 42 + x * 0.78;
      return V(x, 0.902 * Math.cos(a), 0.902 * Math.sin(a));
    }),
  );
  tube(armor, wireMats[i % 3], path, 0.056, 40, 12);
  const end = path.getPoint(0);
  const cut = barrel(armor, steel, -0.011, 0.013, 0.056, 0.056, 16);
  cut.position.copy(end);
  cut.quaternion.setFromUnitVectors(V(0, 1, 0), path.getTangent(0));
}
barrel(sleeve, copper, 0, 4, 0.724);
barrel(sleeve, brass, -0.015, 0.025, 0.724);
collar(sleeve, copper, 0, 0.711, 0.019);
collar(sleeve, brass, -0.016, 0.645, 0.008);
barrel(sleeve, graphite, -0.025, -0.016, 0.601);
for (let i = 0; i < 5; i++) barrel(sleeve, copper, 0.18 + i * 0.18, 0.199 + i * 0.18, 0.731);
barrel(cable, rubber, -1.6, 6, 0.571);
collar(cable, graphite, -1.595, 0.548, 0.024);
barrel(cable, graphite, -1.52, -1.49, 0.574);
barrel(cable, graphite, -1.46, -1.45, 0.574);
barrel(cable, white, -2.15, 6, 0.452);
barrel(cable, enamel, -2.1, -2.066, 0.454);
collar(cable, white, -2.146, 0.437, 0.016);
barrel(cable, steel, -2.35, 6, 0.38);
collar(cable, steel, -2.346, 0.353, 0.028);
barrel(cable, rubber, -2.38, -2.34, 0.33);
barrel(cable, brass, -2.409, -2.38, 0.105);
barrel(cable, graphite, -2.413, -2.4, 0.077);
const filaments = [0x70c5df, 0xffae3e, 0xabc9ed, 0x2866ac, 0xe2eefb, 0x519fa9, 0xc58a56, 0xe8f6ff, 0x4775bd];
const fibers = filaments.map((color, i) => {
  const a = (i * TAU) / filaments.length;
  const ferrule = collar(cable, steel, -2.381, 0.061, 0.011);
  ferrule.position.set(-2.381, Math.sin(a) * 0.235, Math.cos(a) * 0.235);
  const points = Array.from({ length: 27 }, (_, k) => {
    const v = k / 26,
      s = smoothstep(0, 0.54, v);
    return V(
      -2.33 - v * 8,
      Math.sin(a) * (0.235 + s * 0.7) + s * 0.12 * Math.sin(8 * v + a * 3),
      Math.cos(a) * (0.235 + s * 0.61) + s * 0.15 * Math.sin(6 * v + i),
    );
  });
  const path = new THREE.CatmullRomCurve3(points);
  const r = i === 1 ? 0.049 : 0.037;
  const strand = tube(
    cable,
    paint(color, 0.2, 0.21, { emissive: color, emissiveIntensity: 0.15 }),
    path,
    r,
    96,
    12,
  );
  if (i !== 1) return { path, strand };
  const pulse = tube(cable, ink(0xfff7c9), path, r + 0.004, 96, 12);
  const head = bead(cable, signal, r * 1.44);
  glint(head, 0xffb740, 0.57).material.depthTest = false;
  glint(head, 0xffdd8c, 0.324).material.depthTest = false;
  return { path, strand, pulse, head };
});
function openCable(u, p) {
  jacket.position.x = 0.46 + 1.55 * smoothstep(0, 0.53, u);
  armor.position.x = -0.32 + 0.92 * smoothstep(0.09, 0.62, u);
  sleeve.position.x = -1.13 + 0.46 * smoothstep(0.21, 0.73, u);
  const turn = 0.4 * u + 0.6 * smoothstep(0.12, 0.94, u);
  cable.rotation.set(
    -0.42 + 0.65 * turn,
    0.33 + 0.39 * turn,
    p ? 0.918 - 0.106 * turn : 0.105 + 0.127 * turn,
    "ZYX",
  );
  cable.position.set(p ? 0.08 : 0.46 + 0.29 * turn, 0, 0);
  const isolate = smoothstep(0.29, 0.48, u);
  fibers.forEach(({ path, strand, pulse, head }, i) => {
    strand.material.emissiveIntensity = 0.15 + (i === 1 ? 1.06 : -0.14) * isolate;
    strand.material.color.setHex(filaments[i]).multiplyScalar(i === 1 ? 1 : 1 - 0.66 * isolate);
    if (!pulse) return;
    const f = 0.041 + 0.93 * (1 - smoothstep(0.29, 0.86, u));
    const seg = Math.round(f * 96);
    pulse.geometry.setDrawRange(seg * 72, Math.min(5, 96 - seg) * 72);
    head.position.copy(path.getPointAt(f));
    head.visible = u > 0.29;
  });
}

// A second scale change. The repeaters are part of the cable on the seabed.
const deep = group(scene),
  repeater = group(deep, 0, -0.42, 0);
const sandTexture = texture(512, 512, (c, n) => {
  const pixels = c.createImageData(n, n);
  const grains = createRng(2051);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = 215 + 34 * (grains() - 0.5) + 8 * Math.sin((0.13 * i) / n);
    pixels.data.set([value, value, value, 255], i);
  }
  c.putImageData(pixels, 0, 0);
});
sandTexture.wrapS = sandTexture.wrapT = THREE.RepeatWrapping;
sandTexture.repeat.set(12, 10);
const seabed = paint(0x607986, 0, 0.94, {
  vertexColors: true,
  map: sandTexture,
  bumpMap: sandTexture,
  bumpScale: 0.013,
});
const bed = new THREE.PlaneGeometry(46, 38, 230, 190).rotateX(-Math.PI / 2);
const xyz = bed.attributes.position,
  tones = [];
function sand(x, z) {
  return (
    -0.99 +
    0.09 * noise2D(x * 0.7, z * 0.6, 100) +
    0.045 * Math.sin(z * 6 + x * 1.8 + 1.7 * Math.sin(x)) +
    0.56 * smoothstep(3, 9, -z) * noise2D(x * 0.35, z * 0.3, 54)
  );
}
for (let i = 0; i < xyz.count; i++) {
  const x = xyz.getX(i),
    z = xyz.getZ(i);
  xyz.setY(i, sand(x, z));
  const contact = Math.exp(-z * z * 2.5) * (1 - smoothstep(1.8, 3, Math.abs(x)));
  const v = (0.83 + 0.28 * rng() + 0.21 * noise2D(x, z)) * (1 - 0.58 * contact);
  tones.push(v, v, v);
}
bed.setAttribute("color", new THREE.Float32BufferAttribute(tones, 3));
bed.computeVertexNormals();
solid(deep, bed, seabed).castShadow = false;
const stone = new THREE.IcosahedronGeometry(1, 2);
const pebbles = stone.attributes.position;
for (let i = 0; i < pebbles.count; i++) {
  const p = V().fromBufferAttribute(pebbles, i);
  const q = 1 + 0.23 * noise2D(p.x * 2 + p.y, p.z * 2 + p.x, 262);
  pebbles.setXYZ(i, p.x * q, p.y * q, p.z * q);
}
stone.computeVertexNormals();
// Blend adjacent faces on the weathered stones.
const normals = stone.attributes.normal;
for (let i = 0; i < normals.count; i++) {
  const n = V().fromBufferAttribute(normals, i).lerp(V().fromBufferAttribute(pebbles, i), 0.69).normalize();
  normals.setXYZ(i, n.x, n.y, n.z);
}
const rockMats = [paint(0x2b4858), paint(0x435b64), paint(0x547177)];
for (let i = 0; i < 240; i++) {
  const x = rng() * 23 - 11.5,
    z = rng() * 15 - 11;
  const size = (0.036 + 0.49 * rng() ** 4) * (Math.abs(z) < 2 ? 0.36 : 1);
  const rock = solid(deep, stone, rockMats[i % 3], x, sand(x, z), z);
  rock.scale.set(size, size * (0.4 + rng() * 0.52), size * 0.86);
  rock.rotation.set(rng(), rng() * 6, rng());
}
// A real section through the pressure vessel. The cut lips have thickness,
// and the inside of the shell remains visible behind the optical assembly.
function halfShell(mat, x0, x1, inside, outside, start, end) {
  const profile = new THREE.Shape();
  profile.absarc(0, 0, outside, start, end, false);
  profile.absarc(0, 0, inside, end, start, true);
  profile.closePath();
  const geo = new THREE.ExtrudeGeometry(profile, {
    depth: x1 - x0,
    curveSegments: 48,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  solid(repeater, geo.rotateY(Math.PI / 2), mat, x0);
}
// A rotation about Y turns the profile's negative X into positive Z.
halfShell(white, -0.91, 0.91, 0.51, 0.57, 210 * rad, 483 * rad);
halfShell(graphite, -0.91, 0.91, 0.487, 0.504, 210 * rad, 483 * rad);
halfShell(enamel, -0.91, 0.91, 0.571, 0.575, 473 * rad, 479 * rad);
halfShell(enamel, -0.91, 0.91, 0.571, 0.575, 469 * rad, 470 * rad);
const board = paint(0x135565, 0.35, 0.36);
const lamp = paint(0xd68631, 0.49, 0.27, { emissive: 0xff8121 });
box(repeater, graphite, 1.86, 0.66, 0.12, 0, 0.046, 0.015);
box(repeater, board, 1.82, 0.55, 0.025, 0, 0.077, 0.09);
for (const y of [-0.184, 0.346]) box(repeater, steel, 1.82, 0.024, 0.21, 0, y, 0.168);
for (let i = 0; i < 15; i++) {
  const x = -0.84 + 0.12 * i;
  box(repeater, i % 3 ? graphite : brass, 0.061, 0.068, 0.046, x, -0.107, 0.124);
  box(repeater, steel, 0.031, 0.037, 0.05, x, 0.291, 0.129);
}
const spool = group(repeater, 0, 0.096, 0.247);
barrel(spool, graphite, -0.34, 0.34, 0.144);
for (let i = 0; i < 11; i++) collar(spool, lamp, (i - 5) * 0.056, 0.149, 0.021);
tube(repeater, ink(0xe99836), new THREE.LineCurve3(V(-0.92, 0.096, 0.43), V(0.92, 0.096, 0.43)), 0.012, 1);
for (const side of [-1, 1]) {
  const rack = group(repeater, 0.616 * side, 0.097, 0.195);
  box(rack, rubber, 0.435, 0.274, 0.17);
  box(rack, steel, 0.4, 0.226, 0.04, 0, 0, 0.095);
  for (let j = -3; j <= 3; j++) box(rack, graphite, 0.021, 0.19, 0.034, j * 0.045, 0, 0.132);
  for (const x of [0.38, 0.83]) {
    const bearing = group(repeater, x * side, 0.096, 0.247);
    barrel(bearing, steel, -0.026, 0.026, 0.194);
    collar(bearing, brass, 0, 0.183, 0.021);
  }
}
const cableRun = new THREE.CatmullRomCurve3([
  V(2.86, 0, 0),
  V(3.8, -0.21, 0.04),
  V(5.4, -0.425, 0.14),
  V(8, -0.41, 0.73),
  V(16, -0.43, 2),
]);
for (const side of [-1, 1]) {
  const end = group(repeater);
  if (side === -1) end.rotation.y = Math.PI;
  barrel(end, white, 0.91, 1.27, 0.574);
  collar(end, white, 0.915, 0.547, 0.027);
  barrel(end, enamel, 0.995, 1.091, 0.578);
  barrel(end, enamel, 1.115, 1.141, 0.578);
  barrel(end, brass, 1.21, 1.39, 0.58);
  barrel(end, steel, 1.35, 1.48, 0.595);
  collar(end, steel, 1.481, 0.565, 0.028);
  barrel(end, graphite, 1.48, 1.78, 0.493);
  barrel(end, rubber, 1.78, 2.1, 0.486, 0.283);
  barrel(end, brass, 1.72, 1.761, 0.497);
  barrel(end, rubber, 2.08, 2.97, 0.285, 0.128);
  for (let k = 0; k < 10; k++) barrel(end, rubber, 2.14 + k * 0.08, 2.19 + k * 0.08, 0.302 - 0.014 * k);
  for (let k = 0; k < 16; k++) {
    const bolt = barrel(end, steel, 1.48, 1.535, 0.039, 0.039, 6);
    bolt.position.y = 0.54 * Math.sin((TAU * k) / 16);
    bolt.position.z = 0.54 * Math.cos((TAU * k) / 16);
  }
  tube(end, paint(0x293946, 0.11, 0.43), cableRun, 0.136, 64, 16);
  const trace = tube(end, ink(side === 1 ? 0xf1b65f : 0xb17843), cableRun, 0.011);
  trace.position.z = side * 0.138;
}
// Trace the signal over the housing in section. The dim pulse enters from
// the left, then blooms at the amplifier and exits on the same strand.
const pulseTrack = [];
for (let i = 26; i >= 0; i--) {
  const { x, y, z } = cableRun.getPointAt(i / 65);
  pulseTrack.push(V(-x, y, 0.15 - z));
}
pulseTrack.push(
  V(-2.14, 0, 0.127),
  V(-1.3, 0.09, 0.41),
  V(-0.91, 0.096, 0.43),
  V(0.91, 0.096, 0.43),
  V(1.3, 0.09, 0.41),
  V(2.14, 0, 0.127),
);
for (let i = 0; i <= 26; i++) {
  const { x, y, z } = cableRun.getPointAt(i / 65);
  pulseTrack.push(V(x, y, z + 0.15));
}
const through = new THREE.CatmullRomCurve3(pulseTrack);
// Show the optical path through the opaque end caps, like the cut shell above.
const optics = group(repeater);
const overlay = { transparent: true, depthTest: false, depthWrite: false, fog: false };
const spark = bead(optics, ink(0xfff3b5, overlay), 0.08);
const halo = glint(spark, 0xff9c26, 0.99);
halo.material.depthTest = false;
const streak = tube(optics, ink(0xffca65, overlay), through, 0.027, 480);
const afterglow = tube(optics, ink(0xff9236, overlay), through, 0.073, 480);
afterglow.renderOrder = 2;
streak.renderOrder = 3;
spark.renderOrder = 4;
const reflection = add(optics, new THREE.PointLight(0xffb148, 0, 1.8));
function amplify(phase, distance) {
  const approach = clamp(1 + phase);
  const out = clamp((phase - amplifyAt) / (1 - amplifyAt));
  // Keep the pulse in frame on the far side instead of accelerating it offscreen.
  const progress = 0.037 + 0.268 * approach + 0.195 * clamp(phase / amplifyAt) + 0.32 * out;
  const gain = smoothstep(amplifyAt - 0.05, amplifyAt + 0.055, phase);
  const flash = Math.exp(-(((phase - amplifyAt) / 0.058) ** 2));
  spark.position.copy(through.getPointAt(progress));
  // Project a small core and a soft halo even as the camera pulls back.
  spark.scale.setScalar(distance * (0.0046 + 0.0052 * gain + 0.0025 * flash));
  spark.material.color.setRGB(1, 0.59 + gain * 0.4, 0.09 + gain * 0.75);
  halo.material.opacity = 0.45 + 0.55 * gain;
  const segment = Math.round(progress * 480);
  const first = Math.max(0, segment - Math.round(7 + gain * 48));
  streak.geometry.setDrawRange(first * 48, (segment - first) * 48);
  afterglow.geometry.setDrawRange(first * 48, (segment - first) * 48);
  streak.material.opacity = 0.46 + gain * 0.54;
  afterglow.material.opacity = 0.06 + gain * 0.28;
  reflection.position.copy(spark.position);
  reflection.position.y += 0.22;
  reflection.intensity = 0.072 + gain * 1.4;
  lamp.emissiveIntensity = 0.06 + flash * 1.8;
  underLight.intensity = 0.02 + flash * 1.18;
}
const underLight = add(repeater, new THREE.PointLight(0xffab57, 0.1, 1.18), 0, 0.15, 0.63);
add(repeater, new THREE.PointLight(0x81d5ff, 0.41, 2.25), -0.74, 0.3, 1.05);
const siltPositions = [];
for (let i = 0; i < 850; i++) siltPositions.push(rng() * 25 - 12.5, rng() * 7 - 1.3, rng() * 14 - 9);
const siltGeo = new THREE.BufferGeometry();
siltGeo.setAttribute("position", new THREE.Float32BufferAttribute(siltPositions, 3));
const silt = add(
  deep,
  new THREE.Points(
    siltGeo,
    new THREE.PointsMaterial({
      map: bloom,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
      size: 0.057,
      color: 0xceffff,
    }),
  ),
);
const waterFog = new THREE.FogExp2(0x123649, 0.075);

// Frame by measured pixel radius or lens distance. The principal point shifts
// independently of the camera's aim, keeping a round limb in both formats.
function frame(z, x, y, fov = 32) {
  camera.position.set(0, 0, z);
  camera.rotation.set(0, 0, 0);
  camera.fov = fov;
  camera.setViewOffset(st.W, st.H, st.W / 2 - x, st.H / 2 - y, st.W, st.H);
}
// Interpolate in log distance to keep lens travel even across changes in scale.
// The moving target is recomputed from the geometry on every seek.
function dolly(point, distance, amount, direction = V(0, 0, 1)) {
  const z = camera.position.z;
  const focus = point.clone().multiplyScalar(smoothstep(0, 0.76, amount));
  const offset = V(0, 0, 1).lerp(direction, amount).normalize();
  camera.position.copy(focus).addScaledVector(offset, z * (distance / z) ** amount);
  camera.lookAt(focus);
}
function globe(r, x, y, lon, lat, roll) {
  const focal = st.H / (2 * Math.tan(16 * rad));
  frame(R * Math.hypot(1, focal / r), x, y);
  earth.rotation.set(lat * rad, -lon * rad, roll * rad, "ZXY");
}
const devices = makeDevices({
  scene,
  st,
  group,
  paint,
  ink,
  solid,
  box,
  bead,
  tube,
  glint,
  canvas,
  texture,
  V,
});
const fiber = makeFiber({ scene, camera, group, bead, glint, solid, ink, V });
const harbour = makeHarbour(canvas);
const swimmer = bead(repeater, signal, 0.062);
glint(swimmer, 0xffc154, 0.89);
add(swimmer, new THREE.PointLight(0xffb363, 1.1, 1.44));
const district = makeDistrict({
  scene,
  camera,
  st,
  frame,
  group,
  solid,
  bead,
  glint,
  barrel,
  collar,
  tube,
  paint,
  ink,
  V,
  steel,
  copper,
  rubber,
  ball,
});

function shoot(shot, u, time, openingCable = false) {
  const { W, H, isPortrait: p } = st;
  const ease = 0.33 * u + 0.67 * smoothstep(0, 1, u);
  planet.visible = shot === "atlas";
  district.city.visible = shot === "district";
  cable.visible = shot === "cutaway";
  optics.visible = shot === "approach" || shot === "boost";
  deep.visible = optics.visible || shot === "dive";
  swimmer.visible = shot === "dive";
  scene.fog = deep.visible ? waterFog : null;
  key.castShadow = deep.visible || cable.visible || district.city.visible || shot === "wifi";
  key.color.set(deep.visible ? 0xb9ecff : 0xfff6e8);
  key.intensity = deep.visible ? 4.45 : 2.61;
  rim.position.set(4.4 - 4.7 * ease, deep.visible ? 3.7 : 2.3, -6.8);
  rim.intensity = deep.visible ? 5.4 : 4.6;
  fill.intensity = deep.visible ? 0.57 : 0.72;
  scene.environmentIntensity = deep.visible ? 0.46 : 0.84;
  if (shot === "send" || shot === "receive") {
    rim.position.set(4.7 - 8 * ease, 1.8, 3.4);
    rim.intensity = 3.3;
  }
  rim.color.set(shot === "receive" ? 0xffbd86 : 0xb9deff);
  devices.pose(shot, u, time);
  switch (shot) {
    case "send":
    case "receive": {
      const start = shot === "send";
      const push = start ? smoothstep(0.784, 1.06, u) : smoothstep(0.39, 0.86, u);
      const d = (p ? 20.32 : start ? 13.66 : 12.75) - 0.84 * ease;
      const anchor = start ? V(-0.41, -0.16, 0.173) : V(0, -0.04, 0.173);
      const x = p ? 0.468 - (start ? 0 : 0.023 * push) : 0.715 - (start ? 0.21 * push : 0.025 * push);
      const y = p ? 0.435 : start ? 0.41 : 0.444;
      if (cover) frame(p ? 20.12 : 12.28, W * (p ? 0.51 : 0.724), H * (p ? 0.512 : 0.487));
      else frame(d, W * x, H * (y + push * 0.044));
      dolly(devices.phone.localToWorld(anchor), start ? 2.7 : p ? 13.65 : 9.7, push);
      break;
    }
    case "dive": {
      const d = (p ? 6.4 : 4.9) - 1.2 * ease + 4.3 * (1 - smoothstep(0, 0.48, u));
      const k = 0.52 - 0.36 * ease;
      const focus = repeater.position.clone().add(cableRun.getPointAt(k));
      const elevation = 1.18 - 0.91 * ease;
      frame(d, W * (p ? 0.47 : 0.5), H * (p ? 0.456 : 0.57), 41);
      camera.position.copy(focus).add(V(d * 0.49, d * Math.sin(elevation), d * Math.cos(elevation)));
      camera.lookAt(focus);
      camera.rotateZ(p ? 0.67 - 0.37 * u : 0.18 - 0.29 * u);
      silt.position.set(0.3 * u, 0.8 * u, 0);
      swimmer.position.copy(cableRun.getPointAt(0.76 - 0.754 * u)).add(V(0, 0.13, 0.07));
      lamp.emissiveIntensity = 0.42;
      underLight.intensity = 0.04;
      waterFog.density = 0.64 / d;
      break;
    }
    case "wifi": {
      const push = smoothstep(0.79, 1.03, u);
      frame((p ? 17.65 : 10.75) - 1.16 * ease, W * (p ? 0.455 : 0.5), H * (p ? 0.409 : 0.495), 35);
      dolly(devices.signal.getWorldPosition(V()), 1.22, push, V(-0.66, 0.22, 0.71));
      break;
    }
    case "district":
      district.pose(u, time);
      break;
    case "cutaway": {
      const enter = 1 - smoothstep(-0.025, 0.205, u);
      const zoom = smoothstep(0.744, 1.023, u);
      frame(
        p ? 18.6 - 2.91 * ease : 10.98 - 1.94 * ease,
        W * (p ? 0.472 : 0.5),
        H * (p ? 0.411 + zoom * 0.042 : 0.49),
      );
      openCable(u, p);
      if (openingCable) {
        const yaw = cover ? 0.68 : 0.33 + 0.245 * time;
        const roll = cover ? (p ? 0.36 : 0.142) : (p ? 0.238 : -0.038) + 0.042 * time;
        const distance = cover ? (p ? 14.52 : 10.7) : (p ? 21.4 : 19.1) - time * 0.72;
        const x = cover ? (p ? 0.58 : 0.499) : p ? 0.63 : 0.46;
        const y = cover ? (p ? 0.766 : 0.81) : (p ? 0.836 : 0.745) - 0.016 * time;
        frame(distance, W * x, H * y);
        cable.rotation.set(-0.11, yaw, roll, "ZYX");
        cable.position.set(0.51, 0, 0);
      }
      const strand = fibers[1].path;
      if (enter > 0) {
        dolly(cable.localToWorld(strand.getPointAt(0.09)), 1.5, enter);
      } else if (zoom > 0) {
        const point = fibers[1].head.getWorldPosition(V());
        const back = V(-0.92, 0.22, 0.34).transformDirection(cable.matrixWorld);
        dolly(point, 0.33, zoom, back);
      }
      break;
    }
    case "fiber":
    case "fade":
      frame(1, W * (p ? 0.472 : 0.5), H * (p ? 0.452 : 0.47), p ? 87 : 66);
      break;
    case "approach":
    case "boost": {
      // One continuous tracking shot from the dim incoming strand to the bright exit.
      const phase = shot === "approach" ? u - 1 : u;
      const follow = clamp(phase + 1);
      const centre = smoothstep(-0.15, amplifyAt - 0.05, phase);
      const exit = smoothstep(amplifyAt + 0.034, 1.06, phase);
      const lift = smoothstep(0.89, 1.06, phase);
      const d =
        (p
          ? 5.2 + 7.2 * follow + 4.5 * centre + 2.8 * exit
          : 4.1 + 3.3 * follow + 1.3 * centre + 1.9 * exit) *
        (1 + 1.21 * lift);
      const az = 0.19 - 0.24 * centre - 0.16 * exit;
      const el = 0.6 - 0.37 * follow + 0.09 * exit + 1.18 * lift;
      frame(d, W * (p ? 0.47 : 0.5), H * (p ? 0.445 : 0.51));
      const x = -7.58 + 5.11 * follow + 2.47 * centre + 2.9 * exit;
      const y = -0.83 + 0.45 * smoothstep(-0.5, 0.33, phase) - 0.34 * exit;
      camera.position.set(
        x + d * Math.sin(az) * Math.cos(el),
        d * Math.sin(el) + y,
        d * Math.cos(az) * Math.cos(el),
      );
      camera.lookAt(x, y, 0);
      camera.rotateZ(p ? -0.52 - 0.13 * centre : -0.035 - 0.08 * exit);
      silt.position.set(0.74 * phase, phase * 0.42, 0);
      rim.position.x = 3.2 - 2.6 * phase;
      key.intensity = 2.9;
      scene.environmentIntensity = 0.32;
      amplify(phase, d);
      waterFog.density = (0.53 + 1.42 * lift) / d;
      break;
    }
    case "atlas": {
      const lift = 1 - smoothstep(-0.08, 0.19, u);
      const land = smoothstep(0.79, 1.035, u);
      globe(
        ((p ? 620 : 1030) - (p ? 177 : 376) * ease) * (1 + 3 * lift ** 2 + 2.75 * land ** 2),
        W * (p ? 0.47 : 0.5),
        H * (p ? 0.445 : 0.535),
        -43 + 9 * ease + land * 34,
        47 - 11 * ease + 15.5 * land,
        (p ? 27 - 10 * u : 6 - 9 * u) * (1 - land),
      );
      updateRoutes(u);
      break;
    }
  }
  const glassTime = shotsByName.fiber.seconds;
  const fadeTime = shotsByName.loss.seconds * exitGlassAt;
  const elapsed = shot === "fade" ? glassTime + u * fadeTime : time;
  fiber(shot === "fiber" || shot === "fade", elapsed / (glassTime + fadeTime), shot === "fade" ? u : 0);
  renderer.render(scene, camera);
}

// A continuous slate sweep outside the model, with a brighter pool of light
// behind the cutaway. The ocean shot adds suspended matter and overhead shafts.
const grain = canvas(384, 384, (g, w, h) => {
  const im = g.createImageData(w, h);
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = im.data[i + 1] = im.data[i + 2] = rng() > 0.5 ? 255 : 0;
    im.data[i + 3] = rng() * 7;
  }
  g.putImageData(im, 0, 0);
});
function backdrop(shot, u) {
  const { W, H, ctx: c } = st;
  if (shot === "send" || shot === "receive") return harbour(st, shot === "receive", u);
  const x = W * (0.49 + 0.1 * u),
    y = H * (deep.visible ? 0.04 : 0.4);
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.72);
  const palette = district.city.visible
    ? ["#346285", "#14354e", "#061423"]
    : deep.visible
      ? ["#448598", "#15394e", "#061524"]
      : shot === "cutaway"
        ? ["#51677e", "#2b3c52", "#101b2a"]
        : ["#354961", "#17283b", "#080f1c"];
  palette.forEach((s, i) => g.addColorStop(i / 2, s));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  if (deep.visible) {
    c.save();
    c.globalCompositeOperation = "screen";
    c.transform(1, 0, -0.35, 1, W * 0.07, 0);
    for (let i = 0; i < 9; i++) {
      const pos = W * (0.05 + i * 0.15 + 0.046 * Math.sin(u * 2 + i * 3));
      const shaft = c.createLinearGradient(pos, 0, pos + W * 0.1, 0);
      shaft.addColorStop(0, "#9bdcff00");
      shaft.addColorStop(0.53, "#9bdcff12");
      shaft.addColorStop(1, "#9bdcff00");
      c.fillStyle = shaft;
      c.fillRect(pos, 0, W * 0.1, H);
    }
    c.restore();
  }
}
const bubbleRng = createRng(220);
const bubbles = Array.from({ length: 92 }, () => ({
  x: bubbleRng(),
  y: bubbleRng(),
  phase: TAU * bubbleRng(),
  depth: bubbleRng(),
}));

// The waterline sweeps past the lens between the send tap and the sea floor.
function plunge(t) {
  if (t < 1.16 || t >= 3) return;
  const { W, H, ctx: c } = st;
  const k = smoothstep(1.16, 1.4, t);
  c.save();
  if (t < 1.68) {
    const h = H * (1.1 - 1.28 * k);
    const water = c.createLinearGradient(0, h - 120, 0, h + H * 0.52);
    water.addColorStop(0, "#146d9100");
    water.addColorStop(0.26, "#8ce1f4");
    water.addColorStop(0.43, "#177e9d");
    water.addColorStop(1, "#0d384c");
    c.globalAlpha = 1 - smoothstep(1.4, 1.68, t);
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W + 15; x += 15)
      c.lineTo(x, h + 35 * Math.sin(x * 0.011 + 9 * t) + 12 * Math.sin(x * 0.029 + 13 * t));
    c.lineTo(W, H);
    c.closePath();
    c.fillStyle = water;
    c.fill();
  }
  c.globalCompositeOperation = "screen";
  for (const { x, y, depth, phase } of bubbles) {
    const p = (t - 1.21) * (0.62 + depth * 0.45) + y;
    const r = 1.8 + depth ** 4 * 17;
    const a = x * W + 32 * Math.sin(phase + 6 * t);
    const b = H * (1.16 - p);
    c.globalAlpha = 0.66 * smoothstep(1.24, 1.51, t) * (1 - smoothstep(1.75, 2.88, t));
    c.lineWidth = 1 + r * 0.086;
    c.beginPath();
    c.ellipse(a, b, r, r * 0.89, 0, 0, TAU);
    c.strokeStyle = "#94ddef82";
    c.stroke();
    c.beginPath();
    c.arc(a, b, r * 0.68, 3.57, 4.93);
    c.strokeStyle = "#e5ffff";
    c.stroke();
  }
  c.restore();
}

// Keep the caption sharp over the brief optical transitions.
function transition(t) {
  const { W, H, isPortrait: p, ctx: c } = st;
  const joins = [
    ["district", 0.116, "#ffc866", 0.41],
    ["cutaway", 0.138, "#ffcd74", 0.44],
    ["fiber", 0.152, "#ffae42", 0.72],
    ["atlas", 0.219, "#103749", 0.97],
    ["receive", 0.192, "#ffd497", 0.63],
  ];
  for (const [cue, duration, color, amount] of joins) {
    const delta = Math.abs(t - shotsByName[cue].start);
    if (delta >= duration) continue;
    c.save();
    const x = W * (p ? 0.47 : 0.5);
    const y = H * (p ? 0.45 : 0.49);
    const k = 1 - smoothstep(0, duration, delta);
    const light = c.createRadialGradient(x, y, 1, x, y, (0.28 + k * 0.53) * Math.max(W, H));
    light.addColorStop(0, "#ffffdf");
    light.addColorStop(0.31, color);
    light.addColorStop(1, color + "00");
    c.globalCompositeOperation = cue === "atlas" ? "source-over" : "screen";
    c.globalAlpha = k * amount;
    c.fillStyle = cue === "atlas" ? color : light;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
}
function finish(shot) {
  const { ctx: c, W, H } = st;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#030e1f52");
  g.addColorStop(0.26, "#07122000");
  g.addColorStop(0.73, "#05132200");
  g.addColorStop(1, "#020915de");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  if ((shot === "send" || shot === "receive") && !st.isPortrait) {
    const lift = c.createLinearGradient(0, 0, W * 0.51, 0);
    lift.addColorStop(0, "#091629c1");
    lift.addColorStop(0.72, "#09162977");
    lift.addColorStop(1, "#09162900");
    c.fillStyle = lift;
    c.fillRect(0, 0, W, H);
  }
  c.fillStyle = c.createPattern(grain, "repeat");
  c.fillRect(0, 0, W, H);
}
function screen(point) {
  const v = point.clone().project(camera);
  return [((v.x + 1) * st.W) / 2, ((1 - v.y) * st.H) / 2];
}
const sans = st.fontFamily;
function type(str, x, y, size, opts = {}) {
  return st.drawText(str, x, y, {
    family: sans,
    align: "center",
    weight: 600,
    size,
    color: "#f7f9fc",
    shadowColor: "rgba(2,10,21,.82)",
    shadowBlur: 10,
    maxWidth: st.safe.w - 32,
    role: "label",
    ...opts,
  });
}
function leader(str, anchor, x, y, width, alpha = 1) {
  if (alpha <= 0) return;
  const { ctx: c, isPortrait: p } = st;
  const [a, b] = screen(anchor);
  const bottom = y > b;
  const lineY = y + (bottom ? (p ? -51 : -43) : 17);
  c.save();
  c.globalAlpha = alpha;
  c.beginPath();
  c.moveTo(a, b);
  c.lineTo(x, lineY);
  c.moveTo(x - 27, lineY);
  c.lineTo(x + 27, lineY);
  c.strokeStyle = "#091b2b9c";
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = "#edf7fa";
  c.lineWidth = 1.7;
  c.stroke();
  c.beginPath();
  c.arc(a, b, 5.5, 0, TAU);
  c.fillStyle = "#ffbe6a";
  c.fill();
  c.stroke();
  c.restore();
  if (alpha > 0)
    type(str, x, y, p ? 42 : 35, {
      maxWidth: width,
      alpha,
      letterSpacing: 0,
      strokeWidth: 4,
      strokeColor: "#0a1c32c9",
    });
}
function lettering(t, act, shot, u) {
  const { W, H, safe: s, isPortrait: p } = st;
  const cx = W * (p ? 0.47 : 0.5),
    tx = p ? cx : s.left + 87;
  const lift = 17 * (1 - smoothstep(0, 0.22, u));
  const heading = {
    align: p ? "center" : "left",
    weight: 700,
    role: "headline",
    maxWidth: p ? s.w - 88 : W * 0.42,
    alpha:
      shot === "send"
        ? 1 - smoothstep(0.69, 0.806, u)
        : shot === "receive" && p
          ? 1 - smoothstep(0.412, 0.54, u)
          : 1,
  };
  switch (shot) {
    case "send": {
      const dy = cover && p ? 84 : 0;
      type(
        "Wi-Fi",
        tx,
        (p ? s.top + 88 + dy : H * (cover ? 0.318 : 0.407)) + lift,
        cover ? (p ? 149 : 187) : p ? 109 : 156,
        { ...heading, color: "#ffcb78" },
      );
      type(
        "dưới biển?",
        tx,
        (p ? s.top + (cover ? 224 : 198) + dy : H * (cover ? 0.479 : 0.55)) + lift,
        cover ? (p ? 119 : 122) : p ? 94 : 116,
        heading,
      );
      break;
    }
    case "wifi":
      leader(
        "Bộ phát Wi-Fi",
        devices.router.localToWorld(V(0.45, 0.29, -0.13)),
        W * (p ? 0.695 : 0.742),
        H * (p ? 0.267 : 0.208),
        W * (p ? 0.336 : 0.28),
        smoothstep(0.14, 0.33, u) * (1 - smoothstep(0.704, 0.798, u)),
      );
      break;
    case "district":
      leader(
        "Cáp ngầm",
        district.anchor(),
        W * (p ? 0.57 : 0.615),
        H * (p ? 0.428 : 0.59),
        W * 0.31,
        smoothstep(0.3, 0.37, u) * (1 - smoothstep(0.626, 0.695, u)),
      );
      break;
    case "cutaway": {
      // Let the eye travel from the steel sleeve to the much smaller glass core.
      type("Cáp quang biển", p ? W * 0.39 : s.left + 30, s.top + (p ? 92 : 69), p ? 71 : 67, {
        ...heading,
        color: "#ffda92",
        alpha: smoothstep(0.048, 0.136, u) * (1 - smoothstep(0.38, 0.51, u)),
      });
      const steelLabel = smoothstep(0.116, 0.17, u) * (1 - smoothstep(0.329, 0.397, u));
      const fiberLabel = smoothstep(0.365, 0.44, u) * (1 - smoothstep(0.708, 0.766, u));
      leader(
        "Sợi thủy tinh",
        cable.localToWorld(fibers[1].path.getPointAt(p ? 0.051 : 0.102)),
        W * (p ? 0.63 : 0.207),
        H * (p ? 0.565 : 0.321),
        W * (p ? 0.48 : 0.32),
        fiberLabel,
      );
      leader(
        "Giáp thép",
        armor.localToWorld(V(0.31, 0.53, 0.77)),
        W * (p ? 0.226 : 0.68),
        H * (p ? 0.265 : 0.184),
        W * (p ? 0.345 : 0.256),
        steelLabel,
      );
      break;
    }
    case "fiber":
      type("Xung sáng", p ? cx : s.left + 30, s.top + (p ? 131 : 95) + lift, p ? 92 : 79, {
        ...heading,
        alpha: smoothstep(0.1, 0.248, u) * (1 - smoothstep(0.884, 0.97, u)),
        color: "#fff2c1",
      });
      break;
    case "boost":
      leader(
        "Bộ khuếch đại",
        repeater.localToWorld(V(-0.17, 0.516, 0.232)),
        W * (p ? 0.37 : 0.495),
        H * (p ? 0.227 : 0.205),
        s.w * 0.74,
        smoothstep(0.186, 0.312, u) * (1 - smoothstep(0.602, 0.705, u)),
      );
      break;
    case "atlas": {
      const show = smoothstep(0.08, 0.223, u) * (1 - smoothstep(0.774, 0.88, u));
      if (!p)
        type("ĐẠI TÂY DƯƠNG", cx, H * 0.532, 29, {
          weight: 600,
          letterSpacing: 5,
          color: "#d7f1ff",
          alpha: 0.9 * show,
        });
      leader(
        "New York",
        hubs[0].getWorldPosition(V()),
        W * (p ? 0.295 : 0.24),
        H * (p ? 0.628 : 0.701),
        W * 0.32,
        show,
      );
      leader(
        "Luân Đôn",
        hubs[1].getWorldPosition(V()),
        W * (p ? 0.634 : 0.755),
        H * (p ? 0.222 : 0.192),
        W * 0.32,
        show * smoothstep(0.242, 0.413, u),
      );
      break;
    }
    case "receive": {
      const ty = p ? s.top + 103 : H * 0.391;
      type("Luân Đôn", tx, ty + lift, p ? 86 : 102, heading);
      const k = smoothstep(0.052, 0.153, u) * heading.alpha;
      const offset = p ? -107 : 0;
      type("Đã nhận", tx + offset, ty + (p ? 88 : 104), p ? 55 : 66, {
        ...heading,
        weight: 500,
        color: "#ffe1a7",
        alpha: k,
      });
      const c = st.ctx;
      c.save();
      c.globalAlpha = k;
      c.translate(tx + (p ? 44 : 294), ty + (p ? 64 : 77));
      c.scale(k, k);
      c.lineCap = c.lineJoin = "round";
      c.strokeStyle = "#66edd8";
      c.lineWidth = 8;
      for (const x of [0, 24]) {
        c.beginPath();
        c.moveTo(x, -1);
        c.lineTo(x + 16, 15);
        c.lineTo(x + 51, -21);
        c.stroke();
      }
      c.restore();
      break;
    }
  }
  if (cover) return;
  const { captions, lines: fullLines } = plan.cues[act];
  const cue = captions.find((c) => t >= c.start && t < c.end);
  const ctx = st.ctx;
  // Leave room for platform controls along the right and the bottom of vertical video.
  const bottom = p ? Math.min(s.bottom, H * 0.735) : s.bottom - 20;
  const shade = ctx.createLinearGradient(0, bottom - (p ? 221 : 178), 0, H);
  shade.addColorStop(0, "rgba(3,13,26,0)");
  if (shot === "send" && p) {
    shade.addColorStop(0.195, "rgba(3,13,26,.63)");
    shade.addColorStop(0.299, "rgba(3,13,26,.66)");
    shade.addColorStop(0.485, "rgba(3,13,26,.05)");
  } else shade.addColorStop(p ? 0.267 : 0.68, "rgba(3,13,26,.59)");
  shade.addColorStop(1, "rgba(3,13,26,.76)");
  ctx.save();
  if (shot === "receive") ctx.globalAlpha = 1 - smoothstep(0.43, 0.55, u);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  if (cue) {
    const lines = p && captions.length === 1 ? fullLines : [cue.text];
    const alpha = smoothstep(cue.start, cue.start + 0.13, t) * (1 - smoothstep(cue.end - 0.12, cue.end, t));
    lines.forEach((line, i) =>
      type(line, cx, bottom - (lines.length - 1 - i) * 73, p ? 55 : 48, {
        alpha,
        weight: p ? 700 : 600,
        maxWidth: p ? Math.min(826, s.w) : s.w - 32,
        color: (p && i === 1) || cue === captions[1] ? "#ffda92" : "#f7f9fc",
        role: "caption",
        strokeColor: "#06111ebe",
        strokeWidth: p ? 4 : 2,
      }),
    );
  }
}
// The cover and the live opening share the split waterline. Render each
// subject with its own camera to keep both the phone and the fibers in focus.
function belowSurface(u) {
  const { ctx: c, W, H, isPortrait: p } = st;
  const k = cover ? 0 : u;
  const level = H * (cover ? (p ? 0.623 : 0.609) : (p ? 0.651 : 0.653) - 0.038 * k);
  const slope = cover || p ? -0.041 : 0.063;
  c.save();
  c.beginPath();
  for (let x = -4; x < W + 5; x += 4) {
    const wave =
      14 * Math.sin(0.009 * x + 1 + 4.6 * k) +
      6 * Math.sin(0.021 * x - 5 * k) +
      3 * Math.sin(0.064 * x + 8 * k);
    c.lineTo(x, level + wave + slope * (x - W / 2));
  }
  c.lineTo(W + 6, H);
  c.lineTo(-6, H);
  c.closePath();
  c.strokeStyle = "#d8ffff";
  c.lineWidth = 4;
  c.stroke();
  c.clip();
  const water = c.createLinearGradient(0, level - 78, 0, H);
  for (const [stop, color] of [
    [0, "#b1fbff"],
    [0.17, "#177c9b"],
    [0.48, "#063c60"],
    [1, "#031024"],
  ])
    water.addColorStop(stop, color);
  c.fillStyle = water;
  c.fillRect(0, 0, W, H);
  for (const { x, y, depth } of bubbles) {
    c.fillStyle = "#bdfcff0a";
    c.beginPath();
    c.moveTo(x * W, level - 80);
    c.lineTo(x * W + depth * 40, level - 80);
    c.lineTo(x * W - 231, H);
    c.fill();
    c.strokeStyle = "#c3f6ff76";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(
      x * W + 12 * Math.sin(6 * k) * depth,
      level + y * (H - level) - k * 131 * depth,
      1 + depth ** 3 * 8,
      0,
      TAU,
    );
    c.stroke();
  }
  shoot("cutaway", cover ? 0.584 : 0.53 + 0.102 * k, k, true);
  c.drawImage(renderer.domElement, 0, 0);
  c.restore();
}
st.start((t) => {
  if (cover) t = 0.63;
  const act = Math.max(
    0,
    plan.cues.findLastIndex((cue) => cue.start <= t),
  );
  const { start, end } = plan.cues[act];
  const time = t - start;
  const underwater = act === 0 && time >= 1.4;
  let shot = underwater ? "dive" : plan.cues[act].shot;
  let u = clamp(underwater ? (time - 1.4) / (end - start - 1.4) : time / (act === 0 ? 1.4 : end - start));
  if (shot === "loss") {
    // The cut back to the seabed falls in the pause before the second question.
    shot = u < exitGlassAt ? "fade" : "approach";
    u = u < exitGlassAt ? u / exitGlassAt : (u - exitGlassAt) / (1 - exitGlassAt);
  }
  shoot(shot, u, time);
  backdrop(shot, u);
  st.ctx.drawImage(renderer.domElement, 0, 0, st.W, st.H);
  finish(shot);
  if (shot === "send") belowSurface(u);
  plunge(t);
  transition(t);
  lettering(t, act, shot, u);
});
