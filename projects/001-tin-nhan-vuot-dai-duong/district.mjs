import * as T from "three";
import { createRng, smoothstep, TAU } from "/core/runtime/motion.js";

// Animated cross section of the Atlantic at the seaward end of the duct.
// The crest and the front sheet use the same edge, even as the soil drops.
function shoreline(parent, solid, paint, V) {
  const width = 9,
    depth = 5,
    n = 96;
  const surface = new T.PlaneGeometry(width, depth, n, 50).rotateX(-Math.PI / 2);
  const face = new T.PlaneGeometry(width, 1, n, 1);
  const top = solid(
    parent,
    surface,
    paint(0x0d86a9, 0.16, 0.33, { side: T.DoubleSide }),
    4.2 + width / 2,
    0,
    0,
  );
  top.castShadow = false;
  const side = solid(
    parent,
    face,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 vUv;
    void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv;
    void main(){
      float w=vUv.y;
      vec3 col=mix(vec3(.014,.104,.19),vec3(.13,.66,.76),pow(w,3.5));
      float crest=smoothstep(.973,.997,w);
      gl_FragColor=vec4(col+crest*vec3(.45,.47,.38),.35+.35*w*w+.28*crest);
    }`,
    }),
    4.2 + width / 2,
    0,
    depth / 2,
  );
  const shore = new T.PlaneGeometry(depth, 1, 50, 1).rotateY(-Math.PI / 2);
  solid(parent, shore, side.material, 4.2, 0, 0);
  const positions = surface.attributes.position,
    boundary = shore.attributes.position,
    edge = face.attributes.position;
  const floor = solid(
    parent,
    new T.BoxGeometry(width, 0.47, depth),
    paint(0x1a425a, 0, 0.8),
    4.2 + width / 2,
    -0.92,
    0,
  );
  const run = V();
  return (t, lift, drop) => {
    const sea = 0.36 * lift - 0.015;
    floor.position.y = -0.834 + drop;
    top.position.y = sea;
    for (let i = 0; i < positions.count; i++) {
      run.fromBufferAttribute(positions, i);
      const x = run.x,
        z = run.z;
      const wave =
        0.047 * Math.sin(4 * x + 3.7 * z - 3.3 * t) +
        0.028 * Math.cos(6 * z - 2 * x + 2.7 * t) +
        0.011 * Math.sin(17 * z + 9 * x - 5 * t);
      positions.setY(i, wave);
      if (i % (n + 1) === 0) {
        const j = i / (n + 1);
        boundary.setY(j, sea + wave);
        boundary.setY(j + 51, floor.position.y + 0.22);
      }
      if (i >= positions.count - n - 1) {
        const j = i - (positions.count - n - 1);
        edge.setY(j, sea + wave);
        edge.setY(j + n + 1, floor.position.y + 0.22);
      }
    }
    positions.needsUpdate = edge.needsUpdate = boundary.needsUpdate = true;
    surface.computeVertexNormals();
  };
}

// Architecture and utility racks adapted from styles/civic-infra-exploded (#106).
// Geometry is local to the three moving layers. Repeating windows, trees and
// road markings are batched once and travel with their respective parent.
export function makeDistrict({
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
}) {
  const rng = createRng(126307);
  const graphite = paint(0x24374c, 0.35, 0.43);
  const lit = (color) => paint(color, 0.13, 0.48);
  const flat = ink;
  const city = group(scene),
    ground = group(city),
    road = group(city),
    services = group(city);
  const concrete = lit(0xc1d5d4),
    ivory = lit(0xffedd1),
    blue = lit(0x2192a9),
    navy = lit(0x16384c);
  const windowBlue = paint(0x1b536e, 0.48, 0.22),
    lamp = flat(0xffd792),
    red = lit(0xe95d2b);
  const cornice = lit(0x88a7a9),
    roof = lit(0x234758),
    pane = paint(0x347590, 0.52, 0.19);
  const asphalt = lit(0x344b59),
    sand = lit(0xb98a62),
    soil = lit(0x674c43),
    shrub = lit(0x32856b);
  const batches = new Map(),
    cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(1, 1, 1, 16);
  const temp = new T.Object3D();
  function instance(parent, geo, mat, x, y, z, w, h, d) {
    const key = [parent.id, geo.id, mat.id].join("/");
    if (!batches.has(key)) batches.set(key, { parent, geo, mat, matrices: [] });
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    batches.get(key).matrices.push(temp.matrix.clone());
  }
  function box(parent, mat, x, y, z, w, h, d) {
    instance(parent, cube, mat, x, y, z, w, h, d);
  }
  function post(parent, mat, x, y, z, r, h) {
    instance(parent, cylinder, mat, x, y, z, r, h, r);
  }
  box(ground, soil, 0, -1.08, 0, 8.4, 0.49, 5);
  box(ground, sand, 0, -0.81, 0, 8.4, 0.1, 5);
  const aggregate = paint(0x604f44, 0, 0.97);
  box(ground, aggregate, 0, -0.68, 0, 8.4, 0.16, 5);
  const gravel = createRng(331);
  const rock = new T.IcosahedronGeometry(1, 0);
  for (let k = 0; k < 750; k++) {
    const r = 0.014 + 0.068 * gravel();
    const x = 8.29 * gravel() - 4.145;
    const z = 4.86 * gravel() - 2.43;
    instance(ground, rock, gravel() < 0.64 ? soil : sand, x, -0.601, z, r, r * 0.57, r * 0.74);
  }
  box(ground, soil, 0, -0.897, 0, 8.42, 0.053, 5.02);
  box(ground, sand, 0, -1.305, 0, 8.41, 0.053, 5.01);
  for (let i = 0; i < 105; i++) {
    box(
      ground,
      rng() < 0.52 ? sand : graphite,
      rng() * 8.28 - 4.14,
      -1.24 + 0.31 * rng(),
      2.505,
      0.03 + rng() * 0.094,
      0.03,
      0.012,
    );
  }
  box(road, concrete, 0, -0.01, 0, 8.4, 0.25, 5);
  box(road, graphite, 0, -0.141, 0, 8.37, 0.052, 4.97);
  box(road, asphalt, 0, 0.13, 0.94, 8.39, 0.064, 1.36);
  box(road, asphalt, 1.55, 0.127, 0, 1.17, 0.064, 4.99);
  for (const [x, w] of [
    [-1.62, 5.15],
    [3.17, 2.05],
  ]) {
    for (const z of [0.22, 1.66]) box(road, ivory, x, 0.155, z, w, 0.091, 0.076);
    for (const z of [0.34, 1.54]) box(road, concrete, x, 0.168, z, w, 0.012, 0.023);
  }
  for (let i = 0; i < 19; i++) {
    const x = -4 + i * 0.44;
    if (Math.abs(x - 1.55) > 0.62) box(road, cornice, x, 0.118, 2.07, 0.018, 0.012, 0.76);
  }
  for (let x = -4; x < 4.1; x += 0.48) {
    if (Math.abs(x - 1.55) > 0.78) box(road, ivory, x, 0.166, 0.94, 0.24, 0.012, 0.036);
  }
  for (let z = -2.3; z < 2.4; z += 0.45) {
    if (Math.abs(z - 0.94) > 0.86) box(road, ivory, 1.55, 0.166, z, 0.034, 0.012, 0.2);
  }
  for (let i = 0; i < 8; i++) {
    for (const x of [0.74, 2.36]) box(road, ivory, x, 0.17, 0.39 + i * 0.157, 0.23, 0.016, 0.075);
  }
  function tower(x, z, w, d, floors, facade) {
    const h = 0.32 * floors + 0.12;
    box(road, facade, x, 0.115 + h / 2, z, w, h, d);
    box(road, roof, x, 0.165, z, w + 0.03, 0.1, d + 0.03);
    const nx = Math.floor(w / 0.19),
      nz = Math.floor(d / 0.19);
    for (let j = 0; j < floors; j++) {
      const y = 0.34 + 0.32 * j;
      for (let i = 0; i < nx; i++) {
        const tint = rng();
        box(
          road,
          tint < 0.19 ? lamp : tint < 0.41 ? pane : windowBlue,
          x + w * ((i + 0.5) / nx - 0.5),
          y,
          z,
          (w / nx) * 0.7,
          0.186,
          d + 0.026,
        );
      }
      for (let i = 0; i < nz; i++) {
        box(
          road,
          rng() < 0.18 ? lamp : windowBlue,
          x,
          y,
          z + d * ((i + 0.5) / nz - 0.5),
          w + 0.016,
          0.177,
          (d / nz) * 0.7,
        );
      }
      if (j % 2 === 1 || floors < 4) box(road, cornice, x, y + 0.118, z, w + 0.055, 0.032, d + 0.055);
    }
    const entry = x + w * 0.21;
    box(road, navy, entry, 0.275, z + d * 0.5 + 0.02, 0.18, 0.275, 0.036);
    box(road, roof, entry, 0.44, z + d * 0.5 + 0.06, 0.31, 0.038, 0.14);
    box(road, ivory, x, h + 0.138, z, w + 0.046, 0.072, d + 0.046);
    box(road, asphalt, x, h + 0.18, z, w * 0.86, 0.026, d * 0.86);
    box(road, concrete, x - 0.08, h + 0.26, z, w * 0.42, 0.155, d * 0.51);
    for (const dz of [-0.116, 0.116]) {
      post(road, graphite, x - 0.08, h + 0.35, z + dz, 0.079, 0.039);
      post(road, steel, x - 0.08, h + 0.375, z + dz, 0.036, 0.016);
    }
    for (const s of [-1, 1]) {
      box(road, cornice, x + s * w * 0.48, h + 0.204, z, 0.038, 0.085, d);
      box(road, cornice, x, h + 0.204, z + s * d * 0.48, w, 0.085, 0.038);
    }
    if (floors > 6) {
      post(road, steel, x, h + 0.54, z, 0.022, 0.47);
      post(road, red, x, h + 0.79, z, 0.04, 0.07);
    }
  }
  tower(-3.4, -1.57, 0.99, 1.13, 5, ivory);
  tower(-2.04, -1.55, 1.13, 1.22, 9, blue);
  tower(-0.64, -1.67, 1.12, 1.08, 6, concrete);
  tower(0.46, -1.62, 0.68, 1.25, 4, red);
  tower(-3.18, -0.35, 1.51, 0.79, 2, concrete);
  tower(-1.49, -0.38, 1.36, 0.84, 3, ivory);
  tower(0.12, -0.4, 1.1, 0.8, 2, blue);
  // Low landing station with sawtooth cooling fins next to the shore light.
  box(road, ivory, 3.16, 0.59, -1.03, 1.65, 0.96, 1.96);
  box(road, navy, 3.16, 1.1, -1.03, 1.76, 0.11, 2.08);
  box(road, red, 3.16, 0.91, -1.03, 1.68, 0.14, 1.99);
  for (let k = 0; k < 6; k++) {
    box(road, windowBlue, 2.55 + k * 0.24, 0.48, -0.04, 0.16, 0.56, 0.05);
    box(road, steel, 2.64, 1.23, -1.7 + k * 0.245, 0.48, 0.17, 0.13);
  }
  // A water tank above the apartments and a striped light at the quay give
  // the close and wide views distinct landmarks.
  const origin = V(-3.275, 0.66, 0.105);
  box(road, navy, origin.x, origin.y, 0.057, 0.221, 0.228, 0.023);
  box(road, lamp, origin.x, origin.y, 0.071, 0.189, 0.191, 0.013);
  post(road, steel, origin.x, 0.387, 0.116, 0.039, 0.54);
  for (const x of [-0.76, -0.47]) for (const z of [-1.78, -1.49]) post(road, navy, x, 2.42, z, 0.022, 0.52);
  post(road, red, -0.615, 2.78, -1.635, 0.247, 0.46);
  for (const h of [2.61, 2.91]) post(road, navy, -0.615, h, -1.635, 0.259, 0.036);
  solid(road, new T.CylinderGeometry(0.022, 0.28, 0.15, 18), roof, -0.615, 3.085, -1.635);
  const lightX = 3.79,
    lightZ = 1.985;
  post(road, navy, lightX, 0.228, lightZ, 0.364, 0.21);
  for (let i = 0; i < 4; i++) {
    const base = 0.268 - 0.032 * i;
    solid(
      road,
      new T.CylinderGeometry(base - 0.032, base, 0.251, 24),
      i % 2 ? red : ivory,
      lightX,
      0.456 + 0.25 * i,
      lightZ,
    );
  }
  post(road, navy, lightX, 1.357, lightZ, 0.269, 0.09);
  post(road, lamp, lightX, 1.52, lightZ, 0.144, 0.265);
  for (let i = 0; i < 6; i++)
    post(
      road,
      navy,
      lightX + 0.155 * Math.cos((TAU * i) / 6),
      1.52,
      lightZ + 0.155 * Math.sin((TAU * i) / 6),
      0.013,
      0.26,
    );
  solid(road, new T.CylinderGeometry(0.052, 0.219, 0.184, 18), red, lightX, 1.714, lightZ);
  const lantern = bead(road, lamp, 0.051, lightX, 1.52, lightZ + 0.144);
  const beam = glint(lantern, 0xffb53e, 1.42);
  const taxi = paint(0xffad28, 0.35, 0.27);
  for (let k = 0; k < 9; k++) {
    const x = -3.88 + k * 0.84;
    if (Math.abs(x - 1.55) < 0.64) continue;
    post(road, soil, x, 0.34, 2.12, 0.048, 0.48);
    instance(road, ball, shrub, x, 0.66, 2.12, 0.189, 0.26 + 0.14 * rng(), 0.189);
    instance(road, ball, shrub, x - 0.104, 0.548, 2.14, 0.14, 0.164, 0.14);
    post(road, roof, x, 0.136, 2.12, 0.154, 0.04);
    post(road, steel, x + 0.31, 0.56, 1.82, 0.018, 0.88);
    box(road, steel, x + 0.31, 1.014, 1.698, 0.042, 0.042, 0.28);
    box(road, lamp, x + 0.31, 0.985, 1.573, 0.086, 0.051, 0.139);
  }
  const cars = [];
  for (let k = 0; k < 6; k++) {
    const car = group(road),
      body = [taxi, blue, ivory, red][k % 4];
    const direction = k % 2 ? -1 : 1;
    box(car, body, 0, 0.276, 0, 0.46, 0.119, 0.217);
    box(car, windowBlue, 0, 0.363, 0, 0.259, 0.093, 0.2);
    box(car, body, 0, 0.415, 0, 0.231, 0.021, 0.2);
    for (const side of [-1, 1]) {
      box(car, lamp, 0.231, 0.281, side * 0.072, 0.014, 0.036, 0.047);
      for (const x of [-0.142, 0.142]) {
        const wheel = solid(
          car,
          new T.CylinderGeometry(0.063, 0.063, 0.036, 12),
          rubber,
          x,
          0.226,
          side * 0.101,
        );
        wheel.rotation.x = TAU / 4;
      }
    }
    car.rotation.y = direction < 0 ? Math.PI : 0;
    car.position.z = k % 2 ? 0.59 : 1.28;
    cars.push({ car, direction, start: -3.49 + k * 1.385 });
  }
  for (const { parent, geo, mat, matrices } of batches.values()) {
    const batch = new T.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => batch.setMatrixAt(i, m));
    batch.castShadow = batch.receiveShadow = true;
    parent.add(batch);
  }

  // Duct banks and the optical trunk travel with the middle deck.
  for (const [z, r, mat] of [
    [0.52, 0.168, blue],
    [1.04, 0.128, copper],
    [1.52, 0.09, steel],
  ]) {
    const pipe = barrel(services, mat, -4.19, 4.19, r, r, 24);
    pipe.position.z = z;
    for (const s of [-1, 1]) {
      barrel(services, rubber, s * 4.19 - 0.012, s * 4.19 + 0.012, 0.74 * r, 0.74 * r, 24).position.z = z;
      collar(services, mat, s * 4.18, r * 0.91, 0.019).position.z = z;
    }
    for (let i = 0; i < 6; i++) collar(services, graphite, -3.8 + 1.52 * i, r, 0.024).position.z = z;
  }
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    const cradle = solid(services, cube, steel, x, -0.195, 1.24);
    cradle.scale.set(0.12, 0.06, 2.33);
    for (const z of [0.096, 2.385]) {
      const stud = solid(services, cylinder, graphite, x, 0.003, z);
      stud.scale.set(0.033, 0.45, 0.033);
    }
    const bridge = solid(services, cube, steel, x, 0.216, 1.24);
    bridge.scale.set(0.1, 0.05, 2.36);
  }

  // The pulse travels down the exposed riser and follows the same centreline as
  // the land cable, then descends below the water in the cutaway.
  const water = shoreline(city, solid, paint, V);
  const route = [
    [origin.x, 0, 0.116],
    [origin.x, 0, 0.65],
    [origin.x, 0, 1.63],
    [-2.99, 0, 2.05],
    [-2.25, 0, 2.12],
    [0.25, 0, 2.12],
    [2.97, 0, 2.12],
    [3.78, 0, 2.12],
    [4.25, -0.05, 2.12],
    [5.1, -0.43, 2.09],
    [6.73, -0.79, 1.96],
    [9, -1, 0.8],
    [13, -1, -2],
  ];
  const curve = new T.CatmullRomCurve3(route.map(([x, y, z]) => V(x, y, z)));
  const track = new T.CatmullRomCurve3(route.map(([x, y, z]) => V(x, y + 0.066, z + 0.118)));
  const amber = ink(0xf8962a);
  tube(services, rubber, curve, 0.148, 160, 24);
  tube(services, amber, track, 0.036, 160, 12);
  const trail = tube(services, ink(0xffec89), track, 0.052, 320, 10);
  for (const x of [-2.2, -0.83, 0.6, 2.02, 3.17, 3.76]) {
    collar(services, steel, x, 0.151, 0.024).position.set(x, 0, 2.12);
  }
  const riser = solid(city, cylinder, copper);
  const line = solid(city, cylinder, amber);
  bead(services, steel, 0.159, origin.x, 0, 0.116);
  const end = track.getPointAt(0);
  const core = ink(0xfffee4, { depthTest: false, depthWrite: false, transparent: true });
  const point = bead(city, core, 0.1);
  point.renderOrder = 4;
  glint(point, 0xff9d29, 1.45).material.depthTest = false;
  glint(point, 0xffdf81, 0.56).material.depthTest = false;
  const spill = new T.PointLight(0xffac40, 0.88, 1.65);
  point.add(spill);
  const labelPoint = track.getPointAt(0.315);
  const look = V(),
    axis = V();
  function pose(u, time) {
    const { W, H, isPortrait: p } = st;
    const lift = smoothstep(0.1, 0.356, u);
    const dive = smoothstep(0.219, 0.403, u);
    const run = smoothstep(0.43, 1.062, u) * 0.66;
    const flight = smoothstep(0.568, 0.891, u);
    const enter = 1 - smoothstep(-0.016, 0.181, u);
    const exit = smoothstep(0.756, 1.035, u);
    road.position.y = (p ? 2.77 : 1.51) * lift;
    ground.position.y = -(p ? 1.34 : 0.885) * lift;
    services.position.y = -0.366;
    water(time, lift, ground.position.y);
    for (const { car, direction, start } of cars) car.position.x = start + direction * (u - 0.5) * 1.19;
    beam.material.opacity = 0.45 + 0.49 * Math.cos(u * 6.23) ** 8;

    const source = origin.clone().add(road.position);
    const join = end.clone().add(services.position);
    const height = source.y - services.position.y;
    riser.position.set(origin.x, source.y - height / 2, 0.116);
    riser.scale.set(0.065, height, 0.065);
    line.position.copy(riser.position);
    line.position.z += 0.07;
    line.scale.set(0.022, height, 0.022);
    if (u < 0.43) point.position.copy(source).lerp(join, dive);
    else point.position.copy(track.getPointAt(run)).add(services.position);
    const n = Math.round(320 * run);
    const tail = Math.max(0, n - 18);
    trail.geometry.setDrawRange(60 * tail, (n - tail) * 60);
    point.scale.setScalar(0.083 + 0.063 * lift - 0.075 * exit);
    spill.intensity = 0.32 + 1.1 * lift - 0.96 * exit;

    // Pull out from a single lit apartment. Descend to conduit height as the
    // decks separate, then follow the signal across the shoreline at eye level.
    const az = 0.495 - 0.33 * lift + 0.07 * flight - 0.53 * exit;
    const el = 0.457 - 0.244 * lift - 0.105 * flight - 0.055 * enter;
    const wide = p ? 36.5 - 1.84 * lift : 16.24 + 0.8 * lift;
    const distance = wide * Math.pow(1.63 / wide, enter) * Math.pow(1.37 / wide, exit) * (1 - 0.143 * flight);
    look.set(
      -0.23 + 0.53 * lift + 2.95 * flight,
      1.52 + (p ? 0.1 : -0.07) * lift - 0.99 * flight,
      0.06 + 0.91 * flight,
    );
    // Pan across the apartment facade in proportion to the view width.
    if (enter > 0) look.lerp(source, 1 - (Math.max(0, distance - 1.63) / (wide - 1.63)) ** 1.28);
    look.lerp(point.position, smoothstep(0, 0.64, exit));
    frame(distance, W * (p ? 0.48 : 0.5), H * (p ? 0.405 + 0.042 * exit : 0.457 + 0.04 * exit), 32);
    axis.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    camera.position.copy(look).addScaledVector(axis, distance);
    camera.lookAt(look);
  }
  return { city, pose, anchor: () => services.localToWorld(labelPoint.clone()) };
}
