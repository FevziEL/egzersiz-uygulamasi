"use strict";
/* ---------- Depolama ---------- */
const KEY = "egzersiz.v1";
const store = (() => {
  let d;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  d = d || {};
  d.plans = d.plans || [];
  d.logs = d.logs || [];
  d.custom = d.custom || [];
  d.goal = typeof d.goal === "number" ? d.goal : 3;
  d.remind = d.remind || { on: false, time: "19:00" };
  d.lastRemind = d.lastRemind || "";
  d.rest = typeof d.rest === "number" ? d.rest : 60;
  return d;
})();
const save = () => localStorage.setItem(KEY, JSON.stringify(store));

/* ---------- Yardımcılar ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const allEx = () => EXERCISES.concat(store.custom);
const exById = id => allEx().find(e => e.id === id) || { id, name: id, group: "?", type: "reps" };
const dayKey = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const fmtTime = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const fmtDate = t => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "short" });
const unit = ex => ex.type === "time" ? "sn" : "tekrar";
/* Set kaydı: eski kayıtlar sayı, yenileri {r: tekrar/sn, w: kg} */
const setR = x => typeof x === "object" ? x.r : x;
const setW = x => typeof x === "object" ? (x.w || 0) : 0;
const fmtSet = x => setW(x) ? setR(x) + "×" + setW(x) + "kg" : String(setR(x));
function lastOf(exId) {
  const l = store.logs.slice().sort((a, b) => b.start - a.start).find(l => l.entries.some(e => e.ex === exId));
  return l ? l.entries.find(e => e.ex === exId).sets : null;
}
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const weekCount = () => new Set(store.logs.filter(l => l.start >= weekStart()).map(l => dayKey(l.start))).size;
const doneToday = () => store.logs.some(l => dayKey(l.start) === dayKey(Date.now()));
const remindDue = () => { if (!store.remind.on || doneToday()) return false; const [h, m] = store.remind.time.split(":").map(Number), n = new Date(); return n.getHours() * 60 + n.getMinutes() >= h * 60 + m; };
async function checkReminder() {
  if (!remindDue()) return;
  if (tab === "today" && $("#overlay").hidden && !$("#view .remind-banner")) render();            // banner görünsün
  if (store.lastRemind === dayKey(Date.now()) || !("Notification" in window) || Notification.permission !== "granted") return;
  store.lastRemind = dayKey(Date.now()); save();
  const reg = "serviceWorker" in navigator && await navigator.serviceWorker.getRegistration();
  const opts = { body: "Bugün henüz antrenman yapmadın. Küçük bir set bile iyi gelir!", icon: "icons/icon.svg", tag: "egzersiz" };
  reg ? reg.showNotification("Egzersiz zamanı 💪", opts) : new Notification("Egzersiz zamanı 💪", opts);
}
const beep = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.connect(a.destination); o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.25); } catch (e) {} if (navigator.vibrate) navigator.vibrate(200); };

/* ---------- Sekmeler ---------- */
let tab = "today";
const views = { today: viewToday, library: viewLibrary, history: viewHistory, stats: viewStats };
function render() { $("#view").innerHTML = ""; views[tab]($("#view")); }
$("#tabs").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  tab = b.dataset.tab;
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x === b));
  render();
});

/* ---------- Bugün ---------- */
function viewToday(v) {
  const todayDone = store.logs.filter(l => dayKey(l.start) === dayKey(Date.now())).length;
  v.innerHTML = `<div class="card"><b>${new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}</b>
    <div class="mute">${todayDone ? todayDone + " antrenman tamamlandı 🎉" : "Bugün henüz antrenman yok."}</div></div>
    ${remindDue() ? `<div class="card remind-banner" style="border-color:var(--pri)">⏰ Antrenman vaktin geldi! Bugün henüz bir şey yapmadın.</div>` : ""}
    <div class="card"><div class="row"><b class="grow">Haftalık hedef</b><span>${weekCount()}/${store.goal} gün</span></div>
      <div class="meter"><i style="width:${Math.min(100, weekCount() / store.goal * 100)}%"></i></div>
      <div class="mute">${weekCount() >= store.goal ? "Hedef tamam, harikasın! 🏆" : (store.goal - weekCount()) + " gün daha"}</div></div>
    <h2>Programlarım</h2><div id="plans"></div>
    <button id="newPlan" class="ghost">+ Yeni program</button>
    <h2>Hazır programlar</h2><div id="tpls"></div>
    <h2>Ayarlar</h2><div class="card row"><span class="grow">Set arası dinlenme (sn)</span><input class="n" id="rest" type="number" min="0" max="600" value="${store.rest}"></div>
    <div class="card row"><span class="grow">Haftalık hedef (gün)</span><input class="n" id="goal" type="number" min="1" max="7" value="${store.goal}"></div>
    <div class="card"><label class="row"><span class="grow">Günlük hatırlatma</span><input type="checkbox" id="rOn" style="width:auto" ${store.remind.on ? "checked" : ""}></label>
      <div class="row" style="margin-top:8px"><span class="grow">Saat</span><input type="time" id="rTime" style="width:auto" value="${store.remind.time}"></div>
      <div class="mute" style="margin-top:6px">Hatırlatma uygulama açıkken/arka plandayken çalışır; kapalıyken bildirim gönderemez.</div></div>`;
  const pl = $("#plans", v);
  if (!store.plans.length) pl.innerHTML = `<div class="mute">Henüz program yok. Aşağıdan hazır bir program ekle ya da yeni oluştur.</div>`;
  store.plans.forEach(p => {
    const c = document.createElement("div"); c.className = "card";
    c.innerHTML = `<div class="row"><b class="grow">${esc(p.name)}</b><button class="sm" data-a="go">Başla</button><button class="sm ghost" data-a="edit">Düzenle</button></div>
      <div class="mute">${p.items.map(i => esc(exById(i.ex).name) + " " + i.sets + "×" + i.target).join(" · ")}</div>`;
    c.onclick = e => { const a = e.target.dataset.a; if (a === "go") startWorkout(p); if (a === "edit") editPlan(p); };
    pl.appendChild(c);
  });
  TEMPLATES.forEach(t => {
    const c = document.createElement("div"); c.className = "card row";
    c.innerHTML = `<div class="grow"><b>${esc(t.name)}</b><div class="mute">${t.items.length} hareket</div></div><button class="sm ghost">Ekle</button>`;
    c.querySelector("button").onclick = () => {
      store.plans.push({ id: uid(), name: t.name, items: t.items.map(([ex, sets, target]) => ({ ex, sets, target })) });
      save(); render();
    };
    $("#tpls", v).appendChild(c);
  });
  $("#newPlan", v).onclick = () => editPlan({ id: uid(), name: "", items: [] }, true);
  $("#goal", v).onchange = e => { store.goal = Math.min(7, Math.max(1, +e.target.value || 3)); save(); render(); };
  $("#rTime", v).onchange = e => { store.remind.time = e.target.value || "19:00"; store.lastRemind = ""; save(); render(); };
  $("#rOn", v).onchange = async e => {
    store.remind.on = e.target.checked;
    if (store.remind.on && "Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    if (store.remind.on && "Notification" in window && Notification.permission === "denied") alert("Bildirim izni kapalı; yalnızca uygulama içi uyarı gösterilecek.");
    store.lastRemind = ""; save(); render();
  };
  $("#rest", v).onchange = e => { store.rest = Math.max(0, +e.target.value || 0); save(); };
}

/* ---------- Program düzenleme ---------- */
function showOverlay(html) { const o = $("#overlay"); o.hidden = false; o.innerHTML = html; return o; }
function closeOverlay() { const o = $("#overlay"); o.hidden = true; o.innerHTML = ""; }

function editPlan(plan, isNew) {
  const p = JSON.parse(JSON.stringify(plan));
  const draw = () => {
    const o = showOverlay(`<h2>${isNew ? "Yeni program" : "Programı düzenle"}</h2>
      <input id="pname" placeholder="Program adı" value="${esc(p.name)}">
      <h2>Hareketler</h2><div id="items"></div>
      <div class="card row"><select id="addEx" class="grow">${allEx().map(e => `<option value="${e.id}">${esc(e.name)} (${e.group})</option>`).join("")}</select><button id="add" class="sm">Ekle</button></div>
      <div class="row"><button id="ok" class="grow">Kaydet</button><button id="cancel" class="ghost">İptal</button>${isNew ? "" : '<button id="del" class="danger">Sil</button>'}</div>`);
    p.items.forEach((it, i) => {
      const ex = exById(it.ex), r = document.createElement("div"); r.className = "card row";
      r.innerHTML = `<span class="grow">${esc(ex.name)}</span><input class="n" data-f="sets" type="number" min="1" value="${it.sets}" title="Set"><span>×</span><input class="n" data-f="target" type="number" min="1" value="${it.target}" title="${unit(ex)}"><button class="sm danger">✕</button>`;
      r.querySelectorAll("input").forEach(inp => inp.onchange = () => { it[inp.dataset.f] = Math.max(1, +inp.value || 1); });
      r.querySelector("button").onclick = () => { p.items.splice(i, 1); p.name = $("#pname").value; draw(); };
      $("#items", o).appendChild(r);
    });
    $("#add", o).onclick = () => { const ex = exById($("#addEx").value); p.name = $("#pname").value; p.items.push({ ex: ex.id, sets: 3, target: ex.type === "time" ? 30 : 10 }); draw(); };
    $("#ok", o).onclick = () => {
      p.name = $("#pname").value.trim() || "Programım";
      if (!p.items.length) return alert("En az bir hareket ekle.");
      const i = store.plans.findIndex(x => x.id === p.id);
      if (i >= 0) store.plans[i] = p; else store.plans.push(p);
      save(); closeOverlay(); render();
    };
    $("#cancel", o).onclick = closeOverlay;
    if (!isNew) $("#del", o).onclick = () => { if (confirm("Program silinsin mi?")) { store.plans = store.plans.filter(x => x.id !== p.id); save(); closeOverlay(); render(); } };
  };
  draw();
}

/* ---------- Antrenman ---------- */
function startWorkout(plan) {
  const queue = [];
  plan.items.forEach(it => { for (let s = 1; s <= it.sets; s++) queue.push({ ex: it.ex, set: s, of: it.sets, target: it.target, done: null }); });
  const w = { plan, queue, i: 0, start: Date.now(), timer: null };
  const stop = () => { clearInterval(w.timer); w.timer = null; };

  const finish = () => {
    stop();
    const done = queue.filter(q => q.done !== null);
    if (done.length) {
      const map = {};
      done.forEach(q => (map[q.ex] = map[q.ex] || []).push(q.done));
      store.logs.push({ id: uid(), plan: plan.name, start: w.start, dur: Math.round((Date.now() - w.start) / 1000), entries: Object.keys(map).map(ex => ({ ex, sets: map[ex] })) });
      save();
    }
    closeOverlay(); render();
  };

  const rest = () => {
    let left = store.rest;
    if (!left) return step();
    const o = showOverlay(`<h2>Dinlen</h2><div class="big" id="t">${fmtTime(left)}</div>
      <p class="mute" style="text-align:center">Sıradaki: ${esc(exById(queue[w.i].ex).name)} — set ${queue[w.i].set}/${queue[w.i].of}</p>
      <div class="row"><button class="grow" id="skip">Atla</button><button class="ghost" id="plus">+15 sn</button></div>`);
    $("#skip", o).onclick = () => { stop(); step(); };
    $("#plus", o).onclick = () => { left += 15; };
    w.timer = setInterval(() => { left--; $("#t", o).textContent = fmtTime(Math.max(left, 0)); if (left <= 0) { stop(); beep(); step(); } }, 1000);
  };

  const step = () => {
    if (w.i >= queue.length) return finish();
    const q = queue[w.i], ex = exById(q.ex), isTime = ex.type === "time";
    const prev = queue.slice(0, w.i).reverse().find(x => x.ex === q.ex && x.done !== null), last = lastOf(q.ex);
    const lastW = prev ? setW(prev.done) : (last ? setW(last[last.length - 1]) : 0);
    const o = showOverlay(`<div class="row"><span class="mute grow">${esc(plan.name)} · ${w.i + 1}/${queue.length}</span><button class="sm danger" id="quit">Bitir</button></div>
      <h2 style="font-size:24px">${esc(ex.name)}</h2><span class="tag">${esc(ex.group)}</span>
      <div id="fig" class="fig"></div><p class="mute">${esc(ex.tip || "")}</p><p>Set <b>${q.set}/${q.of}</b> · hedef <b>${q.target} ${unit(ex)}</b></p>
      ${isTime ? `<div class="big" id="sw">${fmtTime(q.target)}</div><div class="row"><button class="grow" id="go">Başlat</button></div>` : ""}
      ${last ? `<p class="mute">Geçen sefer: ${last.map(fmtSet).join(" / ")}</p>` : ""}
      <div class="card row"><span class="grow">Yapılan ${unit(ex)}</span><input class="n" id="val" type="number" min="0" value="${q.target}"></div>
      ${isTime ? "" : `<div class="card row"><span class="grow">Ağırlık (kg)</span><input class="n" id="wt" type="number" min="0" step="0.5" value="${lastW}"></div>`}
      <div class="row"><button class="grow" id="next">Seti bitir ✓</button><button class="ghost" id="skipSet">Atla</button></div>`);
    mountFigure($("#fig", o), ex, 260);
    const val = () => Math.max(0, +$("#val", o).value || 0);
    $("#next", o).onclick = () => { stop(); const kg = isTime ? 0 : Math.max(0, +$("#wt", o).value || 0); q.done = kg ? { r: val(), w: kg } : val(); w.i++; w.i < queue.length ? rest() : finish(); };
    $("#skipSet", o).onclick = () => { stop(); w.i++; step(); };
    $("#quit", o).onclick = () => { if (confirm("Antrenman bitirilsin mi? Tamamlanan setler kaydedilir.")) finish(); };
    if (isTime) {
      let left = q.target;
      $("#go", o).onclick = () => {
        if (w.timer) return;
        $("#go", o).disabled = true;
        w.timer = setInterval(() => {
          left--; $("#sw", o).textContent = fmtTime(Math.max(left, 0));
          if (left <= 0) { stop(); beep(); $("#val", o).value = q.target; $("#go", o).disabled = false; }
        }, 1000);
      };
    }
  };
  step();
}

/* ---------- Hareketler ---------- */
function viewLibrary(v) {
  v.innerHTML = `<input id="q" placeholder="Hareket ara…"><div id="list"></div>
    <h2>Kendi hareketini ekle</h2>
    <div class="card"><input id="cn" placeholder="Hareket adı" style="margin-bottom:8px"><div class="row">
    <input id="cg" placeholder="Kas grubu"><select id="ct"><option value="reps">Tekrar</option><option value="time">Süre</option></select></div>
    <button id="cadd" style="margin-top:8px">Ekle</button></div>`;
  const draw = () => {
    const q = $("#q", v).value.toLowerCase(), list = $("#list", v); list.innerHTML = "";
    const groups = {};
    allEx().filter(e => (e.name + e.group).toLowerCase().includes(q)).forEach(e => (groups[e.group] = groups[e.group] || []).push(e));
    Object.keys(groups).sort().forEach(g => {
      list.insertAdjacentHTML("beforeend", `<h2>${esc(g)}</h2>`);
      groups[g].forEach(e => {
        const c = document.createElement("div"); c.className = "card row";
        const custom = store.custom.some(x => x.id === e.id);
        c.innerHTML = `<div class="thumb"></div><div class="grow"><b>${esc(e.name)}</b> <span class="tag">${e.type === "time" ? "süre" : "tekrar"}</span><div class="mute">${esc(e.tip || "")}</div></div>${custom ? '<button class="sm danger">Sil</button>' : ""}`;
        mountFigure(c.querySelector(".thumb"), e, 80);
        if (custom) c.querySelector("button").onclick = () => { store.custom = store.custom.filter(x => x.id !== e.id); save(); draw(); };
        list.appendChild(c);
      });
    });
  };
  $("#q", v).oninput = draw;
  $("#cadd", v).onclick = () => {
    const name = $("#cn", v).value.trim(); if (!name) return;
    store.custom.push({ id: "c_" + uid(), name, group: $("#cg", v).value.trim() || "Diğer", type: $("#ct", v).value, tip: "" });
    save(); render();
  };
  draw();
}

/* ---------- Geçmiş ---------- */
function viewHistory(v) {
  if (!store.logs.length) { v.innerHTML = `<div class="mute">Henüz kayıtlı antrenman yok.</div>`; return; }
  store.logs.slice().sort((a, b) => b.start - a.start).forEach(l => {
    const c = document.createElement("div"); c.className = "card";
    c.innerHTML = `<div class="row"><b class="grow">${esc(l.plan)}</b><span class="mute">${fmtTime(l.dur)}</span><button class="sm danger">✕</button></div>
      <div class="mute">${fmtDate(l.start)}</div>
      ${l.entries.map(e => { const ex = exById(e.ex); return `<div>${esc(ex.name)}: ${e.sets.map(fmtSet).join(" / ")} ${unit(ex)}</div>`; }).join("")}`;
    c.querySelector("button").onclick = () => { if (confirm("Kayıt silinsin mi?")) { store.logs = store.logs.filter(x => x.id !== l.id); save(); render(); } };
    v.appendChild(c);
  });
}

/* ---------- İstatistik ---------- */
function viewStats(v) {
  const logs = store.logs, days = new Set(logs.map(l => dayKey(l.start)));
  let streak = 0; const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  const weekAgo = Date.now() - 7 * 864e5;
  const reps = logs.reduce((n, l) => n + l.entries.reduce((m, e) => m + (exById(e.ex).type === "reps" ? e.sets.reduce((a, b) => a + setR(b), 0) : 0), 0), 0);
  const vol = Math.round(logs.reduce((n, l) => n + l.entries.reduce((m, e) => m + e.sets.reduce((a, b) => a + setR(b) * setW(b), 0), 0), 0));
  const mins = Math.round(logs.reduce((n, l) => n + l.dur, 0) / 60);
  v.innerHTML = `<div class="stats">
    <div class="card"><b>${logs.length}</b><span class="mute">Toplam antrenman</span></div>
    <div class="card"><b>${logs.filter(l => l.start > weekAgo).length}</b><span class="mute">Son 7 gün</span></div>
    <div class="card"><b>${streak}</b><span class="mute">Gün serisi 🔥</span></div>
    <div class="card"><b>${mins}</b><span class="mute">Toplam dakika</span></div>
    <div class="card"><b>${reps}</b><span class="mute">Toplam tekrar</span></div>
    <div class="card"><b>${vol.toLocaleString("tr-TR")}</b><span class="mute">Toplam hacim (kg)</span></div></div>
    <h2>Kişisel rekorlar</h2><div id="prs"></div>
    <h2>Son 7 gün (dakika)</h2><div class="card" style="padding-bottom:28px"><div class="bars" id="bars"></div></div>
    <h2>Yedek</h2><div class="row"><button class="ghost grow" id="exp">Dışa aktar</button><button class="ghost grow" id="imp">İçe aktar</button></div>`;
  const best = {};
  logs.forEach(l => l.entries.forEach(e => e.sets.forEach(x => { const b = best[e.ex] = best[e.ex] || { w: 0, r: 0 }; b.w = Math.max(b.w, setW(x)); b.r = Math.max(b.r, setR(x)); })));
  const prs = $("#prs", v);
  if (!Object.keys(best).length) prs.innerHTML = `<div class="mute">Antrenman yaptıkça burada görünür.</div>`;
  Object.keys(best).sort((a, b) => exById(a).name.localeCompare(exById(b).name, "tr")).forEach(id => {
    const ex = exById(id), b = best[id];
    prs.insertAdjacentHTML("beforeend", `<div class="card row"><span class="grow">${esc(ex.name)}</span><b>${b.w ? b.w + " kg" : b.r + " " + unit(ex)}</b></div>`);
  });
  const vals = [];
  for (let i = 6; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); const k = dayKey(x); vals.push([x.toLocaleDateString("tr-TR", { weekday: "short" }), Math.round(logs.filter(l => dayKey(l.start) === k).reduce((n, l) => n + l.dur, 0) / 60)]); }
  const max = Math.max(1, ...vals.map(x => x[1]));
  vals.forEach(([lbl, m]) => $("#bars", v).insertAdjacentHTML("beforeend", `<div style="height:${m / max * 100}%" title="${m} dk"><span>${lbl}</span></div>`));
  $("#exp", v).onclick = () => {
    if (window.AndroidBridge) return AndroidBridge.share("egzersiz-yedek.json", JSON.stringify(store));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(store)], { type: "application/json" }));
    a.download = "egzersiz-yedek.json"; a.click();
  };
  $("#imp", v).onclick = () => {
    const f = document.createElement("input"); f.type = "file"; f.accept = "application/json";
    f.onchange = async () => {
      try { const d = JSON.parse(await f.files[0].text()); if (!Array.isArray(d.logs) || !Array.isArray(d.plans)) throw 0; if (!confirm("Mevcut veriler değiştirilsin mi?")) return; Object.assign(store, d); save(); render(); }
      catch (e) { alert("Geçersiz yedek dosyası."); }
    };
    f.click();
  };
}

render();
checkReminder();
setInterval(checkReminder, 60000);
document.addEventListener("visibilitychange", () => !document.hidden && checkReminder());
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
