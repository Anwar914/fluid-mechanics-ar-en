// Validate every calculator spec in src/lesson-*.html: JSON parses, every formula runs at its defaults and gives a finite number or text.
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "src");
const M = "const {sqrt,PI,log,log10,exp,pow,abs,min,max,tan,sin,cos,atan,atan2,asin,acos,cbrt,round,floor,ceil,sign,hypot}=Math;";
let total = 0, bad = 0;
for (const f of fs.readdirSync(dir).filter((f) => /^lesson-.*\.html$/.test(f)).sort()) {
  const s = fs.readFileSync(path.join(dir, f), "utf8");
  for (const m of s.matchAll(/data-spec='([^']*)'/g)) {
    total++;
    try {
      const sp = JSON.parse(m[1]);
      const keys = sp.inputs.map((i) => i.k);
      for (const o of sp.out) {
        const r = new Function(...keys, M + "return (" + o.f + ");")(...sp.inputs.map((i) => i.v));
        const shown = typeof r === "number" ? +r.toPrecision(4) : r;
        if (typeof r === "number" && !isFinite(r)) { bad++; console.log(f, sp.title, o.label, "not finite"); }
        else if (process.argv.includes("-v")) console.log(f, "|", sp.title.slice(0, 40), "|", o.label, "=", shown, o.unit || "");
      }
    } catch (e) { bad++; console.log(f, "spec error:", e.message.slice(0, 100)); }
  }
}
console.log("calculators:", total, "problems:", bad);
process.exitCode = bad ? 1 : 0;
