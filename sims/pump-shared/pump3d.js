// The pump's geometry, built from code, in metres. An end-suction volute pump of the back pull-out kind (the layout
// EN 733 standardises): water enters along the axis at the front (+z), the impeller throws it outward, the volute
// collects it and turns speed into pressure, and it leaves upward through the discharge. Behind the casing: the back
// cover, the bearing frame, the coupling and the motor (toward -z).
// update(s) poses it: s.angle (impeller rad), s.flow (particle travel, cycles), s.section, s.xray, s.explode, s.flowOn.
import * as THREE from 'three';
import {rng} from 'teardown-kit/util.js';

const V3 = THREE.Vector3;
const TAU = Math.PI * 2;

// ------------------------------------------------------------ dimensions (m)
export const G = {
  R2: 0.165, // impeller outlet radius (D2 = 330 mm)
  R1: 0.062, // eye radius
  b: 0.032, // vane width (axial)
  beta: (30 * Math.PI) / 180, // vane angle to the tangent, backward curved
  vanes: 6,
  Rb: 0.185, // volute base circle (the cutwater clearance)
  rho0: 0.012, // volute section radius at the tongue
  rho1: 0.06, // volute section radius at the throat
  theta0: 0.22, // where the volute starts after the tongue (rad)
  dischargeTop: 0.4,
  ground: -0.4,
};
export const rhoAt = (th) => G.rho0 + (G.rho1 - G.rho0) * Math.min(1, Math.max(0, th / TAU));
export const REND = G.Rb + G.rho1; // the discharge axis, x

export const COL = {
  light: {bg: '#EEF1F0', ground: '#E4E8E6', shadow: '#0E1A2B', inside: '#B9C7D3'},
  dark: {bg: '#0E1A2B', ground: '#132238', shadow: '#000000', inside: '#40566F'},
};

// a tube along a list of ring centres, each ring a circle in the plane spanned by (e1, e2) of radius r
function ringTube(rings, J = 36) {
  const pos = [];
  const idx = [];
  rings.forEach(({c, e1, e2, r}) => {
    for (let j = 0; j < J; j++) {
      const a = (j / J) * TAU;
      pos.push(c.x + r * (Math.cos(a) * e1.x + Math.sin(a) * e2.x), c.y + r * (Math.cos(a) * e1.y + Math.sin(a) * e2.y), c.z + r * (Math.cos(a) * e1.z + Math.sin(a) * e2.z));
    }
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < J; j++) {
      const a = i * J + j;
      const b = i * J + ((j + 1) % J);
      const c = a + J;
      const d = b + J;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// the volute and the discharge as one continuous shell: sections in the meridional plane growing with the angle,
// then straight up the discharge from the throat
function voluteGeometry() {
  const rings = [];
  const M = 150;
  for (let i = 0; i <= M; i++) {
    const th = G.theta0 + ((TAU - G.theta0) * i) / M;
    const rho = rhoAt(th);
    const rc = G.Rb + rho;
    const er = new V3(Math.cos(th), Math.sin(th), 0);
    rings.push({c: er.clone().multiplyScalar(rc), e1: er, e2: new V3(0, 0, 0.95), r: rho});
  }
  for (let i = 1; i <= 16; i++) {
    const y = (G.dischargeTop * i) / 16;
    rings.push({c: new V3(REND, y, 0), e1: new V3(1, 0, 0), e2: new V3(0, 0, 0.95), r: G.rho1});
  }
  return ringTube(rings);
}

// a lathe about the z axis from (r, z) pairs
const latheZ = (pts, seg = 72) => {
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2);
  return g;
};
const cylZ = (r, z0, z1, seg = 48) => {
  const g = new THREE.CylinderGeometry(r, r, Math.abs(z1 - z0), seg);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, (z0 + z1) / 2);
  return g;
};

// one backward-curved vane: a log spiral from the eye to the tip, extruded across the passage
function vaneGeometry() {
  const n = 28;
  const r0 = G.R1 * 0.95;
  const t = 0.0075;
  const up = [];
  const dn = [];
  for (let i = 0; i <= n; i++) {
    const r = r0 + ((G.R2 - r0) * i) / n;
    const phi = -Math.log(r / r0) / Math.tan(G.beta);
    const half = (t / 2) * (i === 0 ? 0.4 : i === n ? 0.7 : 1) / r;
    up.push(new THREE.Vector2(r * Math.cos(phi + half), r * Math.sin(phi + half)));
    dn.push(new THREE.Vector2(r * Math.cos(phi - half), r * Math.sin(phi - half)));
  }
  const shape = new THREE.Shape([...up, ...dn.reverse()]);
  const g = new THREE.ExtrudeGeometry(shape, {depth: G.b, bevelEnabled: false, curveSegments: 4});
  g.translate(0, 0, -G.b / 2);
  return g;
}

export function buildPump(theme = 'light') {
  const root = new THREE.Group();
  const paint = (color, rough = 0.55, metal = 0.15) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, envMapIntensity: 0.6});
  const clip = new THREE.Plane(new V3(0, 0, -1), 10); // keeps z <= constant; 10 = off
  const casingMat = new THREE.MeshStandardMaterial({color: '#2F5D86', roughness: 0.58, metalness: 0.12, envMapIntensity: 0.6, clippingPlanes: [clip], clipShadows: true, transparent: true});
  const insideMat = new THREE.MeshStandardMaterial({color: COL[theme].inside, roughness: 0.8, metalness: 0, side: THREE.BackSide, clippingPlanes: [clip], transparent: true});
  const bronze = new THREE.MeshStandardMaterial({color: '#C29A5B', roughness: 0.42, metalness: 0.85, envMapIntensity: 0.75});
  const shroudMat = new THREE.MeshStandardMaterial({color: '#C29A5B', roughness: 0.42, metalness: 0.85, envMapIntensity: 0.75, clippingPlanes: [clip], transparent: true, side: THREE.DoubleSide});
  const steel = paint('#AEB6BD', 0.38, 0.9);
  const bolt = new THREE.MeshStandardMaterial({color: '#AEB6BD', roughness: 0.38, metalness: 0.9, envMapIntensity: 0.6, clippingPlanes: [clip]});
  const frameMat = paint('#2F5D86', 0.6, 0.1);
  const motorMat = paint('#46525F', 0.55, 0.25);
  const baseMat = paint('#2B333C', 0.7, 0.2);
  const mesh = (geo, mat, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };
  // a casing part: painted outside, a pale inside that reads as the cut when the section is on
  const casing = (geo) => {
    const g = new THREE.Group();
    g.add(mesh(geo, casingMat));
    const inner = mesh(geo, insideMat, false);
    g.add(inner);
    return g;
  };

  // ------------------------------------------------------------ the casing (stays put; the rest pulls out of it)
  const volute = new THREE.Group();
  volute.add(casing(voluteGeometry()));
  // the discharge flange
  {
    const f = new THREE.CylinderGeometry(0.108, 0.108, 0.022, 48);
    f.translate(REND, G.dischargeTop + 0.011, 0);
    volute.add(casing(f));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      const b = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 12), bolt);
      b.position.set(REND + 0.088 * Math.cos(a), G.dischargeTop + 0.012, 0.088 * Math.sin(a));
      volute.add(b);
    }
  }
  // the casing foot
  {
    const f = new THREE.BoxGeometry(0.2, 0.14, 0.09);
    f.translate(0, G.ground + 0.07, -0.005);
    const foot = mesh(f, frameMat);
    volute.add(foot);
  }
  root.add(volute);

  // the front: suction cover, nozzle, flange (the cover closes the volute on the suction side)
  const front = new THREE.Group();
  front.add(
    casing(
      latheZ([
        [0.07, 0.225],
        [0.078, 0.215],
        [0.078, 0.07],
        [0.095, 0.045],
        [0.19, 0.03],
        [0.205, 0.022],
        [0.196, 0.016],
        [0.075, 0.024],
        [0.066, 0.04],
        [0.062, 0.06],
        [0.062, 0.215],
        [0.07, 0.225],
      ]),
    ),
  );
  front.add(casing(latheZ([[0.075, 0.205], [0.118, 0.205], [0.118, 0.228], [0.075, 0.228]])));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    const b = mesh(cylZ(0.009, 0.2, 0.236, 12), bolt);
    b.position.set(0.097 * Math.cos(a), 0.097 * Math.sin(a), 0);
    front.add(b);
  }
  root.add(front);

  // ------------------------------------------------------------ the rotor unit (back pull-out)
  const rotor = new THREE.Group();
  // back cover and the lantern up to the bearing frame
  rotor.add(
    casing(
      latheZ([
        [0.032, -0.02],
        [0.196, -0.018],
        [0.208, -0.03],
        [0.2, -0.042],
        [0.12, -0.05],
        [0.095, -0.09],
        [0.09, -0.13],
        [0.06, -0.13],
        [0.06, -0.06],
        [0.032, -0.045],
        [0.032, -0.02],
      ]),
    ),
  );
  // bearing frame: a ribbed barrel with its own foot
  rotor.add(mesh(latheZ([[0.05, -0.13], [0.088, -0.135], [0.092, -0.16], [0.092, -0.38], [0.075, -0.4], [0.04, -0.405]]), frameMat));
  for (let i = 0; i < 4; i++) {
    const r = mesh(new THREE.BoxGeometry(0.012, 0.03, 0.22), frameMat);
    const a = (i / 4) * TAU + Math.PI / 4;
    r.position.set(0.098 * Math.cos(a), 0.098 * Math.sin(a), -0.27);
    r.rotation.z = a;
    rotor.add(r);
  }
  {
    const f = new THREE.BoxGeometry(0.17, G.ground * -1 - 0.06, 0.12);
    f.translate(0, (G.ground - 0.06) / 2, -0.3);
    rotor.add(mesh(f, frameMat));
  }
  const spin = new THREE.Group(); // shaft and the pump half of the coupling
  spin.add(mesh(cylZ(0.024, 0.0, -0.47, 32), steel));
  spin.add(mesh(cylZ(0.072, -0.455, -0.495, 48), steel));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const b = mesh(cylZ(0.009, -0.5, -0.45, 10), motorMat);
    b.position.set(0.052 * Math.cos(a), 0.052 * Math.sin(a), 0);
    spin.add(b);
  }
  // a flat on the shaft so its turn reads
  {
    const k = mesh(new THREE.BoxGeometry(0.012, 0.006, 0.18), bronze);
    k.position.set(0, 0.024, -0.36);
    spin.add(k);
  }
  rotor.add(spin);
  root.add(rotor);

  // ------------------------------------------------------------ the impeller
  const imp = new THREE.Group();
  imp.add(mesh(cylZ(G.R2, -G.b / 2 - 0.006, -G.b / 2, 96), new THREE.MeshStandardMaterial({color: '#6E5432', roughness: 0.5, metalness: 0.7, envMapIntensity: 0.6})));
  const frontShroud = mesh(
    latheZ([
      [G.R1, G.b / 2 + 0.03],
      [G.R1 + 0.006, G.b / 2 + 0.03],
      [G.R1 + 0.008, G.b / 2 + 0.012],
      [G.R2, G.b / 2 + 0.005],
      [G.R2, G.b / 2],
      [G.R1 + 0.004, G.b / 2 + 0.006],
      [G.R1, G.b / 2 + 0.03],
    ], 96),
    shroudMat,
  );
  imp.add(frontShroud);
  imp.add(mesh(latheZ([[0.0, 0.05], [0.012, 0.048], [0.03, 0.03], [0.038, 0.0], [0.04, -G.b / 2]], 48), bronze));
  const vg = vaneGeometry();
  for (let i = 0; i < G.vanes; i++) {
    const v = mesh(vg, bronze);
    v.rotation.z = (i / G.vanes) * TAU;
    imp.add(v);
  }
  root.add(imp);

  // ------------------------------------------------------------ the motor
  const motor = new THREE.Group();
  motor.add(mesh(cylZ(0.165, -0.58, -1.0, 64), motorMat));
  motor.add(mesh(cylZ(0.185, -0.56, -0.585, 64), motorMat));
  motor.add(mesh(latheZ([[0.17, -1.0], [0.178, -1.02], [0.17, -1.1], [0.12, -1.12], [0.0, -1.125]], 64), motorMat));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    if (Math.sin(a) < -0.75) continue;
    const f = mesh(new THREE.BoxGeometry(0.006, 0.03, 0.38), motorMat);
    f.position.set(0.178 * Math.cos(a), 0.178 * Math.sin(a), -0.79);
    f.rotation.z = a + Math.PI / 2;
    motor.add(f);
  }
  {
    const tb = mesh(new THREE.BoxGeometry(0.15, 0.08, 0.16), motorMat);
    tb.position.set(0, 0.2, -0.76);
    motor.add(tb);
    for (const x of [-0.11, 0.11]) {
      const ft = mesh(new THREE.BoxGeometry(0.06, 0.24, 0.34), motorMat);
      ft.position.set(x, G.ground + 0.12, -0.79);
      motor.add(ft);
    }
  }
  const mspin = new THREE.Group();
  mspin.add(mesh(cylZ(0.072, -0.505, -0.545, 48), steel));
  mspin.add(mesh(cylZ(0.024, -0.54, -0.58, 24), steel));
  motor.add(mspin);
  root.add(motor);

  // ------------------------------------------------------------ the baseplate
  {
    const b = mesh(new THREE.BoxGeometry(0.56, 0.05, 1.32), baseMat);
    b.position.set(0, G.ground - 0.025, -0.47);
    root.add(b);
  }

  // ------------------------------------------------------------ flow particles, coloured by pressure
  const N = 420;
  const R = rng(83);
  const par = Array.from({length: N}, (_, i) => {
    const ae = 0.35 + R() * (TAU - 0.7);
    return {ph: (i + R() * 0.8) / N, ae, a0: ae - 2.2, ra: 0.25 + 0.75 * Math.sqrt(R()), w: (R() * 2 - 1) * 0.6, zl: (R() * 2 - 1) * 0.6};
  });
  const pGeo = new THREE.SphereGeometry(0.0068, 10, 8);
  const pMat = new THREE.MeshBasicMaterial({color: '#ffffff', toneMapped: false, transparent: true});
  const parts = new THREE.InstancedMesh(pGeo, pMat, N);
  parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parts.frustumCulled = false;
  root.add(parts);
  const LOW = new THREE.Color('#3F7FB8');
  const MID = new THREE.Color('#9CC3DE');
  const HIGH = new THREE.Color('#E2A13B');
  const cc = new THREE.Color();
  const colorAt = (p) => (p < 0.5 ? cc.copy(LOW).lerp(MID, p / 0.5) : cc.copy(MID).lerp(HIGH, (p - 0.5) / 0.5));
  const SEG = [0.2, 0.42, 0.8, 1.0]; // suction | impeller | volute | discharge
  const pt = new V3();
  // a particle's place on its path at s (0..1) and its pressure 0..1; the impeller passage spirals forward with the
  // rotation, the volute carries it round to the throat, then up the discharge
  const place = (q, s) => {
    const rA = q.ra * 0.04;
    if (s < SEG[0]) {
      const u = s / SEG[0];
      const a = q.a0 + 0.6 * u;
      pt.set(rA * Math.cos(a), rA * Math.sin(a), 0.24 - 0.22 * u);
      return 0.12 - 0.1 * u;
    }
    const rhoE = rhoAt(q.ae);
    const rE = G.Rb + rhoE * (1 + q.w);
    const zE = q.zl * rhoE;
    if (s < SEG[1]) {
      const u = (s - SEG[0]) / (SEG[1] - SEG[0]);
      const r = rA + (rE - rA) * Math.pow(u, 0.85);
      const a = q.ae - (1 - u) * 1.6;
      pt.set(r * Math.cos(a), r * Math.sin(a), 0.02 + (zE - 0.02) * u);
      return 0.02 + 0.5 * u;
    }
    if (s < SEG[2]) {
      const u = (s - SEG[1]) / (SEG[2] - SEG[1]);
      const th = q.ae + (TAU - q.ae) * u;
      const rho = rhoAt(th);
      const r = G.Rb + rho * (1 + q.w);
      pt.set(r * Math.cos(th), r * Math.sin(th), q.zl * rho);
      return 0.52 + 0.36 * u;
    }
    const u = (s - SEG[2]) / (SEG[3] - SEG[2]);
    pt.set(G.Rb + G.rho1 * (1 + q.w), G.dischargeTop * 1.15 * u, q.zl * G.rho1);
    return 0.88 + 0.12 * u;
  };
  const mtx = new THREE.Matrix4();
  const ONE = new V3(1, 1, 1);
  const Q0 = new THREE.Quaternion();

  // exploded: the back pull-out unit and the motor slide back, the impeller rides out between them, the suction cover
  // comes forward; the volute stays on its foot
  const EX = {front: new V3(0, 0, 0.3), rotor: new V3(0, 0, -0.3), imp: new V3(0, 0, -0.17), motor: new V3(0, 0, -0.55)};

  let theme0 = theme;
  return {
    root,
    clip,
    imp,
    EX,
    mats: {casingMat, insideMat, shroudMat},
    update(s) {
      const e = s.explode ?? 0;
      front.position.copy(EX.front).multiplyScalar(e);
      rotor.position.copy(EX.rotor).multiplyScalar(e);
      imp.position.copy(EX.imp).multiplyScalar(e);
      motor.position.copy(EX.motor).multiplyScalar(e);
      imp.rotation.z = s.angle;
      spin.rotation.z = s.angle;
      mspin.rotation.z = s.angle;
      // the section: a plane sweeping back to the impeller's mid plane removes the front half of the casing
      const sec = s.section ?? 0;
      clip.constant = sec > 0.001 ? 0.004 + 0.5 * Math.pow(1 - sec, 2) : 10;
      // x-ray: the casing fades to a glass shell
      const xr = s.xray ?? 0;
      casingMat.opacity = 1 - 0.84 * xr;
      insideMat.opacity = 1 - 0.9 * xr;
      casingMat.depthWrite = xr < 0.5;
      insideMat.depthWrite = xr < 0.5;
      // particles: only where they can be seen
      const fo = s.flowOn ?? 0;
      parts.visible = fo > 0.01 && e < 0.05;
      pMat.opacity = fo;
      if (parts.visible) {
        for (let i = 0; i < N; i++) {
          const q = par[i];
          const sv = (((q.ph + s.flow) % 1) + 1) % 1;
          const p = place(q, sv);
          // fade in at the inlet and out above the flange
          const k = Math.min(1, sv / 0.03, (1 - sv) / 0.04);
          mtx.compose(pt, Q0, ONE.set(k, k, k));
          parts.setMatrixAt(i, mtx);
          parts.setColorAt(i, colorAt(p));
        }
        parts.instanceMatrix.needsUpdate = true;
        parts.instanceColor.needsUpdate = true;
      }
      if (s.theme && s.theme !== theme0) {
        theme0 = s.theme;
        insideMat.color.set(COL[theme0].inside);
      }
    },
  };
}
