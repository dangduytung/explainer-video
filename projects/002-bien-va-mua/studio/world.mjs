import * as T from "three";
import { ExplainerStage } from "../../../core/runtime/stage.js";
import { clamp, lerp, smoothstep, createRng, TAU } from "../../../core/runtime/motion.js";
import plan from "../timeline.mjs";
export const { cues } = plan;
export const st = new ExplainerStage({ ...plan.stage, title: document.title });
export const ctx = st.ctx,
  rand = createRng("nhung-giot-mua-101");
export const { sin, cos, PI, pow, sqrt, exp, abs } = Math;
export { T, clamp, lerp, smoothstep as sm, TAU };
export const frac = (x) => x - Math.floor(x);
export const V = (...a) => new T.Vector3(...a);
export const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const world = new T.Scene();
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 110);
const sky = new T.HemisphereLight(0xd6efff, 0xffdfd2, 1.38),
  sun = new T.DirectionalLight(0xffedd3, 2.24),
  rim = new T.DirectionalLight(0x9bf8ff, 1.13);
sun.position.set(-6, 11, 5);
rim.position.set(3, 4, -6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.2, far: 33 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.00026;
sun.shadow.normalBias = 0.016;
world.add(sky, sun, rim);
const groups = [];
export function group(root, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  if (root) root.add(g);
  else {
    world.add(g);
    groups.push(g);
  }
  return g;
}
export function shoot(obj, target, span, yaw, el, cx = 0.5, cy = 0.5, light = "day") {
  for (const g of groups) g.visible = g === obj;
  let { W, H } = st;
  if (renderer.domElement.width !== W || renderer.domElement.height !== H) renderer.setSize(W, H, false);
  const pp = 1080 / span;
  Object.assign(cam, {
    left: (-W * cx) / pp,
    right: (W * (1 - cx)) / pp,
    top: (H * cy) / pp,
    bottom: (-H * (1 - cy)) / pp,
  });
  cam.position.set(cos(el) * sin(yaw) * 36, sin(el) * 36, cos(el) * cos(yaw) * 36);
  cam.position.add(target);
  cam.lookAt(target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const eve = light === "gold",
    dim = light === "rain";
  sun.color.set(eve ? 0xffd496 : dim ? 0xfff0e0 : 0xffefdc);
  sun.intensity = dim ? 1.74 : 2.04;
  sky.color.set(dim ? 0xb8e0ff : 0xd4eeff);
  sky.intensity = eve ? 1.26 : 1.46;
  rim.color.set(eve ? 0xffb065 : 0x98ebff);
  renderer.render(world, cam);
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
}
export function project(obj, x = 0, y = 0, z = 0) {
  let v = obj.localToWorld(V(x, y, z)).project(cam);
  return [((v.x + 1) * st.W) / 2, ((1 - v.y) * st.H) / 2];
}
const colors = new Map();
export function mat(color, extra) {
  return new T.MeshStandardMaterial({ color, roughness: 0.76, metalness: 0, ...extra });
}
export function mesh(root, geo, color, x = 0, y = 0, z = 0, cast = true) {
  let m = color;
  if (!m.isMaterial) {
    if (!colors.has(color)) colors.set(color, mat(color));
    m = colors.get(color);
  }
  const a = new T.Mesh(geo, m);
  root.add(a);
  a.position.set(x, y, z);
  a.castShadow = a.receiveShadow = cast;
  return a;
}
const block = new T.BoxGeometry(1, 1, 1),
  ball = new T.SphereGeometry(1, 26, 18),
  lump = new T.IcosahedronGeometry(1, 0);
export function box(r, c, x, y, z, w, h, d) {
  let m = mesh(r, block, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function oval(r, c, x, y, z, w, h = w, d = w, low = false) {
  let m = mesh(r, low ? lump : ball, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function cyl(r, c, x, y, z, a, b, h, n = 16) {
  return mesh(r, new T.CylinderGeometry(a, b, h, n), c, x, y, z);
}
export function rod(r, c, a, b, w = 0.025) {
  const d = b.clone().sub(a);
  let m = cyl(r, c, 0, 0, 0, w, w, d.length(), 8);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
export function surface(r, points, faces, c) {
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
  geom.setIndex(faces.flat());
  geom.computeVertexNormals();
  return mesh(r, geom, mat(c, { side: T.DoubleSide }));
}
export function batch(root, geo, material, poses) {
  const m = new T.InstancedMesh(geo, material, poses.length),
    o = new T.Object3D();
  poses.forEach(([x, y, z, a, b, c, rx, ry, rz, color], i) => {
    o.position.set(x, y, z);
    o.scale.set(a, b, c);
    o.rotation.set(rx, ry, rz);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (color) m.setColorAt(i, new T.Color(color));
  });
  m.castShadow = m.receiveShadow = true;
  root.add(m);
  return m;
}
// A tessellated sea with real moving geometry. The cut faces share its boundary.
export function water(parent, w, d, depth, ice = false) {
  const g = group(parent),
    n = 68,
    faces = [];
  function sheet(face) {
    const count = face ? 22 : n,
      verts = [],
      idx = [],
      colors = [];
    for (let j = 0; j <= count; j++)
      for (let i = 0; i <= n; i++) {
        const f = i / n,
          k = j / count;
        let x = (f - 0.5) * w,
          z = (k - 0.5) * d,
          y = 0;
        if (face) {
          y = -k * depth;
          if (face < 3) z = ((face === 1 ? 1 : -1) * d) / 2;
          else {
            x = ((face === 3 ? 1 : -1) * w) / 2;
            z = (f - 0.5) * d;
          }
        }
        verts.push(x, y, z);
        let col;
        if (face) col = new T.Color(ice ? 0x23dfeb : 0x09cdd3).lerp(new T.Color(0x00304f), 1 - pow(1 - k, 3));
        else
          col = new T.Color(ice ? 0x00788c : 0x006697).lerp(
            new T.Color(0x3debd8),
            clamp(0.18 + 0.22 * sin(f * 7 + k * 3) + 0.24 * cos(k * 6) + 0.23 * k),
          );
        colors.push(...col.toArray());
        const a = j * (n + 1) + i;
        if (j < count && i < n) idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(idx);
    const m = mesh(
      g,
      geo,
      new T.MeshPhongMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        specular: face ? 0x163a44 : 0xbaf9ff,
        shininess: face ? 50 : 32,
      }),
    );
    m.castShadow = false;
    faces.push({ geo, verts, face });
  }
  for (let f = 0; f <= 4; f++) sheet(f);
  g.flow = (t, amp = 0.07) => {
    for (const { geo, verts, face } of faces) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = verts[3 * i],
          z = verts[3 * i + 2],
          y = verts[3 * i + 1];
        const wave =
          sin(x * 3.1 + z * 5.3 - t * 2.4) +
          0.49 * sin(z * 8.4 - x * 1.55 + t * 2.1) +
          0.22 * sin(z * 14.7 + x * 8.8 - t * 4.4) +
          0.11 * sin(x * 24 + z * 29 + t * 5.4);
        p.setY(i, y + amp * wave * (face ? clamp(1 + y * 4) : 1));
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };
  return g;
}
export function mountainCloud(r, x, y, z, size) {
  const puff = group(r, x, y, z);
  const c = mat(0xf3f8ff, { roughness: 1 });
  const parts = [
    [-0.92, -0.08, 0.12, 0.61, 0.46],
    [0.12, 0.16, 0, 0.94, 0.77],
    [0.97, -0.05, 0.08, 0.59, 0.49],
    [-0.46, -0.18, 0.38, 0.72, 0.42],
    [0.47, -0.22, 0.34, 0.71, 0.35],
    [-0.36, 0.38, 0.04, 0.56, 0.47],
  ];
  for (const [a, b, d, w, h] of parts) {
    let m = oval(puff, c, a, b, d, w, h, w * 0.8);
    m.castShadow = false;
  }
  puff.scale.setScalar(size);
  return puff;
}
