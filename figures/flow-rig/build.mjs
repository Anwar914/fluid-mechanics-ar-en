// Fig 1.1 — a flow-timing bench for Lesson 1.1 (x = u·t).
// A 2 m glass tube runs from a header tank to a catch tray. A syringe drops a slug of dye into the water,
// two light gates 2.00 m apart start and stop a stopwatch, and the valve knob on the tank sets the speed.
// Everything the card shows comes from one model: x = u·t, t = L/u, u = L/t.
//
//   node build.mjs            -> out/flow-rig.html (standalone, light) + out/fragment.html, out/live.js, out/iso.css
//   node build.mjs --dark     -> out/flow-rig-dark.html (standalone check of the dark theme)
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
const dark = process.argv.includes("--dark");

// ---------------------------------------------------------------- model (1 world unit = 1 cm)
const L_CM = 200;            // gate to gate: the book's 2 m pipe (Al-Kamil, Ch. 1, p. 4)
const U_MIN = 0.5, U_MAX = 3.0, U_START = 2.0;   // m/s
const SLOW = 4;              // the animation runs 4× slower than real time; the clock shows real time
const PER_TURN = 2;          // one turn of the stopwatch hand = 2 s

// ---------------------------------------------------------------- layout
const WIDTH = 640, HEIGHT = 292;
const TZ = 30, TR = 5, TR_IN = 4;          // tube axis height and radii
const TANK = { x: -86, y: -24, w: 44, d: 48, r: 3 }, TANK_H = 62;
const TUBE_FROM = TANK.x + TANK.w;          // -42: the tank wall
const TUBE_TO = 214;
const INJECT_X = -22;
const GATES = [0, L_CM];
const SUPPORTS = [52, 148];
const BLOCK_TOP = TZ - 6.2;                 // the clamp band's underside rests on the block
const TRAY = { x: 206, y: -22, w: 48, d: 44, r: 4 }, TRAY_H = 11;
const PLATE = { x: -100, y: -36, w: 368, d: 108, r: 8 }, PLATE_H = 10, FOOT_H = 5;
const WATCH = [100, 35], WATCH_R = 15, STAND = { x: 80, y: 20, w: 40, d: 30, r: 3 }, STAND_H = 7, DIAL_Z = STAND_H, DIAL_H = 7;
const DIAL_TOP = DIAL_Z + DIAL_H;
const KNOB = [TANK.x + 30, TANK.y + 34], KNOB_R = 6, KNOB_Z = TANK_H + 1.4, KNOB_H = 5;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), ...k.boxCorners(TANK, 0, TANK_H + 8), [INJECT_X, 0, 74], [GATES[0], 0, 52], [GATES[1], 0, 52]],
  WIDTH, HEIGHT, { pad: 12, azimuth: 62 },
);
const AX = G.frameAlong([0, 0, TZ], [1, 0, 0]);   // the tube axis, s = x
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const screwRing = (x, y, z) => Ln(k.ring(x, y, 1.6, z, P, 14), { tone: "lo" }) + D([at([x, y, z])], { size: 0.45 });

// ---------------------------------------------------------------- base
function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 20))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: Ln(k.sideSeam(PLATE, -PLATE_H + 3, P, 8), { tone: "faint" }) }));
  out.push(Ln(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  out.push(k.corners(PLATE, 10).map(([x, y]) => screwRing(x, y, 0)).join(""));
  // ruler strip under the measured length: a tick every 5 cm, a major every 50 cm, zero at gate 1
  const strip = { x: GATES[0] - 6, y: PLATE.y + PLATE.d - 15, w: L_CM + 12, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(GATES[0], GATES[1], 5, 10, strip.y + 0.6, 0.6, [2, 3.8], P);
  out.push(Ln(ticks.minor, { tone: "lo" }), Ln(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2.5, strip.y + 4.6, 0.6]), at([strip.x + strip.w - 2.5, strip.y + 4.6, 0.6])], { size: 0.45 }));
  // label plate with the one engraved label
  const label = { x: PLATE.x + 14, y: PLATE.y + PLATE.d - 26, w: 46, d: 16, r: 1.5 };
  out.push(S(k.slabOf(label, 0, 0.8, P, 4), { tone: "lo", crease: "none" }));
  out.push(Ln(k.planOutline(k.insetPlan(label, 1.6), 0.8, P), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 5, label.y + 6.8], 0.8, P, "x"), "x = u · t", { size: 3.4, tone: "mid" }));
  out.push(Ln(k.lineOnTop([label.x + 5, label.y + 10.2], [label.x + 32, label.y + 10.2], 0.8, P), { tone: "lo", free: true }));
  out.push(Ln(k.lineOnTop([label.x + 5, label.y + 12.6], [label.x + 24, label.y + 12.6], 0.8, P), { tone: "lo", free: true }));
  out.push(D([at([label.x + label.w - 3.4, label.y + 3.4, 0.8]), at([label.x + label.w - 3.4, label.y + label.d - 3.4, 0.8])], { size: 0.4 }));
  return out.join("");
}

// ---------------------------------------------------------------- catch tray at the outlet
function tray() {
  const out = [S(k.slabOf(TRAY, 0, TRAY_H, P, 6, 1), { tone: "mid", inner: Ln(k.sideSeam(TRAY, 3, P, 6), { tone: "faint" }) })];
  const well = k.insetPlan(TRAY, 4);
  out.push(S(k.slabOf(well, TRAY_H - 0.1, 0.1, P, 5), { tone: "lo", flat: true, crease: "none" }));
  out.push(Ln(k.planOutline(well, TRAY_H, P, 5), { tone: "lo" }));
  out.push(Ln(k.planOutline(k.insetPlan(well, 3), TRAY_H, P, 5), { tone: "faint" }));
  out.push(D(k.corners(TRAY, 2).map(([x, y]) => at([x, y, TRAY_H])), { size: 0.4 }));
  return out.join("");
}

// ---------------------------------------------------------------- header tank with valve knob and filler cap
function tank() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TANK, 0, 2, P)}"/>`];
  out.push(S(k.slabOf(TANK, 0, 4, P, 4, 0.6), { tone: "lo" }));
  out.push(S(k.slabOf(k.insetPlan(TANK, 1.5), 4, TANK_H - 8, P, 4, 0.8), {
    tone: "mid",
    inner: [18, 34, 50].map((z) => Ln(k.sideSeam(k.insetPlan(TANK, 1.5), z, P, 4), { tone: "faint" })).join(""),
  }));
  out.push(S(k.slabOf(TANK, TANK_H - 4, 4, P, 4, 0.6), { tone: "mid" }));
  out.push(Ln(k.planOutline(k.insetPlan(TANK, 4), TANK_H, P, 4), { tone: "faint" }));
  out.push(D(k.corners(TANK, 3).map(([x, y]) => at([x, y, TANK_H])), { size: 0.45 }));
  // level sight glass on the near face: a closed slot, a glass strip and the water line
  const fy = TANK.y + TANK.d + 0.05, gx0 = TANK.x + 30, gx1 = TANK.x + 36, gz0 = 9, gz1 = TANK_H - 12;
  const face = (pts) => "M" + pts.map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
  out.push(`<path class="iso-fill" d="${face([[gx0, fy, gz0], [gx1, fy, gz0], [gx1, fy, gz1], [gx0, fy, gz1]])}" style="fill:var(--anatomy-shade-3)"/>`);
  out.push(`<path class="iso-fill fr-water" d="${face([[gx0, fy, gz0], [gx1, fy, gz0], [gx1, fy, 38], [gx0, fy, 38]])}"/>`);
  out.push(Ln(face([[gx0, fy, gz0], [gx1, fy, gz0], [gx1, fy, gz1], [gx0, fy, gz1]]), { tone: "mid" }));
  out.push(Ln(k.segment([gx0, fy, 38], [gx1, fy, 38], P), { tone: "hi" }));
  out.push(D([at([gx0 + 3, fy, gz0 - 3]), at([gx0 + 3, fy, gz1 + 3])], { size: 0.45 }));
  // filler cap
  const cap = [TANK.x + 13, TANK.y + 13];
  out.push(S(k.cylinder(cap[0], cap[1], 6, TANK_H, 2, P, 32), { tone: "lo" }));
  out.push(S(k.cylinder(cap[0], cap[1], 4.6, TANK_H + 2, 3, P, 32, 0.4), { tone: "mid" }));
  out.push(Ln(k.knurl(cap[0], cap[1], 4.6, TANK_H + 2, TANK_H + 5, 26, P), { tone: "lo" }));
  // valve: bonnet + knurled knob (its pointer turns with the opening)
  out.push(S(k.cylinder(KNOB[0], KNOB[1], 4, TANK_H, KNOB_Z - TANK_H, P, 28), { tone: "lo" }));
  out.push(S(k.cylinder(KNOB[0], KNOB[1], KNOB_R, KNOB_Z, KNOB_H, P, 36, 0.4), { tone: "mid" }));
  out.push(Ln(k.knurl(KNOB[0], KNOB[1], KNOB_R, KNOB_Z, KNOB_Z + KNOB_H, 40, P), { tone: "lo" }));
  // scale around the knob on the tank lid: closed → open
  const arc = k.radialTicks(KNOB[0], KNOB[1], KNOB_R + 4.8, 9, 4, TANK_H, [1.2, 2.2], P, -2.1, 4.2 * 8 / 9 + 0.0001);
  // the ticks hang inward from an engraved arc, so each one is rooted on it
  const scaleArc = Array.from({ length: 33 }, (_, i) => { const a = -2.1 + (4.2 * 8 / 9) * (i / 32); return [KNOB[0] + Math.sin(a) * (KNOB_R + 4.8), KNOB[1] - Math.cos(a) * (KNOB_R + 4.8)]; });
  out.push(Ln(k.onTop(scaleArc, TANK_H, P), { tone: "lo", free: true }));
  out.push(Ln(arc.minor, { tone: "lo" }), Ln(arc.major, { tone: "mid" }));
  // outlet flange on the tank wall
  out.push(S(G.ringBand(TUBE_FROM, TUBE_FROM + 3, TR, 9, AX, P), { tone: "mid" }));
  out.push(D(G.dotsOf(AX, TUBE_FROM + 3, 7.2, 6, P, { all: true }), { size: 0.4 }));
  return out.join("");
}

const knobPointer = (u) => {
  const share = (u - 0.5) / 2.5, angle = -2.1 + share * 4.2;
  const [x, y] = KNOB;
  return k.lineOnTop([x, y], [x + Math.sin(angle) * (KNOB_R - 1.2), y - Math.cos(angle) * (KNOB_R - 1.2)], KNOB_Z + KNOB_H + 0.05, P);
};

// ---------------------------------------------------------------- light gates (U frames straddling the tube)
const GATE = { foot: 6, half: 21, post: 7 };
function gateFoot(x) {
  const out = [];
  const foot = { x: x - GATE.foot, y: -GATE.half, w: GATE.foot * 2, d: GATE.half * 2, r: 1.5 };
  out.push(S(k.slabOf(foot, 0, 4, P, 3, 0.5), { tone: "lo" }));
  out.push(D([at([x - 3, -GATE.half + 3, 4]), at([x + 3, GATE.half - 3, 4])], { size: 0.4 }));
  return out.join("");
}
const postPlan = (x, front) => ({ x: x - 3.2, y: front ? GATE.half - GATE.post : -GATE.half, w: 6.4, d: GATE.post, r: 1 });
function gatePost(x, front) {
  const plan = postPlan(x, front);
  const out = [S(k.slabOf(plan, 4, 42, P, 3, 0.4), { tone: "mid", inner: Ln(k.sideSeam(plan, 24, P, 3), { tone: "faint" }) })];
  if (front) {
    // lamp window on the outer face, and the cable gland at its foot
    out.push(Ln(k.sideRing([x, GATE.half + 0.05, 36], 1.9, "y", P), { tone: "lo" }));
    out.push(S(G.disc(0, 2.2, 1.7, G.frameAlong([x, GATE.half, 9], [0, 1, 0]), P), { tone: "lo" }));
  }
  return out.join("");
}
function gateBar(x) {
  const bar = { x: x - 3.6, y: -GATE.half - 0.6, w: 7.2, d: GATE.half * 2 + 1.2, r: 1.2 };
  return S(k.slabOf(bar, 46, 5, P, 3, 0.5), { tone: "mid" }) + D([at([x, -GATE.half + 3, 51]), at([x, GATE.half - 3, 51])], { size: 0.45 });
}
const ledAt = (x) => at([x, GATE.half + 0.1, 36]);

// ---------------------------------------------------------------- tube supports
function supportBlock(x) {
  const plan = { x: x - 6, y: -9, w: 12, d: 18, r: 1.2 };
  return S(k.slabOf(plan, 0, BLOCK_TOP, P, 3, 0.5), { tone: "mid", inner: Ln(k.sideSeam(plan, 4, P, 3), { tone: "faint" }) })
    + D([at([x - 3.5, 6, BLOCK_TOP]), at([x + 3.5, 6, BLOCK_TOP])], { size: 0.4 });
}
const band = (x) => S(G.ringBand(x - 2.2, x + 2.2, TR, 6.2, AX, P), { tone: "mid" }) + D(G.dotsOf(AX, x + 2.2, 5.6, 4, P, { phase: 0.4, fade: [0.04, 0.42] }), { size: 0.35 });

// ---------------------------------------------------------------- the tube, the dye slug and the outlet
// glass: the bore shows through as two faint inner-wall lines that run the full length, end cap to end cap
const tube = () => S(G.disc(TUBE_FROM, TUBE_TO, TR, AX, P, { hole: [TUBE_TO, TR_IN] }), {
  tone: "hi",
  inner: Ln(G.arcOf(AX, TUBE_FROM + 3.4, TR, P), { tone: "faint" }) + Ln(G.silhouetteOf([[TUBE_FROM + 3, TR_IN], [TUBE_TO, TR_IN]], AX, P), { tone: "faint" }),
});
const ferrule = () => S(G.ringBand(TUBE_TO - 7, TUBE_TO - 1, TR, 6.4, AX, P), { tone: "mid", inner: Ln(G.arcOf(AX, TUBE_TO - 4, 6.4, P), { tone: "faint" }) });
const SLUG = [[-7, 1.6, 1], [-5, 3.1, 1], [-2, 3.6, 1], [3, 3.6, 1], [6, 2.8, 1], [8, 1.2, 1]];
const slug = () => S(G.solidOf(SLUG, AX, P), { tone: "hi", lit: true });

// ---------------------------------------------------------------- syringe that drops the dye
const SY = { x: INJECT_X, z0: TZ + TR, barrel: [TZ + TR + 3, TZ + TR + 26] };
function syringeBody() {
  const out = [];
  out.push(S(k.cylinder(SY.x, 0, 2.6, SY.z0 - 0.6, 3.6, P, 24), { tone: "lo" }));                       // boss on the tube
  out.push(S(k.cylinder(SY.x, 0, 3.4, SY.barrel[0], SY.barrel[1] - SY.barrel[0], P, 32), {
    tone: "hi",
    inner: [SY.barrel[0] + 6, SY.barrel[0] + 12, SY.barrel[0] + 18].map((z) => Ln(k.sideArc(SY.x, 0, 3.4, z, P, 18), { tone: "faint" })).join(""),
  }));
  out.push(S(k.slabOf({ x: SY.x - 7, y: -2, w: 14, d: 4, r: 1.6 }, SY.barrel[1], 1.4, P, 3), { tone: "mid" })); // finger grip
  return out.join("");
}
const plunger = () => S(k.cylinder(SY.x, 0, 1.1, SY.barrel[1] + 1.4, 9, P, 16), { tone: "mid", crease: "none" })
  + S(k.cylinder(SY.x, 0, 3.2, SY.barrel[1] + 10.4, 1.4, P, 28, 0.3), { tone: "mid" });

// ---------------------------------------------------------------- stopwatch on its stand
function stopwatch() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(STAND, 2), 0, 1, P)}" style="filter:blur(3px)"/>`];
  out.push(S(k.slabOf(STAND, 0, STAND_H, P, 4, 0.6), { tone: "mid", inner: Ln(k.sideSeam(STAND, 2.4, P, 4), { tone: "faint" }) }));
  out.push(D(k.corners(STAND, 3).map(([x, y]) => at([x, y, STAND_H])), { size: 0.4 }));
  const [x, y] = WATCH;
  out.push(S(k.cylinder(x, y, WATCH_R, DIAL_Z, DIAL_H, P, 72, 0.8), { tone: "hi", crease: "lo", inner: Ln(k.sideArc(x, y, WATCH_R, DIAL_Z + 3, P, 48), { tone: "faint" }) }));
  out.push(Ln(k.knurl(x, y, WATCH_R, DIAL_TOP - 2.6, DIAL_TOP, 90, P, 0.3), { tone: "lo" }));
  out.push(Ln(k.ring(x, y, WATCH_R - 2, DIAL_TOP, P, 72), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, WATCH_R - 2.6, 40, 10, DIAL_TOP, [1.1, 2.6], P);
  out.push(Ln(ticks.minor, { tone: "lo" }), Ln(ticks.major, { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 6.6], DIAL_TOP, P, "x"), "s", { size: 2.6, tone: "lo", anchor: "middle" }));
  // crown and reset button on the near side
  out.push(S(k.slabOf({ x: x - 1.6, y: y + WATCH_R - 1, w: 3.2, d: 3, r: 0.8 }, DIAL_Z + 2, 3, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(x, y + WATCH_R + 3.4, 2.4, DIAL_Z + 1, 5, P, 20), { tone: "mid" }));
  out.push(Ln(k.knurl(x, y + WATCH_R + 3.4, 2.4, DIAL_Z + 1, DIAL_Z + 6, 16, P), { tone: "lo" }));
  out.push(S(k.cylinder(x + 10.4, y + 10.4, 1.6, DIAL_Z + 1, 4.4, P, 16), { tone: "lo" }));
  return out.join("");
}
const hand = (t) => {
  const angle = (t / PER_TURN) * Math.PI * 2;
  const [x, y] = WATCH;
  return k.lineOnTop([x - Math.sin(angle) * 3, y + Math.cos(angle) * 3], [x + Math.sin(angle) * (WATCH_R - 3.4), y - Math.cos(angle) * (WATCH_R - 3.4)], DIAL_TOP + 0.1, P);
};
const handHub = () => Ln(k.ring(WATCH[0], WATCH[1], 1.3, DIAL_TOP + 0.1, P, 14), { tone: "mid" });

// ---------------------------------------------------------------- gate cables along the plate to the stopwatch
function cables() {
  const lead = (gx, side) => {
    const sx = side < 0 ? STAND.x + 5 : STAND.x + STAND.w - 5;
    return k.wireSvg(at([gx, GATE.half + 2.2, 9]), at([sx, STAND.y + STAND.d - 3, STAND_H]), {
      via: [at([gx, GATE.half + 2.2, 0.3]), at([gx, STAND.y + STAND.d + 3.4, 0.3]), at([sx, STAND.y + STAND.d + 3.4, 0.3]), at([sx, STAND.y + STAND.d + 0.2, 0.3]), at([sx, STAND.y + STAND.d + 0.2, STAND_H])],
      tone: "lo", size: 0.9,
    });
  };
  return lead(GATES[0], -1) + lead(GATES[1], 1);
}

// ---------------------------------------------------------------- painter's order: back to front
const startT = L_CM / 100 / U_START;
const body = [
  base(),
  tray(),
  tank(),
  ...GATES.map(gateFoot),
  ...GATES.map((x) => gatePost(x, false)),
  ...SUPPORTS.map(supportBlock),
  tube(),
  `<g data-part="slug" transform="${k.translateAlong(P, [L_CM, 0, 0])}">${slug()}</g>`,
  ...SUPPORTS.map(band),
  ferrule(),
  syringeBody(),
  `<g data-part="plunger">${plunger()}</g>`,
  `<path data-part="knob" class="iso-line" data-tone="hi" data-free="end" d="${knobPointer(U_START)}" style="stroke-width:1"/>`,
  ...GATES.map((x) => gatePost(x, true)),
  ...GATES.map(gateBar),
  ...GATES.map((x, i) => `<g data-part="led${i}" style="opacity:.18">${D([ledAt(x)], { size: 1.2, tone: "hi" })}</g>`),
  stopwatch(),
  cables(),
  `<path data-part="hand" class="iso-line" data-tone="lit" data-free="start" d="${hand(startT)}" style="stroke-width:1.1"/>`,
  handHub(),
];

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT, body,
  label: "A flow-timing bench. Water runs from a header tank through a 2 metre glass tube into a catch tray. A syringe drops a slug of dye into the tube; two light gates 2.00 m apart start and stop a stopwatch on the bench, and a valve knob on the tank sets the water speed. The stopwatch reads t = L / u.",
});

// ---------------------------------------------------------------- live behaviour (uses kit globals: translateAlong, lineOnTop, iso)
const live = `
function initFlowRig(root) {
  const P = ${JSON.stringify(P)};
  const L = ${L_CM}, UMIN = ${U_MIN}, UMAX = ${U_MAX}, SLOW = ${SLOW}, PER_TURN = ${PER_TURN};
  const START = ${INJECT_X}, END = ${TUBE_TO - 6}, GATES = ${JSON.stringify(GATES)};
  const WATCH = ${JSON.stringify(WATCH)}, WATCH_R = ${WATCH_R}, DIAL_TOP = ${DIAL_TOP};
  const KNOB = ${JSON.stringify(KNOB)}, KNOB_R = ${KNOB_R}, KNOB_Z = ${KNOB_Z}, KNOB_H = ${KNOB_H};
  const hand = ${hand.toString().replace(/k\./g, "")};
  const knobPointer = ${knobPointer.toString().replace(/k\./g, "")};
  const stage = root.querySelector(".fr-stage");
  if (!stage || stage.dataset.live) return;
  stage.dataset.live = "1";
  const svg = stage.querySelector("svg");
  const part = (name) => svg.querySelector('[data-part="' + name + '"]');
  const slug = part("slug"), plunger = part("plunger"), knob = part("knob"), handEl = part("hand"), leds = [part("led0"), part("led1")];
  const readout = stage.closest(".iso-plate").querySelector("[data-readout]");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const TOUR = [2.0, 1.0, 3.0, 1.5];
  let u = ${U_START}, uSet = u, x = START, t = 0, phase = "inject", phaseClock = 0, tourIndex = 0, touring = true;
  let frame = 0, last = 0, visible = false, idle = 0;
  const fmt = (v) => v.toFixed(2);
  function say(text) { if (readout.textContent !== text) readout.textContent = text; stage.setAttribute("aria-valuetext", text); }
  function draw() {
    slug.setAttribute("transform", translateAlong(P, [x, 0, 0]));
    slug.style.opacity = phase === "inject" ? String(Math.min(1, phaseClock / 0.25)) : phase === "drain" ? String(Math.max(0, 1 - phaseClock / 0.3)) : "1";
    const press = phase === "inject" ? Math.sin(Math.min(1, phaseClock / 0.35) * Math.PI) * 3 : 0;
    plunger.setAttribute("transform", translateAlong(P, [0, 0, -press]));
    knob.setAttribute("d", knobPointer(uSet));
    handEl.setAttribute("d", hand(t));
    GATES.forEach((g, i) => { leds[i].style.opacity = Math.abs(x - g) < 7 && phase !== "inject" ? "1" : ".18"; });
    stage.setAttribute("aria-valuenow", fmt(uSet));
    if (x < GATES[0]) say("valve " + fmt(uSet) + " m/s · stopwatch ready");
    else if (x < GATES[1]) say("x = " + fmt((x - GATES[0]) / 100) + " m · t = " + fmt(t) + " s");
    else say("2.00 m in " + fmt(t) + " s → u = " + fmt(L / 100 / t) + " m/s");
  }
  function showStill() { x = GATES[1]; t = L / 100 / uSet; u = uSet; phase = "run"; phaseClock = 1; draw(); }
  function tick(now) {
    const real = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    const dt = real / SLOW;                         // physical seconds this frame
    phaseClock += real;
    u += (uSet - u) * (1 - Math.exp(-real / 0.35)); // the flow follows the valve, not instantly
    if (phase === "inject") { if (phaseClock > 0.5) { phase = "run"; phaseClock = 0; } }
    else if (phase === "run") {
      const before = x;
      x += u * 100 * dt;
      if (before < GATES[0] && x >= GATES[0]) t = (x - GATES[0]) / (u * 100);
      else if (x > GATES[0] && before < GATES[1]) t += dt * (Math.min(x, GATES[1]) - Math.max(before, GATES[0])) / Math.max(1e-9, x - before);
      if (x >= END) { x = END; phase = "drain"; phaseClock = 0; }
    } else if (phase === "drain") {
      if (phaseClock > 1.6) {
        if (touring) { tourIndex = (tourIndex + 1) % TOUR.length; uSet = TOUR[tourIndex]; }
        x = START; t = 0; phase = "inject"; phaseClock = 0;
      }
    }
    draw();
    frame = visible ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
  const steer = (value) => {
    touring = false; uSet = Math.min(UMAX, Math.max(UMIN, Math.round(value * 20) / 20));
    clearTimeout(idle); idle = setTimeout(() => { touring = true; }, 6000);
    if (still.matches) showStill(); else run();
  };
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) run(); else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  }, { rootMargin: "80px 0px" }).observe(stage);
  stage.addEventListener("pointermove", (event) => {
    const box = svg.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, ((event.clientX - box.left) / box.width - 0.1) / 0.8));
    steer(UMIN + share * (UMAX - UMIN));
  });
  stage.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[event.key];
    if (event.key === "Home") { event.preventDefault(); steer(UMIN); return; }
    if (event.key === "End") { event.preventDefault(); steer(UMAX); return; }
    if (step === undefined) return;
    event.preventDefault(); steer(uSet + step);
  });
  if (still.matches) showStill(); else draw();
}
`;

// The dye is a tint of the figure's own darkest ink; the water in the sight glass a pale wash of it.
const STYLE = `
.fr-stage [data-part="slug"] .iso-fill,.fr-stage [data-part="slug"] .iso-shade,.fr-stage [data-part="slug"] .iso-top{fill:var(--anatomy-hi)!important;stroke:var(--anatomy-hi)!important}
.fr-stage [data-part="slug"] .iso-crease,.fr-stage [data-part="slug"] .iso-bevel{stroke:var(--anatomy-hi)!important}
.fr-stage .fr-water{fill:var(--anatomy-faint);opacity:.75}
.fr-stage{outline:none;cursor:ew-resize}
.fr-stage:focus-visible{outline:2px solid var(--anatomy-mid);outline-offset:4px;border-radius:6px}
`;

const plate = k.plateHtml({
  fig: "Fig 1.1",
  title: "Flow-timing bench",
  hint: "Hover to set the valve · 4× slower",
  readout: `2.00 m in ${startT.toFixed(2)} s → u = ${U_START.toFixed(2)} m/s`,
  keys: [
    { mark: "lit", label: "Dye slug and stopwatch hand: x and t" },
    { mark: "raised", label: "Light gates 2.00 m apart start and stop the clock" },
  ],
  caption:
    "The book's 2 m pipe (Al-Kamil, Ch. 1, p. 4) as a bench you can run. The valve sets u; the dye travels x = u·t; the gates measure t, and the card divides: u = x / t. At 2 m/s the clock stops at 1.00 s. — الصمام يحدد السرعة u، والصبغة تقطع المسافة x = u·t، والبوابتان الضوئيتان تقيسان الزمن t، فنحسب u = x / t.",
  body: `<style>${STYLE}</style><div class="iso-stage fr-stage" tabindex="0" role="slider" aria-label="Flow-timing bench: arrow keys change the water speed" aria-valuemin="${U_MIN}" aria-valuemax="${U_MAX}" aria-valuenow="${U_START}">${svg}</div>`,
});

const theme = dark ? "dark" : "light";
writeFileSync(join(OUT, dark ? "flow-rig-dark.html" : "flow-rig.html"),
  k.pageHtml({ title: "Flow-timing bench", theme, body: plate, script: kitScript() + live + "\ninitFlowRig(document);", width: 760 }));
if (!dark) {
  writeFileSync(join(OUT, "fragment.html"), `<div class="iso fr-wrap" data-theme="light">${plate}</div>`);
  writeFileSync(join(OUT, "live.js"), `(function () {\n${kitScript()}\n${live}\nwindow.initFlowRig = initFlowRig;\n})();\n`);
  writeFileSync(join(OUT, "iso.css"), k.ISO_CSS);
}
console.log("wrote", dark ? "flow-rig-dark.html" : "flow-rig.html + fragment, live.js, iso.css");
