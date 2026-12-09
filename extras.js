"use strict";
/* 1.3.0 özellikleri. app.js'ten önce yüklenir; buradaki fonksiyonlar app.js'teki
   store, $, esc, exById gibi tanımları ancak çağrıldıklarında kullanır. */

/* ================= Genel yardımcılar ================= */
const fmtKg = w => String(Math.round(w * 100) / 100).replace(".", ",");
const DAY_MS = 864e5;
function sheet(html, onMount) {
  return new Promise(res => {
    const d = $("#dialog");
    d.innerHTML = `<div class="dlg sheet">${html}</div>`;
    d.hidden = false;
    dialogClose = r => { d.hidden = true; d.innerHTML = ""; dialogClose = null; res(r); };
    d.onclick = e => { if (e.target === d) dialogClose(null); };
    if (onMount) onMount(d.firstChild, dialogClose);
  });
}

/* ---------- Ses: geri sayım bipi ve konuşma ---------- */
function tick() {
  if (!store.sound || !audio) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.value = 600; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.15);
  } catch (e) {}
}
const voiceSupported = () => !!((native && native.speak) || ("speechSynthesis" in window && window.SpeechSynthesisUtterance));
function say(text) {
  if (!store.voice || !voiceSupported()) return;
  try {
    if (native && native.speak) return native.speak(text);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = "tr-TR"; speechSynthesis.speak(u);
  } catch (e) {}
}
/* Son 3 saniyede bir kez bip: key aynı saniye için tekrar çalmayı önler */
function countdownTick(left, state) {
  if (left >= 1 && left <= 3 && state.last !== left) { state.last = left; tick(); }
}

/* ================= Isınma ================= */
function warmupMoves() {
  const m = [
    ["Yerinde hafif koşu / jumping jack", 45, "Nabzı yavaşça yükselt."],
    ["Kol çevirme", 30, "15 sn ileri, 15 sn geri; küçükten büyüğe."],
    ["Kalça çevirme", 30, "Eller belde, geniş daireler."],
    ["Vücut ağırlığı squat", 45, "Yavaş ve tam açıklıkta."],
    ["Ters lunge + gövde dönüşü", 45, "Her adımda öndeki bacağa doğru dön."],
    ["Kedi-deve", 30, "Dört ayak üstünde sırtı yuvarla ve çukurlaştır."],
    ["Dünyanın en iyi esnemesi", 45, "Lunge'da dirseği ayağa indir, kolu tavana aç; taraf değiştir."],
    ["Ağırlıksız kalça menteşesi", 30, "Eller kalçada, sırt düz; kalçayı geri it."]
  ];
  if (store.profile.equipment.includes("band")) m.splice(2, 0, ["Bant açma", 30, "Hafif bant, kollar düz."]);
  return m;
}

/* ================= Hareket değiştirme ================= */
function convertTarget(from, to, target) {
  if (from.type === to.type) return target;
  return to.type === "time" ? (to.sec && to.sec < 300 ? to.sec : 30) : 10;
}
function alternativesFor(exId) {
  const ex = exById(exId), owned = store.profile.set ? store.profile.equipment : null, lv = store.profile.level;
  const pats = ex.p || [];
  const same = e => pats.length ? (e.p || []).includes(pats[0]) : e.group === ex.group;
  let pool = visibleEx().filter(e => e.id !== exId && same(e));
  if (pats.length) {   // yakın kalıplar: program oluşturucunun yedek kalıp sırası (ör. squat → lunge)
    const near = (SLOTS[pats[0]] || []).concat(pats.slice(1));
    pool = pool.concat(visibleEx().filter(e => e.id !== exId && !pool.includes(e) && (e.p || []).some(x => near.includes(x))));
  }
  return pool.map(e => {
    const ok = !owned || (e.eq || []).every(x => owned.includes(x));
    const dist = e.lv ? (lv < e.lv[0] ? e.lv[0] - lv : lv > e.lv[1] ? lv - e.lv[1] : 0) : 1;
    return { e, ok, dist };
  }).sort((a, b) => (b.ok - a.ok) || (a.dist - b.dist) || a.e.name.localeCompare(b.e.name, "tr")).slice(0, 24);
}
function pickAlternative(exId, withPermanent) {
  const ex = exById(exId), alts = alternativesFor(exId);
  if (!alts.length) { info("Bu hareket için alternatif bulunamadı."); return Promise.resolve(null); }
  const eqName = x => EQUIPMENT.find(q => q.id === x).name.split(" (")[0];
  return sheet(`<b>“${esc(ex.name)}” yerine</b><div class="mute" style="margin:4px 0 10px">Aynı kas grubunu çalıştıran hareketler${store.profile.set ? "; aletlerine uygun olanlar üstte" : ""}.</div>
    <div class="alts">${alts.map(({ e, ok, dist }) => `<button class="alt ${ok ? "" : "noeq"}" data-id="${esc(e.id)}"><b>${esc(e.name)}</b>
      <span class="mute">${(e.eq || []).length ? e.eq.map(eqName).map(esc).join(", ") : "Vücut ağırlığı"}${ok ? "" : " · aletin yok"}${dist ? " · seviyene göre " + (e.lv && store.profile.level < e.lv[0] ? "zor" : "kolay") : ""}</span></button>`).join("")}</div>
    ${withPermanent ? `<label class="row" style="margin-top:10px"><input type="checkbox" id="perm" class="chk" checked><span class="grow">Programda da kalıcı olarak değiştir</span></label>` : ""}
    <button class="ghost" id="altCancel" style="margin-top:10px;width:100%">Vazgeç</button>`,
    (box, close) => {
      box.querySelectorAll(".alt").forEach(b => b.onclick = () => close({ id: b.dataset.id, permanent: withPermanent ? box.querySelector("#perm").checked : false }));
      box.querySelector("#altCancel").onclick = () => close(null);
    });
}

/* ================= Otomatik ilerleme ve rekorlar ================= */
const kgStep = w => w < 20 ? 1 : w < 60 ? 2.5 : 5;
/* Çift ilerleme: tüm setlerde hedef tutunca tekrar +1; ağırlıkla çalışılıyorsa
   taban+2 tekrara ulaşınca ağırlık ≈%5 artar ve tekrar tabana döner. */
function applyProgression(a) {
  const msgs = [];
  if (!store.autoProgress || !a.planId) return msgs;
  const plan = store.plans.find(p => p.id === a.planId); if (!plan) return msgs;
  const byItem = new Map();
  a.queue.forEach(q => { if (typeof q.item === "number") (byItem.get(q.item) || byItem.set(q.item, []).get(q.item)).push(q); });
  byItem.forEach((qs, idx) => {
    const it = plan.items[idx];
    if (!it || qs.some(q => q.ex !== it.ex) || qs.length < it.sets) return;
    if (!qs.every(q => q.done !== null && setR(q.done) >= it.target)) return;
    const ex = exById(it.ex);
    if (ex.type === "time") { it.target += 5; msgs.push(`${ex.name}: ${it.target} sn`); return; }
    const w = Math.max(...qs.map(q => setW(q.done)));
    it.base = it.base || it.target;
    if (w > 0) {
      if (it.target >= it.base + 2) { it.w = Math.round((w + kgStep(w)) * 100) / 100; it.target = it.base; msgs.push(`${ex.name}: ${fmtKg(it.w)} kg × ${it.target}`); }
      else { it.w = w; it.target += 1; msgs.push(`${ex.name}: ${it.target} tekrar (${fmtKg(w)} kg)`); }
    } else {
      const top = Math.min(ex.cap || 30, it.base + 6);
      if (it.target < top) { it.target += 1; msgs.push(`${ex.name}: ${it.target} tekrar`); }
      else msgs.push(`${ex.name}: hedef üst sınırda; daha zor bir varyasyona geç (🔄 Değiştir)`);
    }
  });
  return msgs;
}
function personalRecords(log) {
  const before = Object.create(null);
  store.logs.forEach(l => { if (l.id === log.id) return; l.entries.forEach(e => e.sets.forEach(x => { const b = before[e.ex] = before[e.ex] || { w: 0, r: 0 }; b.w = Math.max(b.w, setW(x)); b.r = Math.max(b.r, setR(x)); })); });
  const out = [];
  log.entries.forEach(e => {
    const b = before[e.ex]; if (!b) return;             // ilk kez yapılan hareket rekor sayılmaz
    const ex = exById(e.ex), w = Math.max(...e.sets.map(setW)), r = Math.max(...e.sets.map(setR));
    if (w > 0 && w > b.w) out.push(`${ex.name}: ${fmtKg(w)} kg`);
    else if (!w && !b.w && r > b.r) out.push(`${ex.name}: ${r} ${unit(ex)}`);
  });
  return out;
}

/* ================= Sıradaki program günü ================= */
function genPlans() { return store.plans.filter(p => p.prog); }
function nextGenPlan() {
  const gen = genPlans(); if (!gen.length) return null;
  const last = store.logs.slice().sort((a, b) => b.start - a.start).find(l => gen.some(p => p.id === l.planId || p.name === l.plan));
  if (!last) return { plan: gen[0], doneToday: false };
  const i = gen.findIndex(p => p.id === last.planId || p.name === last.plan);
  return { plan: gen[(i + 1) % gen.length], doneToday: dayKey(last.start) === dayKey(Date.now()), lastName: last.plan };
}

/* ================= Yedek ================= */
function exportBackup() {
  const data = JSON.stringify(Object.assign({}, store, { active: null })), name = "egzersiz-yedek-" + dayKey(Date.now()) + ".json";
  if (native && native.saveFile) return native.saveFile(name, data);   // kayıt tarihi onNativeSaved'da
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  store.lastBackup = Date.now(); save();
}
function backupDue() {
  if (store.logs.length < 3 || Date.now() < store.backupSnooze) return false;
  const since = store.lastBackup || Math.min(...store.logs.map(l => l.start));
  return Date.now() - since > 30 * DAY_MS;
}

/* ================= Çizgi grafik (tek seri) ================= */
/* points: [{t, v}] zaman sıralı. Tek seri: lejant yok, son değer doğrudan etiketli,
   dokunma/üzerine gelme ile en yakın nokta, altında tablo görünümü. */
function lineChart(box, points, { unit = "", fmt = v => String(v) } = {}) {
  box.innerHTML = "";
  if (points.length < 2) { box.innerHTML = `<div class="mute">Grafik için en az 2 kayıt gerekli.</div>`; return; }
  const W = 340, H = 170, L = 38, R = 14, T = 14, B = 26;
  const t0 = points[0].t, t1 = points[points.length - 1].t || t0 + 1;
  let lo = Math.min(...points.map(p => p.v)), hi = Math.max(...points.map(p => p.v));
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.12; lo = Math.max(0, lo - pad); hi += pad;
  const X = t => L + (t1 === t0 ? 0 : (t - t0) / (t1 - t0)) * (W - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const NS = "http://www.w3.org/2000/svg", mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const wrap = document.createElement("div"); wrap.className = "lc";
  const svg = mk("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Grafik: ${points.length} kayıt, son değer ${fmt(points[points.length - 1].v)} ${unit}` });
  for (let i = 0; i <= 2; i++) {                                  // silik kılavuz çizgiler
    const v = lo + (hi - lo) * i / 2, y = Y(v);
    svg.appendChild(mk("line", { x1: L, x2: W - R, y1: y, y2: y, class: "lc-grid" }));
    const tx = mk("text", { x: L - 6, y: y + 4, "text-anchor": "end", class: "lc-ax" }); tx.textContent = fmt(Math.round(v * 10) / 10); svg.appendChild(tx);
  }
  const dl = t => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
  [[t0, "start"], [t1, "end"]].forEach(([t, anc]) => { const tx = mk("text", { x: X(t), y: H - 6, "text-anchor": anc, class: "lc-ax" }); tx.textContent = dl(t); svg.appendChild(tx); });
  svg.appendChild(mk("path", { d: points.map((p, i) => (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.v).toFixed(1)).join(" "), class: "lc-line" }));
  if (points.length <= 30) points.forEach(p => svg.appendChild(mk("circle", { cx: X(p.t), cy: Y(p.v), r: 4, class: "lc-dot" })));
  const lp = points[points.length - 1], lab = mk("text", { x: Math.min(X(lp.t), W - R), y: Y(lp.v) - 9, "text-anchor": "end", class: "lc-val" });
  lab.textContent = fmt(lp.v) + (unit ? " " + unit : ""); svg.appendChild(lab);
  const cross = mk("line", { y1: T, y2: H - B, class: "lc-cross", visibility: "hidden" }), hot = mk("circle", { r: 5, class: "lc-hot", visibility: "hidden" });
  svg.appendChild(cross); svg.appendChild(hot);
  const tip = document.createElement("div"); tip.className = "lc-tip"; tip.hidden = true;
  const show = ev => {
    const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width;
    let best = points[0]; points.forEach(p => { if (Math.abs(X(p.t) - x) < Math.abs(X(best.t) - x)) best = p; });
    cross.setAttribute("x1", X(best.t)); cross.setAttribute("x2", X(best.t)); cross.setAttribute("visibility", "visible");
    hot.setAttribute("cx", X(best.t)); hot.setAttribute("cy", Y(best.v)); hot.setAttribute("visibility", "visible");
    tip.textContent = ""; const b = document.createElement("b"); b.textContent = fmt(best.v) + (unit ? " " + unit : ""); tip.appendChild(b);
    tip.appendChild(document.createTextNode(" · " + dl(best.t)));
    tip.hidden = false; tip.style.left = Math.min(Math.max(0, X(best.t) / W * r.width - 50), r.width - 120) + "px";
  };
  svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
  svg.addEventListener("pointerleave", () => { cross.setAttribute("visibility", "hidden"); hot.setAttribute("visibility", "hidden"); tip.hidden = true; });
  wrap.appendChild(svg); wrap.appendChild(tip); box.appendChild(wrap);
  const det = document.createElement("details"); det.className = "lc-table";
  det.innerHTML = `<summary>Tablo olarak göster</summary><table><tr><th>Tarih</th><th>Değer</th></tr>${points.slice().reverse().map(p => `<tr><td>${esc(new Date(p.t).toLocaleDateString("tr-TR"))}</td><td>${esc(fmt(p.v))} ${esc(unit)}</td></tr>`).join("")}</table>`;
  box.appendChild(det);
}

/* ================= İstatistik ekleri: hareket ilerlemesi + vücut ölçüleri ================= */
function progressSection(v) {
  const counts = Object.create(null);
  store.logs.forEach(l => l.entries.forEach(e => { counts[e.ex] = (counts[e.ex] || 0) + 1; }));
  const ids = Object.keys(counts).filter(id => counts[id] >= 1).sort((a, b) => counts[b] - counts[a]);
  const sec = document.createElement("div");
  sec.innerHTML = `<h2>Hareket ilerlemesi</h2>${ids.length ? `<select id="pgEx">${ids.map(id => `<option value="${esc(id)}">${esc(exById(id).name)} (${counts[id]})</option>`).join("")}</select><div class="card" id="pgChart"></div>` : `<div class="mute">Antrenman yaptıkça burada hareket başına gelişimin görünür.</div>`}`;
  v.appendChild(sec);
  if (!ids.length) return;
  const draw = () => {
    const id = $("#pgEx", sec).value, ex = exById(id);
    const rows = store.logs.filter(l => l.entries.some(e => e.ex === id)).sort((a, b) => a.start - b.start).map(l => {
      const sets = l.entries.filter(e => e.ex === id).flatMap(e => e.sets);
      return { t: l.start, w: Math.max(...sets.map(setW)), r: Math.max(...sets.map(setR)), e1: Math.max(...sets.map(x => setW(x) ? setW(x) * (1 + Math.min(setR(x), 12) / 30) : 0)) };
    });
    const weighted = rows.some(r => r.w > 0), box = $("#pgChart", sec);
    const pts = rows.filter(r => !weighted || r.w > 0).map(r => ({ t: r.t, v: weighted ? r.w : r.r }));
    box.innerHTML = `<div class="mute" style="margin-bottom:6px">${weighted ? "En ağır set (kg)" : ex.type === "time" ? "En uzun set (sn)" : "En çok tekrar (tek sette)"}</div><div class="lcbox"></div>
      ${weighted ? `<div class="mute">Tahmini 1 tekrar maksimumu (Epley): <b>${fmtKg(Math.round(rows[rows.length - 1].e1 * 2) / 2)} kg</b></div>` : ""}`;
    lineChart($(".lcbox", box), pts, { unit: weighted ? "kg" : unit(ex), fmt: weighted ? fmtKg : String });
  };
  $("#pgEx", sec).onchange = draw; draw();
}
function bodySection(v) {
  const sec = document.createElement("div");
  const list = store.body.slice().sort((a, b) => a.t - b.t);
  const first = list.find(x => x.w), last = list.slice().reverse().find(x => x.w);
  const diff = first && last && first !== last ? last.w - first.w : null;
  sec.innerHTML = `<h2>Vücut ölçüleri</h2>
    <div class="card"><div class="row"><input id="bW" type="text" inputmode="decimal" placeholder="Kilo (kg)"><input id="bWaist" type="text" inputmode="decimal" placeholder="Bel (cm)"><button class="sm" id="bSave">Kaydet</button></div>
    ${diff !== null ? `<div class="mute" style="margin-top:8px">Başlangıçtan bu yana: <b>${diff > 0 ? "+" : ""}${fmtKg(Math.round(diff * 10) / 10)} kg</b></div>` : ""}</div>
    <div class="card" id="bChart"></div><div id="bList"></div>`;
  v.appendChild(sec);
  const wpts = list.filter(x => x.w).map(x => ({ t: x.t, v: x.w }));
  if (wpts.length) lineChart($("#bChart", sec), wpts, { unit: "kg", fmt: fmtKg }); else $("#bChart", sec).remove();
  list.slice(-5).reverse().forEach(x => {
    const r = document.createElement("div"); r.className = "card row";
    r.innerHTML = `<span class="grow">${esc(new Date(x.t).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }))}</span><span>${x.w ? fmtKg(x.w) + " kg" : ""}${x.w && x.waist ? " · " : ""}${x.waist ? fmtKg(x.waist) + " cm" : ""}</span><button class="sm danger" aria-label="Ölçümü sil">✕</button>`;
    r.querySelector("button").onclick = async () => { if (await ask("Bu ölçüm silinsin mi?", { ok: "Sil", danger: true })) { store.body = store.body.filter(b => b !== x); save(); render(); } };
    $("#bList", sec).appendChild(r);
  });
  $("#bSave", sec).onclick = () => {
    const w = num($("#bW", sec).value), waist = num($("#bWaist", sec).value);
    if (!(w > 20 && w < 400) && !(waist > 30 && waist < 250)) return info("Geçerli bir kilo (kg) ya da bel ölçüsü (cm) gir.");
    const today = dayKey(Date.now()), ex = store.body.find(b => dayKey(b.t) === today);
    const entry = ex || { id: uid(), t: Date.now() };
    if (w > 20 && w < 400) entry.w = Math.round(w * 10) / 10;
    if (waist > 30 && waist < 250) entry.waist = Math.round(waist * 10) / 10;
    if (!ex) store.body.push(entry);
    save(); render(); toast("Ölçüm kaydedildi");
  };
}

/* ================= Geçmiş: takvim ================= */
let histMonth = null, histDay = null;
function calendarSection(v) {
  const now = new Date();
  if (!histMonth) histMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const y = histMonth.getFullYear(), m = histMonth.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const per = Object.create(null);
  store.logs.forEach(l => { const k = dayKey(l.start); const p = per[k] = per[k] || { n: 0, min: 0 }; p.n++; p.min += (l.dur || 0) / 60; });
  const lvl = p => !p ? 0 : p.min < 30 ? 1 : p.min < 60 ? 2 : 3;
  const monthCount = Object.keys(per).filter(k => k.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`)).length;
  const sec = document.createElement("div"); sec.className = "card cal";
  let cells = "";
  for (let i = 0; i < lead; i++) cells += `<span></span>`;
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`, p = per[k];
    const lab = `${d} ${histMonth.toLocaleDateString("tr-TR", { month: "long" })}: ${p ? p.n + " antrenman, " + Math.round(p.min) + " dk" : "antrenman yok"}`;
    cells += `<button class="cd l${lvl(p)} ${k === dayKey(now) ? "today" : ""} ${k === histDay ? "sel" : ""}" data-k="${k}" title="${esc(lab)}" aria-label="${esc(lab)}">${d}</button>`;
  }
  sec.innerHTML = `<div class="row"><button class="sm ghost" id="cPrev" aria-label="Önceki ay">‹</button><b class="grow center">${esc(histMonth.toLocaleDateString("tr-TR", { month: "long", year: "numeric" }))}</b><button class="sm ghost" id="cNext" aria-label="Sonraki ay">›</button></div>
    <div class="cgrid">${["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"].map(x => `<span class="cw">${x}</span>`).join("")}${cells}</div>
    <div class="row mute small"><span class="grow">Bu ay ${monthCount} gün antrenman</span><span>Az</span><i class="cd l1 key"></i><i class="cd l2 key"></i><i class="cd l3 key"></i><span>Çok</span></div>`;
  sec.querySelector("#cPrev").onclick = () => { histMonth = new Date(y, m - 1, 1); render(); };
  sec.querySelector("#cNext").onclick = () => { histMonth = new Date(y, m + 1, 1); render(); };
  sec.querySelectorAll(".cd[data-k]").forEach(b => b.onclick = () => { histDay = histDay === b.dataset.k ? null : b.dataset.k; render(); });
  v.appendChild(sec);
}

/* ================= Geçmiş kaydı düzenleme / elle ekleme ================= */
function editLog(orig) {
  const l = orig ? JSON.parse(JSON.stringify(orig)) : { id: uid(), plan: "Elle eklenen antrenman", start: Date.now(), dur: 2700, entries: [] };
  overlayKind = "log";
  const pad = n => String(n).padStart(2, "0"), d0 = new Date(l.start);
  let date = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`, time = `${pad(d0.getHours())}:${pad(d0.getMinutes())}`;
  const keep = () => {
    l.plan = $("#lName").value.trim() || "Antrenman";
    date = $("#lDate").value || date; time = $("#lTime").value || time;
    l.dur = Math.max(0, Math.round(num($("#lDur").value))) * 60;
    document.querySelectorAll("#lEntries [data-e]").forEach(row => {
      const e = l.entries[+row.dataset.e], s = +row.dataset.s, ex = exById(e.ex);
      const r = Math.max(0, Math.round(num(row.querySelector(".lr").value))), w = ex.type === "time" ? 0 : Math.max(0, num((row.querySelector(".lw") || {}).value || 0));
      e.sets[s] = w ? { r, w: Math.round(w * 100) / 100 } : r;
    });
  };
  const draw = () => {
    const o = showOverlay(`<h2>${orig ? "Kaydı düzenle" : "Elle antrenman ekle"}</h2>
      <input id="lName" placeholder="Antrenman adı" value="${esc(l.plan)}">
      <div class="row" style="margin-top:8px"><input id="lDate" type="date" value="${date}"><input id="lTime" type="time" value="${time}" style="width:auto"></div>
      <div class="card row" style="margin-top:8px"><span class="grow">Süre (dk)</span><input class="n" id="lDur" type="number" inputmode="numeric" min="0" value="${Math.round(l.dur / 60)}"></div>
      <div id="lEntries"></div>
      <div class="card row"><select id="lAdd" class="grow">${visibleEx().map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join("")}</select><button class="sm" id="lAddBtn">Hareket ekle</button></div>
      <div class="row"><button class="grow" id="lOk">Kaydet</button><button class="ghost" id="lCancel">İptal</button>${orig ? '<button class="danger" id="lDel">Sil</button>' : ""}</div>`);
    const box = $("#lEntries", o);
    l.entries.forEach((e, ei) => {
      const ex = exById(e.ex), c = document.createElement("div"); c.className = "card";
      c.innerHTML = `<div class="row"><b class="grow">${esc(ex.name)}</b><button class="sm ghost" data-a="addset">+ Set</button><button class="sm danger" data-a="rm" aria-label="Hareketi kaldır">✕</button></div>
        ${e.sets.map((x, si) => `<div class="row setrow" data-e="${ei}" data-s="${si}"><span class="mute">${si + 1}.</span><input class="n lr" type="number" inputmode="numeric" min="0" value="${setR(x)}" aria-label="${unit(ex)}"><span class="mute">${unit(ex)}</span>
          ${ex.type === "time" ? "" : `<input class="n lw" type="text" inputmode="decimal" placeholder="kg" value="${setW(x) ? fmtKg(setW(x)) : ""}" aria-label="kg"><span class="mute">kg</span>`}<span class="grow"></span><button class="sm ghost" data-rs="${si}" aria-label="Seti sil">✕</button></div>`).join("")}`;
      c.querySelector('[data-a="addset"]').onclick = () => { keep(); e.sets.push(e.sets.length ? e.sets[e.sets.length - 1] : (ex.type === "time" ? 30 : 10)); draw(); };
      c.querySelector('[data-a="rm"]').onclick = () => { keep(); l.entries.splice(ei, 1); draw(); };
      c.querySelectorAll("[data-rs]").forEach(b => b.onclick = () => { keep(); e.sets.splice(+b.dataset.rs, 1); draw(); });
      box.appendChild(c);
    });
    $("#lAddBtn", o).onclick = () => { keep(); const ex = exById($("#lAdd").value); l.entries.push({ ex: ex.id, sets: [ex.type === "time" ? 30 : 10] }); draw(); };
    $("#lCancel", o).onclick = closeOverlay;
    $("#lOk", o).onclick = () => {
      keep();
      l.entries = l.entries.filter(e => e.sets.length);
      if (!l.entries.length) return info("En az bir set ekle.");
      const [Y, M, D] = date.split("-").map(Number), [h, mi] = time.split(":").map(Number);
      const t = new Date(Y, M - 1, D, h, mi).getTime();
      if (!isFinite(t)) return info("Geçerli bir tarih seç.");
      if (t > Date.now() + 60e3) return info("Gelecekteki bir tarih seçilemez.");
      l.start = t;
      const i = store.logs.findIndex(x => x.id === l.id);
      if (i >= 0) store.logs[i] = l; else store.logs.push(l);
      save(); closeOverlay(); render(); toast(orig ? "Kayıt güncellendi" : "Antrenman eklendi");
    };
    if (orig) $("#lDel", o).onclick = async () => { if (await ask("Bu kayıt silinsin mi?", { ok: "Sil", danger: true })) { store.logs = store.logs.filter(x => x.id !== l.id); save(); closeOverlay(); render(); } };
  };
  draw();
}

/* ================= Seviye testi ================= */
/* Kaba bir yönlendirme: deneyim süresi (ACSM tanımları: başlangıç < ~6 ay, orta ~6 ay+, ileri yıllar)
   ile basit performans testleri birlikte değerlendirilir; ikisinden düşük olanı önerilir. */
function levelTest() {
  return sheet(`<b>Kısa seviye testi</b><div class="mute" style="margin:4px 0 10px">Isındıktan sonra her testi bir kez, tekniği bozmadan yap. Bilmediğini boş bırakabilirsin.</div>
    <label class="fl">Ne zamandır düzenli antrenman yapıyorsun?<select id="tExp"><option value="1">6 aydan az / ara verdim</option><option value="2">6 ay – 2 yıl</option><option value="3">2 yıldan fazla</option></select></label>
    <label class="fl">Tek sette en fazla şınav<input id="tPush" type="number" inputmode="numeric" min="0"></label>
    <label class="fl">Tek sette en fazla vücut ağırlığı squat<input id="tSquat" type="number" inputmode="numeric" min="0"></label>
    <label class="fl">Plank süresi (sn)<input id="tPlank" type="number" inputmode="numeric" min="0"></label>
    <label class="fl">En fazla barfiks (bar yoksa boş bırak)<input id="tPull" type="number" inputmode="numeric" min="0"></label>
    <div id="tRes"></div>
    <div class="row" style="margin-top:10px"><button class="grow" id="tCalc">Sonucu göster</button><button class="ghost" id="tCancel">Vazgeç</button></div>`,
    (box, close) => {
      let result = null;
      box.querySelector("#tCancel").onclick = () => close(null);
      box.querySelector("#tCalc").onclick = () => {
        if (result) return close(result);
        const g = id => { const s = box.querySelector(id).value; return s === "" ? null : num(s); };
        const exp = +box.querySelector("#tExp").value, scores = [];
        const band = (x, a, b) => x === null ? null : x < a ? 1 : x <= b ? 2 : 3;
        [band(g("#tPush"), 10, 25), band(g("#tSquat"), 20, 40), band(g("#tPlank"), 30, 90), band(g("#tPull"), 3, 8)].forEach(s => s && scores.push(s));
        const perf = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : exp;
        result = Math.min(exp, perf);
        box.querySelector("#tRes").innerHTML = `<div class="card hl" style="margin-top:10px">Önerilen seviye: <b>${LEVELS[result].name}</b><div class="mute">${perf > exp ? "Performansın iyi; ama deneyim süresine göre bir basamak temkinli başlamak sakatlık riskini azaltır." : exp > perf ? "Deneyimin var; testlere göre bu seviyeden başlayıp hızla ilerleyebilirsin." : "Deneyimin ve test sonuçların aynı seviyeyi gösteriyor."}</div></div>`;
        box.querySelector("#tCalc").textContent = "Bu seviyeyi seç";
      };
    });
}
