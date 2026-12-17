// The pump console at 1600 x 900, Arabic first and English beside it, in the مهندس+ colours: the operating point
// chart (pump curve, system curve, efficiency), the live readouts, what is happening, the controls (run, speed, valve),
// the views, the display modes, the equation strip with today's numbers in it, and labels with leaders into the pump.
// update(s) redraws every live part from the frame's state.
import {etaOf, P, pumpH, sysH} from './model.js';

export const VIEWS = ['hero', 'face', 'side', 'top', 'impeller'];
export const VIEW_LABEL = {hero: 'HERO', face: 'FACE', side: 'SIDE', top: 'TOP', impeller: 'IMPELLER'};
export const DISPLAY = ['labels', 'section', 'flow', 'xray', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'LABELS', section: 'SECTION', flow: 'FLOW', xray: 'X-RAY', exploded: 'PULL-OUT', orbit: 'ORBIT'};
const DISPLAY_AR = {labels: 'الأسماء', section: 'مقطع', flow: 'الجريان', xray: 'شفاف', exploded: 'تفكيك', orbit: 'دوران'};

const THEMES = {
  light: {ink: '#0E1A2B', mute: '#5D6B7A', faint: '#C9D2D0', line: '#DCE2E0', panel: 'rgba(250,251,251,.94)', btn: '#FFFFFF', track: '#E3E8E6', grid: '#E6EBE9', or: '#E2A13B', orInk: '#0E1A2B', blue: '#2F5D86', green: '#2E8B62'},
  dark: {ink: '#DCE3E8', mute: '#9AA8B8', faint: 'rgba(238,241,240,.16)', line: 'rgba(238,241,240,.10)', panel: 'rgba(19,34,56,.93)', btn: '#182B44', track: 'rgba(238,241,240,.10)', grid: 'rgba(238,241,240,.07)', or: '#E2A13B', orInk: '#0E1A2B', blue: '#8DB9D8', green: '#86D3AE'},
};

const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.ar{font-family:'IBM Plex Sans Arabic',Tahoma,'Segoe UI',sans-serif;direction:rtl;unicode-bidi:isolate}
.cp{position:absolute;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 2px 14px rgba(14,26,43,.07)}
.ph{position:absolute;display:flex;align-items:center;gap:9px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1.6px;white-space:nowrap}
.ph i{display:block;width:3px;height:13px;background:var(--or);border-radius:2px}
.ph .ar{font:700 13px 'IBM Plex Sans Arabic',Tahoma,sans-serif;letter-spacing:0;color:var(--mute)}
.pn{position:absolute;font:500 9.5px 'JetBrains Mono',monospace;color:var(--mute);letter-spacing:1px}
.sm{font:500 9px 'JetBrains Mono',monospace;letter-spacing:1.5px;color:var(--mute);text-transform:uppercase;white-space:nowrap}
.bt{position:absolute;height:23px;padding:0 8px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--faint);border-radius:6px;background:var(--btn);font:700 9.2px 'JetBrains Mono',monospace;letter-spacing:1.1px;color:var(--ink);white-space:nowrap;box-sizing:border-box}
.bt .ar{font:600 10.5px 'IBM Plex Sans Arabic',Tahoma,sans-serif;letter-spacing:0;opacity:.75}
.call{position:absolute;white-space:nowrap;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:4px 9px 5px;box-shadow:0 2px 8px rgba(14,26,43,.08)}
.call b{display:flex;align-items:center;gap:6px;font:700 9.6px 'JetBrains Mono',monospace;letter-spacing:1.2px;color:var(--ink)}
.call b i{display:block;width:7px;height:7px;border-radius:2px;background:var(--or)}
.call span{display:block;font:600 11.5px 'IBM Plex Sans Arabic',Tahoma,sans-serif;color:var(--mute);margin-top:1px;direction:rtl;text-align:left}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid var(--or);opacity:0;z-index:49}
.mo{font-family:'JetBrains Mono',ui-monospace,monospace}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };
  const panel = (x, y, w, h, title, ar, n) => {
    add(`<div class="cp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="ph" style="left:${x + 14}px;top:${y + 12}px"><i></i>${title}<span class="ar">${ar}</span></div>`);
    add(`<div class="pn" style="right:${1600 - x - w + 14}px;top:${y + 15}px">${n}</div>`);
  };

  // ------------------------------------------------------------ header
  add(`<div style="position:absolute;left:28px;top:24px;width:58px;height:58px;border-radius:14px;background:var(--or);display:flex;align-items:center;justify-content:center;color:#0E1A2B;font:700 34px Inter,sans-serif">+</div>`);
  add(`<div style="position:absolute;left:104px;top:22px;display:flex;align-items:baseline;gap:16px;white-space:nowrap"><span class="ar" style="font-size:31px;font-weight:700;line-height:1.1">مضخة الطرد المركزي</span><span style="font-size:26px;font-weight:700;letter-spacing:-.5px">Centrifugal pump <span style="color:var(--or);font-weight:400">/</span></span></div>`);
  add(`<div class="mo" style="position:absolute;left:105px;top:67px;font-size:10.8px;letter-spacing:2px;color:var(--mute)">LESSON 8.2 · END-SUCTION VOLUTE PUMP · BACK PULL-OUT · D₂ = 330 MM · 6 VANES</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:30px;text-align:right;line-height:15px;letter-spacing:2px">FLUID MECHANICS<br><span class="ar" style="font-size:12px;letter-spacing:0">ميكانيك الموائع · مهندس+</span></div>`);

  // ------------------------------------------------------------ 01 operating point
  panel(28, 112, 292, 352, 'OPERATING POINT', 'نقطة التشغيل', '01');
  const chart = add(`<svg style="position:absolute;left:36px;top:142px" width="276" height="290"></svg>`);
  const legend = add(`<div class="sm" style="position:absolute;left:44px;top:440px;display:flex;gap:12px;letter-spacing:1px"></div>`);
  legend.innerHTML = `<span><b style="color:var(--or)">━</b> PUMP</span><span><b style="color:var(--ink)">━</b> SYSTEM</span><span><b style="color:var(--green)">┅</b> η</span><span><b style="color:var(--or)">●</b> POINT</span>`;

  // ------------------------------------------------------------ 02 readouts
  panel(28, 478, 292, 258, 'READOUTS', 'القراءات', '02');
  const ROWS = [
    ['N', 'السرعة', 'rpm', 1750],
    ['Q', 'التصرف', 'L/s', P.Qmax],
    ['H', 'الرفع', 'm', P.Hmax],
    ['η', 'الكفاءة', '%', 100],
    ['P', 'قدرة العمود', 'kW', 30],
    ['u₂', 'سرعة الطرف', 'm/s', 32],
  ];
  const rows = ROWS.map(([k, ar, unit], i) => {
    const y = 514 + i * 35;
    add(`<div style="position:absolute;left:44px;top:${y}px;font:700 14px Inter;width:26px">${k}</div>`);
    add(`<div class="ar" style="position:absolute;left:72px;top:${y - 1}px;font-size:12px;color:var(--mute);width:80px;text-align:left">${ar}</div>`);
    add(`<div style="position:absolute;left:44px;top:${y + 21}px;width:260px;height:4px;background:var(--track);border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:44px;top:${y + 21}px;height:4px;background:var(--or);border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 304}px;top:${y - 2}px;font-size:15px;font-weight:700;white-space:nowrap"></div>`);
    return {f, v, unit};
  });

  // ------------------------------------------------------------ 03 what happens
  panel(1280, 112, 292, 196, 'WHAT HAPPENS', 'ماذا يحدث', '03');
  const what = add(`<div style="position:absolute;left:1294px;top:144px;width:264px"></div>`);

  // ------------------------------------------------------------ 04 control
  const btn = {};
  panel(1280, 322, 292, 158, 'CONTROL', 'التحكم', '04');
  add(`<div style="position:absolute;left:1294px;top:356px;width:264px;height:30px;border-radius:8px;background:var(--track)"></div>`);
  btn.run = add(`<div class="bt" style="left:1297px;top:359px;width:129px;height:24px;border:none;background:transparent">RUN <span class="ar">تشغيل</span></div>`);
  btn.stop = add(`<div class="bt" style="left:1426px;top:359px;width:129px;height:24px;border:none;background:transparent">STOP <span class="ar">إيقاف</span></div>`);
  const SL = {};
  const slider = (key, label, ar, y) => {
    add(`<div class="sm" style="position:absolute;left:1294px;top:${y}px">${label}</div>`);
    add(`<div class="ar" style="position:absolute;left:1294px;top:${y + 11}px;font-size:11px;color:var(--mute)">${ar}</div>`);
    const x = 1388;
    const w = 120;
    add(`<div style="position:absolute;left:${x}px;top:${y + 10}px;width:${w}px;height:4px;background:var(--track);border-radius:2px"></div>`);
    const fill = add(`<div style="position:absolute;left:${x}px;top:${y + 10}px;height:4px;background:var(--or);border-radius:2px"></div>`);
    const knob = add(`<div style="position:absolute;top:${y + 4}px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--btn);border:2px solid var(--or);box-sizing:border-box"></div>`);
    const val = add(`<div class="mo" style="position:absolute;left:${x + w + 10}px;top:${y + 5}px;font-size:11px;font-weight:700"></div>`);
    SL[key] = {x, w, y: y + 12, fill, knob, val};
  };
  slider('speed', 'SPEED N/N₀', 'سرعة الدوران', 400);
  slider('valve', 'VALVE', 'فتحة الصمام', 440);

  // ------------------------------------------------------------ 05 views, 06 display
  const btnRow = (keys, labels, x0, y, ar = null, wmax = 264) => {
    let x = x0;
    let yy = y;
    for (const k of keys) {
      const w = Math.round(labels[k].length * 6.9 + (ar ? ar[k].length * 6.4 + 22 : 18));
      if (x + w > x0 + wmax) {
        x = x0;
        yy += 30;
      }
      btn[k] = add(`<div class="bt" style="left:${x}px;top:${yy}px;width:${w}px">${labels[k]}${ar ? ` <span class="ar">${ar[k]}</span>` : ''}</div>`);
      x += w + 6;
    }
  };
  panel(1280, 494, 292, 100, 'VIEWS', 'زوايا النظر', '05');
  btnRow(VIEWS, VIEW_LABEL, 1294, 528);
  panel(1280, 608, 292, 128, 'DISPLAY', 'العرض', '06');
  btnRow(DISPLAY, DISPLAY_LABEL, 1294, 642, DISPLAY_AR);

  // ------------------------------------------------------------ 07 the equations with today's numbers
  panel(28, 752, 1544, 118, 'THE NUMBERS BEHIND IT', 'الحساب وراء الحركة', '07');
  const eq = add(`<div style="position:absolute;left:44px;top:786px;width:1200px;display:flex;gap:34px"></div>`);
  add(`<div class="sm" style="position:absolute;left:1290px;top:788px">PRESSURE IN THE FLOW</div>`);
  add(`<div class="ar" style="position:absolute;left:1290px;top:800px;font-size:11.5px;color:var(--mute)">ضغط الماء على مساره</div>`);
  add(`<div style="position:absolute;left:1290px;top:826px;width:266px;height:8px;border-radius:4px;background:linear-gradient(90deg,#3F7FB8,#9CC3DE 50%,#E2A13B)"></div>`);
  add(`<div class="sm" style="position:absolute;left:1290px;top:840px;width:266px;display:flex;justify-content:space-between"><span>LOW · منخفض</span><span>HIGH · مرتفع</span></div>`);

  // ------------------------------------------------------------ labels, the pointer
  const callSvg = add(`<svg style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  const centre = (n) => {
    const r = n.getBoundingClientRect();
    const a = app.getBoundingClientRect();
    const k = a.width / 1600 || 1;
    return [(r.left - a.left + r.width / 2) / k, (r.top - a.top + r.height / 2) / k];
  };
  const spots = Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  for (const k of Object.keys(SL)) spots[k] = [SL[k].x + SL[k].w / 2, SL[k].y];
  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };

  // the chart frame: axes Q 0..80 L/s, H 0..60 m
  const CW = 276;
  const CH = 290;
  const X = (q) => 34 + (q / P.Qmax) * (CW - 46);
  const Y = (h) => CH - 28 - (h / P.Hmax) * (CH - 48);
  let theme = null;
  const setTheme = (t) => {
    if (t === theme) return;
    theme = t;
    for (const [k, v] of Object.entries(THEMES[t])) app.style.setProperty(`--${k}`, v);
  };
  setTheme('light');
  const C = () => THEMES[theme];

  const WHAT = {
    stopped: ['المضخة متوقفة: لا دوران، لا رفع، لا جريان.', 'Stopped: no rotation, no head, no flow.'],
    starting: ['المحرك يتسارع، والرفع يكبر مع مربع السرعة.', 'Speeding up: the head grows with N².'],
    shut: ['الصمام مغلق: الرفع أقصى (رفع الإغلاق) والتصرف صفر. الطاقة تتحول حرارة في الماء.', 'Valve shut: maximum (shut-off) head, zero flow. The power heats the water.'],
    run: ['الدافعة تضيف طاقة للماء، والحلزون يحوّل السرعة إلى ضغط. نقطة التشغيل حيث يتقاطع المنحنيان.', 'The impeller adds energy; the volute turns speed into pressure. It runs where the two curves cross.'],
    out: ['الجزء الدوّار كله يُسحب للخلف، والحلزون يبقى على الأنابيب. هذا تصميم «السحب الخلفي».', 'Back pull-out: the whole rotating unit slides out; the volute stays on the pipes.'],
  };

  return {
    spots,
    btn,
    SL,
    root: ui,
    setTheme,
    update(s) {
      setTheme(s.theme || 'light');
      const c = C();
      const o = s.op;
      // ---- chart
      {
        let h = '';
        for (let q = 0; q <= P.Qmax; q += 20) h += `<line x1="${X(q)}" x2="${X(q)}" y1="${Y(0)}" y2="${Y(P.Hmax)}" stroke="${c.grid}"/><text x="${X(q)}" y="${Y(0) + 13}" font-size="8.5" fill="${c.mute}" font-family="JetBrains Mono" text-anchor="middle">${q}</text>`;
        for (let hh = 0; hh <= P.Hmax; hh += 10) h += `<line x1="${X(0)}" x2="${X(P.Qmax)}" y1="${Y(hh)}" y2="${Y(hh)}" stroke="${c.grid}"/><text x="${X(0) - 6}" y="${Y(hh) + 3}" font-size="8.5" fill="${c.mute}" font-family="JetBrains Mono" text-anchor="end">${hh}</text>`;
        h += `<text x="${X(P.Qmax)}" y="${Y(0) + 25}" font-size="8.5" fill="${c.mute}" font-family="JetBrains Mono" text-anchor="end">Q  L/s</text>`;
        h += `<text x="${X(0) - 4}" y="${Y(P.Hmax) - 6}" font-size="8.5" fill="${c.mute}" font-family="JetBrains Mono">H  m</text>`;
        h += `<text x="${X(P.Qmax)}" y="${Y(P.Hmax) - 6}" font-size="8.5" fill="${c.green}" font-family="JetBrains Mono" text-anchor="end">η 0–100 %</text>`;
        const path = (f, q1) => {
          let p = '';
          for (let i = 0; i <= 60; i++) {
            const q = (q1 * i) / 60;
            const v = f(q);
            if (v < 0 || v > P.Hmax * 1.02) break;
            p += `${p ? 'L' : 'M'}${X(q).toFixed(1)} ${Y(v).toFixed(1)}`;
          }
          return p;
        };
        const nr = Math.max(o.nr, 0.001);
        // the full-speed curve as a ghost, so a speed change reads
        h += `<path d="${path((q) => pumpH(q, 1), P.Qmax)}" fill="none" stroke="${c.or}" stroke-width="1" stroke-dasharray="2 3" opacity=".5"/>`;
        h += `<path d="${path((q) => pumpH(q, nr), P.Qmax)}" fill="none" stroke="${c.or}" stroke-width="2.2"/>`;
        h += `<path d="${path((q) => sysH(q, o.v), P.Qmax)}" fill="none" stroke="${c.ink}" stroke-width="1.6"/>`;
        h += `<path d="${path((q) => etaOf(q, nr) * P.Hmax, P.Qmax)}" fill="none" stroke="${c.green}" stroke-width="1.3" stroke-dasharray="4 3"/>`;
        h += `<line x1="${X(o.Q)}" x2="${X(o.Q)}" y1="${Y(o.H)}" y2="${Y(0)}" stroke="${c.or}" stroke-dasharray="2 2"/><line x1="${X(0)}" x2="${X(o.Q)}" y1="${Y(o.H)}" y2="${Y(o.H)}" stroke="${c.or}" stroke-dasharray="2 2"/>`;
        h += `<circle cx="${X(o.Q)}" cy="${Y(o.H)}" r="9" fill="${c.or}" opacity=".22"/><circle cx="${X(o.Q)}" cy="${Y(o.H)}" r="4.8" fill="${c.or}" stroke="${c.btn}" stroke-width="1.5"/>`;
        h += `<text x="${X(o.Q) + 9}" y="${Y(o.H) - 9}" font-size="10" font-weight="700" fill="${c.ink}" font-family="JetBrains Mono">${o.Q.toFixed(1)} L/s · ${o.H.toFixed(1)} m</text>`;
        chart.innerHTML = h;
      }
      // ---- readouts
      const vals = [o.N, o.Q, o.H, o.eta * 100, o.Pw / 1000, o.u2];
      const fmt = [0, 1, 1, 0, 1, 1];
      rows.forEach((r, i) => {
        r.f.style.width = `${(Math.min(1, Math.max(0, vals[i] / ROWS[i][3])) * 260).toFixed(1)}px`;
        r.v.innerHTML = `${vals[i].toFixed(fmt[i])} <span style="font-size:10px;font-weight:500;color:${c.mute}">${r.unit}</span>`;
      });
      // ---- what happens
      {
        const key = s.explode > 0.5 ? 'out' : o.nr < 0.02 ? 'stopped' : o.nr < (s.running === false ? 0 : s.nrSet) - 0.04 ? 'starting' : o.Q < 0.5 ? 'shut' : 'run';
        if (what.dataset.k !== key) {
          what.dataset.k = key;
          what.innerHTML = `<div class="ar" style="font-size:15px;font-weight:600;line-height:1.55;text-align:right">${WHAT[key][0]}</div><div style="margin-top:8px;font-size:12px;line-height:1.5;color:var(--mute)">${WHAT[key][1]}</div>`;
        }
      }
      // ---- controls
      const seg = (k, on) => {
        btn[k].style.background = on ? c.or : 'transparent';
        btn[k].style.color = on ? c.orInk : c.mute;
        btn[k].style.borderRadius = '6px';
      };
      seg('run', s.running);
      seg('stop', !s.running);
      const setSl = (k, frac, txt) => {
        const q = SL[k];
        q.fill.style.width = `${(frac * q.w).toFixed(1)}px`;
        q.knob.style.left = `${(q.x + frac * q.w).toFixed(1)}px`;
        q.val.textContent = txt;
      };
      setSl('speed', (s.nrSet - 0.6) / 0.6, `${s.nrSet.toFixed(2)}`);
      setSl('valve', s.v, `${Math.round(s.v * 100)} %`);
      const onBtn = (k, on) => {
        btn[k].style.background = on ? c.or : c.btn;
        btn[k].style.color = on ? c.orInk : c.ink;
        btn[k].style.borderColor = on ? c.or : c.faint;
      };
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // ---- equations
      {
        const k = o.k;
        const box = (t, ar, line) => `<div style="flex:none"><div class="sm">${t} · <span class="ar" style="letter-spacing:0;font-size:11px">${ar}</span></div><div class="mo" style="margin-top:9px;font-size:13.5px;font-weight:600;white-space:nowrap">${line}</div></div>`;
        eq.innerHTML =
          box('PUMP CURVE', 'منحنى المضخة', `H = ${P.H0}·(${o.nr.toFixed(2)})² − ${P.a}·Q²`) +
          box('SYSTEM CURVE', 'منحنى المنظومة', `H = ${P.Hs} + ${k.toFixed(4)}·Q²`) +
          box('CROSSING', 'التقاطع', `Q = √((${(P.H0 * o.nr * o.nr).toFixed(1)} − ${P.Hs}) / ${(P.a + k).toFixed(4)}) = ${o.Q.toFixed(1)} L/s`) +
          box('SHAFT POWER', 'قدرة العمود', `P = ρgQH/η = ${(o.Pw / 1000).toFixed(1)} kW`);
      }
      // ---- labels
      let lh = '';
      let ch = '';
      for (const cl of s.callouts) {
        if (cl.o < 0.02 || !cl.at) continue;
        const [ax, ay] = cl.at;
        const [lx, ly] = cl.label;
        const right = lx > ax;
        const ex = right ? lx - 6 : lx + cl.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${c.or}" stroke-width="1" opacity="${cl.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.8" fill="${c.or}" opacity="${cl.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="${right ? `left:${lx.toFixed(1)}px` : `right:${(1600 - lx - cl.w).toFixed(1)}px`};top:${(ly - 6).toFixed(1)}px;opacity:${cl.o.toFixed(2)};${right ? '' : 'text-align:right'}"><b style="${right ? '' : 'justify-content:flex-end'}"><i></i>${cl.name}</b><span style="${right ? '' : 'text-align:right'}">${cl.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
  };
}
