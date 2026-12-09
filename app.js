"use strict";
/* ================= Ortam ================= */
const native = window.AndroidBridge || null;   // Android sarmalayıcısındaysa dolu
const KEY = "egzersiz.v1";

/* ================= Depolama ================= */
function normalize(d) {
  d = d && typeof d === "object" ? d : {};
  const arr = x => Array.isArray(x) ? x : [];
  d.plans = arr(d.plans).filter(p => p && Array.isArray(p.items));
  d.logs = arr(d.logs).filter(l => l && Array.isArray(l.entries) && typeof l.start === "number");
  d.custom = arr(d.custom).filter(e => e && e.id && e.name);
  d.goal = typeof d.goal === "number" && d.goal >= 1 && d.goal <= 7 ? d.goal : 3;
  d.remind = d.remind && typeof d.remind === "object" ? d.remind : {};
  d.remind = { on: !!d.remind.on, time: /^\d\d:\d\d$/.test(d.remind.time) ? d.remind.time : "19:00" };
  d.lastRemind = typeof d.lastRemind === "string" ? d.lastRemind : "";
  d.rest = typeof d.rest === "number" && d.rest >= 0 ? Math.min(d.rest, 600) : 60;
  d.active = d.active && Array.isArray(d.active.queue) ? d.active : null;
  d.seenVersion = typeof d.seenVersion === "string" ? d.seenVersion : "";
  const pr = d.profile && typeof d.profile === "object" ? d.profile : {};
  const lv = [1, 2, 3].includes(pr.level) ? pr.level : 1;
  d.profile = { equipment: arr(pr.equipment).filter(e => EQUIPMENT.some(x => x.id === e)), level: lv, days: typeof pr.days === "number" ? pr.days : LEVELS[lv].days[LEVELS[lv].days.length - 1], set: !!pr.set };
  d.libFilter = !!d.libFilter;
  const bool = (v, def) => typeof v === "boolean" ? v : def;
  d.autoProgress = bool(d.autoProgress, true); d.warmup = bool(d.warmup, true); d.sound = bool(d.sound, true); d.voice = bool(d.voice, false);
  d.body = arr(d.body).filter(b => b && typeof b.t === "number");
  d.lastBackup = typeof d.lastBackup === "number" ? d.lastBackup : 0;
  d.backupSnooze = typeof d.backupSnooze === "number" ? d.backupSnooze : 0;
  return d;
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  // 1.0'dan (eski adres) taşınan veri: yalnızca burada hiç veri yoksa al
  if (native && native.takePendingImport) {
    const p = native.takePendingImport();
    if (p && (!d || (!(d.logs || []).length && !(d.plans || []).length))) { try { d = JSON.parse(p); } catch (e) {} }
  }
  return normalize(d);
}
let store = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); }
  catch (e) { toast("Kaydedilemedi: depolama dolu olabilir."); }
  syncNative();
}
function syncNative() {
  if (!native || !native.syncReminder) return;
  const last = store.logs.reduce((m, l) => Math.max(m, l.start), 0);
  native.syncReminder(JSON.stringify({ on: store.remind.on, time: store.remind.time, lastDay: last ? dayKey(last) : "" }));
}

/* ================= Yardımcılar ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : 0; };
const allEx = () => EXERCISES.concat(store.custom);
const visibleEx = () => allEx().filter(e => !e.hidden);
const exById = id => allEx().find(e => e.id === id) || { id, name: "Silinmiş hareket", group: "Diğer", type: "reps" };
const dayKey = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const fmtTime = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
const fmtDate = t => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "short" });
const unit = ex => ex.type === "time" ? "sn" : "tekrar";
/* Set kaydı: eski kayıtlar sayı, yenileri {r: tekrar/sn, w: kg} */
const setR = x => x && typeof x === "object" ? (x.r || 0) : (x || 0);
const setW = x => x && typeof x === "object" ? (x.w || 0) : 0;
const fmtSet = x => setW(x) ? setR(x) + "×" + String(setW(x)).replace(".", ",") + "kg" : String(setR(x));
function lastOf(exId) {
  const l = store.logs.slice().sort((a, b) => b.start - a.start).find(l => l.entries.some(e => e.ex === exId));
  return l ? l.entries.find(e => e.ex === exId).sets : null;
}
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const weekCount = () => new Set(store.logs.filter(l => l.start >= weekStart()).map(l => dayKey(l.start))).size;
const doneToday = () => store.logs.some(l => dayKey(l.start) === dayKey(Date.now()));
const remindDue = () => { if (!store.remind.on || doneToday()) return false; const [h, m] = store.remind.time.split(":").map(Number), n = new Date(); return n.getHours() * 60 + n.getMinutes() >= h * 60 + m; };

/* ---------- Ses / titreşim ---------- */
let audio = null;
document.addEventListener("pointerdown", () => {           // tarayıcılar sesi ancak dokunuştan sonra açar
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {}
}, { capture: true });
function beep() {
  try {
    if (audio) {
      if (audio.state === "suspended") audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.4);
    }
  } catch (e) {}
  if (native && native.vibrate) native.vibrate(300); else if (navigator.vibrate) navigator.vibrate(300);
}
const keepAwake = on => { if (native && native.keepAwake) native.keepAwake(on); };

/* ---------- Uygulama içi pencere ve bildirim ---------- */
let dialogClose = null;
function ask(msg, { ok = "Evet", cancel = "Vazgeç", danger = false } = {}) {
  return new Promise(res => {
    const d = $("#dialog");
    d.innerHTML = `<div class="dlg"><p>${esc(msg)}</p><div class="row"><button class="grow ${danger ? "danger" : ""}" data-r="1">${esc(ok)}</button>${cancel ? `<button class="ghost grow" data-r="0">${esc(cancel)}</button>` : ""}</div></div>`;
    d.hidden = false;
    dialogClose = r => { d.hidden = true; d.innerHTML = ""; dialogClose = null; res(r); };
    d.onclick = e => { const b = e.target.closest("button"); if (b) dialogClose(b.dataset.r === "1"); else if (e.target === d && cancel) dialogClose(false); };
  });
}
const info = msg => ask(msg, { ok: "Tamam", cancel: "" });
let toastT = null;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ================= Sekmeler ================= */
let tab = "today";
const views = { today: viewToday, library: viewLibrary, history: viewHistory, stats: viewStats, news: viewNews };
function render() { $("#view").innerHTML = ""; views[tab]($("#view")); updateTabDot(); }
function setTab(t) {
  tab = t;
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x.dataset.tab === t));
  render(); window.scrollTo(0, 0);
}
$("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setTab(b.dataset.tab); });
function updateTabDot() { $('#tabs [data-tab="news"]').classList.toggle("dot", store.seenVersion !== APP_VERSION); }

/* ================= Bugün ================= */
function viewToday(v) {
  const todayDone = store.logs.filter(l => dayKey(l.start) === dayKey(Date.now())).length, wc = weekCount();
  const a = store.active;
  v.innerHTML = `<div class="card"><b>${new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}</b>
    <div class="mute">${todayDone ? todayDone + " antrenman tamamlandı 🎉" : "Bugün henüz antrenman yok."}</div></div>
    ${a ? `<div class="card hl"><b>Yarım kalan antrenman</b><div class="mute">${esc(a.plan.name)} · ${a.queue.filter(q => q.done !== null).length}/${a.queue.length} set tamamlandı</div>
      <div class="row" style="margin-top:8px"><button class="grow" id="resume">Devam et</button><button class="ghost" id="endActive">Bitir ve kaydet</button></div></div>` : ""}
    ${backupDue() ? `<div class="card hint"><b>💾 Yedek alma zamanı</b><div class="mute">${store.lastBackup ? "Son yedek " + Math.floor((Date.now() - store.lastBackup) / DAY_MS) + " gün önce." : "Henüz hiç yedek almadın."} Verilerin yalnızca bu cihazda duruyor.</div>
      <div class="row" style="margin-top:8px"><button class="grow" id="bkNow">Şimdi yedekle</button><button class="ghost" id="bkLater">Sonra</button></div></div>` : ""}
    ${remindDue() ? `<div class="card hl remind-banner">⏰ Antrenman vaktin geldi! Bugün henüz bir şey yapmadın.</div>` : ""}
    <div class="card"><div class="row"><b class="grow">Haftalık hedef</b><span>${wc}/${store.goal} gün</span></div>
      <div class="meter"><i style="width:${Math.min(100, wc / store.goal * 100)}%"></i></div>
      <div class="mute">${wc >= store.goal ? "Hedef tamam, harikasın! 🏆" : (store.goal - wc) + " gün daha"}</div></div>
    <div class="card hl wiz-card"><div class="row"><div class="grow"><b>🧭 Bana program oluştur</b>
      <div class="mute">${store.profile.set ? `${esc(LEVELS[store.profile.level].name)} · ${store.profile.days} gün/hafta · ${store.profile.equipment.length ? store.profile.equipment.map(e => esc(EQUIPMENT.find(x => x.id === e).name.split(" (")[0])).join(", ") : "aletsiz"}` : "Aletlerini ve seviyeni seç, sana uygun haftalık program hazırlansın."}</div></div>
      <button class="sm" id="wizard">${store.plans.some(p => p.prog) ? "Değiştir" : "Başla"}</button></div></div>
    <div id="gen"></div>
    <h2>Programlarım</h2><div id="plans"></div>
    <button id="newPlan" class="ghost">+ Yeni program</button>
    <h2>Hazır programlar</h2><div id="tpls"></div>
    <details class="settings"><summary><h2>⚙️ Ayarlar</h2></summary>
    <div class="card row"><span class="grow">Set arası dinlenme (sn)<div class="mute">Programda ayrıca belirtilmemişse</div></span><input class="n" id="rest" type="number" inputmode="numeric" min="0" max="600" value="${store.rest}"></div>
    <div class="card row"><span class="grow">Haftalık hedef (gün)</span><input class="n" id="goal" type="number" inputmode="numeric" min="1" max="7" value="${store.goal}"></div>
    <div class="card"><label class="row"><span class="grow">Günlük hatırlatma</span><input type="checkbox" id="rOn" class="chk" ${store.remind.on ? "checked" : ""}></label>
      <div class="row" style="margin-top:8px"><span class="grow">Saat</span><input type="time" id="rTime" style="width:auto" value="${store.remind.time}"></div>
      <div class="mute" style="margin-top:6px">${native ? "O gün antrenman yapmadıysan seçtiğin saatte bildirim gelir (uygulama kapalı olsa da)." : "Tarayıcıda hatırlatma yalnızca uygulama açıkken/arka plandayken çalışır."}</div></div>
    ${[["autoProgress", "Otomatik ilerleme", "Bir programdaki tüm setlerde hedefe ulaşınca bir sonraki sefer için tekrar ya da ağırlık hedefi artar."],
       ["warmup", "Antrenman öncesi ısınma", "Başlarken ~5 dakikalık yönlendirmeli dinamik ısınma."],
       ["sound", "Sesler", "Dinlenme ve süreli setlerde son 3 saniye bipi ve bitiş sesi."],
       ["voice", "Sesli yönlendirme", voiceSupported() ? "Hareket adını ve set bilgisini sesli söyler." : "Bu cihazda desteklenmiyor; Android uygulamasında bir sonraki uygulama sürümüyle gelecek."]]
      .map(([k, t, d]) => `<label class="card row"><span class="grow">${t}<div class="mute">${d}</div></span><input type="checkbox" class="chk opt" data-k="${k}" ${store[k] ? "checked" : ""} ${k === "voice" && !voiceSupported() ? "disabled" : ""}></label>`).join("")}
    </details>`;
  if (a) {
    $("#resume", v).onclick = () => runWorkout();
    $("#endActive", v).onclick = async () => { if (await ask("Antrenman bitirilsin mi? Tamamlanan setler kaydedilir.")) { finishActive(); render(); } };
  }
  $("#wizard", v).onclick = openWizard;
  v.querySelectorAll(".opt").forEach(c => c.onchange = () => { store[c.dataset.k] = c.checked; save(); if (c.dataset.k === "voice" && c.checked) say("Sesli yönlendirme açık"); });
  if ($("#bkNow", v)) { $("#bkNow", v).onclick = () => exportBackup(); $("#bkLater", v).onclick = () => { store.backupSnooze = Date.now() + 7 * DAY_MS; save(); render(); }; }
  const gen = store.plans.filter(p => p.prog), own = store.plans.filter(p => !p.prog);
  if (gen.length) {
    const g = $("#gen", v);
    const nx = nextGenPlan();
    g.innerHTML = `<h2>Haftalık programım</h2><div class="mute" style="margin:-4px 0 8px">📅 ${esc(gen[0].note || "")}</div>
      <div class="card next"><div class="mute">${nx.doneToday ? "Bugünkü antrenman tamam ✓ · Sıradaki gün" : "Sıradaki antrenman"}</div>
      <div class="row"><b class="grow big2">${esc(nx.plan.name)}</b><button id="goNext">▶ Başla</button></div>
      <div class="mute">${nx.plan.items.map(i => esc(exById(i.ex).name)).join(" · ")}</div></div>`;
    $("#goNext", g).onclick = () => startWorkout(nx.plan);
    gen.forEach(p => g.appendChild(planCard(p, p === nx.plan)));
  }
  const pl = $("#plans", v);
  if (!own.length) pl.innerHTML = `<div class="mute">${gen.length ? "Kendi programlarını da ekleyebilirsin." : "Henüz program yok. Yukarıdan program oluştur, hazır bir program ekle ya da kendin hazırla."}</div>`;
  own.forEach(p => pl.appendChild(planCard(p)));
  function planCard(p, isNext) {
    const c = document.createElement("div"); c.className = "card";
    c.innerHTML = `<div class="row"><b class="grow">${esc(p.name)}${isNext ? ' <span class="tag new">sıradaki</span>' : ""}</b><button class="sm" data-a="go">Başla</button><button class="sm ghost" data-a="edit">Düzenle</button></div>
      <div class="mute">${p.items.map(i => esc(exById(i.ex).name) + " " + i.sets + "×" + i.target + (i.w ? " @" + fmtKg(i.w) + "kg" : "")).join(" · ")}</div>`;
    c.onclick = e => { const act = e.target.dataset.a; if (act === "go") startWorkout(p); if (act === "edit") editPlan(p); };
    return c;
  }
  TEMPLATES.forEach(t => {
    const c = document.createElement("div"); c.className = "card row";
    c.innerHTML = `<div class="grow"><b>${esc(t.name)}</b><div class="mute">${t.items.map(([ex, s, n]) => esc(exById(ex).name)).join(", ")}</div></div><button class="sm ghost">Ekle</button>`;
    c.querySelector("button").onclick = () => {
      store.plans.push({ id: uid(), name: t.name, items: t.items.map(([ex, sets, target]) => ({ ex, sets, target })) });
      save(); render(); toast("“" + t.name + "” programlarına eklendi");
    };
    $("#tpls", v).appendChild(c);
  });
  $("#newPlan", v).onclick = () => editPlan({ id: uid(), name: "", items: [] }, true);
  $("#goal", v).onchange = e => { store.goal = Math.min(7, Math.max(1, Math.round(num(e.target.value)) || 3)); save(); render(); };
  $("#rest", v).onchange = e => { store.rest = Math.min(600, Math.max(0, Math.round(num(e.target.value)))); e.target.value = store.rest; save(); };
  $("#rTime", v).onchange = e => { store.remind.time = e.target.value || "19:00"; store.lastRemind = ""; save(); render(); };
  $("#rOn", v).onchange = async e => {
    store.remind.on = e.target.checked;
    store.lastRemind = ""; save();
    if (store.remind.on) {
      if (native && native.requestNotifications) {
        const r = native.requestNotifications();
        if (r === "denied") info("Bildirim izni kapalı. Telefon Ayarları → Uygulamalar → Egzersiz → Bildirimler bölümünden açabilirsin.");
      } else if ("Notification" in window) {
        if (Notification.permission === "default") await Notification.requestPermission();
        if (Notification.permission === "denied") info("Bildirim izni kapalı; yalnızca uygulama içi uyarı gösterilecek.");
      }
    }
    render();
  };
}

/* Tarayıcı hatırlatması (Android'de bildirimi sistem zamanlayıcısı verir) */
async function checkReminder() {
  if (!remindDue()) return;
  if (tab === "today" && $("#overlay").hidden && !$("#view .remind-banner")) render();
  if (native || store.lastRemind === dayKey(Date.now()) || !("Notification" in window) || Notification.permission !== "granted") return;
  store.lastRemind = dayKey(Date.now()); save();
  const reg = "serviceWorker" in navigator && await navigator.serviceWorker.getRegistration();
  const opts = { body: "Bugün henüz antrenman yapmadın. Küçük bir set bile iyi gelir!", icon: "icons/icon.svg", tag: "egzersiz" };
  reg ? reg.showNotification("Egzersiz zamanı 💪", opts) : new Notification("Egzersiz zamanı 💪", opts);
}

/* ================= Program düzenleme ================= */
function showOverlay(html) { const o = $("#overlay"); o.hidden = false; o.innerHTML = html; o.scrollTop = 0; return o; }
function closeOverlay() { const o = $("#overlay"); o.hidden = true; o.innerHTML = ""; overlayKind = null; }
let overlayKind = null;   // "plan" | "workout"

function editPlan(plan, isNew) {
  const p = JSON.parse(JSON.stringify(plan));
  overlayKind = "plan";
  const keepName = () => { p.name = $("#pname").value; p.rest = Math.min(600, Math.max(0, Math.round(num($("#prest").value)))); };
  const draw = () => {
    const o = showOverlay(`<h2>${isNew ? "Yeni program" : "Programı düzenle"}</h2>
      <input id="pname" placeholder="Program adı" value="${esc(p.name)}">
      <div class="card row" style="margin-top:8px"><span class="grow">Set arası dinlenme (sn)</span><input class="n" id="prest" type="number" inputmode="numeric" min="0" max="600" value="${typeof p.rest === "number" ? p.rest : store.rest}"></div>
      <h2>Hareketler <span class="mute">(set × ${"tekrar/sn"})</span></h2><div id="items"></div>
      <div class="card row"><select id="addEx" class="grow">${visibleEx().map(e => `<option value="${esc(e.id)}">${esc(e.name)} (${esc(e.group)})</option>`).join("")}</select><button id="add" class="sm">Ekle</button></div>
      <div class="row"><button id="ok" class="grow">Kaydet</button><button id="cancel" class="ghost">İptal</button>${isNew ? "" : '<button id="del" class="danger">Sil</button>'}</div>`);
    if (!p.items.length) $("#items", o).innerHTML = `<div class="mute">Aşağıdan hareket ekle.</div>`;
    p.items.forEach((it, i) => {
      const ex = exById(it.ex), r = document.createElement("div"); r.className = "card row";
      r.innerHTML = `<button class="sm ghost" data-a="up" aria-label="Yukarı taşı" ${i ? "" : "disabled"}>↑</button><span class="grow">${esc(ex.name)}${it.w ? ` <span class="mute">@${fmtKg(it.w)} kg</span>` : ""}</span><button class="sm ghost" data-a="swap" aria-label="Hareketi değiştir">🔄</button>
        <input class="n" data-f="sets" type="number" inputmode="numeric" min="1" value="${it.sets}" aria-label="Set"><span>×</span>
        <input class="n" data-f="target" type="number" inputmode="numeric" min="1" value="${it.target}" aria-label="${unit(ex)}"><button class="sm danger" data-a="del" aria-label="Kaldır">✕</button>`;
      r.querySelectorAll("input").forEach(inp => inp.oninput = () => { it[inp.dataset.f] = Math.max(1, Math.round(num(inp.value)) || 1); });
      r.querySelector('[data-a="del"]').onclick = () => { keepName(); p.items.splice(i, 1); draw(); };
      r.querySelector('[data-a="swap"]').onclick = async () => {
        keepName(); const pick = await pickAlternative(it.ex, false); if (!pick) return;
        const to = exById(pick.id); it.target = convertTarget(ex, to, it.target); it.ex = to.id; delete it.w; delete it.base; draw();
      };
      r.querySelector('[data-a="up"]').onclick = () => { keepName(); p.items.splice(i - 1, 0, p.items.splice(i, 1)[0]); draw(); };
      $("#items", o).appendChild(r);
    });
    $("#add", o).onclick = () => { const ex = exById($("#addEx").value); keepName(); p.items.push({ ex: ex.id, sets: 3, target: ex.type === "time" ? 30 : 10 }); draw(); };
    $("#ok", o).onclick = () => {
      keepName(); p.name = p.name.trim() || "Programım";
      if (!p.items.length) return info("En az bir hareket ekle.");
      const i = store.plans.findIndex(x => x.id === p.id);
      if (p.prog) p.edited = true;
      if (i >= 0) store.plans[i] = p; else store.plans.push(p);
      save(); closeOverlay(); render();
    };
    $("#cancel", o).onclick = closeOverlay;
    if (!isNew) $("#del", o).onclick = async () => {
      if (await ask("“" + (p.name || "Program") + "” silinsin mi?", { ok: "Sil", danger: true })) { store.plans = store.plans.filter(x => x.id !== p.id); save(); closeOverlay(); render(); }
    };
  };
  draw();
}

/* ================= Program sihirbazı ================= */
function openWizard() {
  const pr = JSON.parse(JSON.stringify(store.profile));
  let seed = Date.now() % 100000;
  overlayKind = "wizard";
  const o = showOverlay(`<div class="row"><h2 class="grow" style="margin:6px 0">🧭 Program oluştur</h2><button class="sm ghost" id="wClose" aria-label="Kapat">✕</button></div>
    <h2>1. Hangi aletlerin var?</h2>
    <div class="chips" id="wEq">${EQUIPMENT.map(e => `<label class="chip"><input type="checkbox" value="${e.id}" ${pr.equipment.includes(e.id) ? "checked" : ""}><span>${e.icon} ${esc(e.name)}</span></label>`).join("")}</div>
    <div class="mute">Hiçbiri seçilmezse yalnızca vücut ağırlığı (sandalye, masa gibi ev eşyaları) kullanılır.</div>
    <div class="row"><h2 class="grow">2. Seviyen</h2><button class="sm ghost" id="wTest">Seviyemi bilmiyorum</button></div>
    <div id="wLv">${[1, 2, 3].map(l => `<label class="card row lv"><input type="radio" name="lv" value="${l}" ${pr.level === l ? "checked" : ""}><div class="grow"><b>${LEVELS[l].name}</b><div class="mute">${esc(LEVELS[l].desc)}</div></div></label>`).join("")}</div>
    <h2>3. Haftada kaç gün?</h2><div class="chips" id="wDays"></div>
    <h2>Önizleme</h2><div id="wPrev"></div>
    <div class="row sticky-actions"><button class="ghost" id="wShuffle">🔀 Farklı hareketler</button><button class="grow" id="wSave">Programımı kaydet</button></div>
    <details class="mute src"><summary>Bu program nasıl hazırlanıyor?</summary>
      <p>Gün sayısı ve set/tekrar aralıkları ACSM'nin direnç antrenmanı ilerleme modellerine (2009) dayanır: başlangıçta haftada 2–3 gün tüm vücut ve 8–12 tekrar, orta seviyede 3–4 gün, ileri seviyede 4–6 gün ve daha ağır yük. Tüm vücut günleri r/bodyweightfitness “Recommended Routine” yapısı gibi squat, itme, çekme, kalça ve karın hareketlerini dengeler; orta/ileri seviyede yaygın üst/alt ve itme/çekme/bacak bölünmeleri kullanılır. Hareketler seçtiğin aletlere göre seçilir.</p>
      <p>Ağrı ya da sağlık sorunun varsa önce bir uzmana danış. Isınmayı atlama; tekniği bozmadan yapabileceğin yükle çalış.</p></details>`);
  const days = () => {
    const opts = LEVELS[pr.level].days;
    if (!opts.includes(pr.days)) pr.days = opts[opts.length - 1];
    $("#wDays", o).innerHTML = opts.map(d => `<label class="chip"><input type="radio" name="days" value="${d}" ${pr.days === d ? "checked" : ""}><span>${d} gün</span></label>`).join("");
  };
  const preview = () => {
    const r = generateProgram(pr, seed), noPull = !pr.equipment.some(e => ["bar", "band", "db", "kb", "bb"].includes(e));
    $("#wPrev", o).innerHTML = `<div class="mute" style="margin-bottom:8px">📅 ${esc(r.plan)} · Set arası ${LEVELS[pr.level].rest} sn</div>
      ${noPull ? `<div class="card hint">💡 Çekme hareketleri için seçenek az. Bir barfiks barı ya da direnç bandı programını belirgin şekilde iyileştirir.</div>` : ""}
      ${r.plans.map(p => `<div class="card"><b>${esc(p.name)}</b><ol>${p.items.map(i => { const ex = exById(i.ex); return `<li>${esc(ex.name)} <span class="mute">${i.sets} × ${i.target} ${unit(ex)}</span></li>`; }).join("")}</ol></div>`).join("")}`;
    return r;
  };
  days(); preview();
  $("#wEq", o).onchange = () => { pr.equipment = [...o.querySelectorAll("#wEq input:checked")].map(x => x.value); preview(); };
  $("#wLv", o).onchange = e => { pr.level = +e.target.value; days(); preview(); };
  $("#wDays", o).onchange = e => { pr.days = +e.target.value; preview(); };
  $("#wShuffle", o).onclick = () => { seed = (seed * 7919 + 13) % 1000003; preview(); };
  $("#wClose", o).onclick = closeOverlay;
  $("#wTest", o).onclick = async () => {
    const lv = await levelTest(); if (!lv) return;
    pr.level = lv; o.querySelector(`#wLv input[value="${lv}"]`).checked = true; days(); preview();
  };
  $("#wSave", o).onclick = async () => {
    const r = generateProgram(pr, seed), had = store.plans.some(p => p.prog);
    const edited = store.plans.filter(p => p.prog && p.edited).length;
    if (had && !(await ask("Önceki oluşturulan programın yerine geçsin mi?" + (edited ? ` Düzenlediğin ${edited} program günü ve otomatik ilerlemeyle artan hedefler de değişecek.` : "") + " Kendi programların ve geçmişin korunur.", { ok: "Değiştir", danger: !!edited }))) return;
    const prog = uid();
    store.plans = store.plans.filter(p => !p.prog).concat(r.plans.map(p => ({ id: uid(), prog, note: r.plan, name: p.name, rest: p.rest, items: p.items })));
    store.profile = { equipment: pr.equipment, level: pr.level, days: r.days, set: true };
    save(); closeOverlay(); setTab("today"); toast("Programın hazır 💪 İlk günle başlayabilirsin");
  };
}

/* ================= Antrenman ================= */
/* store.active = { plan:{name}, queue:[{ex,set,of,target,done}], i, start, phase:"step"|"rest", restEnd } */
let timer = null;
const stopTimer = () => { clearInterval(timer); timer = null; };

async function startWorkout(plan) {
  if (store.active && !(await ask("Yarım kalan bir antrenman var. Onu kaydedip yenisine başlansın mı?", { ok: "Başla" }))) return;
  if (store.active) finishActive();
  const queue = [];
  plan.items.forEach((it, idx) => { for (let s = 1; s <= it.sets; s++) queue.push({ ex: it.ex, set: s, of: it.sets, target: it.target, done: null, item: idx }); });
  if (!queue.length) return info("Bu programda hareket yok.");
  store.active = { plan: { name: plan.name }, planId: plan.id, queue, i: 0, start: Date.now(), phase: store.warmup ? "warmup" : "step", wi: 0, restEnd: 0,
    rest: typeof plan.rest === "number" ? plan.rest : store.rest, pausedMs: 0, pausedAt: 0, touch: Date.now() };
  save(); runWorkout();
}

function finishActive() {
  const a = store.active; if (!a) return;
  stopTimer(); keepAwake(false);
  const done = a.queue.filter(q => q.done !== null);
  if (done.length) {
    const map = Object.create(null);
    done.forEach(q => (map[q.ex] = map[q.ex] || []).push(q.done));
    const end = a.lastAt || Date.now();
    const log = { id: uid(), plan: a.plan.name, planId: a.planId, start: a.start, dur: Math.max(0, Math.round((end - a.start - (a.pausedMs || 0)) / 1000)), entries: Object.keys(map).map(ex => ({ ex, sets: map[ex] })) };
    store.logs.push(log);
    const prs = personalRecords(log), prog = applyProgression(a);
    store.active = null; save();
    if (prs.length || prog.length) info("Antrenman kaydedildi 💪" + (prs.length ? "\n\n🏆 Yeni rekor:\n" + prs.join("\n") : "") + (prog.length ? "\n\n📈 Bir sonraki sefer:\n" + prog.join("\n") : ""));
    else toast("Antrenman kaydedildi 💪");
    return;
  } else toast("Hiç set tamamlanmadığı için kayıt eklenmedi");
  store.active = null; save();
}

function pauseWorkout() {
  if (store.active) { store.active.pausedAt = Date.now(); save(); }
  stopTimer(); keepAwake(false); closeOverlay(); render();
  toast("Antrenman duraklatıldı. Bugün sekmesinden devam edebilirsin.");
}

function runWorkout() {
  const a = store.active; if (!a) return;
  overlayKind = "workout"; keepAwake(true);
  /* Ara verilen süre antrenman süresinden düşülür; uygulama kapanmışsa 5 dk'dan uzun sessizlik de ara sayılır */
  const now0 = Date.now();
  if (a.pausedAt) a.pausedMs = (a.pausedMs || 0) + (now0 - a.pausedAt);
  else if (a.touch && now0 - a.touch > 5 * 60e3 && a.phase !== "rest") a.pausedMs = (a.pausedMs || 0) + (now0 - a.touch);
  a.pausedAt = 0; a.touch = now0; save();
  const touch = () => { a.touch = Date.now(); };
  const restSec = typeof a.rest === "number" ? a.rest : store.rest;
  const q0 = () => a.queue[a.i];
  const end = () => { finishActive(); closeOverlay(); render(); };
  const header = () => `<div class="row"><span class="mute grow">${esc(a.plan.name)} · ${Math.min(a.i + 1, a.queue.length)}/${a.queue.length}</span>
      <button class="sm ghost" id="pause">⏸ Ara ver</button><button class="sm danger" id="quit">Bitir</button></div>`;
  const wire = o => {
    $("#pause", o).onclick = pauseWorkout;
    $("#quit", o).onclick = async () => { if (await ask("Antrenman bitirilsin mi? Tamamlanan setler kaydedilir.", { ok: "Bitir" })) end(); };
  };

  const warm = () => {
    const moves = warmupMoves();
    if (a.wi >= moves.length) { a.phase = "step"; return step(); }
    if (!a.wEnd) { a.wEnd = Date.now() + moves[a.wi][1] * 1000; save(); }
    const [name, , tip] = moves[a.wi], cd = {};
    const o = showOverlay(`${header()}<h2>🔥 Isınma ${a.wi + 1}/${moves.length}</h2>
      <h2 class="exname">${esc(name)}</h2><p class="mute">${esc(tip)}</p><div class="big" id="t"></div>
      <div class="row"><button class="grow" id="wNext">Sonraki ›</button><button class="ghost" id="wSkip">Isınmayı bitir</button></div>`);
    wire(o); say(name);
    const nextMove = () => { stopTimer(); a.wi++; a.wEnd = 0; touch(); save(); warm(); };
    const tk = () => { const left = Math.ceil((a.wEnd - Date.now()) / 1000); $("#t", o).textContent = fmtTime(left); countdownTick(left, cd); if (left <= 0) { beep(); nextMove(); } };
    $("#wNext", o).onclick = nextMove;
    $("#wSkip", o).onclick = () => { stopTimer(); a.wi = 99; a.wEnd = 0; a.phase = "step"; save(); step(); };
    stopTimer(); timer = setInterval(tk, 250); tk();
  };

  const rest = () => {
    if (a.i >= a.queue.length) return end();
    if (!a.restEnd || a.phase !== "rest") { a.phase = "rest"; a.restEnd = Date.now() + restSec * 1000; save(); }
    if (a.restEnd <= Date.now()) return step();
    const nx = q0(), o = showOverlay(`${header()}<h2>Dinlen</h2><div class="big" id="t"></div>
      <p class="mute center">Sıradaki: ${esc(exById(nx.ex).name)} — set ${nx.set}/${nx.of}</p>
      <div class="row"><button class="grow" id="skip">Atla</button><button class="ghost" id="plus">+15 sn</button></div>`);
    wire(o); say("Dinlen");
    const cd = {};
    const tick = () => {
      const left = Math.ceil((a.restEnd - Date.now()) / 1000);
      $("#t", o).textContent = fmtTime(left);
      countdownTick(left, cd);
      if (left <= 0) { stopTimer(); beep(); step(); }
    };
    $("#skip", o).onclick = () => { stopTimer(); step(); };
    $("#plus", o).onclick = () => { a.restEnd += 15000; save(); tick(); };
    stopTimer(); timer = setInterval(tick, 250); tick();
  };

  const step = () => {
    stopTimer();
    if (a.i >= a.queue.length) return end();
    a.phase = "step"; a.restEnd = 0; save();
    const q = q0(), ex = exById(q.ex), isTime = ex.type === "time";
    const prev = a.queue.slice(0, a.i).reverse().find(x => x.ex === q.ex && x.done !== null), last = lastOf(q.ex);
    const plan = a.planId && store.plans.find(p => p.id === a.planId), pItem = plan && plan.items[q.item] && plan.items[q.item].ex === q.ex ? plan.items[q.item] : null;
    const lastW = prev ? setW(prev.done) : (pItem && pItem.w) ? pItem.w : (last ? setW(last[last.length - 1]) : 0);
    /* Çift ilerleme: geçen sefer tüm setlerde hedefe ulaşıldıysa yükü ya da zorluğu artır */
    const hint = !prev && !(store.autoProgress && pItem) && last && last.length >= q.of && last.every(x => setR(x) >= q.target)
      ? (isTime ? "Geçen sefer tüm setleri tamamladın: bugün 5–10 sn daha uzun tutmayı dene."
        : lastW ? "Geçen sefer tüm setlerde hedefe ulaştın: bugün ağırlığı biraz artır (≈%5, 1–2,5 kg)."
        : "Geçen sefer tüm setlerde hedefe ulaştın: 1–2 tekrar ekle ya da daha zor bir varyasyona geç.")
      : "";
    const o = showOverlay(`${header()}
      <div class="row"><h2 class="exname grow">${esc(ex.name)}</h2><button class="sm ghost" id="swap">🔄 Değiştir</button></div><span class="tag">${esc(ex.group)}</span>
      <div id="fig" class="fig"></div><p class="mute">${esc(ex.tip || "")}</p><p>Set <b>${q.set}/${q.of}</b> · hedef <b>${q.target} ${unit(ex)}</b></p>
      ${isTime ? `<div class="big" id="sw">${fmtTime(q.target)}</div><div class="row"><button class="grow" id="go">▶ Başlat</button></div>` : ""}
      ${last ? `<p class="mute">Geçen sefer: ${last.map(fmtSet).join(" / ")}</p>` : ""}
      ${hint ? `<div class="card hint">📈 ${hint}</div>` : ""}
      <div class="card row"><span class="grow">Yapılan ${unit(ex)}</span><input class="n" id="val" type="number" inputmode="numeric" min="0" value="${q.target}"></div>
      ${isTime ? "" : `<div class="card row"><span class="grow">Ağırlık (kg)</span><input class="n" id="wt" type="text" inputmode="decimal" placeholder="0" value="${lastW ? String(lastW).replace(".", ",") : ""}"></div>`}
      <div class="row"><button class="grow" id="next">Seti bitir ✓</button><button class="ghost" id="skipSet">Seti atla</button></div>`);
    wire(o);
    mountFigure($("#fig", o), ex, 260, true);
    if (q.set === 1 || !prev) say(`${ex.name}. ${q.of} set, ${q.target} ${isTime ? "saniye" : "tekrar"}`);
    $("#swap", o).onclick = async () => {
      const pick = await pickAlternative(q.ex, !!pItem); if (!pick) return;
      const from = exById(q.ex), to = exById(pick.id);
      a.queue.forEach((x, j) => { if (j >= a.i && x.ex === from.id && x.done === null) { x.ex = to.id; x.target = convertTarget(from, to, x.target); } });
      if (pick.permanent && pItem) { pItem.target = convertTarget(from, to, pItem.target); pItem.ex = to.id; delete pItem.w; delete pItem.base; }
      save(); stopTimer(); step(); toast("“" + to.name + "” ile değiştirildi");
    };
    const advance = () => { a.i++; a.lastAt = Date.now(); touch(); save(); a.i < a.queue.length ? (restSec ? rest() : step()) : end(); };
    $("#next", o).onclick = () => {
      stopTimer();
      const v = Math.max(0, Math.round(num($("#val", o).value))), kg = isTime ? 0 : Math.max(0, num($("#wt", o).value));
      q.done = kg ? { r: v, w: Math.round(kg * 100) / 100 } : v;
      advance();
    };
    $("#skipSet", o).onclick = () => { stopTimer(); advance(); };
    if (isTime) {
      let startedAt = 0, base = 0;   // base: önceki çalıştırmalarda geçen sn
      const elapsed = () => base + (startedAt ? (Date.now() - startedAt) / 1000 : 0);
      const go = $("#go", o), sw = $("#sw", o), val = $("#val", o), cd = {};
      const tick = () => {
        const e = elapsed(), left = q.target - e;
        sw.textContent = fmtTime(Math.ceil(Math.max(left, 0)));
        countdownTick(Math.ceil(left), cd);
        val.value = Math.min(q.target, Math.floor(e));
        if (left <= 0) { stopTimer(); startedAt = 0; base = q.target; val.value = q.target; go.textContent = "↺ Yeniden"; beep(); }
      };
      go.onclick = () => {
        if (timer) { base = elapsed(); startedAt = 0; stopTimer(); go.textContent = "▶ Devam"; return; }
        if (base >= q.target) base = 0;
        startedAt = Date.now(); go.textContent = "⏸ Durdur";
        timer = setInterval(tick, 250); tick();
      };
    }
  };

  a.phase === "warmup" ? warm() : a.phase === "rest" && a.restEnd ? rest() : step();
}

/* ================= Hareketler ================= */
function viewLibrary(v) {
  v.innerHTML = `<input id="q" type="search" placeholder="Hareket ara…">
    <label class="row" style="margin-top:8px"><input type="checkbox" id="lf" class="chk" ${store.libFilter ? "checked" : ""}><span class="grow">Yalnızca aletlerime uygun olanlar</span></label>
    <div id="list"></div>
    <h2>Kendi hareketini ekle</h2>
    <div class="card"><input id="cn" placeholder="Hareket adı" maxlength="40" style="margin-bottom:8px"><div class="row">
    <input id="cg" placeholder="Kas grubu" maxlength="20"><select id="ct" style="width:auto"><option value="reps">Tekrar</option><option value="time">Süre</option></select></div>
    <button id="cadd" style="margin-top:8px">Ekle</button></div>`;
  const draw = () => {
    const q = $("#q", v).value.toLocaleLowerCase("tr"), list = $("#list", v); list.innerHTML = "";
    const groups = Object.create(null);
    visibleEx().filter(e => (e.name + " " + e.group).toLocaleLowerCase("tr").includes(q) && (!store.libFilter || (e.eq || []).every(x => store.profile.equipment.includes(x)))).forEach(e => (groups[e.group] = groups[e.group] || []).push(e));
    const keys = Object.keys(groups).sort((a, b) => a.localeCompare(b, "tr"));
    if (!keys.length) list.innerHTML = `<div class="mute" style="margin-top:10px">Sonuç yok.</div>`;
    keys.forEach(g => {
      list.insertAdjacentHTML("beforeend", `<h2>${esc(g)}</h2>`);
      groups[g].forEach(e => {
        const c = document.createElement("div"); c.className = "card row";
        const custom = store.custom.some(x => x.id === e.id);
        c.innerHTML = `<div class="thumb"></div><div class="grow"><b>${esc(e.name)}</b> <span class="tag">${e.type === "time" ? "süre" : "tekrar"}</span>${(e.eq || []).map(x => `<span class="tag eq">${esc(EQUIPMENT.find(q => q.id === x).name.split(" (")[0])}</span>`).join("")}<div class="mute">${esc(e.tip || "")}</div></div>${custom ? '<button class="sm danger" aria-label="Sil">Sil</button>' : ""}`;
        mountFigure(c.querySelector(".thumb"), e, 80, false);
        if (custom) c.querySelector("button").onclick = async () => {
          if (!(await ask("“" + e.name + "” listeden kaldırılsın mı? Geçmiş kayıtların korunur.", { ok: "Kaldır", danger: true }))) return;
          e.hidden = true; store.plans.forEach(p => { p.items = p.items.filter(i => i.ex !== e.id); }); save(); draw();
        };
        list.appendChild(c);
      });
    });
  };
  $("#q", v).oninput = draw;
  $("#lf", v).onchange = e => {
    store.libFilter = e.target.checked; save(); draw();
    if (store.libFilter && !store.profile.set) toast("Aletlerini Bugün → Bana program oluştur bölümünden seçebilirsin");
  };
  $("#cadd", v).onclick = () => {
    const name = $("#cn", v).value.trim(); if (!name) return info("Hareket adı yaz.");
    store.custom.push({ id: "c_" + uid(), name, group: $("#cg", v).value.trim() || "Diğer", type: $("#ct", v).value, tip: "" });
    save(); render(); toast("“" + name + "” eklendi");
  };
  draw();
}

/* ================= Geçmiş ================= */
function viewHistory(v) {
  const add = document.createElement("button"); add.className = "ghost"; add.style.width = "100%"; add.textContent = "+ Elle antrenman ekle";
  add.onclick = () => editLog(null); v.appendChild(add);
  calendarSection(v);
  if (!store.logs.length) { v.insertAdjacentHTML("beforeend", `<div class="mute">Henüz kayıtlı antrenman yok.</div>`); return; }
  const logs = store.logs.filter(l => !histDay || dayKey(l.start) === histDay).sort((a, b) => b.start - a.start);
  if (histDay) {
    v.insertAdjacentHTML("beforeend", `<div class="row" style="margin:6px 0"><b class="grow">${esc(new Date(histDay + "T12:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }))}</b><button class="sm ghost" id="hAll">Tümünü göster</button></div>`);
    $("#hAll", v).onclick = () => { histDay = null; render(); };
    if (!logs.length) v.insertAdjacentHTML("beforeend", `<div class="mute">Bu gün antrenman yok.</div>`);
  }
  logs.forEach(l => {
    const c = document.createElement("div"); c.className = "card";
    c.innerHTML = `<div class="row"><b class="grow">${esc(l.plan)}</b><span class="mute">${fmtTime(l.dur)}</span><button class="sm ghost" data-a="edit" aria-label="Kaydı düzenle">✎</button><button class="sm danger" data-a="del" aria-label="Kaydı sil">✕</button></div>
      <div class="mute">${fmtDate(l.start)} · ${new Date(l.start).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</div>
      ${l.entries.map(e => { const ex = exById(e.ex); return `<div>${esc(ex.name)}: ${e.sets.map(fmtSet).join(" / ")} ${unit(ex)}</div>`; }).join("")}`;
    c.querySelector('[data-a="edit"]').onclick = () => editLog(l);
    c.querySelector('[data-a="del"]').onclick = async () => { if (await ask("Bu kayıt silinsin mi?", { ok: "Sil", danger: true })) { store.logs = store.logs.filter(x => x.id !== l.id); save(); render(); } };
    v.appendChild(c);
  });
}

/* ================= İstatistik ================= */
function viewStats(v) {
  const logs = store.logs, days = new Set(logs.map(l => dayKey(l.start)));
  let streak = 0; const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  const last7 = new Set(); for (let i = 0; i < 7; i++) { const x = new Date(); x.setDate(x.getDate() - i); last7.add(dayKey(x)); }
  const reps = logs.reduce((n, l) => n + l.entries.reduce((m, e) => m + (exById(e.ex).type === "reps" ? e.sets.reduce((a, b) => a + setR(b), 0) : 0), 0), 0);
  const vol = Math.round(logs.reduce((n, l) => n + l.entries.reduce((m, e) => m + e.sets.reduce((a, b) => a + setR(b) * setW(b), 0), 0), 0));
  const mins = Math.round(logs.reduce((n, l) => n + (l.dur || 0), 0) / 60);
  v.innerHTML = `<div class="stats">
    <div class="card"><b>${logs.length}</b><span class="mute">Toplam antrenman</span></div>
    <div class="card"><b>${logs.filter(l => last7.has(dayKey(l.start))).length}</b><span class="mute">Son 7 günde antrenman</span></div>
    <div class="card"><b>${streak}</b><span class="mute">Gün serisi 🔥</span></div>
    <div class="card"><b>${mins}</b><span class="mute">Toplam dakika</span></div>
    <div class="card"><b>${reps.toLocaleString("tr-TR")}</b><span class="mute">Toplam tekrar</span></div>
    <div class="card"><b>${vol.toLocaleString("tr-TR")}</b><span class="mute">Toplam hacim (kg)</span></div></div>
    <h2>Kişisel rekorlar</h2><div id="prs"></div>
    <h2>Son 7 gün (dakika)</h2><div class="card" style="padding-bottom:28px"><div class="bars" id="bars"></div></div>
    <div id="pgSec"></div><div id="bodySec"></div>
    <h2>Yedek</h2><div class="mute" style="margin-bottom:6px">${store.lastBackup ? "Son yedek: " + new Date(store.lastBackup).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "Henüz yedek alınmadı."}</div><div class="row"><button class="ghost grow" id="exp">Dışa aktar</button><button class="ghost grow" id="imp">İçe aktar</button></div>
    <p class="mute">Veriler yalnızca bu cihazda saklanır. Uygulamayı silmeden önce yedek al.</p>`;
  const best = Object.create(null);
  logs.forEach(l => l.entries.forEach(e => e.sets.forEach(x => { const b = best[e.ex] = best[e.ex] || { w: 0, r: 0 }; b.w = Math.max(b.w, setW(x)); b.r = Math.max(b.r, setR(x)); })));
  const prs = $("#prs", v);
  if (!Object.keys(best).length) prs.innerHTML = `<div class="mute">Antrenman yaptıkça burada görünür.</div>`;
  Object.keys(best).sort((a, b) => exById(a).name.localeCompare(exById(b).name, "tr")).forEach(id => {
    const ex = exById(id), b = best[id];
    prs.insertAdjacentHTML("beforeend", `<div class="card row"><span class="grow">${esc(ex.name)}</span><b>${b.w ? String(b.w).replace(".", ",") + " kg" : b.r + " " + unit(ex)}</b></div>`);
  });
  const vals = [];
  for (let i = 6; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); const k = dayKey(x); vals.push([x.toLocaleDateString("tr-TR", { weekday: "short" }), Math.round(logs.filter(l => dayKey(l.start) === k).reduce((n, l) => n + (l.dur || 0), 0) / 60)]); }
  const max = Math.max(1, ...vals.map(x => x[1]));
  vals.forEach(([lbl, m]) => $("#bars", v).insertAdjacentHTML("beforeend", `<div style="height:${m / max * 100}%" title="${m} dk"><span>${esc(lbl)}</span></div>`));
  progressSection($("#pgSec", v)); bodySection($("#bodySec", v));
  $("#exp", v).onclick = () => { exportBackup(); if (!native) render(); };
  $("#imp", v).onclick = () => {
    const f = document.createElement("input"); f.type = "file"; f.accept = ".json,application/json,text/plain";
    f.onchange = async () => {
      let d;
      try { d = JSON.parse(await f.files[0].text()); if (!Array.isArray(d.logs) || !Array.isArray(d.plans)) throw 0; }
      catch (e) { return info("Geçersiz yedek dosyası."); }
      if (!(await ask(`Yedekte ${d.logs.length} antrenman ve ${d.plans.length} program var. Mevcut verilerin yerine geçsin mi?`, { ok: "Geri yükle", danger: true }))) return;
      const seen = store.seenVersion; store = normalize(d); store.seenVersion = seen; save(); render(); toast("Yedek geri yüklendi");
    };
    f.click();
  };
}
window.onNativeNotifDenied = () => info("Bildirim izni verilmedi. Telefon Ayarları → Uygulamalar → Egzersiz → Bildirimler bölümünden açabilirsin.");
/* Native: dosya kaydedildi/iptal geri bildirimi */
window.onNativeSaved = ok => { if (ok) { store.lastBackup = Date.now(); save(); if ($("#overlay").hidden) render(); } toast(ok ? "Yedek kaydedildi" : "Yedek kaydedilemedi"); };

/* ================= Yenilikler ve güncelleme ================= */
let updState = null;   // son güncelleme durumu
function nativeInfo() { try { return JSON.parse(native.getInfo()); } catch (e) { return null; } }
function updText(s) {
  if (!s) return native ? "Güncellemeler otomatik denetlenir." : "Web sürümü: yeni sürüm açılışta otomatik yüklenir.";
  return ({
    checking: "Denetleniyor…",
    downloading: "Yeni sürüm indiriliyor…",
    uptodate: "Uygulama güncel ✓",
    ready: `Sürüm ${esc(s.version || "")} indirildi. Uygulamak için “Şimdi yenile”ye dokun.`,
    apk: `Yeni uygulama sürümü (${esc(s.version || "")}) var; bu sürüm için APK'nın yeniden kurulması gerekiyor.`,
    error: "Güncelleme denetlenemedi: " + esc(s.msg || "bağlantı yok")
  })[s.state] || "";
}
function showBanner(s) {
  const b = $("#banner");
  if (s && s.state === "ready") { b.innerHTML = `<span class="grow">🎉 Yeni sürüm ${esc(s.version || "")} hazır</span><button class="sm" id="bApply">Şimdi yenile</button>`; b.hidden = false; $("#bApply").onclick = applyUpdate; }
  else if (s && s.state === "apk" && s.url) { b.innerHTML = `<span class="grow">⬇️ Yeni uygulama sürümü ${esc(s.version || "")}</span><button class="sm" id="bApk">İndir</button>`; b.hidden = false; $("#bApk").onclick = () => native.openUrl(s.url); }
  else b.hidden = true;
}
function applyUpdate() {
  if (store.active && overlayKind === "workout") { stopTimer(); }
  if (native && native.applyUpdate) native.applyUpdate(); else location.reload();
}
window.onNativeUpdate = s => {
  updState = s;
  showBanner(s);
  const el = $("#updStatus"); if (el) el.innerHTML = updText(s);
  const btn = $("#chk"); if (btn) btn.disabled = s.state === "checking" || s.state === "downloading";
};
function viewNews(v) {
  const ni = native ? nativeInfo() : null;
  v.innerHTML = `<div class="card"><div class="row"><b class="grow">Egzersiz ${esc(APP_VERSION)}</b><span class="tag">yapı ${APP_BUILD}</span></div>
      <div class="mute">${ni ? `Android uygulaması ${esc(ni.versionName)} · içerik: ${ni.source === "ota" ? "güncellemeyle indirildi" : "uygulamayla geldi"}` : "Web sürümü"}</div>
      <p id="updStatus" class="mute">${updText(updState)}</p>
      <div class="row"><button id="chk" class="grow">Güncellemeleri denetle</button>${updState && updState.state === "ready" ? '<button id="apply" class="ghost">Şimdi yenile</button>' : ""}</div></div>
    <h2>Değişiklik geçmişi</h2>
    ${CHANGELOG.map((c, i) => `<div class="card"><div class="row"><b class="grow">${esc(c.v)}${i === 0 ? ' <span class="tag new">yeni</span>' : ""}</b><span class="mute">${new Date(c.date).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}</span></div>
      <ul>${c.items.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}`;
  $("#chk", v).onclick = checkUpdates;
  if ($("#apply", v)) $("#apply", v).onclick = applyUpdate;
  if (store.seenVersion !== APP_VERSION) { store.seenVersion = APP_VERSION; save(); updateTabDot(); }
}
async function checkUpdates() {
  if (native && native.checkUpdate) return native.checkUpdate(true);
  window.onNativeUpdate({ state: "checking" });
  try {
    const reg = "serviceWorker" in navigator && await navigator.serviceWorker.getRegistration();
    if (!reg) return window.onNativeUpdate({ state: "uptodate" });
    await reg.update();
    window.onNativeUpdate(reg.installing || reg.waiting ? { state: "ready", version: "" } : { state: "uptodate" });
  } catch (e) { window.onNativeUpdate({ state: "error", msg: "bağlantı yok" }); }
}

/* ================= Android geri tuşu ================= */
window.onAndroidBack = () => {
  if (dialogClose) { dialogClose(false); return true; }
  if (!$("#overlay").hidden) { overlayKind === "workout" ? pauseWorkout() : closeOverlay(); render(); return true; }
  if (tab !== "today") { setTab("today"); return true; }
  return false;
};

/* ================= Başlangıç ================= */
render();
syncNative();
checkReminder();
setInterval(checkReminder, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { checkReminder(); if (tab === "today" && $("#overlay").hidden) render(); } });
if (native && native.checkUpdate) native.checkUpdate(false);          // sessiz otomatik denetim
else if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  const hadController = !!navigator.serviceWorker.controller;   // ilk kurulumda bant gösterme
  navigator.serviceWorker.register("sw.js").then(reg => {
    reg.addEventListener("updatefound", () => {
      const nw = reg.installing;
      nw && nw.addEventListener("statechange", () => { if (nw.state === "activated" && hadController) window.onNativeUpdate({ state: "ready", version: "" }); });
    });
  }).catch(() => {});
}
