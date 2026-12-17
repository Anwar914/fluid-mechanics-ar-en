// The pump film: the operator's script (run, speed, valve, views, display modes), every mechanical quantity as a pure
// function of film time, the camera, the cursor, the labels, and makeFilm() for frame capture. live.js reuses all of it
// for the auto tour.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY} from './console.js';
import {operate, P} from './model.js';
import {G, REND} from './pump3d.js';
import {createStage} from './stage.js';

export const SCRIPT = [
  {t: 0, view: 'hero'},
  {t: 1.6, display: 'labels'},
  {t: 4.6, display: 'labels'},
  {t: 4.9, view: 'face'},
  {t: 5.3, display: 'section'},
  {t: 6.9, display: 'flow'},
  {t: 9.6, valve: 0.12},
  {t: 12.8, valve: 1.0},
  {t: 14.4, speed: 1.15},
  {t: 16.6, speed: 0.8},
  {t: 18.6, display: 'flow'},
  {t: 18.9, display: 'section'},
  {t: 19.2, view: 'side'},
  {t: 19.7, display: 'exploded'},
  {t: 22.4, display: 'exploded'},
  {t: 22.8, view: 'hero'},
  {t: 23.1, display: 'xray'},
  {t: 23.4, display: 'flow'},
  {t: 23.8, speed: 1.0},
  {t: 24.4, display: 'orbit'},
];
export const DURATION = 28;
export const VIS = 1 / 20; // the impeller is shown at 1/20 of its real speed (24 rev/s would strobe)
export const FLOW_K = 1 / (3.4 * 44); // particle cycles per litre: one trip in about 3.4 s at 44 L/s
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ set points and display toggles at film time t
const setAt = (key, t, v0) => {
  let v = v0;
  let prev = v0;
  let t0 = -9;
  for (const e of SCRIPT)
    if (e[key] !== undefined && e.t <= t) {
      prev = v;
      v = e[key];
      t0 = e.t;
    }
  return prev + (v - prev) * ss(t0, t0 + 1.4, t);
};
export const valveAt = (t) => setAt('valve', t, 1);
export const speedSetAt = (t) => setAt('speed', t, 1);
export const displayAt = (t) => {
  const out = Object.fromEntries(DISPLAY.map((k) => [k, 0]));
  for (const e of SCRIPT) if (e.display && e.t <= t) out[e.display] = out[e.display] ? 0 : 1;
  return out;
};
const lastFlip = (key, t) => SCRIPT.filter((e) => e.display === key && e.t <= t).pop()?.t ?? -9;
export const easedDisplay = (key, t, dur = 0.8) => {
  const on = displayAt(t)[key];
  const k = ss(lastFlip(key, t), lastFlip(key, t) + dur, t);
  return on ? k : 1 - k;
};

// the motor follows its set speed with a lag; the impeller angle and the particles' travel are integrated once here
const DT = 1 / 240;
export const MOTOR_TAU = 0.55;
const NR = [1];
const ANG = [0];
const FLOW = [0];
for (let i = 1; i * DT <= DURATION + 1; i++) {
  const t = (i - 0.5) * DT;
  const nr = NR[i - 1] + (speedSetAt(t) - NR[i - 1]) * (1 - Math.exp(-DT / MOTOR_TAU));
  NR.push(nr);
  const o = operate(nr, valveAt(t));
  ANG.push(ANG[i - 1] + ((o.N * 2 * Math.PI) / 60) * VIS * DT);
  FLOW.push(FLOW[i - 1] + o.Q * FLOW_K * DT);
}
const look = (A, t) => {
  const u = Math.max(0, Math.min(A.length - 2, t / DT));
  const i = Math.floor(u);
  return A[i] + (A[i + 1] - A[i]) * (u - i);
};
export const mechAt = (t) => ({nr: look(NR, t), angle: look(ANG, t), flow: look(FLOW, t), v: valveAt(t), nrSet: speedSetAt(t)});

// ------------------------------------------------------------ views
export const VIEW_FN = {
  hero: (u) => ({tx: 0.0, ty: -0.06, tz: -0.36, az: 38 + 1.5 * u, el: 17, d: 3.3, sx: 0, sy: -28}),
  face: (u) => ({tx: 0.06, ty: 0.0, tz: 0, az: 10 + 1.0 * u, el: 9, d: 2.45, sx: 0, sy: -24}),
  side: (u) => ({tx: 0, ty: -0.06, tz: -0.62, az: 90 + 1.2 * u, el: 11, d: 4.4, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: -0.1, tz: -0.42, az: 28 + u, el: 60, d: 3.3, sx: 0, sy: -24}),
  impeller: (u) => ({tx: 0.04, ty: 0.0, tz: 0, az: 22 + 1.4 * u, el: 14, d: 1.1, sx: 0, sy: -24}),
};
const VIEWS = SCRIPT.filter((e) => e.view).map((e) => [e.t, e.view]);
const blend = (a, b, k) => {
  const o = {};
  for (const key in b) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : a[key] + (b[key] - a[key]) * k;
  return o;
};
export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0]);
  let o = cur;
  if (i > 0) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = blend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ the operator's pointer
const REST = [[820, 470], [740, 400], [900, 520], [800, 380]];
export function makeCursor(ui) {
  const EV = SCRIPT.filter((e) => e.t > 0).map((e) => {
    const key = e.view ?? e.display ?? (e.valve !== undefined ? 'valve' : 'speed');
    return {t: e.t, spot: ui.spots[key]};
  });
  const WP = [[0, 900, 600]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.16, ...e.spot], [e.t + 0.22, ...e.spot]);
    WP.push([e.t + 1.3, ...REST[i % REST.length]]);
  });
  WP.sort((a, b) => a[0] - b[0]);
  return (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const k = ss(t0, t1, t);
    const len = Math.hypot(x1 - x0, y1 - y0);
    const bow = Math.sin(Math.PI * k) * Math.min(24, len * 0.07);
    let press = false;
    let ring = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.07 && t < e.t + 0.09) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        ring = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {x: x0 + (x1 - x0) * k + (len ? (-(y1 - y0) / len) * bow : 0), y: y0 + (y1 - y0) * k + (len ? ((x1 - x0) / len) * bow : 0), press, ring, ringX: rx, ringY: ry};
  };
}

// ------------------------------------------------------------ labels: points on the pump, moved with their group
const V3 = THREE.Vector3;
const PARTS = [
  {name: 'SUCTION NOZZLE', sub: 'فوهة السحب: الماء يدخل محورياً', at: () => new V3(0, 0.078, 0.15), g: 'front'},
  {name: 'IMPELLER EYE', sub: 'عين الدافعة: أقل ضغط', at: () => new V3(-0.03, 0.045, 0.05), g: 'imp'},
  {name: 'BACKWARD-CURVED VANES', sub: 'ريش منحنية للخلف تدفع الماء للخارج', at: () => new V3(-0.1, -0.08, 0.0), g: 'imp'},
  {name: 'VOLUTE', sub: 'الحلزون: مقطع يكبر، السرعة تصير ضغطاً', at: () => new V3(-0.24, -0.12, 0.03), g: null},
  {name: 'CUTWATER', sub: 'لسان الحلزون', at: () => new V3(G.Rb * Math.cos(0.3), G.Rb * Math.sin(0.3), 0.01), g: null},
  {name: 'DISCHARGE', sub: 'فوهة الطرد: أعلى ضغط', at: () => new V3(REND + 0.06, 0.28, 0), g: null},
  {name: 'SHAFT & BEARINGS', sub: 'العمود والمحامل', at: () => new V3(0, 0.1, -0.27), g: 'rotor'},
  {name: 'COUPLING', sub: 'وصلة القارنة', at: () => new V3(0, 0.072, -0.5), g: 'rotor'},
  {name: 'MOTOR', sub: 'المحرك الكهربائي', at: () => new V3(0, 0.19, -0.86), g: 'motor'},
];
export function makeLabels(st) {
  const ex = st.pump.EX;
  return (explode, o) => {
    if (o < 0.02) return [];
    const pts = PARTS.map((p) => {
      const q = p.at();
      if (p.g) q.addScaledVector(ex[p.g], explode);
      return {p, at: st.project(q)};
    }).filter((x) => x.at && x.at[0] > 340 && x.at[0] < 1260 && x.at[1] > 110 && x.at[1] < 735);
    const L = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const R = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 124;
      for (const c of col) {
        y = Math.max(y, Math.min(700, c.at[1] - 12));
        out.push({name: c.p.name, sub: c.p.sub, at: c.at, label: [x, y], w, o});
        y += 40;
      }
    };
    stack(L, 340, 205);
    stack(R, 1060, 205);
    return out;
  };
}

export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'pump', subtitle: ''}, director: {enabled: false}, watermark: ''};

export function makeFilm() {
  return async ({canvas, capture}) => {
    const st = createStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'));
    const cursorAt = makeCursor(ui);
    const labels = makeLabels(st);
    return {
      resize,
      render(t) {
        const m = mechAt(t);
        const disp = displayAt(t);
        const explode = easedDisplay('exploded', t, 1.0);
        const cam = camAt(t, disp.orbit);
        st.frame(
          {angle: m.angle, flow: m.flow, section: easedDisplay('section', t, 1.1), xray: easedDisplay('xray', t), explode, flowOn: easedDisplay('flow', t, 0.6)},
          {...cam, az: cam.az * D2R, el: cam.el * D2R},
        );
        const [vt0, view] = viewAt(t);
        ui.update({
          op: operate(m.nr, m.v),
          nrSet: m.nrSet,
          v: m.v,
          running: true,
          explode,
          view,
          display: disp,
          callouts: labels(explode, easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t)),
          cursor: cursorAt(t),
        });
        return {};
      },
    };
  };
}
export const run = () => runSim(DEFAULTS, makeFilm());
void P;
