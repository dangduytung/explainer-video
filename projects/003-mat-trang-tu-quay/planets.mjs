import * as THREE from "three";
import { createRng, TAU } from "/core/runtime/motion.js";

// Periodic texture with bent weather fronts and tight spirals. Both the cloud
// mask and the land below it stay attached to their respective spheres.
function atmosphere() {
  const random = createRng("weather");
  const seed = Float32Array.from({ length: 256 * 256 }, () => random() - 0.5);
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const a = (j & 255) << 8,
      b = ((j + 1) & 255) << 8;
    const l = i & 255,
      r = (i + 1) & 255;
    x -= i;
    y -= j;
    x *= x * (3 - 2 * x);
    y *= y * (3 - 2 * y);
    return (
      (seed[a + l] * (1 - x) + seed[a + r] * x) * (1 - y) + (seed[b + l] * (1 - x) + seed[b + r] * x) * y
    );
  }
  const w = 1536,
    h = w / 2;
  const map = new Uint8Array(w * h);
  function mass(x, y) {
    let blend = 0,
      gain = 0.8;
    for (let n = 0; n < 7; n++) {
      blend += gain * noise(x, y);
      gain *= 0.679;
      const tx = x * 1.78 - y * 1.21;
      y = y * 1.78 + x * 1.21;
      x = tx;
    }
    return blend;
  }
  function pattern(x, y) {
    const swirl = noise(x * 0.55, y) + 0.45 * noise(x, y * 2.42);
    const u = x + 1.43 * noise(x, y * 1.36) + 0.78 * swirl;
    const v = y * 1.84 + 1.19 * swirl + 0.42 * noise(x * 2, y * 3.8);
    return mass(u, v) + 0.17 * Math.cos(y * 1.2) + 0.32 * noise(x * 0.48, y * 0.42);
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = (i / w) * 32,
        y = (j / h - 0.5) * 16;
      const wrap = Math.min(1, (32 - x) * 0.5);
      const value = pattern(x, y) * wrap + (1 - wrap) * (wrap < 1 ? pattern(x - 32, y) : 0);
      map[j * w + i] = Math.max(0, Math.min(255, (value - 0.038) * 524));
    }
  }
  const tex = new THREE.DataTexture(map, w, h, THREE.RedFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const vertexShader = `
varying vec2 coord;
varying vec3 n, east;
void main() {
  coord = uv;
  n = normalize(normalMatrix * normal);
  float lon = 6.2831853*uv.x;
  east = normalize(normalMatrix * vec3(sin(lon),0.,cos(lon)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;
const common = `
varying vec2 coord;
varying vec3 n, east;
uniform sampler2D colorMap, details;
uniform vec3 light;
uniform float phase;
`;
const lunar =
  common +
  `
void main(){
  vec3 normal=normalize(n);
  vec3 nx = normalize(east);
  vec3 ny = cross(normal,nx);
  vec2 texel = vec2(0.0009765625,0.001953125);
  float slopeX = texture2D(details,coord+vec2(texel.x,0.)).r-texture2D(details,coord-vec2(texel.x,0.)).r;
  float slopeY = texture2D(details,coord+vec2(0.,texel.y)).r-texture2D(details,coord-vec2(0.,texel.y)).r;
  vec3 rock = normalize(normal - 1.2*(slopeX*nx + slopeY*ny));
  vec3 albedo = texture2D(colorMap,coord).rgb;
  albedo = pow(albedo,vec3(1.55))*1.42;
  float mu = max(0.,dot(rock,light));
  float terminator = smoothstep(-0.045,0.13,dot(rock,light));
  float day = (0.7*sqrt(mu)+0.32*mu/(mu+max(0.0,rock.z)+0.05))*terminator;
  vec3 dark = vec3(0.052,0.093,0.176)*(0.3+albedo);
  vec3 ground = dark + albedo * day * vec3(1.09,1.0,0.88);
  float limb=pow(1.-clamp(normal.z,0.,1.),3.);
  vec3 rim = mix(vec3(0.11,0.2,0.32),vec3(0.45,0.39,0.29),terminator);
  gl_FragColor=vec4(ground+rim*limb,1.);
}`;
const terrestrial =
  common +
  `
void main(){
  vec3 normal=normalize(n);
  float face=clamp(normal.z,0.,1.);
  float mu=dot(light,normal);
  float sun=smoothstep(-0.15,0.78,mu);
  vec3 land=texture2D(colorMap,coord).rgb;
  float ocean = 1.-smoothstep(0.068,0.158,land.g);
  vec3 sea = mix(vec3(0.03,0.19,0.43),vec3(0.08,0.49,0.68),smoothstep(0.047,0.113,land.g));
  vec3 planet=mix(land*vec3(0.94,1.05,1.04)+vec3(0.0,0.05,0.08),sea,ocean);
  float sparkle=pow(max(0.,dot(normal,normalize(light+vec3(0.,0.,1.)))),32.);
  planet += sparkle*vec3(0.46,0.44,0.34)*ocean;
  vec2 weather = coord + vec2(phase,0.);
  float cloud=texture2D(details,weather).r;
  float shadow=texture2D(details,weather+vec2(-0.002,0.003)).r;
  float high=texture2D(details,weather*vec2(3.,1.)+vec2(phase,0.24)).r;
  planet *= 1.0-0.28*shadow;
  planet = mix(planet,vec3(0.94,0.985,1.),clamp(1.15*cloud+high*0.145,0.,1.));
  vec3 day = planet*vec3(1.,1.03,1.1) + vec3(0.04,0.085,0.13);
  vec3 night = vec3(0.014,0.039,0.089)+0.056*planet;
  vec3 earth=mix(night,day,(0.56*sun+0.5*sqrt(max(0.,mu))));
  float glow = pow(1.-face,1.75);
  earth += glow * vec3(0.16,0.545,0.948) * (0.3+0.94*sun);
  earth += vec3(0.43,0.53,0.58)*smoothstep(0.84,1.,glow);
  gl_FragColor = vec4(earth,1.);
}`;

// Screen coordinates in logical pixels with an orthographic view along +z.
// The 0° meridian of SphereGeometry faces +x. A -90° yaw puts it toward us.
export async function planets(renderer) {
  const loader = new THREE.TextureLoader();
  const [moon, relief, earth] = await Promise.all(
    ["lroc_color_2k.jpg", "ldem_3_8bit.jpg", "bluemarble-2048.png"].map((file) =>
      loader.loadAsync(new URL("./maps/" + file, import.meta.url).href),
    ),
  );
  const clouds = atmosphere();
  for (const map of [moon, relief, earth, clouds]) map.wrapS = THREE.RepeatWrapping;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 6000);
  camera.position.z = 3000;
  const ball = new THREE.SphereGeometry(1, 192, 128);
  function sphere(color, detail, fragmentShader) {
    const uniforms = {
      colorMap: { value: color },
      details: { value: detail },
      light: { value: new THREE.Vector3() },
      phase: { value: 0 },
    };
    const mesh = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }));
    scene.add(mesh);
    return mesh;
  }
  const luna = sphere(moon, relief, lunar),
    globe = sphere(earth, clouds, terrestrial);
  function place(mesh, spec) {
    mesh.visible = !!spec;
    if (!spec) return;
    const { x, y, r, yaw = -TAU / 4, tilt = 0, roll = 0, sun = [-0.76, 0.52, 0.54], time = 0 } = spec;
    mesh.position.set(x, -y, 0);
    mesh.scale.setScalar(r);
    mesh.rotation.set(tilt, yaw, roll, "ZXY");
    mesh.material.uniforms.light.value.set(...sun).normalize();
    mesh.material.uniforms.phase.value = -0.001 * time;
  }
  return (st, m, e) => {
    place(luna, m);
    place(globe, e);
    camera.left = 0;
    camera.right = st.W;
    camera.top = 0;
    camera.bottom = -st.H;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    st.ctx.drawImage(renderer.domElement, 0, 0);
  };
}
