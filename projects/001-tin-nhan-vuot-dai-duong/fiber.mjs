import * as THREE from "three";
import { smoothstep } from "/core/runtime/motion.js";

// Track the same packet inside a curved glass core. Axial distance is the
// tube's U coordinate, shared by the camera, pulses and their reflections.
export function makeFiber({ scene, camera, group, bead, glint, solid, ink, V }) {
  const world = group(scene);
  const path = new THREE.CatmullRomCurve3(
    Array.from({ length: 96 }, (_, i) => {
      const d = i * 1.4;
      return V(3.6 * Math.sin(d * 0.16) + 0.8 * Math.cos(d * 0.33), 2.4 * Math.cos(d * 0.155), -d);
    }),
  );
  const glass = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { head: { value: 0 }, power: { value: 1 } },
    vertexShader: `
      varying vec2 vUv;
      varying float distanceZ;
      void main() {
        vec4 p=modelViewMatrix*vec4(position,1.);
        distanceZ=-p.z;
        vUv=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform float head;
      uniform float power;
      varying vec2 vUv;
      varying float distanceZ;
      float line(float phase,float thickness){
        float d=abs(sin(phase));
        return 1.-smoothstep(0.,thickness+fwidth(phase),d);
      }
      void main(){
        float z=vUv.x*140.;
        float a=vUv.y*6.2831853+z*.028+sin(z*.67)*.045;
        float axial=(head-vUv.x)*140.;
        float edge=pow(.5+.5*cos(5.*a+sin(z*.13)),8.);
        float rim=pow(.5+.5*cos(3.*a-z*.25),4.);
        float ripple=sin(a*16.+sin(a*7.+z*.49)+z*.6);
        float bands=.45*line(a*32.+.9*sin(4.*a+z*.39),.056)
                    +.18*line(a*72.+.18*sin(z*.18),.18);
        vec3 water=vec3(.01,.065,.16)+vec3(.02,.28,.45)*(edge+.6*rim+.095*ripple);
        water+=vec3(.19,.78,1.)*(.13+edge+rim)*bands;
        water+=vec3(.35,.69,.96)*line(a*6.+.2*sin(z*.67+a*3.),.027)*(.33+edge);
        float bounce=exp(-abs(axial)*.76)+.7*exp(-abs(axial+5.)*.95);
        water*=.23+.77*power;
        water+=vec3(1.,.5,.12)*power*bounce*(.25+edge+bands+.24*rim);
        water=mix(water,vec3(.02,.12,.22),smoothstep(6.,19.,distanceZ));
        gl_FragColor=vec4(water,1.);
      }`,
  });
  solid(world, new THREE.TubeGeometry(path, 640, 2.18, 80, false), glass);
  const sparks = Array.from({ length: 4 }, (_, i) => {
    const node = group(world);
    const orb = bead(node, ink(0xfffbda), i === 0 ? 0.15 : 0.098);
    glint(orb, 0xff9036, i === 0 ? 3.9 : 2.6);
    glint(orb, 0xffd051, 1.26);
    const tail = solid(world, new THREE.TubeGeometry(path, 1500, i ? 0.029 : 0.046, 8, false), ink(0xffcc62));
    return { node, tail, orb };
  });
  return (visible, u, loss) => {
    world.visible = visible;
    if (!visible) return;
    // Ease into the core, then gain speed as the cable fills the frame.
    const travel = u * (0.62 + 0.38 * u);
    const pos = 0.043 + 0.58 * travel + 0.045 * smoothstep(0.65, 1, u);
    const distance = 0.038 + 0.008 * Math.sin(10 * u) + 0.016 * smoothstep(0.75, 1, u);
    const near = 1 - smoothstep(-0.02, 0.13, u);
    const front = pos + distance * (1 - 0.832 * near);
    camera.position.copy(path.getPointAt(pos));
    camera.lookAt(path.getPointAt(front + 0.01));
    camera.rotateZ(-0.45 + 0.64 * Math.sin(5 * u));
    glass.uniforms.head.value = front;
    // As the signal attenuates, leave one leading pulse in the viewer's sight.
    const fade = smoothstep(0.03, 0.88, loss);
    glass.uniforms.power.value = 1 - 0.88 * fade;
    sparks.forEach(({ node, tail, orb }, i) => {
      const strength = i ? 1 - smoothstep(0, 0.24 + i * 0.11, loss) : 1 - 0.66 * fade;
      node.visible = tail.visible = strength > 0.04;
      node.scale.setScalar(strength);
      orb.material.color.setRGB(1, 0.49 + strength * 0.48, 0.11 + strength * 0.68);
      tail.material.color.setRGB(strength, strength * 0.61, strength * 0.12);
      const k = front + i * 0.035;
      node.position.copy(path.getPointAt(k));
      const n = Math.round(k * 1500);
      const length = Math.round((i ? 12 : 23) * strength);
      tail.geometry.setDrawRange((n - length) * 48, length * 48);
    });
  };
}
