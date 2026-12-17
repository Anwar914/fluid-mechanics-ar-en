"""Visual layer for the course site, applied by build.py to the finished page.

Current look: the مهندس+ family (paper / ink / amber, Reem Kufi + IBM Plex Sans Arabic), ported from
https://claude.ai/artifact/5gjUe8NczqsXEUsbwWPHzt. The earlier ocean-breeze version is in restyle.ocean-breeze.bak.py.
The notes below describe the first (ocean-breeze) pass; its structure (stepper, tabs, water level) is unchanged.

Design plan (frontend-design pass)
- Subject: an Arabic-first, bilingual fluid-mechanics course; readers are engineering students studying lesson by lesson.
- Colour: tweakcn preset "ocean-breeze" (https://tweakcn.com/r/themes/ocean-breeze.json), light and dark, verbatim.
  Added only what the preset lacks: --primary-strong (a darker teal so white text on buttons passes contrast; the preset's
  primary is too light for that), --link (accent text colour per theme) and ok / warn / bad status colours.
- Type: IBM Plex Sans Arabic (Arabic, the body language), DM Sans (English, from the preset), IBM Plex Mono (equations, preset).
- One memorable element: the module header is a water band whose level rises with the share of the module's lessons
  you have opened. Everything else stays quiet: hairline borders, one radius, no decorative shadows.
- Components re-derived by hand from 21st.dev patterns (their code is behind an API key): segmented tabs with a sliding
  pill, a numbered lesson stepper (lessons are a real sequence), radio-card answers, lessons nested in the sidebar tree.
"""
import re

THEME_CSS = r"""
/* ---- مهندس+ family tokens (from https://claude.ai/artifact/5gjUe8NczqsXEUsbwWPHzt):
   drafting-film paper, blueprint ink, one amber highlighter. Everything else derives from them. ---- */
:root{
  --paper:#EEF1F0;--ink:#0E1A2B;--amber:#E2A13B;--paper-rgb:238 241 240;--ink-rgb:14 26 43;--amber-rgb:226 161 59;
  --background:var(--paper);--foreground:var(--ink);
  --card:#FFFFFF;--card-foreground:var(--ink);
  --primary:var(--amber);--primary-foreground:var(--ink);
  --secondary:rgb(var(--ink-rgb) / .06);--secondary-foreground:var(--ink);
  --muted:rgb(var(--ink-rgb) / .04);--muted-foreground:rgb(var(--ink-rgb) / .66);
  --accent:rgb(var(--amber-rgb) / .16);--accent-foreground:var(--ink);
  --border:rgb(var(--ink-rgb) / .10);--input:rgb(var(--ink-rgb) / .12);--ring:var(--amber);
  --sidebar:#E6EAE9;--sidebar-accent:rgb(var(--amber-rgb) / .14);
  --radius:22px;--radius-sm:12px;--radius-lg:32px;
  --shadow-sm:0 1px 2px rgb(var(--ink-rgb) / .04), 0 4px 12px rgb(var(--ink-rgb) / .05);
  --shadow:0 2px 4px rgb(var(--ink-rgb) / .03), 0 12px 32px rgb(var(--ink-rgb) / .08);
  --shadow-lg:0 4px 8px rgb(var(--ink-rgb) / .04), 0 30px 60px -12px rgb(var(--ink-rgb) / .18);
  --primary-strong:var(--ink);--link:#8A5A10;
  --panel:var(--ink);--panel-2:#132238;--on-panel:var(--paper);
  --ok:oklch(0.50 0.13 155);--ok-soft:oklch(0.95 0.05 160);
  --warn:#8A5A10;--warn-soft:rgb(var(--amber-rgb) / .14);
  --bad:oklch(0.55 0.19 25);--bad-soft:oklch(0.95 0.03 25);
  --font-display:'Reem Kufi','IBM Plex Sans Arabic','Segoe UI',sans-serif;
  --font-ar:'IBM Plex Sans Arabic',system-ui,'Segoe UI',sans-serif;
  --font-en:'IBM Plex Sans Arabic',system-ui,'Segoe UI',sans-serif;
  --font-mono:'IBM Plex Mono',ui-monospace,Consolas,monospace;
  --ease-out:cubic-bezier(.22,1,.36,1);
  color-scheme:light;
}
/* dark: the ink sheet becomes the page (the family's story section colours) */
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){
  --background:var(--ink);--foreground:var(--paper);--card:#132238;--card-foreground:var(--paper);
  --secondary:rgb(var(--paper-rgb) / .08);--secondary-foreground:var(--paper);
  --muted:rgb(var(--paper-rgb) / .05);--muted-foreground:rgb(var(--paper-rgb) / .68);
  --accent:rgb(var(--amber-rgb) / .16);--accent-foreground:var(--paper);
  --border:rgb(var(--paper-rgb) / .12);--input:rgb(var(--paper-rgb) / .16);
  --sidebar:#101E31;--sidebar-accent:rgb(var(--amber-rgb) / .14);
  --primary-strong:var(--amber);--link:var(--amber);
  --panel:#0A1422;--panel-2:#0F1C2E;
  --ok:oklch(0.80 0.14 160);--ok-soft:oklch(0.31 0.05 165);--warn:var(--amber);--warn-soft:rgb(var(--amber-rgb) / .14);
  --bad:oklch(0.76 0.15 25);--bad-soft:oklch(0.33 0.06 25);
  color-scheme:dark;
}}
:root[data-theme="dark"]{
  --background:var(--ink);--foreground:var(--paper);--card:#132238;--card-foreground:var(--paper);
  --secondary:rgb(var(--paper-rgb) / .08);--secondary-foreground:var(--paper);
  --muted:rgb(var(--paper-rgb) / .05);--muted-foreground:rgb(var(--paper-rgb) / .68);
  --accent:rgb(var(--amber-rgb) / .16);--accent-foreground:var(--paper);
  --border:rgb(var(--paper-rgb) / .12);--input:rgb(var(--paper-rgb) / .16);
  --sidebar:#101E31;--sidebar-accent:rgb(var(--amber-rgb) / .14);
  --primary-strong:var(--amber);--link:var(--amber);
  --panel:#0A1422;--panel-2:#0F1C2E;
  --ok:oklch(0.80 0.14 160);--ok-soft:oklch(0.31 0.05 165);--warn:var(--amber);--warn-soft:rgb(var(--amber-rgb) / .14);
  --bad:oklch(0.76 0.15 25);--bad-soft:oklch(0.33 0.06 25);
  color-scheme:dark;
}
body{font-family:var(--font-ar)!important;background:var(--background)!important;color:var(--foreground)!important}
.en-text{font-family:var(--font-en)}
.mono-code,.font-mono{font-family:var(--font-mono)!important}
a,button,input,select,textarea{font-family:inherit}
:focus-visible{outline:2px solid var(--ring);outline-offset:2px}
#simContainer{background:#0B1625!important;border-color:rgb(238 241 240 / .1)!important}
#simControls input[type=range],#curriculumView input[type=range]{accent-color:var(--amber)}
.eq-box{background:var(--muted)!important;border-left:3px solid var(--primary-strong)!important}
#sidebar{background:var(--sidebar)!important;border-color:var(--border)!important}

/* the off-canvas sidebar on phones must not widen the page, and stays out of the tab order while closed */
html,body{overflow-x:clip}
@media (max-width:1023px){#sidebar.translate-x-full{visibility:hidden}#sidebar{transition:transform .3s,visibility .3s}}
/* ---- top bar ---- */
.tb{position:sticky;top:env(safe-area-inset-top,0px);z-index:40;background:color-mix(in oklab,var(--card) 97%,transparent);
  backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid var(--border)}
.tb-in{max-width:1536px;margin:0 auto;padding:10px max(16px,env(safe-area-inset-right,0px)) 10px max(16px,env(safe-area-inset-left,0px));
  display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.tb-brand{display:flex;align-items:center;gap:10px;margin-inline-end:auto;min-width:0}
.tb-brand h1{font-size:19px;font-weight:700;line-height:1.15;margin:0;color:var(--foreground)}
.tb-brand p{font-family:var(--font-en);font-size:12.5px;color:var(--muted-foreground);margin:0}
.tb-drop{width:34px;height:34px;flex:none}
.tb-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tb-search{position:relative}
.side-search{margin:12px 12px 0}
.tb-search input{width:100%;background:var(--muted);border:1px solid var(--border);border-radius:999px;
  padding:7px 34px 7px 12px;font-size:14px;color:var(--foreground)}
.tb-search svg{position:absolute;right:11px;top:9px;width:16px;height:16px;color:var(--muted-foreground)}
.icon-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;min-width:34px;padding:0 10px;
  border:1px solid var(--border);border-radius:999px;background:var(--card);color:var(--foreground);font-size:13px;font-weight:600;cursor:pointer}
.icon-btn:hover{background:var(--muted)}
.icon-btn svg{width:17px;height:17px}

@media (max-width:640px){.tb-in{gap:8px;padding-top:8px;padding-bottom:8px}.tb-brand p{display:none}.tb-brand h1{font-size:17px}.seg button{padding:5px 12px;font-size:13px}}
/* segmented tabs with a sliding pill (21st.dev "Segmented Tabs" idea) */
.seg{position:relative;display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;background:var(--muted);
  border:1px solid var(--border);border-radius:999px;padding:3px}
.seg-pill{position:absolute;top:3px;bottom:3px;inset-inline-start:3px;width:calc(50% - 3px);border-radius:999px;
  background:var(--card);box-shadow:var(--shadow-sm);transition:transform .28s cubic-bezier(.3,.7,0,1)}
.seg[data-active="quiz"] .seg-pill{transform:translateX(-100%)}
.seg button{position:relative;z-index:1;border:0;background:none;padding:6px 16px;border-radius:999px;font-size:14px;
  font-weight:600;color:var(--muted-foreground);cursor:pointer;white-space:nowrap}
.seg button[aria-selected="true"]{color:var(--foreground)}

/* ---- water-level module header ---- */
.wl-hero{position:relative;overflow:hidden;border:1px solid var(--border);border-radius:calc(var(--radius) * 2);
  background:var(--card);min-height:210px;padding:28px 28px 22px;isolation:isolate;--level:18%}
.wl-water{position:absolute;inset-inline:0;bottom:0;height:var(--level);z-index:-1;transition:height 1.2s cubic-bezier(.3,.7,0,1)}
.wl-water .body{position:absolute;inset:14px 0 0;background:linear-gradient(to bottom,var(--water),var(--water-deep))}
.wl-water svg{position:absolute;top:0;left:0;width:200%;height:16px;animation:wl-drift 14s linear infinite}
.wl-water path.w1{fill:var(--water)}
@keyframes wl-drift{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion: reduce){.wl-water svg{animation:none}.wl-water{transition:none}.seg-pill{transition:none}}
.wl-grid{display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between;align-items:flex-start}
.wl-meta{font-size:14px;color:var(--muted-foreground);margin:0 0 6px}
.wl-meta span{unicode-bidi:isolate}
.wl-meta #modulePages{display:block;margin-top:2px;font-size:13px}
#lessonSection h3 .en-text{display:inline-block;margin-right:12px}
.wl-meta #modulePages,.wl-sub{text-align:right}
@media (max-width:640px){.stepper{-webkit-mask-image:linear-gradient(to right,transparent,#000 14%);mask-image:linear-gradient(to right,transparent,#000 14%)}}
.wl-title{font-size:clamp(28px,4.6vw,46px);font-weight:700;line-height:1.1;letter-spacing:-.01em;margin:0;color:var(--foreground);text-wrap:balance}
.wl-sub{font-size:clamp(16px,2vw,19px);color:var(--muted-foreground);margin:6px 0 0}
.wl-side{display:flex;flex-direction:column;align-items:flex-end;gap:10px}
.wl-level{font-size:13.5px;color:var(--foreground);text-align:end;margin:0;background:color-mix(in oklab,var(--card) 80%,transparent);
  padding:4px 10px;border-radius:999px;border:1px solid var(--border)}
.wl-level .en-text{display:block;font-size:12px;color:var(--muted-foreground)}
.wl-btn{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;border:1px solid var(--border);
  background:var(--card);color:var(--foreground);font-weight:600;font-size:14px;cursor:pointer}
.wl-btn:hover{background:var(--muted)}
.wl-btn.is-done{background:var(--ok-soft);border-color:var(--ok);color:var(--ok)}

/* ---- lesson stepper (21st.dev "Stepper with labels" idea, vertical-on-phone) ---- */
.stepper{display:flex;gap:0;overflow-x:auto;padding:4px 2px 8px;margin:0;list-style:none;scrollbar-width:thin}
.stepper li{flex:1 0 116px;position:relative}
.stepper li::before{content:"";position:absolute;top:17px;inset-inline-start:calc(50% + 18px);inset-inline-end:calc(-50% + 18px);height:2px;background:var(--border)}
.stepper li:last-child::before{display:none}
.stepper li.is-done::before{background:var(--primary)}
.stepper button{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;background:none;border:0;padding:0 6px;cursor:pointer;color:inherit;text-align:center}
.stepper button:disabled{cursor:default}
.st-dot{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-family:var(--font-mono);font-size:13px;font-weight:600;
  border:2px solid var(--border);background:var(--card);color:var(--muted-foreground)}
.is-done .st-dot{background:var(--accent);border-color:var(--primary);color:var(--link)}
.is-current .st-dot{background:var(--primary-strong);border-color:var(--primary-strong);color:#fff}
.st-ar{font-size:13.5px;font-weight:600;line-height:1.35;color:var(--foreground)}
.st-en{font-family:var(--font-en);font-size:11.5px;color:var(--muted-foreground);line-height:1.3}
.is-soon .st-ar,.is-soon .st-en,.is-soon .st-dot{opacity:.55}
.is-current .st-ar{color:var(--link)}

/* ---- sidebar: lessons nested under the open module (21st.dev "Tree Nav" idea) ---- */
.nav-lessons{list-style:none;margin:-2px 0 8px;padding:4px 0;margin-inline-start:18px;border-inline-start:2px solid var(--border)}
.nav-lessons button{display:block;width:100%;text-align:right;background:none;border:0;padding:5px 12px;font-size:13px;color:var(--muted-foreground);
  border-radius:6px;cursor:pointer;line-height:1.4}
.nav-lessons button:hover{background:var(--sidebar-accent);color:var(--foreground)}
.nav-lessons button.is-current{color:var(--link);font-weight:600}

/* ---- radio cards for exercises and quizzes (21st.dev "Radio Group Cards" idea) ---- */
label:has(> input[type=radio]){border:1px solid var(--border)!important;background:var(--card)!important;border-radius:calc(var(--radius) * 1.5)!important;transition:border-color .15s,background .15s}
label:has(> input[type=radio]):hover{border-color:var(--ring)!important}
label:has(> input[type=radio]:checked){border-color:var(--primary-strong)!important;background:var(--accent)!important;box-shadow:inset 0 0 0 1px var(--primary-strong)}
input[type=radio]{accent-color:var(--primary-strong)}

/* ---- lessons follow the theme ---- */
.lesson{--l-ink:var(--foreground);--l-muted:var(--muted-foreground);--l-line:var(--border);--l-surface:var(--card);
  --l-accent:var(--link);--l-accent-soft:var(--accent);--l-warm:var(--warn);--l-warm-soft:var(--warn-soft);--l-code:var(--muted);
  font-family:var(--font-en)!important}
.lesson .ar-block,.lesson .ar,.lesson .ar-inline,.lesson .h1-ar,.lesson .calc-title-ar{font-family:var(--font-ar)!important}
.lesson .eyebrow{text-transform:none!important;letter-spacing:0!important;font-family:var(--font-en)!important;font-size:14px!important;color:var(--muted-foreground)!important}
.lesson .tag,.lesson .q .lvl{text-transform:none!important;letter-spacing:0!important;font-family:var(--font-en)!important;font-size:12.5px!important;font-weight:600}
.lesson .goals>div,.lesson figure:not(.iso-figure),.lesson .q{background:var(--muted)!important}
.lesson .q.problem{background:var(--warn-soft)!important;border-color:var(--warn)!important}
.lesson .q textarea{background:var(--card)!important;border-color:var(--border)!important}
.lesson .calc{background:var(--accent)!important;border-color:var(--primary)!important}
.lesson .calc-out{background:var(--card)!important}
.lesson .calc-bar span{background:var(--primary)!important}
.lesson .step .n{background:var(--primary-strong)!important;color:#fff!important}
.lesson button{background:var(--primary-strong)!important;border-color:var(--primary-strong)!important}
/* diagrams stay light "plates" in both themes, with their own ink */
.lesson .diagram{--l-ink:#1e293b;--l-muted:#475569;background:#f8fafc!important;color:#1e293b}
.lesson .diagram .cap{color:#475569!important}

/* ==== مهندس+ family look ==== */
body{line-height:1.75}
::selection{background:rgb(var(--amber-rgb) / .35)}
:focus-visible{outline:2px solid var(--amber)!important;outline-offset:3px}
/* surfaces: white cards on paper, soft layered shadow instead of hard borders, generous radius */
#curriculumView > .bg-card, #lessonSection > div > .bg-card, #lessonSection .lesson, #quizView .bg-card{
  border-color:transparent!important;box-shadow:var(--shadow)!important;border-radius:var(--radius)!important}
.rounded-xl{border-radius:var(--radius-sm)}
.bg-primary-strong{color:var(--paper)!important}
:root[data-theme="dark"] .bg-primary-strong{color:var(--ink)!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .bg-primary-strong{color:var(--ink)!important}}
button.bg-primary-strong,button.bg-ok,a.bg-primary-strong{border-radius:999px!important;min-height:44px}
/* top bar: paper glass, Kufi wordmark with the family's amber + tile */
.tb{background:rgb(var(--paper-rgb) / .86);box-shadow:0 1px 0 var(--border);border-bottom:0}
:root[data-theme="dark"] .tb{background:rgb(var(--ink-rgb) / .86)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .tb{background:rgb(var(--ink-rgb) / .86)}}
.tb-brand h1{font-family:var(--font-display)!important;font-weight:700;font-size:22px;letter-spacing:0}
.tb-brand p{font-family:var(--font-ar)}
/* back to the مهندس+ hub (https://anwar914.github.io/Doshka/) */
.mp-home{display:inline-flex;align-items:center;min-height:44px;padding-inline-end:12px;border-inline-end:1px solid var(--border);font-family:var(--font-display);font-weight:700;font-size:18px;color:var(--foreground);text-decoration:none;white-space:nowrap}
.mp-home:hover,.mp-link:hover{color:var(--link)}
.mp-link{color:inherit;text-decoration:none}
@media (max-width:640px){.mp-home{font-size:16px;padding-inline-end:8px}}
.plus-tile{display:inline-grid;place-items:center;width:1.15em;height:1.15em;margin-inline-start:3px;border-radius:6px;
  background:var(--amber);color:var(--ink);font-family:var(--font-ar);font-weight:700;font-size:.78em;line-height:1;vertical-align:.08em}
.icon-btn{min-height:40px;border-color:var(--border)}
.seg{background:var(--secondary);border:0}
.seg-pill{background:var(--ink);box-shadow:0 10px 24px -10px rgb(var(--ink-rgb) / .6)}
.seg button[aria-selected="true"]{color:var(--paper)}
:root[data-theme="dark"] .seg-pill{background:var(--amber)} :root[data-theme="dark"] .seg button[aria-selected="true"]{color:var(--ink)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .seg-pill{background:var(--amber)}:root:not([data-theme="light"]) .seg button[aria-selected="true"]{color:var(--ink)}}
/* module header = the family's ink drawing sheet; the water level stays as a blueprint fill */
.wl-hero{background:var(--panel);color:var(--on-panel);border:0;border-radius:var(--radius-lg);box-shadow:var(--shadow-lg);min-height:240px;padding:34px 34px 26px;
  background-image:linear-gradient(rgb(var(--paper-rgb) / .06) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--paper-rgb) / .06) 1px,transparent 1px);background-size:22px 22px}
.wl-title{font-family:var(--font-display)!important;color:var(--paper)!important;font-weight:700;font-size:clamp(30px,5vw,52px)}
.wl-meta,.wl-sub{color:rgb(var(--paper-rgb) / .66)!important}
.wl-water .body{background:linear-gradient(to bottom,rgb(var(--paper-rgb) / .10),rgb(var(--paper-rgb) / .04))}
.wl-water path.w1{fill:rgb(var(--paper-rgb) / .10);stroke:var(--amber);stroke-width:2;vector-effect:non-scaling-stroke}
.wl-level{background:rgb(var(--paper-rgb) / .06);border:0;box-shadow:inset 0 0 0 1px rgb(var(--paper-rgb) / .14);color:var(--paper)}
.wl-level .en-text{color:rgb(var(--paper-rgb) / .6)}
.wl-btn{background:var(--amber);color:var(--ink);border:0;min-height:44px;padding:0 18px}
.wl-btn:hover{background:#EBB25A}
.wl-btn.is-done{background:rgb(var(--paper-rgb) / .1);color:var(--paper);box-shadow:inset 0 0 0 1.5px var(--amber)}
/* stepper: amber balloons, ink for the current step */
.st-dot{border:0;box-shadow:inset 0 0 0 1.5px var(--border);background:var(--card)}
.is-done .st-dot{background:var(--card);box-shadow:inset 0 0 0 1.5px var(--amber);color:var(--link)}
.is-current .st-dot{background:var(--ink);box-shadow:none;color:var(--amber)}
:root[data-theme="dark"] .is-current .st-dot{background:var(--amber);color:var(--ink)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .is-current .st-dot{background:var(--amber);color:var(--ink)}}
.stepper li.is-done::before{background:var(--amber)}
.is-current .st-ar{color:var(--foreground);font-weight:700}
/* sidebar module list: balloon numbers */
#moduleNavList > button{border-radius:var(--radius-sm)!important}
#moduleNavList > button > span:last-child{background:transparent!important;box-shadow:inset 0 0 0 1.5px var(--amber);color:var(--link)!important;width:26px!important;height:26px!important}
#moduleNavList > button.bg-accent{background:var(--card)!important;box-shadow:var(--shadow-sm);border-color:transparent!important}
.nav-lessons{border-inline-start-color:rgb(var(--amber-rgb) / .5)}
#progressBarFill{background:var(--amber)!important}
/* lessons */
.lesson .eyebrow{color:var(--link)!important;font-weight:600}
.lesson h1{letter-spacing:-.01em}
.lesson .h1-ar{font-family:var(--font-ar)!important;font-weight:700}
.lesson h2{font-weight:700}
.lesson .en-block{border-left-color:var(--amber)!important}
.lesson .eq{border-left-color:var(--amber)!important}
.lesson .goals>div{border:0!important;border-radius:var(--radius-sm)!important}
.lesson .q{border:0!important;border-radius:var(--radius-sm)!important;box-shadow:inset 0 0 0 1px var(--border)}
.lesson .q.problem{box-shadow:inset 0 0 0 1.5px var(--amber)}
.lesson .step .n{background:transparent!important;box-shadow:inset 0 0 0 1.5px var(--amber);color:var(--link)!important;font-weight:600}
.lesson button{background:var(--ink)!important;border-color:var(--ink)!important;color:var(--paper)!important;border-radius:999px!important}
.lesson td.e1{background:rgb(var(--amber-rgb) / .14)}
/* calculators are small ink drawing sheets, like the family's parts list */
.lesson .calc{--l-ink:var(--paper);--l-muted:rgb(var(--paper-rgb) / .62);--l-line:rgb(var(--paper-rgb) / .14);--l-code:rgb(var(--paper-rgb) / .08);
  background:var(--panel)!important;color:var(--paper);border:0!important;border-radius:var(--radius)!important;box-shadow:var(--shadow-lg);
  background-image:linear-gradient(rgb(var(--paper-rgb) / .05) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--paper-rgb) / .05) 1px,transparent 1px)!important;background-size:20px 20px!important}
.lesson .calc-title{color:var(--amber)!important}
.lesson .calc-title-ar{color:rgb(var(--paper-rgb) / .7)!important}
.lesson .calc-label{color:var(--paper)}
.lesson .calc-out{background:rgb(var(--paper-rgb) / .06)!important;border:0!important;box-shadow:inset 0 0 0 1px rgb(var(--paper-rgb) / .12)}
.lesson .calc-res .calc-num{color:var(--paper)}
.lesson .calc-res{border-bottom-color:rgb(var(--paper-rgb) / .12)}
.lesson .calc-bar{background:rgb(var(--paper-rgb) / .1)}
.lesson .calc-bar span{background:var(--amber)!important}
.lesson .calc-row input[type=range]{accent-color:var(--amber)}
.lesson .calc-note{color:rgb(var(--paper-rgb) / .6)}
/* quiz answers */
label:has(> input[type=radio]:checked){border-color:var(--amber)!important;background:rgb(var(--amber-rgb) / .12)!important;box-shadow:inset 0 0 0 1px var(--amber)}
input[type=radio]{accent-color:var(--ink)}
:root[data-theme="dark"] input[type=radio]{accent-color:var(--amber)}
@media (prefers-reduced-motion: reduce){*{transition-duration:.01ms!important}}

/* ==== dark theme: the مهندس+ navy ramp ==== */
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){
  --background:#0E1A2B;--foreground:#DCE3E8;--card:#132238;--card-foreground:#DCE3E8;
  --muted:rgb(238 241 240 / .045);--muted-foreground:#9AA8B8;--secondary:rgb(238 241 240 / .07);
  --border:rgb(238 241 240 / .10);--input:rgb(238 241 240 / .14);
  --sidebar:#101E31;--sidebar-accent:rgb(226 161 59 / .10);
  --accent:rgb(226 161 59 / .12);--link:#E6C489;--primary-strong:#E2A13B;
  --panel:#182B44;--panel-2:#1C3150;
  --ok:#86D3AE;--ok-soft:rgb(134 211 174 / .10);--ok-line:rgb(134 211 174 / .32);
  --warn:#E6C489;--warn-soft:rgb(226 161 59 / .10);--warn-line:rgb(226 161 59 / .32);
  --bad:#EFA597;--bad-soft:rgb(239 165 151 / .09);--bad-line:rgb(239 165 151 / .30);
}}
:root[data-theme="dark"]{
  --background:#0E1A2B;--foreground:#DCE3E8;--card:#132238;--card-foreground:#DCE3E8;
  --muted:rgb(238 241 240 / .045);--muted-foreground:#9AA8B8;--secondary:rgb(238 241 240 / .07);
  --border:rgb(238 241 240 / .10);--input:rgb(238 241 240 / .14);
  --sidebar:#101E31;--sidebar-accent:rgb(226 161 59 / .10);
  --accent:rgb(226 161 59 / .12);--link:#E6C489;--primary-strong:#E2A13B;
  --panel:#182B44;--panel-2:#1C3150;
  --ok:#86D3AE;--ok-soft:rgb(134 211 174 / .10);--ok-line:rgb(134 211 174 / .32);
  --warn:#E6C489;--warn-soft:rgb(226 161 59 / .10);--warn-line:rgb(226 161 59 / .32);
  --bad:#EFA597;--bad-soft:rgb(239 165 151 / .09);--bad-line:rgb(239 165 151 / .30);
}
:root[data-theme="dark"] .wl-hero{box-shadow:0 1px 0 rgb(238 241 240 / .06) inset,0 30px 60px -20px rgb(0 0 0 / .55)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .wl-hero{box-shadow:0 1px 0 rgb(238 241 240 / .06) inset,0 30px 60px -20px rgb(0 0 0 / .55)}}
:root[data-theme="dark"] .wl-title{color:#F3F5F4!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .wl-title{color:#F3F5F4!important}}
:root[data-theme="dark"] .lesson h1,:root[data-theme="dark"] .lesson h2,:root[data-theme="dark"] .lesson h3,:root[data-theme="dark"] .lesson .h1-ar{color:#EEF1F0}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson h1,:root:not([data-theme="light"]) .lesson h2,:root:not([data-theme="light"]) .lesson h3,:root:not([data-theme="light"]) .lesson .h1-ar{color:#EEF1F0}}
:root[data-theme="dark"] .lesson .calc{box-shadow:0 1px 0 rgb(238 241 240 / .06) inset!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .calc{box-shadow:0 1px 0 rgb(238 241 240 / .06) inset!important}}
:root[data-theme="dark"] .lesson .calc-title{color:#E6C489!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .calc-title{color:#E6C489!important}}
:root[data-theme="dark"] .lesson .eyebrow{color:#E6C489!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .eyebrow{color:#E6C489!important}}
:root[data-theme="dark"] .lesson .en-block,:root[data-theme="dark"] .lesson .eq,:root[data-theme="dark"] .eq-box{border-left-color:rgb(226 161 59 / .45)!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .en-block,:root:not([data-theme="light"]) .lesson .eq,:root:not([data-theme="light"]) .eq-box{border-left-color:rgb(226 161 59 / .45)!important}}
:root[data-theme="dark"] .eq-box{border-left-width:2px!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .eq-box{border-left-width:2px!important}}
:root[data-theme="dark"] .lesson .step .n,:root[data-theme="dark"] .st-dot{box-shadow:inset 0 0 0 1.5px rgb(226 161 59 / .55)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .step .n,:root:not([data-theme="light"]) .st-dot{box-shadow:inset 0 0 0 1.5px rgb(226 161 59 / .55)}}
:root[data-theme="dark"] .border-ok{border-color:var(--ok-line)!important}.border-bad{border-color:var(--bad-line)!important}.border-warn{border-color:var(--warn-line)!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .border-ok{border-color:var(--ok-line)!important}.border-bad{border-color:var(--bad-line)!important}.border-warn{border-color:var(--warn-line)!important}}
:root[data-theme="dark"] #moduleNavList > button > span:last-child{box-shadow:inset 0 0 0 1.5px rgb(226 161 59 / .55)!important;color:#E6C489!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) #moduleNavList > button > span:last-child{box-shadow:inset 0 0 0 1.5px rgb(226 161 59 / .55)!important;color:#E6C489!important}}
:root[data-theme="dark"] label:has(> input[type=radio]:checked){background:rgb(226 161 59 / .10)!important;box-shadow:inset 0 0 0 1px rgb(226 161 59 / .7)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) label:has(> input[type=radio]:checked){background:rgb(226 161 59 / .10)!important;box-shadow:inset 0 0 0 1px rgb(226 161 59 / .7)}}
/* diagrams: invert the light plates into the navy, keeping each colour's hue */
:root[data-theme="dark"] .lesson .diagram{--l-ink:#1e293b;--l-muted:#475569;background:rgb(238 241 240 / .035)!important;box-shadow:inset 0 0 0 1px var(--border)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .diagram{--l-ink:#1e293b;--l-muted:#475569;background:rgb(238 241 240 / .035)!important;box-shadow:inset 0 0 0 1px var(--border)}}
:root[data-theme="dark"] .lesson .diagram svg,:root[data-theme="dark"] #svgDiagramContainer svg{filter:invert(.9) hue-rotate(180deg) saturate(.8)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .diagram svg,:root:not([data-theme="light"]) #svgDiagramContainer svg{filter:invert(.9) hue-rotate(180deg) saturate(.8)}}
:root[data-theme="dark"] .lesson .diagram .cap{color:var(--muted-foreground)!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .diagram .cap{color:var(--muted-foreground)!important}}
:root[data-theme="dark"] .lesson .diagram .cap .ar{color:var(--muted-foreground)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .lesson .diagram .cap .ar{color:var(--muted-foreground)}}
:root[data-theme="dark"] #svgDiagramContainer{background:rgb(238 241 240 / .035)!important}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) #svgDiagramContainer{background:rgb(238 241 240 / .035)!important}}
/* anatomy figures: the kit's neutral dark becomes the navy ramp */
:root[data-theme="dark"] .iso[data-theme="dark"]{  --anatomy-page:#0E1A2B;--anatomy-card:#132238;--anatomy-text:#9AA8B8;--anatomy-strong:#E3E9EE;--anatomy-muted:#6F7F94;--anatomy-paper:#132238;--anatomy-face:#1A2C45;--anatomy-top:#1D314C;--anatomy-shade-0:#0F1C2E;--anatomy-shade-1:#13233A;--anatomy-shade-2:#172941;--anatomy-shade-3:#1B2F48;--anatomy-lit-top:#24395A;--anatomy-lit-shade:#1A2C45;--anatomy-hi:#DCE3E8;--anatomy-mid:#8796AA;--anatomy-lo:#506179;--anatomy-faint:#2D3E57;--anatomy-lit:#FFFFFF;--anatomy-halo:#04080F;--anatomy-halo-opacity:.75;--anatomy-dot:#DCE3E8;}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .iso[data-theme="dark"]{  --anatomy-page:#0E1A2B;--anatomy-card:#132238;--anatomy-text:#9AA8B8;--anatomy-strong:#E3E9EE;--anatomy-muted:#6F7F94;--anatomy-paper:#132238;--anatomy-face:#1A2C45;--anatomy-top:#1D314C;--anatomy-shade-0:#0F1C2E;--anatomy-shade-1:#13233A;--anatomy-shade-2:#172941;--anatomy-shade-3:#1B2F48;--anatomy-lit-top:#24395A;--anatomy-lit-shade:#1A2C45;--anatomy-hi:#DCE3E8;--anatomy-mid:#8796AA;--anatomy-lo:#506179;--anatomy-faint:#2D3E57;--anatomy-lit:#FFFFFF;--anatomy-halo:#04080F;--anatomy-halo-opacity:.75;--anatomy-dot:#DCE3E8;}}
"""

# ==== dark theme v2: "deep water + liquid glass" (user request 2026-12-16: water-like or Apple-glass dark mode).
# One rule list, emitted for both the explicit toggle and the system preference. Amber becomes aqua in dark;
# warnings keep their own amber. Surfaces are translucent with a bright top edge instead of solid navy;
# backdrop-filter only on the bar and sidebar (on big containers it would trap fixed children such as full screen).
_WATER = [
  # palette taken from the user's water-drop splash photo (2026-12-16): steel-blue water, silver-white highlights, no black
  ("", "--lg-radius-xl:28px;--lg-radius-lg:20px;--lg-radius-md:14px;--lg-blur:22px;--lg-saturation:1.35;--lg-fill:rgb(44 84 120 / .50);--lg-fill-strong:rgb(34 68 100 / .90);--lg-stroke:rgb(255 255 255 / .24);--lg-stroke-dark:rgb(6 20 34 / .30);--lg-shadow:0 18px 44px rgb(6 22 38 / .38);--lg-highlight:inset 0 1px 0 rgb(255 255 255 / .30)"),
  ("", "--amber:#BFE0F7;--amber-rgb:191 224 247;--ink:#0F2C45;--ink-rgb:15 44 69;--paper:#F4F9FC;--paper-rgb:244 249 252;"
       "--background:#27567D;--foreground:#F4F9FC;--card:rgb(255 255 255 / .10);--card-foreground:#F4F9FC;"
       "--muted:rgb(255 255 255 / .07);--muted-foreground:#CFE0EC;--secondary:rgb(255 255 255 / .10);--secondary-foreground:#F4F9FC;"
       "--border:rgb(225 240 250 / .22);--input:rgb(225 240 250 / .28);--ring:#DCEFFB;"
       "--sidebar:rgb(22 58 88 / .45);--sidebar-accent:rgb(255 255 255 / .12);--accent:rgb(255 255 255 / .12);--accent-foreground:#F4F9FC;"
       "--link:#DDF0FC;--primary-strong:#CFE7F8;--panel:rgb(18 50 78 / .42);--panel-2:rgb(22 58 88 / .42);"
       "--ok:#A6EBC8;--ok-soft:rgb(166 235 200 / .14);--ok-line:rgb(166 235 200 / .45);"
       "--warn:#F7D592;--warn-soft:rgb(247 213 146 / .14);--warn-line:rgb(247 213 146 / .45);"
       "--bad:#FFBFB2;--bad-soft:rgb(255 191 178 / .14);--bad-line:rgb(255 191 178 / .45);"
       "--shadow-sm:inset 0 1px 0 rgb(255 255 255 / .30),0 6px 18px -8px rgb(8 28 48 / .45);"
       "--shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 0 0 1px rgb(225 240 250 / .18),0 26px 60px -28px rgb(8 28 48 / .6);"
       "--shadow-lg:inset 0 1px 0 rgb(255 255 255 / .45),inset 0 0 0 1px rgb(225 240 250 / .22),0 32px 70px -26px rgb(8 28 48 / .65)"),
  ("body", "background-color:#27567D!important;background-image:radial-gradient(1200px 620px at 50% -12%,rgb(205 228 245 / .38),transparent 62%),"
           "radial-gradient(800px 520px at 8% 30%,rgb(120 170 210 / .22),transparent 65%),"
           "radial-gradient(1000px 700px at 100% 110%,rgb(14 40 66 / .55),transparent 60%),"
           "linear-gradient(180deg,#3E6F98 0%,#2A5A82 40%,#1D4467 100%)!important;background-attachment:fixed!important"),
  ("#curriculumView > .bg-card, #lessonSection > div > .bg-card, #lessonSection .lesson, #quizView .bg-card", "background:rgb(255 255 255 / .09)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .16),inset 0 0 0 1px rgb(225 240 250 / .14),0 20px 50px -30px rgb(6 22 38 / .45)!important;border-radius:var(--lg-radius-xl)!important"),
  (".bg-card", "background-color:rgb(255 255 255 / .09)"),
  (".tb", "background:linear-gradient(135deg,rgb(255 255 255 / .24),transparent 42%),var(--lg-fill)!important;border:0!important;border-bottom:1px solid var(--lg-stroke-dark)!important;box-shadow:var(--lg-shadow),var(--lg-highlight)!important;border-radius:0"),
  ("#sidebar", "background:linear-gradient(135deg,rgb(255 255 255 / .24),transparent 42%),var(--lg-fill)!important;border:1px solid var(--lg-stroke)!important;border-bottom-color:var(--lg-stroke-dark)!important;box-shadow:var(--lg-shadow),var(--lg-highlight)!important;border-radius:0"),
  (".wl-hero", "background:linear-gradient(160deg,rgb(255 255 255 / .22),rgb(120 168 206 / .16) 45%,rgb(20 56 88 / .40));"
               "background-image:linear-gradient(160deg,rgb(255 255 255 / .22),rgb(120 168 206 / .16) 45%,rgb(20 56 88 / .40));box-shadow:var(--shadow-lg)"),
  (".wl-title", "color:#FFFFFF!important"),
  (".wl-btn", "background:linear-gradient(180deg,#FFFFFF,#BFDCF1);color:#0F2C45;box-shadow:inset 0 1px 0 #fff,0 8px 20px -10px rgb(8 28 48 / .6)"),
  (".wl-btn:hover", "background:linear-gradient(180deg,#FFFFFF,#D3E8F7)"),
  (".wl-btn.is-done", "background:rgb(255 255 255 / .12);color:#F4F9FC"),
  (".seg", "background:linear-gradient(135deg,rgb(255 255 255 / .24),transparent 42%),var(--lg-fill);border:1px solid var(--lg-stroke);border-bottom-color:var(--lg-stroke-dark);box-shadow:var(--lg-shadow),var(--lg-highlight);border-radius:999px"),
  (".seg-pill", "background:linear-gradient(180deg,#FFFFFF,#BFDCF1);box-shadow:inset 0 1px 0 #fff,0 8px 22px -10px rgb(8 28 48 / .6)"),
  (".seg button[aria-selected=\"true\"]", "color:#0F2C45"),
  (".icon-btn", "background:linear-gradient(135deg,rgb(255 255 255 / .24),transparent 42%),var(--lg-fill);border:1px solid var(--lg-stroke);border-bottom-color:var(--lg-stroke-dark);box-shadow:var(--lg-shadow),var(--lg-highlight);color:#F4F9FC"),
  (".is-current .st-dot", "background:linear-gradient(180deg,#FFFFFF,#BFDCF1);color:#0F2C45"),
  (".lesson .calc", "background-color:rgb(14 42 68 / .45)!important;box-shadow:var(--shadow-lg)!important"),
  (".lesson .calc-title, .lesson .eyebrow", "color:#DDF0FC!important"),
  (".lesson .en-block, .lesson .eq, .eq-box", "border-left-color:rgb(220 238 250 / .6)!important"),
  (".lesson .step .n, .st-dot", "box-shadow:inset 0 0 0 1.5px rgb(220 238 250 / .6)"),
  ("#moduleNavList > button > span:last-child", "box-shadow:inset 0 0 0 1.5px rgb(220 238 250 / .6)!important;color:#F4F9FC!important"),
  ("#moduleNavList > button.bg-accent", "background:rgb(255 255 255 / .16)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),inset 0 0 0 1px rgb(225 240 250 / .22)"),
  ("label:has(> input[type=radio]:checked)", "background:rgb(255 255 255 / .16)!important;box-shadow:inset 0 0 0 1.5px rgb(235 246 253 / .85)"),
  ("label:has(> input[type=radio])", "background:rgb(255 255 255 / .07)!important"),
  (".lesson button", "background:rgb(255 255 255 / .14)!important;border-color:rgb(230 242 250 / .38)!important;color:#F4F9FC!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)"),
  (".lesson .machine-play span", "background:linear-gradient(180deg,#FFFFFF,#BFDCF1)!important;color:#0F2C45!important"),
  (".lesson .diagram, #svgDiagramContainer", "background:rgb(255 255 255 / .07)!important"),
  ("::selection", "background:rgb(255 255 255 / .35)"),
  (".lesson td.e1", "background:rgb(255 255 255 / .12)"),
]
def _water_css():
    out = []
    for sel, body in _WATER:
        parts = [x.strip() for x in sel.split(",")] if sel else [""]
        a = ",".join((':root[data-theme="dark"] ' + x).rstrip() for x in parts)
        b = ",".join((':root:not([data-theme="light"]) ' + x).rstrip() for x in parts)
        out.append(a + "{" + body + "}")
        out.append("@media (prefers-color-scheme: dark){" + b + "{" + body + "}}")
    return "\n/* ==== dark v2: deep water + liquid glass ==== */\n" + "\n".join(out) + "\n"
_GLASS_A11Y = r"""
/* Apple-inspired liquid-glass chrome (recipe: github.com/ye666636/apple-liquid-glass-ui-skill, web-patterns.md):
   glass only on chrome, not on content; blur only where supported; solid fallback; honour reduced transparency,
   more contrast and forced colours */
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))){
 :root[data-theme="dark"] :is(.tb,#sidebar,.seg,.icon-btn){-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(var(--lg-saturation));backdrop-filter:blur(var(--lg-blur)) saturate(var(--lg-saturation))}
 @media (prefers-color-scheme: dark){:root:not([data-theme="light"]) :is(.tb,#sidebar,.seg,.icon-btn){-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(var(--lg-saturation));backdrop-filter:blur(var(--lg-blur)) saturate(var(--lg-saturation))}}
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))){
 :root[data-theme="dark"] :is(.tb,#sidebar){background:var(--lg-fill-strong)!important}
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more){
 :root[data-theme="dark"] :is(.tb,#sidebar,.seg,.icon-btn){background:var(--lg-fill-strong)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
 :root[data-theme="dark"] :is(#curriculumView > .bg-card,#lessonSection .lesson,#quizView .bg-card){background:rgb(30 62 92 / .94)!important}
}
@media (forced-colors: active){ :is(.tb,#sidebar,.seg,.icon-btn){background:Canvas!important;border:1px solid ButtonText!important;box-shadow:none!important} }
"""
THEME_CSS = THEME_CSS + "\n/* the model play overlay is a full-stage button: keep it square and see-through (.lesson button would make it an ink pill) */\n.lesson .machine-play{border-radius:0!important;border:0!important;background:rgba(14,26,43,.28)!important;box-shadow:none!important}\n" + _water_css() + _GLASS_A11Y

TOP_BAR = r"""  <!-- TOP BAR -->
  <header class="tb">
    <div class="tb-in">
      <button id="mobileMenuBtn" class="icon-btn lg:hidden" aria-label="القائمة · Menu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <a class="mp-home" href="https://anwar914.github.io/Doshka/" title="مهندس+: كل المنصات · All platforms" aria-label="مهندس+: كل المنصات">مهندس<span class="plus-tile">+</span></a>
      <div class="tb-brand">
        <div><h1>ميكانيك الموائع</h1><p>من منصات <a class="mp-link" href="https://anwar914.github.io/Doshka/">مهندس<span class="plus-tile">+</span></a> بالعربية والإنجليزية</p></div>
      </div>
      <div class="seg" role="tablist" data-active="curriculum" aria-label="العرض · View">
        <span class="seg-pill" aria-hidden="true"></span>
        <button id="tabCurriculum" role="tab" aria-selected="true" onclick="switchMainView('curriculum')">الدروس</button>
        <button id="tabQuiz" role="tab" aria-selected="false" onclick="switchMainView('quiz')">الاختبارات</button>
      </div>
      <div class="tb-tools">
        <button onclick="toggleBilingualMode()" id="langToggleBtn" class="icon-btn en-text" title="إظهار الإنجليزية أو إخفاؤها · Show or hide English">AR + EN</button>
        <button id="themeToggle" class="icon-btn" onclick="toggleTheme()" aria-label="الوضع الليلي · Dark mode">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        </button>
      </div>
    </div>
  </header>
"""

HERO = r"""        <!-- Module header: the water level shows how many of this module's lessons you have opened -->
        <div id="moduleHeaderCard" class="wl-hero">
          <div class="wl-water" aria-hidden="true">
            <svg viewBox="0 0 1200 16" preserveAspectRatio="none"><path class="w1" d="M0 8 Q75 0 150 8 T300 8 T450 8 T600 8 T750 8 T900 8 T1050 8 T1200 8 V16 H0Z"/></svg>
            <div class="body"></div>
          </div>
          <div class="wl-grid">
            <div>
              <p class="wl-meta"><span id="moduleBadge">الفصل 1 من 11</span><span id="modulePages" class="en-text">Pages 2–25</span></p>
              <h2 id="moduleTitleAr" class="wl-title">1. الوحدات والأبعاد</h2>
              <p id="moduleTitleEn" class="wl-sub en-text">1. Units & Dimensions</p>
            </div>
            <div class="wl-side">
              <p class="wl-level"><span id="wlLevelAr">فتحت 0 من 0 دروس</span><span id="wlLevelEn" class="en-text">0 of 0 lessons opened</span></p>
              <button id="markCompleteBtn" onclick="toggleCurrentModuleComplete()" class="wl-btn"><span id="markCompleteIcon">○</span><span id="markCompleteText">تحديد الفصل كمكتمل</span></button>
            </div>
          </div>
        </div>

"""

LIVE_JS = r"""
    // ---- theme toggle and water level (restyle.py) ----
    function isDarkTheme() {
      const t = document.documentElement.dataset.theme;
      return t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    function syncFigureTheme() {
      document.querySelectorAll('.iso').forEach(el => { el.dataset.theme = isDarkTheme() ? 'dark' : 'light'; });
      if (typeof syncMachineTheme === 'function') syncMachineTheme();
    }
    function toggleTheme() {
      document.documentElement.dataset.theme = isDarkTheme() ? 'light' : 'dark';
      lsSet('fm_theme', document.documentElement.dataset.theme);
      syncFigureTheme();
    }
    function markVisited(mod, lesson) {
      if (!lesson || !lesson.html) return;
      const v = lsJson('fm_visited', {}); v[lesson.id] = 1; lsSet('fm_visited', JSON.stringify(v));
      updateWaterLevel(mod);
    }
    function updateWaterLevel(mod) {
      const list = (typeof LESSONS !== 'undefined' && LESSONS[mod.id]) || [];
      const v = lsJson('fm_visited', {});
      const n = list.filter(l => v[l.id]).length, total = list.length || 1;
      const hero = document.getElementById('moduleHeaderCard');
      if (hero) hero.style.setProperty('--level', (16 + 70 * n / total).toFixed(1) + '%');
      const ar = document.getElementById('wlLevelAr'), en = document.getElementById('wlLevelEn');
      if (ar) ar.textContent = `فتحت ${n} من ${list.length} دروس`;
      if (en) en.textContent = `${n} of ${list.length} lessons opened`;
    }
"""

# Tailwind colour names map onto the theme tokens
TAILWIND_CONFIG = r"""tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            arabic: ['IBM Plex Sans Arabic', 'sans-serif'],
            english: ['IBM Plex Sans Arabic', 'sans-serif'],
            mono: ['IBM Plex Mono', 'monospace'],
          },
          colors: {
            background: 'var(--background)', foreground: 'var(--foreground)', card: 'var(--card)',
            primary: 'var(--primary)', 'primary-strong': 'var(--primary-strong)', link: 'var(--link)',
            secondary: 'var(--secondary)', muted: 'var(--muted)', 'muted-foreground': 'var(--muted-foreground)',
            accent: 'var(--accent)', border: 'var(--border)', ring: 'var(--ring)',
            ok: 'var(--ok)', 'ok-soft': 'var(--ok-soft)', warn: 'var(--warn)', 'warn-soft': 'var(--warn-soft)',
            bad: 'var(--bad)', 'bad-soft': 'var(--bad-soft)',
            navy: { 900: '#0b132b', 800: '#0f172a', 700: '#1e293b' }
          }
        }
      }
    }
  """

CLASS_MAP = [
    (r"hover:bg-slate-(50|100|600)", "hover:bg-muted"), (r"hover:bg-sky-50", "hover:bg-accent"),
    (r"hover:border-sky-400", "hover:border-ring"), (r"hover:bg-(sky|emerald|indigo)-700", "hover:opacity-90"),
    (r"hover:bg-rose-100", "hover:opacity-90"),
    (r"bg-gradient-to-l from-sky-500 to-blue-600", "bg-primary"),
    (r"bg-gradient-to-l from-navy-800 to-indigo-900 text-white", "bg-accent text-foreground border border-border"),
    (r"text-sky-200", "text-muted-foreground"),
    (r"bg-white(?![\w/-])", "bg-card"), (r"bg-slate-(50|100)(?![\d])", "bg-muted"), (r"bg-slate-200", "bg-secondary"),
    (r"bg-sky-50/60", "bg-accent"), (r"bg-sky-(50|100)(?![\d])", "bg-accent"), (r"bg-(sky|indigo)-600", "bg-primary-strong"),
    (r"bg-indigo-50", "bg-accent"), (r"bg-amber-50/70", "bg-warn-soft"), (r"bg-amber-(50|100)(?![\d])", "bg-warn-soft"),
    (r"bg-emerald-(50|100)(?![\d])", "bg-ok-soft"), (r"bg-emerald-(500|600)", "bg-ok"), (r"bg-rose-(50|100)(?![\d])", "bg-bad-soft"),
    (r"text-slate-(900|800|700)", "text-foreground"), (r"text-slate-(600|500|400)", "text-muted-foreground"),
    (r"text-navy-(800|900)", "text-foreground"), (r"text-(sky|indigo)-(600|700|800)", "text-link"),
    (r"text-emerald-(600|700|800|900)", "text-ok"), (r"text-rose-(600|700|800|900)", "text-bad"),
    (r"text-amber-(600|700|800|900)", "text-warn"),
    (r"border-slate-(100|200|300)", "border-border"), (r"border-sky-(100|200)", "border-border"), (r"border-sky-400", "border-ring"),
    (r"border-emerald-(200|300)", "border-ok"), (r"border-rose-200", "border-bad"), (r"border-amber-(200|300)", "border-warn"),
    (r"divide-slate-200", "divide-border"),
    (r" shadow-(sm|md|xs)(?![\w-])", ""), (r"rounded-2xl", "rounded-xl"),
]


def _between(s, start, end):
    a = s.index(start)
    b = s.index(end, a)
    return a, b


def restyle(s):
    def sub(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise SystemExit("restyle: expected one match for " + repr(a[:70]) + f", found {s.count(a)}")
        s = s.replace(a, b)

    # fonts
    sub("family=Cairo:wght@400;600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600",
        "family=Reem+Kufi:wght@500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600")
    s = s.replace("'Cairo'", "'IBM Plex Sans Arabic'").replace("'Inter'", "'IBM Plex Sans Arabic'").replace("'JetBrains Mono'", "'IBM Plex Mono'")
    s = s.replace("px Inter'", "px IBM Plex Sans Arabic'")

    # saved theme is applied before first paint
    sub("<script>document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl';</script>",
        "<script>document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl';"
        "try { const t = localStorage.getItem('fm_theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}</script>")

    # tailwind tokens
    a, b = _between(s, "tailwind.config = {", "</script>")
    s = s[:a] + TAILWIND_CONFIG + s[b:]

    # theme CSS after the page's own styles
    a = s.index("  </style>\n<div class=\"min-h-screen flex flex-col\">")
    s = s[:a] + THEME_CSS + s[a:]

    # the search filters the module list, so it lives at the top of the sidebar
    sub('      <!-- Modules List -->',
        '      <div class="side-search tb-search"><input id="searchInput" type="text" placeholder="ابحث في الفصول · Search modules" aria-label="بحث · Search">'
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg></div>'
        '\n      <!-- Modules List -->')

    # top bar and hero
    a, b = _between(s, "  <!-- TOP NAVIGATION BAR -->", "</header>")
    s = s[:a] + TOP_BAR + s[b + len("</header>"):]
    a, b = _between(s, "        <!-- Module Header Banner -->", "        <!-- Step-by-step lessons")
    s = s[:a] + HERO + s[b:]

    # header tab logic now drives the segmented control
    s = re.sub(r"\n\s*tab(Curr|Quiz)\.className = '[^']*';", "", s)
    sub("      const tabQuiz = document.getElementById('tabQuiz');\n",
        "      const tabQuiz = document.getElementById('tabQuiz');\n"
        "      document.querySelector('.seg').dataset.active = view === 'curriculum' ? 'curriculum' : 'quiz';\n"
        "      tabCurr.setAttribute('aria-selected', String(view === 'curriculum'));\n"
        "      tabQuiz.setAttribute('aria-selected', String(view !== 'curriculum'));\n")

    # mark-complete button classes
    s = re.sub(r"btn\.className = isDone\s*\?\s*'[^']*'\s*:\s*'[^']*';", "btn.className = isDone ? 'wl-btn is-done' : 'wl-btn';", s)

    # lesson pills become a stepper
    a = s.index("      const pills = list.map(")
    b = s.index("join('');", a) + len("join('');")
    s = s[:a] + r"""      const seen = lsJson('fm_visited', {});
      const pills = '<ol class="stepper">' + list.map((l, i) => {
        const cls = [i === sel ? 'is-current' : '', seen[l.id] ? 'is-done' : '', l.html ? '' : 'is-soon'].join(' ');
        const dot = seen[l.id] && i !== sel ? '✓' : l.id;
        return `<li class="${cls}"><button type="button" ${l.html ? `onclick="selectLesson(${mod.id}, ${i})"` : 'disabled'} aria-current="${i === sel ? 'step' : 'false'}">`
          + `<span class="st-dot">${dot}</span><span class="st-ar">${l.ar}</span><span class="st-en">${l.html ? l.en : l.en + ' · soon'}</span></button></li>`;
      }).join('') + '</ol>';""" + s[b:]
    sub('<div class="flex flex-wrap gap-2">${pills}</div>', "${pills}")
    sub("      const lesson = list[sel];\n", "      const lesson = list[sel];\n      markVisited(mod, lesson);\n")

    # lessons of the open module listed under it in the sidebar
    sub("        nav.appendChild(btn);\n",
        "        nav.appendChild(btn);\n"
        "        if (isActive && typeof LESSONS !== 'undefined' && LESSONS[mod.id]) {\n"
        "          const ol = document.createElement('ol'); ol.className = 'nav-lessons';\n"
        "          const cur = currentLessonByModule[mod.id];\n"
        "          ol.innerHTML = LESSONS[mod.id].map((l, i) => l.html ? `<li><button type=\"button\" class=\"${i === cur ? 'is-current' : ''}\" onclick=\"switchMainView('curriculum'); selectLesson(${mod.id}, ${i}); toggleMobileSidebar(false)\"><span class=\"font-mono\">${l.id}</span>&nbsp; ${l.ar}</button></li>` : '').join('');\n"
        "          nav.appendChild(ol);\n"
        "        }\n")
    # keep the sidebar's current lesson in step with the stepper
    sub("    function selectLesson(modId, i) {\n      currentLessonByModule[modId] = i;\n",
        "    function selectLesson(modId, i) {\n      currentLessonByModule[modId] = i;\n"
        "      renderSidebarNav(document.getElementById('searchInput').value.trim().toLowerCase());\n")

    # water level when a module opens, figure theme when a lesson opens
    sub("      renderLessons(mod);\n", "      renderLessons(mod);\n      updateWaterLevel(mod);\n")
    sub("      initCalcs(article);\n", "      initCalcs(article);\n      syncFigureTheme();\n")
    sub("    // Every lesson: saved drafts for practice boxes, and live calculators", LIVE_JS + "\n    // Every lesson: saved drafts for practice boxes, and live calculators")


    # simulation canvases: calmer palette in both themes (water stays blue, alarms coral, highlights amber)
    a = s.index("function initSimulationLab(type)")
    b = s.index("// COMPREHENSIVE QUIZ BANK", a)
    sim = s[a:b]
    for old, new in [("#38bdf8", "#8DB9D8"), ("#0ea5e9", "#6FA3C7"), ("#0284c7", "#5B8DB3"), ("#f43f5e", "#E58B7B"),
                     ("#ef4444", "#E58B7B"), ("#fbbf24", "#E2A13B"), ("#f59e0b", "#E2A13B"), ("#10b981", "#86D3AE"),
                     ("#0c4a6e", "#1C3150"), ("#94a3b8", "#7C8A9C"), ("#475569", "#3D4D63"), ("#64748b", "#5E6E83")]:
        sim = sim.replace(old, new)
    s = s[:a] + sim + s[b:]
    s = s.replace("background: #0f172a;\n      display: block;", "background: #0B1625;\n      display: block;")

    # colour classes → theme tokens
    for pat, rep in CLASS_MAP:
        s = re.sub(r"(?<![\w-])" + pat, rep, s)
    return s
