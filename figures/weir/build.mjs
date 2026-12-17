// Fig 1.2 — a V-notch weir bench for Lesson 1.2 (rational vs empirical equations).
// Water from a supply valve fills an approach channel and spills through a 90° V-notch into a catch tank.
// A hook gauge on a bridge reads the head H above the notch vertex; the card applies the empirical rule
// Q = 1.38 H^2.5 (SI only: H in m, Q in m³/s), which is the rational weir formula with Cd = 0.585 folded in.
//
//   node build.mjs   -> out/weir.html (standalone, light) + out/fragment.html, out/live.js
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SKILL = "C:/Users/Adnan/.claude/skills/anatomy";
const k = await import(pathToFileURL(`${SKILL}/kit/iso-kit.mjs`).href);
const G = await import(pathToFileURL(`${SKILL}/kit/lathe.mjs`).href);
const { kitScript } = await import(pathToFileURL(`${SKILL}/scripts/inline-kit.mjs`).href);

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "out");
mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- model (world units = cm)
const K = 1.38;                       // m^0.5/s : (8/15)·Cd·√(2g)·tan(45°) with Cd = 0.585
const Q_MIN = 0.8, Q_MAX = 12, Q_START = 6.9;     // L/s
const headOf = (qLs) => Math.pow(qLs / 1000 / K, 0.4);   // m
const flowOf = (hM) => K * Math.pow(hM, 2.5) * 1000;     // L/s

// ---------------------------------------------------------------- layout
const WIDTH = 540, HEIGHT = 300;
const CH = { x0: 0, x1: 120, y: 20, wall: 2, h: 42 };     // approach channel, inner half-width 18
const CREST = 20;                                          // notch vertex height above the channel floor
const TANK = { x: 132, y: -26, w: 56, d: 52, r: 2 }, TANK_H = 20, TANK_WATER = 13;
const PLATE = { x: -46, y: -40, w: 250, d: 96, r: 8 }, PLATE_H = 10, FOOT_H = 5;
const GAUGE_X = 62;
const PIPE_Z = 26;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [CH.x0, -CH.y, CH.h + 30], [CH.x1, CH.y, CH.h + 8], [GAUGE_X, 0, CH.h + 44]],
  WIDTH, HEIGHT, { pad: 12, azimuth: 32 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const poly = (pts) => "M" + pts.map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
const open = (pts) => "M" + pts.map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join("L");
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// ---------------------------------------------------------------- base
function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 20))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: Ln(k.sideSeam(PLATE, -PLATE_H + 3, P, 8), { tone: "faint" }) }));
  out.push(Ln(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  out.push(k.corners(PLATE, 10).map(([x, y]) => Ln(k.ring(x, y, 1.6, 0, P, 14), { tone: "lo" }) + D([at([x, y, 0])], { size: 0.45 })).join(""));
  const label = { x: PLATE.x + 14, y: PLATE.y + PLATE.d - 24, w: 50, d: 15, r: 1.5 };
  out.push(S(k.slabOf(label, 0, 0.8, P, 4), { tone: "lo", crease: "none" }));
  out.push(Ln(k.planOutline(k.insetPlan(label, 1.6), 0.8, P), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 5, label.y + 6.6], 0.8, P, "x"), "Q = 1.38 H^2.5", { size: 3.2, tone: "mid" }));
  out.push(Ln(k.lineOnTop([label.x + 5, label.y + 10.4], [label.x + 30, label.y + 10.4], 0.8, P), { tone: "lo", free: true }));
  out.push(D([at([label.x + label.w - 3.4, label.y + 3.4, 0.8]), at([label.x + label.w - 3.4, label.y + label.d - 3.4, 0.8])], { size: 0.4 }));
  return out.join("");
}

// ---------------------------------------------------------------- catch tank (open box: back walls, water, front walls)
const tankWall = (plan) => S(k.slabOf(plan, 0, TANK_H, P, 2, 0.4), { tone: "mid" });
const TW = 2;
function tankBack() {
  return [
    `<path class="iso-halo" d="${k.haloOf(TANK, 0, 2, P)}"/>`,
    S(k.slabOf(TANK, 0, 2, P, 3), { tone: "lo" }),
    tankWall({ x: TANK.x, y: TANK.y, w: TANK.w, d: TW, r: 0.5 }),
    tankWall({ x: TANK.x, y: TANK.y, w: TW, d: TANK.d, r: 0.5 }),
  ].join("");
}
function tankWater() {
  const inner = { x: TANK.x + TW, y: TANK.y + TW, w: TANK.w - 2 * TW, d: TANK.d - 2 * TW, r: 0.4 };
  return `<path class="wr-water" d="${k.slabOf(inner, TANK_WATER, 0.01, P, 2).top}"/>` + Ln(k.planOutline(inner, TANK_WATER, P, 2), { tone: "lo" });
}
function tankFront() {
  const out = [tankWall({ x: TANK.x, y: TANK.y + TANK.d - TW, w: TANK.w, d: TW, r: 0.5 }), tankWall({ x: TANK.x + TANK.w - TW, y: TANK.y, w: TW, d: TANK.d, r: 0.5 })];
  // drain cock on the near wall
  const F = G.frameAlong([TANK.x + TANK.w - 14, TANK.y + TANK.d, 5], [0, 1, 0]);
  out.push(S(G.disc(0, 3, 2.2, F, P), { tone: "mid" }), S(G.disc(3, 5, 1.2, F, P), { tone: "lo" }));
  // level tube on the near wall: a closed slot with the water line
  const fy = TANK.y + TANK.d + 0.05, x0 = TANK.x + 8, x1 = TANK.x + 12;
  out.push(`<path class="wr-water" d="${poly([[x0, fy, 3], [x1, fy, 3], [x1, fy, TANK_WATER], [x0, fy, TANK_WATER]])}"/>`);
  out.push(Ln(poly([[x0, fy, 3], [x1, fy, 3], [x1, fy, TANK_H - 3], [x0, fy, TANK_H - 3]]), { tone: "mid" }));
  out.push(Ln(k.segment([x0, fy, TANK_WATER], [x1, fy, TANK_WATER], P), { tone: "hi" }));
  return out.join("");
}

// ---------------------------------------------------------------- approach channel
const wallPlan = { back: { x: CH.x0, y: -CH.y, w: CH.x1 - CH.x0, d: CH.wall, r: 0.6 }, front: { x: CH.x0, y: CH.y - CH.wall, w: CH.x1 - CH.x0 - CH.wall, d: CH.wall, r: 0.6 }, end: { x: CH.x0, y: -CH.y, w: CH.wall, d: 2 * CH.y, r: 0.6 } };
const LEGS = [12, 100];
function channelBack() {
  const out = [];
  // legs and the floor
  for (const x of LEGS) for (const y of [-CH.y + 3, CH.y - 3]) {
    if (y > 0) continue;
    out.push(S(k.slabOf({ x: x - 3, y: y - 3, w: 6, d: 6, r: 1 }, 0, 8, P, 2, 0.3), { tone: "lo" }));
  }
  out.push(S(k.slabOf({ x: CH.x0, y: -CH.y, w: CH.x1 - CH.x0, d: 2 * CH.y, r: 0.6 }, 8, 2, P, 2, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf(wallPlan.back, 10, CH.h - 10, P, 2, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf(wallPlan.end, 10, CH.h - 10, P, 2, 0.4), { tone: "mid" }));
  // stilling baffle near the inlet: a perforated plate across the channel
  const bx = CH.x0 + 16, by0 = -CH.y + CH.wall, by1 = CH.y - CH.wall;
  out.push(`<path class="iso-fill" d="${poly([[bx, by0, 10], [bx, by1, 10], [bx, by1, CH.h - 6], [bx, by0, CH.h - 6]])}" style="fill:var(--anatomy-shade-2)"/>`);
  out.push(Ln(poly([[bx, by0, 10], [bx, by1, 10], [bx, by1, CH.h - 6], [bx, by0, CH.h - 6]]), { tone: "mid" }));
  const holes = [];
  for (let iy = 0; iy < 6; iy++) for (let iz = 0; iz < 4; iz++) holes.push(at([bx, by0 + 4 + iy * 5.6, 14 + iz * 5.5]));
  out.push(D(holes, { size: 0.7, tone: "lo" }));
  return out.join("");
}
function channelWater(zw) {
  const y0 = -CH.y + CH.wall, y1 = CH.y - CH.wall, x0 = CH.x0 + CH.wall, x1 = CH.x1 - CH.wall;
  return `<path class="wr-water" d="${poly([[x0, y0, zw], [x1, y0, zw], [x1, y1, zw], [x0, y1, zw]])}"/>` + Ln(poly([[x0, y0, zw], [x1, y0, zw], [x1, y1, zw], [x0, y1, zw]]), { tone: "lo" });
}
function channelFront() {
  const out = [];
  for (const x of LEGS) out.push(S(k.slabOf({ x: x - 3, y: CH.y - 6, w: 6, d: 6, r: 1 }, 0, 8, P, 2, 0.3), { tone: "lo" }));
  out.push(S(k.slabOf(wallPlan.front, 10, CH.h - 10, P, 2, 0.4), { tone: "mid", inner: Ln(k.sideSeam(wallPlan.front, 26, P, 2), { tone: "faint" }) }));
  out.push(D([18, 46, 74, 102].map((x) => at([x, CH.y, 14])), { size: 0.45 }));
  return out.join("");
}

// the notch plate closes the channel's downstream end; its face lies in the plane x = CH.x1
function notchPlate(zw) {
  const x = CH.x1, t = CH.wall, y0 = -CH.y, y1 = CH.y, z0 = 10, z1 = CH.h, v = CREST + 10;   // vertex at z = 30 (floor at 10)
  const half = z1 - v;                                   // 90° notch: half-width = height above vertex
  const face = [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, half, z1], [x, 0, v], [x, -half, z1], [x, y0, z1]];
  const top = (ya, yb) => poly([[x - t, ya, z1], [x, ya, z1], [x, yb, z1], [x - t, yb, z1]]);
  const out = [];
  out.push(`<path class="iso-fill" d="${poly(face)}" style="fill:var(--anatomy-shade-3)"/>`);
  out.push(`<path class="iso-fill" d="${top(y0, -half)}" style="fill:var(--anatomy-top)"/>`, `<path class="iso-fill" d="${top(half, y1)}" style="fill:var(--anatomy-top)"/>`);
  // the V's chamfered knife edges
  out.push(`<path class="iso-fill" d="${poly([[x, 0, v], [x, half, z1], [x - t, half + t, z1], [x - t, 0, v - t * 1.4]])}" style="fill:var(--anatomy-shade-1)"/>`);
  // water spilling through the notch: the wetted triangle in the face plane
  const hw = zw - v;
  if (hw > 0.2) out.push(`<path class="wr-water" d="${poly([[x + 0.05, 0, v], [x + 0.05, hw, zw], [x + 0.05, -hw, zw]])}"/>`);
  const surface = hw > 0.2 ? Ln(open([[x + 0.05, -hw, zw], [x + 0.05, hw, zw]]), { tone: "lo" }) : "";
  out.push(Ln(poly(face), { tone: "mid" }));
  out.push(surface);
  out.push(Ln(open([[x, half, z1], [x - t, half + t, z1]]) + open([[x, 0, v], [x - t, 0, v - t * 1.4]]) + open([[x - t, half + t, z1], [x - t, 0, v - t * 1.4]]), { tone: "lo" }));
  // bolts round the plate, and the notch angle engraving
  out.push(D([[y0 + 3, z0 + 3], [y1 - 3, z0 + 3], [y0 + 3, z1 - 3], [y1 - 3, z1 - 3], [0, z0 + 3], [y0 + 3, (z0 + z1) / 2], [y1 - 3, (z0 + z1) / 2]].map(([y, z]) => at([x + 0.05, y, z])), { size: 0.45 }));
  return out.join("");
}
const VERTEX = CREST + 10;

// the nappe: a V-shaped sheet leaving the notch; upper and lower surfaces follow projectile paths
function nappe(zw) {
  const h = (zw - VERTEX) / 100;                         // m
  if (h <= 0.002) return "";
  const g = 981;                                         // cm/s²
  const vTop = Math.sqrt(2 * g * 0.15 * h * 100), vLow = Math.sqrt(2 * g * h * 100);   // surface layer slower than the vertex jet
  const path = (z0, v, ys) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const tt = i * 0.02;
      const z = z0 - 0.5 * g * tt * tt;
      if (z < TANK_WATER) { const tw = Math.sqrt(2 * (z0 - TANK_WATER) / g); pts.push([CH.x1 + v * tw, 0, TANK_WATER]); break; }
      pts.push([CH.x1 + v * tt, ys * Math.max(0.25, 1 - i / 18), z]);
    }
    return pts;
  };
  const hw = zw - VERTEX;
  const upperNear = path(zw, vTop, 0);
  const lower = path(VERTEX, vLow, 0);
  const sheet = [...upperNear, ...[...lower].reverse()];
  const centre = path((zw + VERTEX) / 2, (vTop + vLow) / 2, 0);
  return `<path class="wr-water wr-jet" d="${poly(sheet)}"/>` + Ln(open(upperNear), { tone: "lo" }) + Ln(open(lower), { tone: "lo" })
    + `<path class="iso-line" data-tone="lo" data-flow="" data-free="both" d="${open(centre)}" style="stroke-dasharray:2 5"/>`;
}

// ---------------------------------------------------------------- supply pipe and valve at the inlet end
function supply() {
  const F = G.frameAlong([CH.x0, 0, PIPE_Z], [-1, 0, 0]);      // s grows away from the channel
  const out = [];
  out.push(S(G.ringBand(0, 2.6, 3, 6.4, F, P), { tone: "mid" }));
  out.push(S(G.disc(2.6, 34, 3, F, P), { tone: "hi" }));
  // valve body and handwheel stem
  out.push(S(G.disc(14, 24, 5, F, P), { tone: "mid", inner: Ln(G.arcOf(F, 19, 5, P), { tone: "faint" }) }));
  out.push(S(k.cylinder(CH.x0 - 19, 0, 1.6, PIPE_Z + 4.6, 9, P, 16), { tone: "mid", crease: "none" }));
  out.push(S(G.ringBand(34, 36, 3, 6.4, F, P), { tone: "mid" }));
  // riser from the bench up to the pipe end
  out.push(S(k.cylinder(CH.x0 - 37, 0, 3, 0, PIPE_Z, P, 24), { tone: "hi", inner: Ln(k.sideArc(CH.x0 - 37, 0, 3, 6, P, 16), { tone: "faint" }) }));
  out.push(S(k.cylinder(CH.x0 - 37, 0, 5, 0, 2.4, P, 28), { tone: "lo" }));
  return out.join("");
}
const WHEEL = [CH.x0 - 19, 0], WHEEL_Z = PIPE_Z + 13.6, WHEEL_R = 7;
const wheelSolid = () => S(k.cylinder(WHEEL[0], WHEEL[1], WHEEL_R, WHEEL_Z, 2.2, P, 40, 0.3), { tone: "mid" }) + Ln(k.knurl(WHEEL[0], WHEEL[1], WHEEL_R, WHEEL_Z, WHEEL_Z + 2.2, 36, P), { tone: "lo" });
const wheelSpokes = (q) => {
  const a0 = (q / Q_MAX) * Math.PI * 1.5;
  const [x, y] = WHEEL;
  return [0, 1, 2].map((i) => { const a = a0 + (i * Math.PI * 2) / 3; return k.lineOnTop([x, y], [x + Math.sin(a) * (WHEEL_R - 0.6), y - Math.cos(a) * (WHEEL_R - 0.6)], WHEEL_Z + 2.25, P); }).join("");
};

// ---------------------------------------------------------------- hook gauge on a bridge across the channel
const BR = { x: GAUGE_X - 5, y: -CH.y - 3, w: 10, d: 2 * CH.y + 6, r: 1 }, BR_Z = CH.h;
const SCALE = { x: GAUGE_X + 5, y: CH.y + 3, z0: CH.h + 3, z1: CH.h + 40 };
const ROD_LEN = 46;
function bridge() {
  const out = [S(k.slabOf(BR, BR_Z, 3, P, 3, 0.5), { tone: "mid" })];
  out.push(D([at([GAUGE_X - 2.5, -CH.y - 1, BR_Z + 3]), at([GAUGE_X + 2.5, CH.y + 1, BR_Z + 3])], { size: 0.45 }));
  // bracket the rod slides through
  out.push(S(k.slabOf({ x: GAUGE_X - 4, y: -4, w: 8, d: 8, r: 1.2 }, BR_Z + 3, 6, P, 3, 0.4), { tone: "mid" }));
  return out.join("");
}
function scale() {
  // a vertical ruler standing on the bridge's near end, graduated in cm of head above the notch vertex
  const plan = { x: GAUGE_X - 1, y: CH.y - 1, w: 2, d: 3.4, r: 0.4 };
  const out = [S(k.slabOf(plan, BR_Z + 3, SCALE.z1 - BR_Z - 3, P, 2, 0.3), { tone: "hi" })];
  const fy = CH.y + 2.45, x0 = GAUGE_X + 1;
  const minor = [], major = [];
  for (let h = 0; h <= 20; h++) {
    const z = scaleZ(h);
    (h % 5 === 0 ? major : minor).push(open([[x0, fy, z], [x0 - (h % 5 === 0 ? 1.8 : 1), fy, z]]));
  }
  out.push(Ln(minor.join(""), { tone: "lo" }), Ln(major.join(""), { tone: "mid" }));
  return out.join("");
}
// the ruler is a hook-gauge scale: the pointer on the rod sits at scaleZ(H in cm)
const scaleZ = (hCm) => BR_Z + 8 + hCm * 1.4;
function rod() {
  // built for the water surface at the notch vertex (H = 0); moved by translateAlong(z = zw - VERTEX)
  const out = [];
  const x = GAUGE_X, tip = VERTEX;
  out.push(S(k.cylinder(x, 0, 0.9, tip + 2.5, ROD_LEN, P, 14), { tone: "hi", crease: "none", lit: true }));
  out.push(S(k.cylinder(x, 0, 0.5, tip, 2.5, P, 10), { tone: "hi", crease: "none", lit: true }));        // the point
  // pointer arm from the rod to the scale, and the knurled lock knob at the top
  const pz = scaleZ(0);
  out.push(S(k.slabOf({ x: x - 0.6, y: 0.9, w: 1.2, d: CH.y + 0.6, r: 0.3 }, pz - 0.5, 1, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(x, 0, 2.6, tip + 2.5 + ROD_LEN, 3, P, 24), { tone: "mid" }));
  out.push(Ln(k.knurl(x, 0, 2.6, tip + 2.5 + ROD_LEN, tip + 5.5 + ROD_LEN, 20, P), { tone: "lo" }));
  return out.join("");
}
const ripple = (zw) => Ln(k.ring(GAUGE_X, 0, 2.2, zw + 0.05, P, 20), { tone: "lo" }) + Ln(k.ring(GAUGE_X, 0, 3.8, zw + 0.05, P, 24), { tone: "faint" });

// ---------------------------------------------------------------- assemble
const H0 = headOf(Q_START) * 100;              // cm
const ZW0 = VERTEX + H0;
const body = [
  base(),
  supply(),
  wheelSolid(),
  `<path data-part="spokes" class="iso-line" data-tone="hi" d="${wheelSpokes(Q_START)}" style="stroke-width:.9"/>`,
  D([at([WHEEL[0], WHEEL[1], WHEEL_Z + 2.25])], { size: 0.6, tone: "hi" }),
  tankBack(),
  tankWater(),
  `<g data-part="splash">${Ln(k.ring(CH.x1 + 20, 0, 4, TANK_WATER + 0.05, P, 24), { tone: "lo" })}</g>`,
  channelBack(),
  `<g data-part="water">${channelWater(ZW0)}</g>`,
  `<g data-part="ripple">${ripple(ZW0)}</g>`,
  `<g data-part="rod" transform="${k.translateAlong(P, [0, 0, H0])}">${rod()}</g>`,
  channelFront(),
  `<g data-part="plate">${notchPlate(ZW0)}</g>`,
  `<g data-part="nappe">${nappe(ZW0)}</g>`,
  tankFront(),
  bridge(),
  scale(),
];

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT, body,
  label: "A V-notch weir bench. A supply valve fills an approach channel; the water spills through a 90 degree V-notch plate into a catch tank. A hook gauge on a bridge reads the head H above the notch vertex, and the card applies the empirical rule Q = 1.38 H to the power 2.5, with H in metres and Q in cubic metres per second.",
});

const STYLE = `
.wr-stage .wr-water{fill:var(--anatomy-faint);opacity:.85}
.wr-stage .wr-jet{opacity:.7}
.wr-stage{outline:none;cursor:ew-resize}
.wr-stage:focus-visible{outline:2px solid var(--anatomy-mid);outline-offset:4px;border-radius:6px}
`;

// ---------------------------------------------------------------- live behaviour
const live = `
function initWeir(root) {
  const P = ${JSON.stringify(P)};
  const K = ${K}, QMIN = ${Q_MIN}, QMAX = ${Q_MAX}, VERTEX = ${VERTEX};
  const CH = ${JSON.stringify(CH)}, CREST = ${CREST}, TANK_WATER = ${TANK_WATER}, GAUGE_X = ${GAUGE_X};
  const WHEEL = ${JSON.stringify(WHEEL)}, WHEEL_Z = ${WHEEL_Z}, WHEEL_R = ${WHEEL_R}, Q_MAX = ${Q_MAX};
  const at = (p) => iso(p, P);
  const poly = ${poly.toString()};
  const open = ${open.toString()};
  const Ln = (d, style) => lineSvg(d, style);
  const channelWater = ${channelWater.toString().replace(/k\./g, "")};
  const ripple = ${ripple.toString().replace(/k\./g, "")};
  const notchPlate = ${notchPlate.toString().replace(/k\./g, "")};
  const nappe = ${nappe.toString().replace(/k\./g, "")};
  const wheelSpokes = ${wheelSpokes.toString().replace(/k\./g, "")};
  const D = (points, style) => dotsSvg(points, style);
  const stage = root.querySelector(".wr-stage");
  if (!stage || stage.dataset.live) return;
  stage.dataset.live = "1";
  const svg = stage.querySelector("svg");
  const part = (name) => svg.querySelector('[data-part="' + name + '"]');
  const water = part("water"), rip = part("ripple"), rod = part("rod"), plate = part("plate"), jet = part("nappe"), spokes = part("spokes");
  const readout = stage.closest(".iso-plate").querySelector("[data-readout]");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const headOf = (q) => Math.pow(q / 1000 / K, 0.4);
  const TOUR = [6.9, 2.0, 11.0, 4.4];
  let qSet = ${Q_START}, h = headOf(qSet), touring = true, tourIndex = 0, tourClock = 0, frame = 0, last = 0, visible = false, idle = 0, drawnH = -1;
  function say(text) { if (readout.textContent !== text) readout.textContent = text; stage.setAttribute("aria-valuetext", text); }
  function draw() {
    const hCm = h * 100, zw = VERTEX + hCm;
    if (Math.abs(hCm - drawnH) > 0.02) {
      drawnH = hCm;
      water.innerHTML = channelWater(zw);
      rip.innerHTML = ripple(zw);
      plate.innerHTML = notchPlate(zw);
      jet.innerHTML = nappe(zw);
      rod.setAttribute("transform", translateAlong(P, [0, 0, hCm]));
    }
    spokes.setAttribute("d", wheelSpokes(qSet));
    const q = K * Math.pow(h, 2.5) * 1000;
    stage.setAttribute("aria-valuenow", qSet.toFixed(1));
    say("H = " + h.toFixed(3) + " m → Q = 1.38·H^2.5 = " + q.toFixed(2) + " L/s");
  }
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (touring) { tourClock += dt; if (tourClock > 4.5) { tourClock = 0; tourIndex = (tourIndex + 1) % TOUR.length; qSet = TOUR[tourIndex]; } }
    const target = headOf(qSet);
    h += (target - h) * (1 - Math.exp(-dt / 0.9));     // the channel fills and drains over about a second
    if (Math.abs(target - h) < 1e-5) h = target;
    draw();
    const settled = !touring && h === target;
    frame = visible && !settled ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
  const steer = (value) => {
    touring = false; qSet = Math.min(QMAX, Math.max(QMIN, Math.round(value * 10) / 10));
    clearTimeout(idle); idle = setTimeout(() => { touring = true; tourClock = 0; run(); }, 6000);
    if (still.matches) { h = headOf(qSet); draw(); } else run();
  };
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) run(); else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  }, { rootMargin: "80px 0px" }).observe(stage);
  stage.addEventListener("pointermove", (event) => {
    const box = svg.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, ((event.clientX - box.left) / box.width - 0.1) / 0.8));
    steer(QMIN + share * (QMAX - QMIN));
  });
  stage.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5 }[event.key];
    if (event.key === "Home") { event.preventDefault(); steer(QMIN); return; }
    if (event.key === "End") { event.preventDefault(); steer(QMAX); return; }
    if (step === undefined) return;
    event.preventDefault(); steer(qSet + step);
  });
  if (still.matches) touring = false;
  draw();
}
`;

const plate = k.plateHtml({
  fig: "Fig 1.2",
  title: "V-notch weir",
  hint: "Hover to open the supply valve",
  readout: `H = ${(H0 / 100).toFixed(3)} m → Q = 1.38·H^2.5 = ${flowOf(H0 / 100).toFixed(2)} L/s`,
  keys: [
    { mark: "lit", label: "Hook gauge point: it rests on the water surface and reads H" },
    { mark: "raised", label: "90° V-notch plate: the weir the empirical rule was fitted to" },
  ],
  caption:
    "Q = 1.38 H^2.5 is an empirical equation: its constant 1.38 carries the units m^0.5/s, so H must be in metres and Q comes out in m³/s. The rational form Q = (8/15)·Cd·√(2g)·tan(θ/2)·H^2.5 is dimensionally homogeneous and gives the same number with Cd = 0.585. — المعادلة Q = 1.38 H^2.5 تجريبية: الثابت 1.38 يحمل وحدات، لذا يجب إدخال H بالمتر.",
  body: `<style>${STYLE}</style><div class="iso-stage wr-stage" tabindex="0" role="slider" aria-label="V-notch weir: arrow keys change the supply flow" aria-valuemin="${Q_MIN}" aria-valuemax="${Q_MAX}" aria-valuenow="${Q_START}">${svg}</div>`,
});

writeFileSync(join(OUT, "weir.html"), k.pageHtml({ title: "V-notch weir", theme: "light", body: plate, script: kitScript() + live + "\ninitWeir(document);", width: 760 }));
writeFileSync(join(OUT, "fragment.html"), `<div class="iso wr-wrap" data-theme="light">${plate}</div>`);
writeFileSync(join(OUT, "live.js"), `(function () {\n${kitScript()}\n${live}\nwindow.initWeir = initWeir;\n})();\n`);
console.log("wrote weir.html + fragment, live.js");
