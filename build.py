"""Build the course site: the portal shell (src/portal.html) + step-by-step lessons (src/lesson-*.html) -> index.html.

Run:  python build.py
Add a lesson: write src/lesson-X-Y.html, add an entry with "file" to LESSONS below, rebuild.
"""
import json
import subprocess
import pathlib

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"

# Lesson plan per module lives in src/lessons.json; a lesson is "soon" until src/lesson-<m>-<n>.html exists.
LESSONS = {int(k): v for k, v in json.loads((SRC / "lessons.json").read_text(encoding="utf-8")).items()}

LESSON_CSS = r"""
    /* ---- Step-by-step lesson articles (scoped; Tailwind preflight resets are undone here) ---- */
    .lesson{--l-ink:#0f172a;--l-muted:#64748b;--l-line:#cbd5e1;--l-surface:#ffffff;--l-accent:#0369a1;--l-accent-soft:#e0f2fe;--l-warm:#b45309;--l-warm-soft:#fef3c7;--l-code:#f1f5f9;
      font-family:'Inter',system-ui,sans-serif;font-size:16px;line-height:1.7;color:var(--l-ink);text-align:left}
    .lesson .ar-block,.lesson .ar,.lesson .ar-inline,.lesson .h1-ar,.lesson .tag-ar{font-family:'Cairo',Tahoma,sans-serif}
    .lesson p{margin:0 0 10px}
    .lesson ul{list-style:disc;padding-left:20px;margin:0}
    .lesson ol{list-style:decimal;padding-left:22px;margin:0 0 10px}
    .lesson li{margin:2px 0}
    .lesson b,.lesson strong{font-weight:700}
    .lesson sup,.lesson sub{line-height:0;font-size:.75em}
    .lesson .eyebrow{font-family:'JetBrains Mono',monospace;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--l-accent);margin:0}
    .lesson h1{font-size:clamp(26px,4vw,36px);line-height:1.2;font-weight:800;margin:6px 0 2px;text-wrap:balance}
    .lesson .h1-ar{font-size:clamp(21px,3.2vw,28px);font-weight:700;direction:rtl;text-align:right;margin:0 0 12px}
    .lesson .source{font-size:13px;color:var(--l-muted);border-left:3px solid var(--l-line);padding-left:12px;margin:0 0 24px}
    .lesson h2{font-size:21px;font-weight:800;margin:40px 0 6px;display:flex;flex-wrap:wrap;gap:12px;align-items:baseline;text-wrap:balance}
    .lesson h2 .ar{font-weight:600;font-size:18px;color:var(--l-muted)}
    .lesson h3{font-size:16px;font-weight:700;margin:22px 0 6px}
    .lesson .ar-inline{color:var(--l-muted);font-weight:400}
    .lesson .pair{display:grid;gap:10px;margin:14px 0}
    .lesson .ar-block{direction:rtl;text-align:right;font-size:17px;line-height:1.95}
    .lesson .ar-block.small{font-size:15.5px}
    .lesson .ar-block ul{padding-left:0;padding-right:20px}
    .lesson .en-block{border-left:2px solid var(--l-accent);padding-left:14px}
    .lesson .ar-block p:last-child,.lesson .en-block p:last-child{margin-bottom:0}
    .lesson .tag{display:inline-block;font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:.06em;color:var(--l-muted);text-transform:uppercase;margin-bottom:2px}
    .lesson .ar-block .tag{font-family:'Cairo',sans-serif;letter-spacing:0;text-transform:none}
    .lesson .ltr{direction:ltr;unicode-bidi:isolate;display:inline-block}
    .lesson .goals{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}
    .lesson .goals>div{background:#f8fafc;border:1px solid var(--l-line);border-radius:10px;padding:14px 16px;min-width:0}
    .lesson .goals h3{margin:0 0 6px;font-size:15px}
    .lesson .goals .ar-block{font-size:15.5px}
    .lesson .eq{font-family:'JetBrains Mono',monospace;font-size:14.5px;background:var(--l-code);border-left:4px solid var(--l-accent);border-radius:6px;padding:12px 16px;margin:12px 0;direction:ltr;text-align:left;overflow-x:auto;line-height:1.9}
    .lesson .scroll{overflow-x:auto;margin:12px 0}
    .lesson table{border-collapse:collapse;width:100%;font-size:14.5px;background:var(--l-surface)}
    .lesson caption{caption-side:top;text-align:left;font-size:13px;color:var(--l-muted);padding-bottom:6px}
    .lesson th,.lesson td{border:1px solid var(--l-line);padding:7px 10px;text-align:left;vertical-align:top}
    .lesson th{font-weight:700;background:var(--l-code)}
    .lesson th.c{text-align:center}
    .lesson td.ar,.lesson th.ar{direction:rtl;text-align:right}
    .lesson td.num{font-family:'JetBrains Mono',monospace;text-align:center;font-variant-numeric:tabular-nums}
    .lesson td.e1{background:var(--l-accent-soft)}
    .lesson td.eneg{background:var(--l-warm-soft)}
    .lesson td.e0{color:var(--l-muted)}
    .lesson figure:not(.iso-figure){margin:18px 0;background:#f8fafc;border:1px solid var(--l-line);border-radius:10px;padding:14px}
    .lesson figcaption:not(.iso-legend){font-size:13.5px;color:var(--l-muted);margin-top:10px}
    .lesson .storyboard{font-size:13.5px;color:var(--l-muted);margin-top:10px}
    .lesson .storyboard .ar,.lesson figcaption .ar{display:block;direction:rtl;text-align:right;margin-top:4px}
    .lesson svg text{fill:var(--l-ink)}
    .lesson svg .muted{fill:var(--l-muted)}
    .lesson svg .mono{font-family:'JetBrains Mono',monospace}
    .lesson svg .arf{font-family:'Cairo',sans-serif}
    .lesson .note{background:var(--l-warm-soft);border-radius:8px;padding:10px 14px;margin:12px 0;font-size:15px}
    .lesson .note strong{color:var(--l-warm)}
    .lesson .step{display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;margin:12px 0}
    .lesson .step .n{font-family:'JetBrains Mono',monospace;width:28px;height:28px;border-radius:50%;background:var(--l-accent);color:#fff;display:grid;place-items:center;font-size:13px}
    .lesson .step .body{min-width:0}
    .lesson .pipe-ctrl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px;font-family:'JetBrains Mono',monospace;font-size:14px}
    .lesson button{font-family:'Inter',sans-serif;font-size:14px;font-weight:600;border:1px solid var(--l-accent);background:var(--l-accent);color:#fff;border-radius:8px;padding:6px 14px;cursor:pointer}
    .lesson button.ghost{background:transparent;color:var(--l-accent)}
    .lesson button:focus-visible,.lesson textarea:focus-visible{outline:3px solid var(--l-warm);outline-offset:2px}
    .lesson .readout{background:var(--l-code);padding:5px 10px;border-radius:6px;font-variant-numeric:tabular-nums}
    .lesson .q{background:#f8fafc;border:1px solid var(--l-line);border-radius:10px;padding:14px 16px;margin:14px 0}
    .lesson .q.problem{background:#fffbeb;border-color:#fcd34d}
    .lesson .q p{margin:4px 0}
    .lesson .q .lvl{font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--l-accent)}
    .lesson .calc{border:1px solid var(--l-accent);border-radius:12px;background:linear-gradient(135deg,#f0f9ff,#ffffff);padding:14px 16px;margin:18px 0}
    .lesson .calc-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:10px}
    .lesson .calc-title{font-weight:800;color:var(--l-accent)}
    .lesson .calc-title-ar{font-family:'Cairo',sans-serif;direction:rtl;color:var(--l-muted);font-weight:700}
    .lesson .calc-grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px}
    @media (max-width:640px){.lesson .calc-grid{grid-template-columns:minmax(0,1fr)}}
    .lesson .calc-row{display:grid;grid-template-columns:minmax(70px,auto) minmax(0,1fr) 72px auto;align-items:center;gap:8px;margin:6px 0;font-size:14px}
    .lesson .calc-row input[type=range]{width:100%;accent-color:var(--l-accent)}
    .lesson .calc-val,.lesson .calc-num{font-family:'JetBrains Mono',monospace;font-variant-numeric:tabular-nums;text-align:right}
    .lesson .calc-unit{font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--l-muted)}
    .lesson .calc-out{background:#fff;border:1px solid var(--l-line);border-radius:10px;padding:8px 12px;align-self:start}
    .lesson .calc-res{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:baseline;padding:6px 0;border-bottom:1px dashed var(--l-line)}
    .lesson .calc-res:last-child{border-bottom:0}
    .lesson .calc-res .calc-num{font-size:18px;font-weight:700;color:var(--l-ink)}
    .lesson .calc-bar{grid-column:1/-1;height:6px;background:var(--l-code);border-radius:3px;overflow:hidden}
    .lesson .calc-bar span{display:block;height:100%;background:var(--l-accent);transition:width .25s}
    .lesson .calc-note{font-size:13px;color:var(--l-muted);margin:10px 0 0}
    .lesson .diagram{margin:18px 0;background:#f8fafc;border:1px solid var(--l-line);border-radius:10px;padding:12px;overflow-x:auto}
    .lesson .diagram svg{display:block;width:100%;height:auto;min-width:520px}
    .lesson .diagram svg text{font-family:'Inter',sans-serif;font-size:12px;fill:var(--l-ink)}
    .lesson .diagram svg .ar{font-family:'Cairo',sans-serif}
    .lesson .diagram svg .m{font-family:'JetBrains Mono',monospace}
    .lesson .diagram .cap{font-size:13px;color:var(--l-muted);margin-top:8px}
    .lesson .diagram .cap .ar{display:block;direction:rtl;text-align:right;font-family:'Cairo',sans-serif}
    .lesson .q textarea{width:100%;min-height:72px;margin-top:8px;font-size:15px;padding:8px 10px;border:1px solid var(--l-line);border-radius:8px;background:#fff;color:var(--l-ink);resize:vertical}
"""

MOCK_HTML = """        <!-- Timed mock exam -->
        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-lg font-extrabold text-slate-800">امتحان تجريبي موقوت <span class="en-text text-slate-500 text-sm font-semibold">· Timed mock exam</span></h3>
              <p class="text-xs text-slate-500">20 سؤالاً من كل الفصول خلال 30 دقيقة، ثم تحليل النتيجة حسب الفصل. <span class="en-text">20 questions from all modules in 30 minutes, then results by module.</span></p>
            </div>
            <div class="flex items-center gap-3">
              <span id="mockTimer" class="hidden font-mono text-lg font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1">30:00</span>
              <button onclick="startMockExam()" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-md transition">ابدأ الامتحان · Start</button>
            </div>
          </div>
          <div id="mockReport" class="hidden mt-4"></div>
        </div>
"""

MOCK_JS = r"""
    // ---- Timed mock exam: 20 questions across all modules, 30 minutes, report by module ----
    let mockSet = null, mockTimerId = 0, mockEnds = 0;
    function quizSet(filter) {
      if (mockSet) return mockSet;
      return filter === 'all' ? QUIZ_BANK : QUIZ_BANK.filter(q => q.mod === parseInt(filter));
    }
    function stopMockTimer() { clearInterval(mockTimerId); mockTimerId = 0; }
    function endMockExam() { mockSet = null; stopMockTimer(); document.getElementById('mockTimer').classList.add('hidden'); }
    function startMockExam() {
      const byMod = {};
      QUIZ_BANK.forEach(q => (byMod[q.mod] = byMod[q.mod] || []).push(q));
      const pick = [];
      Object.values(byMod).forEach(list => pick.push(list[Math.floor(Math.random() * list.length)]));   // one per module
      const rest = QUIZ_BANK.filter(q => !pick.includes(q)).sort(() => Math.random() - 0.5);
      while (pick.length < 20 && rest.length) pick.push(rest.pop());
      mockSet = pick.sort(() => Math.random() - 0.5);
      document.getElementById('quizModuleFilter').value = 'all';
      document.getElementById('mockReport').classList.add('hidden');
      renderQuizQuestions();
      mockEnds = Date.now() + 30 * 60 * 1000;
      const t = document.getElementById('mockTimer');
      t.classList.remove('hidden');
      stopMockTimer();
      const tick = () => {
        const left = Math.max(0, mockEnds - Date.now());
        t.textContent = String(Math.floor(left / 60000)).padStart(2, '0') + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0');
        if (left <= 0) { stopMockTimer(); gradeQuiz(); }
      };
      tick(); mockTimerId = setInterval(tick, 1000);
      document.getElementById('quizQuestionsList').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function mockReport() {
      if (!mockSet) return;
      stopMockTimer();
      const stats = {};
      mockSet.forEach((q, idx) => {
        const chosen = document.querySelector(`input[name="quiz_q_${idx}"]:checked`);
        const s = stats[q.mod] = stats[q.mod] || { right: 0, total: 0 };
        s.total++; if (chosen && parseInt(chosen.value) === q.correct) s.right++;
      });
      const rows = Object.keys(stats).sort((a, b) => a - b).map(m => {
        const s = stats[m], pct = Math.round(s.right / s.total * 100), mod = MODULES.find(x => x.id === +m);
        const tone = pct >= 70 ? 'text-emerald-700' : pct >= 50 ? 'text-amber-700' : 'text-rose-700';
        return `<tr class="border-b border-slate-100"><td class="py-1.5 px-2">${mod ? mod.titleAr : m}<span class="en-text block text-[11px] text-slate-500">${mod ? mod.titleEn : ''}</span></td><td class="py-1.5 px-2 font-mono text-center">${s.right} / ${s.total}</td><td class="py-1.5 px-2 font-mono text-center font-bold ${tone}">${pct}%</td></tr>`;
      }).join('');
      const weak = Object.keys(stats).filter(m => stats[m].right / stats[m].total < 0.7).map(m => (MODULES.find(x => x.id === +m) || {}).titleAr).filter(Boolean);
      const box = document.getElementById('mockReport');
      box.innerHTML = `<h4 class="font-extrabold text-slate-800 mb-2">نتيجتك حسب الفصل <span class="en-text text-slate-500 text-sm">· Results by module</span></h4>
        <div class="overflow-x-auto"><table class="w-full text-sm text-right"><tbody>${rows}</tbody></table></div>
        <p class="text-sm mt-3 text-slate-700">${weak.length ? 'راجع هذه الفصول أولاً: ' + weak.join('، ') : 'أداء جيد في كل الفصول. واصل المراجعة بالأسئلة المختلطة.'}
        <span class="en-text block text-xs text-slate-500 mt-1">${weak.length ? 'Review the modules below 70 % first, then retake the mock exam.' : 'Solid across all modules. Keep practising with mixed questions.'}</span></p>`;
      box.classList.remove('hidden');
    }
"""

LESSON_JS = r"""
    // =========================================================================
    // STEP-BY-STEP LESSONS (generated by build.py from src/lesson-*.html)
    // =========================================================================
    const LESSONS = __LESSONS_JSON__;
    const currentLessonByModule = {};
    let lessonAnimFrame = null;

    function renderLessons(mod) {
      if (lessonAnimFrame) { cancelAnimationFrame(lessonAnimFrame); lessonAnimFrame = null; }
      const box = document.getElementById('lessonSection');
      const list = LESSONS[mod.id];
      if (!list) {
        box.innerHTML = `<div class="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 text-sm text-slate-600">
          الدروس المفصّلة خطوة بخطوة لهذا الفصل قيد الإعداد. استخدم الملخص والمختبر أدناه حالياً.
          <span class="en-text block mt-1 text-slate-500">Step-by-step lessons for this module are being written. Use the overview and lab below for now.</span></div>`;
        return;
      }
      let sel = currentLessonByModule[mod.id];
      if (sel === undefined) sel = Math.max(0, list.findIndex(l => l.html));
      const lesson = list[sel];
      const pills = list.map((l, i) => l.html
        ? `<button type="button" onclick="selectLesson(${mod.id}, ${i})" class="px-3 py-2 rounded-xl border text-xs md:text-sm font-bold transition ${i === sel ? 'bg-sky-600 border-sky-600 text-white' : 'bg-white border-slate-300 text-slate-700 hover:border-sky-400'}">${l.id} · ${l.ar}<span class="en-text block text-[11px] font-semibold ${i === sel ? 'text-sky-100' : 'text-slate-500'}">${l.en}</span></button>`
        : `<span class="px-3 py-2 rounded-xl border border-dashed border-slate-300 text-xs md:text-sm font-bold text-slate-400 cursor-default" title="قريباً · Coming soon">${l.id} · ${l.ar}<span class="en-text block text-[11px] font-semibold">${l.en} · soon</span></span>`
      ).join('');
      box.innerHTML = `
        <div class="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
          <h3 class="text-base font-bold text-slate-800 mb-4">دروس هذا الفصل بالترتيب<span class="en-text text-sm font-normal text-slate-500">Lessons in this module, in order</span></h3>
          <div class="flex flex-wrap gap-2">${pills}</div>
        </div>
        ${lesson.html ? `<article class="lesson bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-slate-200" dir="ltr">${lesson.html}</article>` : ''}`;
      if (lesson.html) initLessonCommon(lesson.id);
      if (lesson.init && typeof window[lesson.init] === 'function') window[lesson.init]();
    }

    function selectLesson(modId, i) {
      currentLessonByModule[modId] = i;
      renderLessons(MODULES.find(m => m.id === modId));
      document.getElementById('lessonSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Lesson 1.1: the flow-timing bench (figures/flow-rig) and saved draft answers
    function initLesson11() {
      if (window.initFlowRig) window.initFlowRig(document.getElementById('lessonSection'));
      ['l11-a1', 'l11-a2', 'l11-a3', 'l11-a4'].forEach(id => {
        const el = document.getElementById(id); if (!el) return;
        const v = lsGet('fm-' + id); if (v) el.value = v;
        el.addEventListener('input', () => lsSet('fm-' + id, el.value));
      });
    }

    function initLesson12() {
      if (window.initWeir) window.initWeir(document.getElementById('lessonSection'));
      ['l12-a1', 'l12-a2', 'l12-a3', 'l12-a4'].forEach(id => {
        const el = document.getElementById(id); if (!el) return;
        const v = lsGet('fm-' + id); if (v) el.value = v;
        el.addEventListener('input', () => lsSet('fm-' + id, el.value));
      });
    }

    // Every lesson: saved drafts for practice boxes, and live calculators
    function initLessonCommon(lessonId) {
      const article = document.querySelector('#lessonSection .lesson');
      if (!article) return;
      article.querySelectorAll('textarea').forEach((el, i) => {
        if (el.id) return;
        el.id = 'fm-' + lessonId.replace('.', '-') + '-' + (i + 1);
        el.setAttribute('aria-label', 'Your answer · جوابك');
        if (!el.placeholder) el.placeholder = 'Your answer · جوابك';
        const v = lsGet(el.id); if (v) el.value = v;
        el.addEventListener('input', () => lsSet(el.id, el.value));
      });
      initCalcs(article);
      initMachines(article);
    }
__MACHINE_JS__

    // A calculator is <div class="calc" data-spec='{"title","titleAr","inputs":[{k,label,unit,v,min,max,step}],"out":[{label,unit,f,d,bar}]}'>.
    // f is an expression of the input keys (Math functions available by name); it may return a number or a string.
    function initCalcs(root) {
      const M = 'const {sqrt,PI,log,log10,exp,pow,abs,min,max,tan,sin,cos,atan,atan2,asin,acos,cbrt,round,floor,ceil,sign,hypot}=Math;';
      root.querySelectorAll('.calc[data-spec]').forEach((box, n) => {
        if (box.dataset.ready) return;
        box.dataset.ready = '1';
        let spec;
        try { spec = JSON.parse(box.dataset.spec); } catch (e) { box.textContent = 'Calculator spec error'; return; }
        const keys = spec.inputs.map(i => i.k);
        const fns = spec.out.map(o => { try { return new Function(...keys, M + 'return (' + o.f + ');'); } catch (e) { return () => NaN; } });
        const id = (k) => 'calc-' + n + '-' + k;
        box.innerHTML = `
          <div class="calc-head"><span class="calc-title">${spec.title || 'Try it'}</span>${spec.titleAr ? `<span class="calc-title-ar">${spec.titleAr}</span>` : ''}</div>
          <div class="calc-grid">
            <div class="calc-in">${spec.inputs.map(i => `
              <label class="calc-row" for="${id(i.k)}"><span class="calc-label">${i.label}</span>
                <input type="range" id="${id(i.k)}" min="${i.min}" max="${i.max}" step="${i.step || 'any'}" value="${i.v}">
                <output class="calc-val" id="${id(i.k)}-o"></output><span class="calc-unit">${i.unit || ''}</span></label>`).join('')}
            </div>
            <div class="calc-out">${spec.out.map((o, j) => `
              <div class="calc-res"><span class="calc-label">${o.label}</span><span class="calc-num" id="${id('out' + j)}">–</span><span class="calc-unit">${o.unit || ''}</span>
              ${o.bar ? `<span class="calc-bar"><span id="${id('bar' + j)}"></span></span>` : ''}</div>`).join('')}
            </div>
          </div>${spec.note ? `<p class="calc-note">${spec.note}</p>` : ''}`;
        const fmt = (x, d) => typeof x === 'string' ? x : !isFinite(x) ? '–' : d !== undefined ? x.toFixed(d) : Math.abs(x) >= 1e5 || (Math.abs(x) < 1e-3 && x !== 0) ? x.toExponential(3) : (+x.toPrecision(4)).toString();
        const update = () => {
          const vals = spec.inputs.map(i => parseFloat(document.getElementById(id(i.k)).value));
          spec.inputs.forEach((i, j) => { document.getElementById(id(i.k) + '-o').textContent = fmt(vals[j], i.d); });
          spec.out.forEach((o, j) => {
            let r; try { r = fns[j](...vals); } catch (e) { r = NaN; }
            document.getElementById(id('out' + j)).textContent = fmt(r, o.d);
            if (o.bar) { const w = Math.max(0, Math.min(100, (typeof r === 'number' ? r : 0) / o.bar * 100)); document.getElementById(id('bar' + j)).style.width = w + '%'; }
          });
        };
        box.querySelectorAll('input').forEach(el => el.addEventListener('input', update));
        update();
      });
    }

    // Shuffle answer options once per page load, so the correct answer is not always the first one
    function shuffleOptions(q, key) {
      const right = q.options[q[key]];
      for (let i = q.options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [q.options[i], q.options[j]] = [q.options[j], q.options[i]];
      }
      q[key] = q.options.indexOf(right);
    }
    MODULES.forEach(m => m.exercises.forEach(ex => { if (ex.type === 'mcq') shuffleOptions(ex, 'correctIdx'); }));
    QUIZ_BANK_SHUFFLE_PENDING = true;
"""

STORAGE_JS = r"""
    // Browser storage can be blocked (private windows, previews); never let that break the page
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
    function lsJson(k, d) { try { return JSON.parse(lsGet(k)) || d; } catch (e) { return d; } }
"""


def sub(s, old, new, count=1):
    n = s.count(old)
    if n != count:
        raise SystemExit(f"expected {count} match(es), found {n}: {old[:80]!r}")
    return s.replace(old, new)


FIGURES = {"flow-rig": "initFlowRig", "weir": "initWeir"}   # figure folder -> the init function its live.js exposes


def figure_parts():
    """Run each figure's own build (Node + the anatomy kit) and return ({name: markup}, css, script)."""
    markup, scripts = {}, []
    for name in FIGURES:
        fig = ROOT / "figures" / name
        subprocess.run(["node", "build.mjs"], cwd=fig, check=True)
        markup[name] = (fig / "out" / "fragment.html").read_text(encoding="utf-8")
        scripts.append((fig / "out" / "live.js").read_text(encoding="utf-8").replace("</script", r"<\/script"))
    css = (ROOT / "figures" / "flow-rig" / "out" / "iso.css").read_text(encoding="utf-8")
    return markup, css, "\n".join(scripts)


TEARDOWN = pathlib.Path.home() / ".claude" / "skills" / "teardown" / "sims" / "build.mjs"
# 3D machines (teardown skill): folder under sims/ -> (Arabic title, English title)
# kind "teardown": built from sims/<name>-live with the teardown kit; kind "file": a finished page (machine skill)
MACHINES = {
    "pump": ("teardown", None, "مضخة طرد مركزي ثلاثية الأبعاد تعمل بأرقام هذا الدرس", "A 3D centrifugal pump running on this lesson's numbers"),
    "pitot": ("file", "sims/pitot/pitot.html", "أنبوب بيتوت ثلاثي الأبعاد في مجرى هواء بأرقام التمرين الأول", "A 3D Pitot-static tube in an air duct running on practice question Q1"),
    "flowrig": ("file", "sims/flowrig/flowrig.html", "منضدة أنبوب ثلاثية الأبعاد: صبغة وبوابتان ضوئيتان", "A 3D pipe bench: dye and two light gates"),
    "weirk": ("file", "sims/weirk/weirk.html", "هدار مثلثي ثلاثي الأبعاد بالقاعدة Q = 1.38 H^2.5", "A 3D V-notch weir running on the rule Q = 1.38 H^2.5"),
    "springscale": ("file", "sims/springscale/springscale.html", "ميزان نابضي ثلاثي الأبعاد: كتلة 1 lbm بأربعة أنظمة وحدات", "A 3D spring balance: a 1 lbm mass in four unit systems"),
    "tyregauge": ("file", "sims/tyregauge/tyregauge.html", "إطار سيارة ومقياس بوردون ثلاثي الأبعاد: psi إلى kPa", "A 3D car tyre and Bourdon gauge: psi to kPa"),
    "fallball": ("file", "sims/fallball/fallball.html", "كرة فولاذية تسقط في الجليسرين: R = K μ d u", "A 3D steel ball falling through glycerol: R = K μ d u"),
    "shearplate": ("file", "sims/shearplate/shearplate.html", "لوح يُسحب فوق طبقة جليسرين ثلاثي الأبعاد: τ = F/A", "A 3D plate dragged over a glycerol film: τ = F/A"),
    "journal": ("file", "sims/journal/journal.html", "عمود يدور في جلبة على طبقة زيت ثلاثي الأبعاد: F = μUA/y", "A 3D shaft turning in a sleeve on an oil film: F = μUA/y"),
    "capillary": ("file", "sims/capillary/capillary.html", "أنابيب شعرية ثلاثية الأبعاد في الماء والزئبق", "3D capillary tubes in water and mercury"),
    "jack": ("file", "sims/jack/jack.html", "مكبس هيدروليكي ثلاثي الأبعاد بمكبسين 20 و200 mm", "A 3D hydraulic press with 20 mm and 200 mm pistons"),
    "manometer": ("file", "sims/manometer/manometer.html", "مانومتر زئبقي على شكل U ثلاثي الأبعاد على أنبوب ماء", "A 3D mercury U-tube manometer on a water pipe"),
    "gate": ("file", "sims/gate/gate.html", "بوابة مستطيلة مغمورة ثلاثية الأبعاد مع مخطط الضغط", "A 3D submerged rectangular gate with its pressure diagram"),
    "float": ("file", "sims/float/float.html", "كتلة خشبية طافية ثلاثية الأبعاد مع G و B و M", "A 3D floating wooden block with G, B and M"),
    "spin": ("file", "sims/spin/spin.html", "وعاء ماء دوار ثلاثي الأبعاد وسطحه الحر", "A 3D rotating vessel of water and its free surface"),
    "airtank": ("file", "sims/airtank/airtank.html", "خزان هواء مضغوط ثلاثي الأبعاد يسخَّن بحجم ثابت", "A 3D compressed-air receiver heated at constant volume"),
    "piston": ("file", "sims/piston/piston.html", "أسطوانة ومكبس ثلاثيا الأبعاد لضغط الهواء مع قميص تبريد", "A 3D piston and cylinder compressing air, with a cooling jacket"),
    "tee": ("file", "sims/tee/tee.html", "أنبوب ماء شفاف ثلاثي الأبعاد يتفرع إلى فرعين", "A 3D clear water pipe splitting into two branches"),
    "torricelli": ("file", "sims/torricelli/torricelli.html", "خزان ماء ثلاثي الأبعاد ونفث من فوهة جانبية", "A 3D water tank and the jet from a side nozzle"),
    "bend": ("file", "sims/bend/bend.html", "كوع أنبوب 90° ثلاثي الأبعاد على كتلة دفع", "A 3D 90° pipe bend on a thrust block"),
    "reynolds": ("file", "sims/reynolds/reynolds.html", "جهاز رينولدز ثلاثي الأبعاد بخيط صبغة في زيت", "A 3D Reynolds apparatus with a dye thread in oil"),
    "pipeloss": ("file", "sims/pipeloss/pipeloss.html", "خط أنابيب ثلاثي الأبعاد بأكواع وصمام وبيزومترات", "A 3D pipe run with elbows, a valve and piezometers"),
    "pipesize": ("file", "sims/pipesize/pipesize.html", "خط مياه بالجاذبية ثلاثي الأبعاد بين خزانين", "A 3D gravity water main between two tanks"),
    "poiseuille": ("file", "sims/poiseuille/poiseuille.html", "جريان غليسرين طباقي ثلاثي الأبعاد وتوزيع السرعة", "A 3D laminar glycerin flow and its velocity profile"),
    "mach": ("file", "sims/mach/mach.html", "طائرة ثلاثية الأبعاد ترسل موجات ضغط", "A 3D model aircraft sending out pressure waves"),
    "shock": ("file", "sims/shock/shock.html", "مقطع اختبار ثلاثي الأبعاد لنفق رياح فوق صوتي", "A 3D supersonic wind tunnel test section with a normal shock"),
    "laval": ("file", "sims/laval/laval.html", "منفث لافال ثلاثي الأبعاد على خزان هواء", "A 3D Laval nozzle on an air receiver"),
    "magmeter": ("file", "sims/magmeter/magmeter.html", "مقياس تدفق مغناطيسي ثلاثي الأبعاد على أنبوب مياه", "A 3D electromagnetic flow meter on a water main"),
    "npsh": ("file", "sims/npsh/npsh.html", "مضخة ثلاثية الأبعاد ترفع الماء من حوض", "A 3D pump lifting water from a sump"),
    "stages": ("file", "sims/stages/stages.html", "ضاغط هواء ثلاثي الأبعاد بمراحل ومبردات بينية", "A 3D multistage air compressor with intercoolers"),
    "bed": ("file", "sims/bed/bed.html", "عمود زجاجي ثلاثي الأبعاد محشو بكرات زجاجية", "A 3D glass column packed with glass spheres"),
    "filter": ("file", "sims/filter/filter.html", "مرشح رملي ثلاثي الأبعاد مع بيزومترين", "A 3D sand filter with two piezometers"),
    "antenna": ("file", "sims/antenna/antenna.html", "هوائي ثلاثي الأبعاد على سطح في الرياح", "A 3D rooftop antenna mast in the wind"),
    "settle": ("file", "sims/settle/settle.html", "عمود ترسيب ثلاثي الأبعاد لحبيبات الرمل", "A 3D settling column with sand grains"),
    "fluidbed": ("file", "sims/fluidbed/fluidbed.html", "طبقة متميعة ثلاثية الأبعاد من خرز زجاجي", "A 3D fluidized bed of glass beads"),
    "continuity": ("file", "sims/continuity/continuity.html", "طاولة تصوير جريان ثلاثية الأبعاد مع حجم تحكم", "A 3D flow table with a control volume"),
    "blayer": ("file", "sims/blayer/blayer.html", "لوح مستوٍ ثلاثي الأبعاد في نفق رياح مع الطبقة الحدية", "A 3D flat plate in a wind tunnel with its boundary layer"),
    "turbulent": ("file", "sims/turbulent/turbulent.html", "أنبوب زجاجي ثلاثي الأبعاد مع توزيع السرعة المضطرب", "A 3D glass pipe with its turbulent velocity profile"),
    "weir": ("file", "sims/weir/weir.html", "هدار حاد الحافة ثلاثي الأبعاد في قناة زجاجية", "A 3D sharp-crested weir in a glass flume"),
    "rotameter": ("file", "sims/rotameter/rotameter.html", "روتاميتر ثلاثي الأبعاد: عوامة في أنبوب مخروطي", "A 3D rotameter: a float in a tapered glass tube"),
    "venturi": ("file", "sims/venturi/venturi.html", "مقياس فنتشوري ثلاثي الأبعاد بأرقام المثال المحلول", "A 3D Venturi meter running on the worked example's numbers"),
}

MACHINE_CSS = """
    .lesson .machine{margin:18px 0}
    .lesson .machine-stage{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#EEF1F0;border:1px solid var(--l-line)}
    .lesson .machine-stage img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .lesson .machine-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
    .lesson .machine-play{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(14,26,43,.28);border:0;cursor:pointer;color:#0E1A2B}
    .lesson .machine-play span{display:flex;align-items:center;gap:10px;background:#E2A13B;border-radius:999px;padding:12px 22px;font-weight:700;font-size:15px;box-shadow:0 6px 20px rgba(14,26,43,.25)}
    .lesson .machine-play:hover span{filter:brightness(1.05)}
    .lesson .machine-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;font-size:13px}
    .lesson .machine-bar button{border:1px solid var(--l-line);border-radius:10px;padding:5px 12px;font-weight:600;background:transparent;color:inherit;cursor:pointer}
    .machine-stage:fullscreen{border-radius:0;aspect-ratio:auto}
    @media (max-width:560px){.lesson .machine-play span{font-size:12.5px;padding:8px 14px}.lesson .machine-play .m-en{display:none}.lesson .machine-bar button{font-size:12px}}
"""

MACHINE_JS = r"""
    // ---- 3D machines (teardown skill): gzip+base64 pages, unpacked into an iframe on the first click ----
    async function openMachine(fig) {
      const stage = fig.querySelector('.machine-stage');
      if (stage.querySelector('iframe')) return;
      const btn = stage.querySelector('.machine-play span');
      if (btn) btn.textContent = 'جارٍ التحميل… Loading…';
      const b64 = document.getElementById('machine-' + fig.dataset.machine).textContent.trim();
      const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const html = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      const head = '<script>window.__THEME=' + JSON.stringify(isDarkTheme() ? 'dark' : 'light') + '<\/script>' +
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap">';
      const frame = document.createElement('iframe');
      frame.title = fig.dataset.title || '3D';
      frame.setAttribute('allow', 'fullscreen');
      fig._html = html; fig._theme = isDarkTheme() ? 'dark' : 'light';
      frame.srcdoc = html.replace('<head>', '<head>' + head);
      stage.innerHTML = '';
      stage.appendChild(frame);
    }
    function initMachines(root) {
      root.querySelectorAll('.machine').forEach(fig => {
        fig.querySelector('.machine-play')?.addEventListener('click', () => openMachine(fig));
        fig.querySelector('[data-full]')?.addEventListener('click', async () => {
          await openMachine(fig);
          const st = fig.querySelector('.machine-stage');
          if (st.requestFullscreen) st.requestFullscreen().catch(() => {});
        });
      });
    }
    function syncMachineTheme() {
      const theme = isDarkTheme() ? 'dark' : 'light';
      document.querySelectorAll('.machine').forEach(fig => {
        const f = fig.querySelector('iframe'); if (!f) return;
        if (fig.dataset.kind === 'file') {
          if (fig._theme !== theme && fig._html) f.srcdoc = fig._html.replace('<head>', '<head><script>window.__THEME=' + JSON.stringify(theme) + '<\/script>');
        } else f.contentWindow?.postMessage({type: 'theme', theme}, '*');
        fig._theme = theme;
      });
    }
"""


def machine_parts():
    """Build each 3D machine with the teardown kit, return ({name: markup}, data scripts)."""
    import base64, gzip
    markup, data = {}, []
    for name, (kind, src, ar, en) in MACHINES.items():
        if kind == "teardown":
            subprocess.run(["node", str(TEARDOWN), f"./sims/{name}-live"], cwd=ROOT, check=True)
            html = (ROOT / "teardown-out" / "dist" / f"{name}-live.html").read_bytes()
        else:
            html = (ROOT / src).read_bytes()
        b64 = base64.b64encode(gzip.compress(html, 9, mtime=0)).decode()
        poster = base64.b64encode((ROOT / "teardown-out" / f"{name}-poster.jpg").read_bytes()).decode()
        data.append(f'<script type="application/octet-stream" id="machine-{name}">{b64}</script>')
        markup[name] = (
            f'<figure class="machine" data-machine="{name}" data-kind="{kind}" data-title="{en}">'
            f'<div class="machine-stage"><img alt="{en}" src="data:image/jpeg;base64,{poster}">'
            f'<button type="button" class="machine-play"><span>▶ شغّل النموذج ثلاثي الأبعاد<i class="m-en" style="font-style:normal"> · Open the 3D model</i></span></button></div>'
            f'<figcaption class="machine-bar"><span><b>{ar}</b> · {en}. اسحب للدوران، والعجلة للتقريب · drag to orbit, wheel to zoom.</span>'
            f'<button type="button" data-full>⛶ ملء الشاشة · Full screen</button></figcaption></figure>'
        )
    return markup, "\n".join(data)


def main():
    fig_markup, fig_css, fig_script = figure_parts()
    mach_markup, mach_data = machine_parts()
    s = (SRC / "portal.html").read_text(encoding="utf-8")

    # --- page contract: no own document skeleton, pinned CDN versions, real title ---
    head_start = s.index("<!DOCTYPE html>")
    title_end = s.index("</title>") + len("</title>")
    s = s[:head_start] + (
        "<title>Fluid Mechanics Bilingual</title>\n"
        "  <script>document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl';</script>"
    ) + s[title_end:]
    s = sub(s, 'src="https://cdn.tailwindcss.com"', 'src="https://cdn.tailwindcss.com/3.4.17"')
    s = sub(s, "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js",
            "https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js")
    s = sub(s, '  </style>\n</head>\n<body class="min-h-screen flex flex-col">',
            LESSON_CSS + fig_css + MACHINE_CSS + '  </style>\n<div class="min-h-screen flex flex-col">')
    # the figure's kit + live code, in its own scope (it only exposes window.initFlowRig)
    s = sub(s, "  </script>\n</body>\n</html>", "  </script>\n  <script>\n" + fig_script + "  </script>\n" + mach_data + "\n</div>")
    s = sub(s, '<header class="bg-navy-800 text-white shadow-lg sticky top-0 z-40',
            '<header style="top: env(safe-area-inset-top, 0px)" class="bg-navy-800 text-white shadow-lg sticky top-0 z-40')

    # --- lesson area above the module overview ---
    s = sub(s, "        <!-- Learning Goals & Subtopics Pills -->",
            '        <!-- Step-by-step lessons (filled by renderLessons) -->\n'
            '        <div id="lessonSection" class="space-y-4"></div>\n'
            '        <div class="flex items-center gap-3 pt-2">\n'
            '          <span class="h-px flex-1 bg-slate-300"></span>\n'
            '          <span class="text-sm font-extrabold text-slate-600">ملخص الفصل والمختبر التفاعلي <span class="en-text font-semibold text-slate-500">· Chapter overview &amp; lab</span></span>\n'
            '          <span class="h-px flex-1 bg-slate-300"></span>\n'
            '        </div>\n\n'
            "        <!-- Learning Goals & Subtopics Pills -->")

    # --- safe storage ---
    s = sub(s, "JSON.parse(localStorage.getItem('fm_completed_modules') || '[]')", "lsJson('fm_completed_modules', [])")
    s = sub(s, "localStorage.getItem('fm_best_score') || null", "lsGet('fm_best_score') || null")
    s = s.replace("localStorage.setItem(", "lsSet(").replace("localStorage.removeItem(", "lsDel(")
    assert "localStorage" not in s, "unwrapped localStorage call left"
    s = sub(s, "    const MODULES = [", STORAGE_JS + "\n    const MODULES = [")

    # --- content fixes ---
    # Module 9: "\mu" had a single backslash, so MathJax printed "mu" instead of μ
    s = sub(s, "يمر ماء ($\\mu = 0.001", "يمر ماء ($\\\\mu = 0.001")
    # Module 9: the book's Kozeny constant is 5, so for spheres (S = 6/d) the coefficient is 5 × 36 = 180.
    # 150 is the laminar term of the Ergun equation (book eq. 9.26), not Kozeny-Carman.
    s = sub(s, r"\\frac{150 \\mu u_s}{d_p^2}", r"\\frac{180 \\mu u_s}{d_p^2}")
    s = sub(s, 'note: "تطبق للجريان الطباقي عبر حبيبات كروية بقطر d_p"',
            'note: "للجريان الطباقي عبر حبيبات كروية بقطر d_p؛ ثابت كوزني K = 5 (الكتاب، §9.4). معادلة إرغن تستخدم 150 بدلاً من 180."')
    s = sub(s, r"\\frac{150 \\times 0.001 \\times 0.005}{(0.001)^2}", r"\\frac{180 \\times 0.001 \\times 0.005}{(0.001)^2}")
    s = sub(s, r"$\\Delta P = 750 \\times 5.625 \\times 1.2 = 5062.5\\text{ Pa} \\approx 5.06\\text{ kPa}$",
            r"$\\Delta P = 900 \\times 5.625 \\times 1.2 = 6075\\text{ Pa} \\approx 6.08\\text{ kPa}$")

    # --- lessons data + renderer ---
    lessons = {}
    for mod_id, items in LESSONS.items():
        lessons[mod_id] = []
        for it in items:
            entry = {"id": it["id"], "ar": it["ar"], "en": it["en"]}
            lesson_file = SRC / ("lesson-" + it["id"].replace(".", "-") + ".html")
            if lesson_file.exists():
                entry["html"] = lesson_file.read_text(encoding="utf-8")
                for fig_name, fig_html in fig_markup.items():
                    entry["html"] = entry["html"].replace(f"<!--FIGURE:{fig_name}-->", fig_html)
                for m_name, m_html in mach_markup.items():
                    entry["html"] = entry["html"].replace(f"<!--MACHINE:{m_name}-->", m_html)
                entry["init"] = it.get("init")
            lessons[mod_id].append(entry)
    js_data = json.dumps(lessons, ensure_ascii=False).replace("</", "<\\/")
    lesson_js = LESSON_JS.replace("__LESSONS_JSON__", js_data).replace("__MACHINE_JS__", MACHINE_JS)
    lesson_js = lesson_js.replace("    QUIZ_BANK_SHUFFLE_PENDING = true;\n", "")
    s = sub(s, "    // =========================================================================\n    // STATE MANAGEMENT",
            lesson_js + "\n    // =========================================================================\n    // STATE MANAGEMENT")
    s = sub(s, "      const mod = MODULES[idx];\n", "      const mod = MODULES[idx];\n      renderLessons(mod);\n")
    # shuffle the quiz bank too (defined later in the script)
    extra = json.dumps(json.loads((SRC / "quiz-extra.json").read_text(encoding="utf-8")), ensure_ascii=False).replace("</", "<\\/")
    s = sub(s, "    function populateQuizFilter() {",
            "    QUIZ_BANK.push(..." + extra + ");\n    QUIZ_BANK.forEach(q => shuffleOptions(q, 'correct'));\n\n" + MOCK_JS + "\n    function populateQuizFilter() {")
    # quiz rendering and grading read the active set (a mock exam or the module filter)
    s = s.replace("const filtered = filter === 'all' ? QUIZ_BANK : QUIZ_BANK.filter(q => q.mod === parseInt(filter));", "const filtered = quizSet(filter);")
    s = sub(s, 'onchange="renderQuizQuestions()"', 'onchange="endMockExam(); renderQuizQuestions()"')
    s = sub(s, "        <!-- Quiz Filter & Start -->", MOCK_HTML + "\n        <!-- Quiz Filter & Start -->")
    # after grading, a running mock exam also shows its results by module
    s = sub(s, "        window.MathJax.typesetPromise([document.getElementById('quizQuestionsList')]);\n      }\n    }\n",
            "        window.MathJax.typesetPromise([document.getElementById('quizQuestionsList')]);\n      }\n      mockReport();\n    }\n")

    # visual layer: tweakcn ocean-breeze theme, water-level header, stepper, segmented tabs (restyle.py)
    from restyle import restyle
    s = restyle(s)

    (ROOT / "index.html").write_text(s, encoding="utf-8")
    print("wrote", ROOT / "index.html", len(s), "chars")


if __name__ == "__main__":
    main()
