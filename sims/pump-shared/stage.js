// The studio: a pale paper backdrop (or the course's navy in dark mode), soft sun shadows on a ground that fades into
// the backdrop, a room environment for the metal. frame(state, cam) poses the pump and draws one frame.
import * as THREE from 'three';
import {buildPump, COL, G} from './pump3d.js';

const V3 = THREE.Vector3;

const GROUND_VERT = /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GROUND_FRAG = /* glsl */ `uniform vec3 uG; uniform vec3 uBg; uniform vec3 uL; varying vec3 vW;
  void main(){
    // a faint drafting grid, 100 mm, fading out with distance
    vec2 g = abs(fract(vW.xz * 10.0 - 0.5) - 0.5) / fwidth(vW.xz * 10.0);
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    vec3 col = mix(uG, uL, line * 0.35);
    float d = length(vW.xz - vec2(0.0, -0.45));
    gl_FragColor = vec4(mix(col, uBg, smoothstep(0.9, 3.2, d)), 1.0);
  }`;

export function createStage({canvas, theme = 'light'}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.05, 40);

  {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#dfe4e2');
    const box = (w, h, pos, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide}));
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(12, 12, new V3(0, 14, 2), 2.2);
    box(3, 14, new V3(-12, 4, 6), 2.6);
    box(3, 14, new V3(12, 4, -4), 1.8);
    box(18, 2, new V3(0, 2, 14), 1.4);
    const g = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({color: '#b9c2c0', side: THREE.DoubleSide}));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -2;
    env.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.9;
    pm.dispose();
  }
  const SUN_DIR = new V3(0.45, 0.85, 0.5).normalize();
  const sun = new THREE.DirectionalLight('#fffaf0', 2.2);
  sun.castShadow = true;
  const EXT = 1.0;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 0.5, far: 12});
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.003;
  sun.target.position.set(0, -0.2, -0.45);
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 5);
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#ffffff', '#c9d0ce', 0.7);
  scene.add(hemi);

  const groundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    uniforms: {uG: {value: new THREE.Color()}, uBg: {value: new THREE.Color()}, uL: {value: new THREE.Color()}},
    toneMapped: false,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = G.ground - 0.05;
  scene.add(ground);
  const shadeMat = new THREE.ShadowMaterial({opacity: 0.22, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8});
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), shadeMat);
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = G.ground - 0.05;
  shade.receiveShadow = true;
  scene.add(shade);

  const pump = buildPump(theme);
  scene.add(pump.root);

  let cur = null;
  const setTheme = (t) => {
    if (t === cur) return;
    cur = t;
    const c = COL[t];
    scene.background = new THREE.Color(c.bg);
    groundMat.uniforms.uG.value.set(c.ground);
    groundMat.uniforms.uBg.value.set(c.bg);
    groundMat.uniforms.uL.value.set(t === 'dark' ? '#2a3d57' : '#c9d1ce');
    shadeMat.color.set(c.shadow);
    shadeMat.opacity = t === 'dark' ? 0.45 : 0.22;
    hemi.groundColor.set(t === 'dark' ? '#1a2a40' : '#c9d0ce');
    scene.environmentIntensity = t === 'dark' ? 0.7 : 0.9;
  };
  setTheme(theme);

  const size = {w: 1600, h: 900};
  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  // cam: {tx, ty, tz, az, el, d (radians, metres), sx, sy}
  const frame = (st, cam) => {
    if (st.theme) setTheme(st.theme);
    pump.update(st);
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
  };
  const pv = new V3();
  const project = (p) => {
    pv.copy(p).project(camera);
    if (pv.z > 1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h];
  };
  const setQuality = ({shadow}) => {
    if (shadow) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  return {renderer, scene, camera, pump, resize, frame, project, size, setQuality, setTheme};
}
