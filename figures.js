"use strict";
/* Yandan görünümlü çubuk figür animasyonları.
   Poz: [baş x,y, omuz x,y, kalça x,y, dirsek x,y, el x,y, diz x,y, ayak x,y]  (viewBox 200x120) */
const S = [100,20, 100,34, 100,68, 100,52, 100,66, 100,90, 100,112];
const POSES = {
  squat:   { a: S, b: [108,44, 100,58, 76,86, 116,66, 130,60, 112,88, 96,112] },
  lunge:   { a: [100,20,100,34,100,68,100,52,100,66,108,90,116,112], b: [100,32,100,46,98,80,100,62,100,76,126,84,128,112] },
  pushup:  { a: [158,62,140,70,86,82,140,90,140,108,56,93,26,104], b: [158,92,140,98,86,100,120,104,140,108,56,104,26,108] },
  plank:   { a: [158,80,140,88,86,95,138,106,156,106,56,101,26,106], b: [158,78,140,86,86,91,138,106,156,106,56,99,26,106] },
  crunch:  { a: [32,104,50,104,110,104,40,96,34,100,142,80,156,104], b: [70,62,84,76,110,104,78,64,72,64,142,80,156,104] },
  legraise:{ a: [30,104,48,104,110,104,70,106,90,106,150,104,190,104], b: [30,104,48,104,110,104,70,106,90,106,110,64,110,24] },
  glute:   { a: [30,104,48,104,110,104,70,106,90,106,140,78,150,104], b: [30,104,48,100,100,76,70,104,90,106,140,78,150,104] },
  curl:    { a: [100,20,100,34,100,68,102,52,104,72,100,90,100,112], b: [100,20,100,34,100,68,102,52,118,40,100,90,100,112] },
  shoulder:{ a: [100,20,100,34,100,68,108,50,114,36,100,90,100,112], b: [100,20,100,34,100,68,101,20,102,4,100,90,100,112] },
  pullup:  { a: [100,30,100,44,100,76,100,28,100,10,100,96,100,116], b: [104,8,100,24,100,56,112,18,100,10,100,78,100,98], bar: 10 },
  wallsit: { a: [60,30,60,44,60,80,70,60,86,76,100,80,100,112], b: [60,30,60,44,60,80,70,60,86,76,100,80,100,112], wall: 52 },
  calf:    { a: S, b: [100,12,100,26,100,60,100,44,100,58,100,82,104,106] },
  highknee:{ a: S, b: [100,20,100,34,100,68,112,54,120,44,124,62,110,84] },
  jacks:   { a: S, b: [100,20,100,34,100,68,104,20,106,4,108,90,116,112] },
  hinge:   { a: [100,20,100,34,100,68,100,52,100,70,100,90,100,112], b: [126,50,114,56,82,72,112,76,112,94,86,92,82,112] },
  press:   { a: [40,78,58,82,112,82,62,64,58,46,146,82,150,112], b: [40,78,58,82,112,82,74,72,60,66,146,82,150,112], bench: 88 },
  row:     { a: [108,52,96,58,60,76,98,78,98,98,70,94,66,112], b: [108,52,96,58,60,76,78,62,94,76,70,94,66,112] }
};
const FIG_MAP = {
  diamond: "pushup", sideplank: "plank", run: "highknee", kneepush: "pushup", inclinepush: "pushup", pikepush: "pushup",
  bulgarian: "lunge", dblunge: "lunge", kblunge: "lunge", stepup: "lunge", gobletdb: "squat", kbgoblet: "squat", bbsquat: "squat",
  singlehinge: "hinge", dbrdl: "hinge", kbdl: "hinge", kbswing: "hinge", deadlift: "hinge", bbrdl: "hinge", bandgm: "hinge",
  dbhip: "glute", hipthrust: "glute", dbcalf: "calf", farmer: "calf",
  dbpress: "press", dbfloor: "press", dbincline: "press", bbbench: "press", bandpress: "press", dbpullover: "press",
  ohp: "shoulder", kbpress: "shoulder", row: "row", kbrow: "row", bbrow: "row", bandrow: "row", tablerow: "row", reardelt: "row",
  hammer: "curl", bbcurl: "curl", bandcurl: "curl", dbext: "shoulder", bandpushdown: "curl", lateral: "jacks", bandpullapart: "jacks",
  negpull: "pullup", chinup: "pullup", bandpulldown: "pullup", hangknee: "pullup",
  mountain: "highknee", deadbug: "legraise", birddog: "plank", superman: "plank", snowangel: "plank", kbtgu: "glute"
};
const GROUP_ICON = { "Göğüs": "🫁", "Sırt": "🧗", "Bacak": "🦵", "Omuz": "🏋️", "Kol": "💪", "Triceps": "💪", "Karın": "🎯", "Kardiyo": "🏃", "Diğer": "⭐" };
const figures = new Set();
const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const NS = "http://www.w3.org/2000/svg";
const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };

/* container içine figür koyar (animate=false ise sabit poz); poz yoksa emoji koyar */
function mountFigure(container, ex, w, animate = true) {
  const key = POSES[ex.id] ? ex.id : FIG_MAP[ex.id];
  const P = POSES[key];
  container.innerHTML = "";
  if (!P) { container.textContent = GROUP_ICON[ex.group] || "⭐"; container.style.fontSize = (w * 0.55) + "px"; container.style.textAlign = "center"; return; }
  const svg = el("svg", { viewBox: "0 0 200 120", width: w, height: w * 0.6, role: "img", "aria-label": ex.name });
  svg.appendChild(el("line", { x1: 4, y1: 113, x2: 196, y2: 113, stroke: "currentColor", opacity: .25, "stroke-width": 2 }));
  if (P.bar) svg.appendChild(el("line", { x1: 70, y1: P.bar, x2: 130, y2: P.bar, stroke: "currentColor", "stroke-width": 4, "stroke-linecap": "round" }));
  if (P.bench) svg.appendChild(el("line", { x1: 30, y1: P.bench, x2: 124, y2: P.bench, stroke: "currentColor", opacity: .45, "stroke-width": 6 }));
  if (P.wall) svg.appendChild(el("line", { x1: P.wall, y1: 4, x2: P.wall, y2: 113, stroke: "currentColor", opacity: .4, "stroke-width": 4 }));
  const st = { fill: "none", stroke: "#14b8a6", "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" };
  const torso = el("polyline", st), arm = el("polyline", st), leg = el("polyline", st);
  const head = el("circle", { r: 9, fill: "#0f766e" });
  [leg, torso, arm, head].forEach(n => svg.appendChild(n));
  container.appendChild(svg);
  const f = { svg, P, torso, arm, leg, head, t0: performance.now() };
  if (animate) { figures.add(f); draw(f, 0); } else draw(f, 0.5);   // küçük görseller sabit (pil dostu)
}
function draw(f, t) {
  const k = (1 - Math.cos(t * Math.PI * 2)) / 2, a = f.P.a, b = f.P.b;
  const p = a.map((v, i) => v + (b[i] - v) * k);
  f.torso.setAttribute("points", `${p[2]},${p[3]} ${p[4]},${p[5]}`);
  f.arm.setAttribute("points", `${p[2]},${p[3]} ${p[6]},${p[7]} ${p[8]},${p[9]}`);
  f.leg.setAttribute("points", `${p[4]},${p[5]} ${p[10]},${p[11]} ${p[12]},${p[13]}`);
  f.head.setAttribute("cx", p[0]); f.head.setAttribute("cy", p[1]);
}
(function loop(now) {
  figures.forEach(f => {
    if (!f.svg.isConnected) { figures.delete(f); return; }
    if (!reduce) draw(f, ((now - f.t0) / 2200) % 1);
  });
  requestAnimationFrame(loop);
})(performance.now());
