// The pump's physics, one source for every number on screen. No three.js here.
// The numbers are the ones lesson 8.2 uses in its calculator, so the page and the lesson agree:
//   pump curve    H = H0 (N/N0)^2 - a Q^2          H0 = 40 m, a = 0.0065 m/(L/s)^2, N0 = 1450 rpm
//   system curve  H = Hs + k Q^2                   Hs = 10 m, k = 0.009 m/(L/s)^2 with the valve fully open
// The valve adds resistance: k(v) = 0.006 + 0.003 / v^2 (v = opening 0..1), so k(1) = 0.009 exactly.
// Efficiency is a parabola through zero with its best point at Qb = 40 (N/N0) L/s, eta_max = 0.80 (an assumed,
// typical value for a pump of this size; the book's lesson gives no efficiency curve for this example).
// Impeller: D2 = 330 mm, so the tip speed at 1450 rpm is u2 = pi D2 N / 60 = 25.05 m/s.

export const P = {
  N0: 1450,
  H0: 40,
  a: 0.0065,
  Hs: 10,
  kPipe: 0.006,
  kValve: 0.003,
  etaMax: 0.8,
  Qb: 40,
  D2: 0.33,
  rho: 1000,
  g: 9.81,
  Qmax: 80,
  Hmax: 60,
};

export const kOf = (v) => P.kPipe + P.kValve / Math.max(0.08, v) ** 2;
export const pumpH = (Q, nr) => P.H0 * nr * nr - P.a * Q * Q;
export const sysH = (Q, v) => P.Hs + kOf(v) * Q * Q;
export const etaOf = (Q, nr) => {
  if (nr < 0.05) return 0;
  const x = Q / (P.Qb * nr);
  return Math.max(0, P.etaMax * (2 * x - x * x));
};

/** The operating point for a speed ratio nr = N/N0 and a valve opening v (0..1). */
export function operate(nr, v) {
  const k = kOf(v);
  const head = P.H0 * nr * nr - P.Hs;
  const Q = head > 0 ? Math.sqrt(head / (P.a + k)) : 0; // L/s
  const H = Q > 0 ? P.Hs + k * Q * Q : Math.max(0, P.H0 * nr * nr); // m; no flow: the pump holds its shut-off head
  const eta = etaOf(Q, nr);
  // shaft power: hydraulic power over efficiency; near shut-off the losses dominate, so it never drops below the
  // disc-friction floor of about a third of the best-point power (an assumed typical value), scaled with N^3
  const floor = 5000 * nr ** 3;
  const Pw = eta > 0.05 ? Math.max(floor, (P.rho * P.g * (Q / 1000) * H) / eta) : floor; // W
  const N = nr * P.N0;
  const u2 = (Math.PI * P.D2 * N) / 60;
  return {nr, v, k, Q, H, eta, Pw, N, u2};
}
