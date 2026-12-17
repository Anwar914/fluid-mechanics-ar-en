// The pump as a page you drive: RUN / STOP, the speed and valve sliders, five views, six display modes, an orbit you
// drag and a zoom on the wheel. Left alone it plays the film's script as an auto tour with the operator's cursor; a
// click, drag, wheel or key hands control over, 25 s of quiet hands it back. The theme follows the course page
// (window.__THEME at load, then postMessage {type:'theme', theme}).
import {createConsole, DISPLAY, VIEWS} from './console.js';
import {camAt, displayAt, DURATION, makeCursor, makeLabels, MOTOR_TAU, ss, valveAt, speedSetAt, viewAt, VIEW_FN, VIS, FLOW_K} from './film.js';
import {operate} from './model.js';
import {createStage} from './stage.js';

const W = 1600;
const H = 900;
const IDLE = 25;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

const CSS = `
html,body{margin:0;background:var(--bg,#EEF1F0);overflow:hidden}
#app{position:absolute!important;inset:auto!important;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0}
#gl{touch-action:none;cursor:grab;position:absolute;left:0;top:0;width:${W}px!important;height:${H}px!important}
#gl.drag{cursor:grabbing}
.bt{pointer-events:auto;cursor:pointer}
.bt:hover{filter:brightness(.97)}
.hit{position:absolute;pointer-events:auto;cursor:ew-resize}
.tourchip{position:absolute;left:800px;top:100px;transform:translateX(-50%);display:flex;align-items:center;gap:7px;height:24px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);font:700 9px 'JetBrains Mono',monospace;letter-spacing:1.3px;white-space:nowrap;cursor:pointer;pointer-events:auto}
.tourchip i{display:block;width:6px;height:6px;border-radius:50%;background:#E2A13B}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.15}}
`;

export function runLive() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const q = new URLSearchParams(location.search);
  let theme = window.__THEME || q.get('theme') || 'light';
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const st = createStage({canvas, theme});
  const ui = createConsole(app);
  const tourCursor = makeCursor(ui);
  const labels = makeLabels(st);

  const light = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500;
  const TIERS = [{shadow: 2048, pr: 2}, {shadow: 1024, pr: 1.25}, {shadow: 512, pr: 1}];
  let tier = light ? 1 : 0;
  let scale = 1;
  const fit = () => {
    scale = Math.min(innerWidth / W, innerHeight / H);
    app.style.transform = `translate(${(innerWidth - W * scale) / 2}px, ${(innerHeight - H * scale) / 2}px) scale(${scale})`;
    st.resize(W, H, clamp((devicePixelRatio || 1) * scale, 0.6, TIERS[tier].pr));
  };
  const applyTier = () => {
    st.setQuality({shadow: TIERS[tier].shadow});
    fit();
  };
  applyTier();
  addEventListener('resize', fit);
  const toStage = (cx, cy) => {
    const r = app.getBoundingClientRect();
    return [(cx - r.left) / scale, (cy - r.top) / scale];
  };
  const setTheme = (t) => {
    theme = t === 'dark' ? 'dark' : 'light';
    document.documentElement.style.setProperty('--bg', theme === 'dark' ? '#0E1A2B' : '#EEF1F0');
  };
  setTheme(theme);
  addEventListener('message', (e) => {
    if (e.data && e.data.type === 'theme') setTheme(e.data.theme);
  });
  const tourChip = document.createElement('div');
  tourChip.className = 'tourchip';
  ui.root.appendChild(tourChip);

  // ------------------------------------------------------------ state
  let T = 0;
  let running = true;
  let nrSet = 1;
  let valve = 1;
  let nr = 1;
  let angle = 0;
  let flow = 0;
  let view = 'hero';
  let viewAt0 = 0;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: 0, t: -9}]));
  const off = {az: 0, el: 0, k: 1};
  const cam = {...VIEW_FN.hero(0)};
  let ring = {t: -9, x: 0, y: 0};
  const eased = (k, dur = 0.8) => {
    const d = disp[k];
    const x = ss(d.t, d.t + dur, T);
    return d.on ? x : 1 - x;
  };
  const pulse = (k) => (ring = {t: T, x: ui.spots[k][0], y: ui.spots[k][1]});

  // ------------------------------------------------------------ the tour
  const AP = {on: true, t0: 0};
  let lastInput = 0;
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    running = true;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    const cyc = (T - AP.t0) % DURATION;
    const [t0, v] = viewAt(cyc);
    view = v;
    viewAt0 = T - (cyc - t0);
  };
  tourChip.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    lastInput = T;
    if (AP.on) takeOver();
    else startTour();
  });
  addEventListener('pointerdown', (e) => {
    if (e.target !== tourChip) takeOver();
  });
  const syncDisplay = (cyc) => {
    const want = displayAt(cyc);
    for (const k of DISPLAY)
      if (disp[k].on !== want[k]) {
        disp[k].on = want[k];
        disp[k].t = T;
      }
  };

  // ------------------------------------------------------------ controls
  ui.btn.run.addEventListener('click', () => {
    takeOver();
    pulse('run');
    running = true;
  });
  ui.btn.stop.addEventListener('click', () => {
    takeOver();
    pulse('stop');
    running = false;
  });
  for (const v of VIEWS)
    ui.btn[v].addEventListener('click', () => {
      takeOver();
      pulse(v);
      view = v;
      viewAt0 = T;
      Object.assign(off, {az: 0, el: 0, k: 1});
    });
  for (const k of DISPLAY)
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulse(k);
      disp[k].on = disp[k].on ? 0 : 1;
      disp[k].t = T;
      // a section with no flow shows an empty casing: bring the flow along the first time
      if (k === 'section' && disp.section.on && !disp.flow.on) {
        disp.flow.on = 1;
        disp.flow.t = T;
      }
    });
  const slider = ({x, w, y}, apply) => {
    const d = document.createElement('div');
    d.className = 'hit';
    Object.assign(d.style, {left: `${x - 10}px`, top: `${y - 13}px`, width: `${w + 20}px`, height: '26px'});
    const move = (e) => {
      const [sx] = toStage(e.clientX, e.clientY);
      apply(clamp((sx - x) / w, 0, 1));
      lastInput = T;
    };
    d.addEventListener('pointerdown', (e) => {
      takeOver();
      d.setPointerCapture(e.pointerId);
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      move(e);
    });
    ui.root.appendChild(d);
  };
  slider(ui.SL.speed, (k) => (nrSet = Math.round((0.6 + 0.6 * k) * 100) / 100));
  slider(ui.SL.valve, (k) => (valve = Math.round(k * 100) / 100));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'hero', 2: 'face', 3: 'side', 4: 'top', 5: 'impeller'}[key];
    if (v) ui.btn[v].click();
    else if (key === ' ') (running ? ui.btn.stop : ui.btn.run).click();
    else if (key === 's') ui.btn.section.click();
    else if (key === 'x') ui.btn.xray.click();
    else if (key === 'e') ui.btn.exploded.click();
    else if (key === 'l') ui.btn.labels.click();
    else return;
    e.preventDefault();
  });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = {x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    off.az -= ((e.clientX - drag.x) / scale) * 0.3;
    off.el = clamp(off.el + ((e.clientY - drag.y) / scale) * 0.2, -25, 60);
    drag = {x: e.clientX, y: e.clientY};
    lastInput = T;
  });
  const endDrag = () => {
    drag = null;
    canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      takeOver();
      off.k = clamp(off.k * Math.exp(e.deltaY * 0.0012), 0.45, 2.2);
    },
    {passive: false},
  );

  // ------------------------------------------------------------ the frame
  startTour();
  let last = performance.now();
  const perf = {n: 0, sum: 0, age: 0};
  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    // drop a quality tier if frames run slow
    if (tier < TIERS.length - 1) {
      perf.age += dt;
      if (perf.age > 1) {
        perf.sum += dt;
        perf.n++;
        if (perf.n >= 30) {
          if (perf.sum / perf.n > 0.026) {
            tier++;
            applyTier();
          }
          Object.assign(perf, {n: 0, sum: 0, age: 0});
        }
      }
    }
    let tgt;
    let cursor;
    let since;
    if (AP.on) {
      const cyc = (T - AP.t0) % DURATION;
      nrSet = speedSetAt(cyc);
      valve = valveAt(cyc);
      running = true;
      syncDisplay(cyc);
      tgt = camAt(cyc, displayAt(cyc).orbit);
      const [t0, v] = viewAt(cyc);
      view = v;
      since = cyc - t0;
      cursor = tourCursor(cyc);
    } else {
      if (T - lastInput > IDLE) startTour();
      since = T - viewAt0;
      tgt = VIEW_FN[view](since);
      tgt.az += off.az + (disp.orbit.on ? 12 * (T - disp.orbit.t) : 0);
      tgt.el = clamp(tgt.el + off.el, -20, 85);
      tgt.d *= off.k;
      const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
      cursor = {x: -99, y: -99, press: false, ring: rk, ringX: ring.x, ringY: ring.y};
    }
    // the motor spins up and coasts down with a lag; the impeller angle and the flow integrate from it
    const target = running ? nrSet : 0;
    nr += (target - nr) * (1 - Math.exp(-dt / (running ? MOTOR_TAU : 1.1)));
    if (nr < 0.003 && !running) nr = 0;
    const op = operate(nr, valve);
    angle += ((op.N * 2 * Math.PI) / 60) * VIS * dt;
    flow += op.Q * FLOW_K * dt;

    const k = 1 - Math.exp(-dt / (AP.on ? 0.18 : 0.4));
    cam.az += wrap(tgt.az - cam.az) * k;
    for (const key of ['tx', 'ty', 'tz', 'el', 'd', 'sx', 'sy']) cam[key] += (tgt[key] - cam[key]) * k;
    const explode = eased('exploded', 1.0);
    st.frame({angle, flow, section: eased('section', 1.1), xray: eased('xray'), explode, flowOn: eased('flow', 0.6), theme}, {...cam, az: cam.az * D2R, el: cam.el * D2R});
    const display = Object.fromEntries(DISPLAY.map((x) => [x, disp[x].on]));
    ui.update({op, nrSet, v: valve, running, explode, view, display, theme, callouts: labels(explode, eased('labels', 0.5) * ss(1.1, 1.7, since)), cursor});
    if (tourChip.classList.contains('on') !== AP.on || !tourChip.firstChild) {
      tourChip.classList.toggle('on', AP.on);
      tourChip.innerHTML = AP.on ? '<i></i>AUTO TOUR · CLICK TO TAKE OVER · جولة تلقائية' : '▶ RESUME TOUR · استئناف الجولة';
    }
    requestAnimationFrame(frame);
  };
  st.renderer.compileAsync(st.scene, st.camera).then(() => requestAnimationFrame(frame));
  window.LIVE = {st, startTour, takeOver};
}
