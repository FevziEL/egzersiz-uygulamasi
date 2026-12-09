"use strict";
/* Program oluşturucu: alet + seviye + haftalık gün → program günleri.
   Dayanak (özet):
   - ACSM 2009 "Progression Models in Resistance Training": başlangıç 2–3 gün/hafta, 8–12 tekrar;
     orta 3–4 gün; ileri 4–5 gün, daha ağır yük ve daha yüksek hacim.
   - r/bodyweightfitness Recommended Routine: tüm vücut; squat, itme, çekme, kalça menteşesi ve
     karın hareketleri; 3 set, ~90 sn dinlenme; "en zor yapabildiğin varyasyon".
   - Yaygın bölünmeler: orta seviyede üst/alt (4 gün), ileri seviyede üst/alt + itme/çekme/bacak (5–6 gün). */

const LEVELS = [
  null,
  { id: 1, name: "Başlangıç", desc: "Yeni başlıyorsun ya da uzun aradan sonra dönüyorsun.", days: [2, 3], rest: 75 },
  { id: 2, name: "Orta", desc: "En az ~6 aydır düzenli çalışıyorsun.", days: [3, 4], rest: 90 },
  { id: 3, name: "İleri", desc: "Yıllardır düzenli ve ağır çalışıyorsun.", days: [4, 5, 6], rest: 120 }
];

/* Slot → kabul edilen kalıplar (öncelik sırasıyla; ilk boş kalırsa sonrakine düşer) */
const SLOTS = {
  squat: ["squat", "lunge"], hinge: ["hinge", "glute"], lunge: ["lunge", "squat"], glute: ["glute", "hinge"], calf: ["calf"],
  push_h: ["push_h"], push_v: ["push_v", "push_h"], push_inc: ["push_inc", "push_h"],
  pull_h: ["pull_h", "pull_v", "back"], pull_v: ["pull_v", "pull_h", "back"],
  shoulder: ["shoulder", "rear", "push_v"], rear: ["rear", "back", "pull_h"],
  bicep: ["bicep", "pull_h"], tricep: ["tricep", "push_inc"], core: ["core"], cardio: ["cardio"]
};
/* Gün şablonları: [slot, ana hareket mi?] */
const DAYS = {
  fbA: { name: "Tüm Vücut A", slots: [["squat", 1], ["push_h", 1], ["pull_v", 1], ["hinge"], ["core"]] },
  fbB: { name: "Tüm Vücut B", slots: [["lunge", 1], ["push_v", 1], ["pull_h", 1], ["glute"], ["core"]] },
  fbC: { name: "Tüm Vücut C", slots: [["squat", 1], ["push_inc", 1], ["pull_h", 1], ["lunge"], ["bicep"], ["core"]] },
  upA: { name: "Üst Vücut A", slots: [["push_h", 1], ["pull_h", 1], ["push_v"], ["pull_v"], ["bicep"], ["tricep"]] },
  upB: { name: "Üst Vücut B", slots: [["push_v", 1], ["pull_v", 1], ["push_inc"], ["pull_h"], ["rear"], ["core"]] },
  loA: { name: "Alt Vücut A", slots: [["squat", 1], ["hinge", 1], ["lunge"], ["calf"], ["core"]] },
  loB: { name: "Alt Vücut B", slots: [["hinge", 1], ["squat", 1], ["lunge"], ["glute"], ["core"]] },
  push: { name: "İtme", slots: [["push_h", 1], ["push_v", 1], ["push_inc"], ["shoulder"], ["tricep"]] },
  pull: { name: "Çekme", slots: [["pull_v", 1], ["pull_h", 1], ["pull_h"], ["rear"], ["bicep"], ["core"]] },
  legs: { name: "Bacak", slots: [["squat", 1], ["hinge", 1], ["lunge"], ["glute"], ["calf"], ["core"]] }
};
/* Seviye ve gün sayısına göre bölünme */
const SPLITS = {
  "1-2": { days: ["fbA", "fbB"], plan: "Haftada 2 gün, aralarında en az 1 gün dinlenme: ör. Pzt Tüm Vücut A · Per Tüm Vücut B." },
  "1-3": { days: ["fbA", "fbB"], plan: "Pzt · Çar · Cum: A, B, A; sonraki hafta B, A, B. Günler arasında 1 gün dinlen." },
  "2-3": { days: ["fbA", "fbB", "fbC"], plan: "Pzt A · Çar B · Cum C." },
  "2-4": { days: ["upA", "loA", "upB", "loB"], plan: "Pzt Üst A · Sal Alt A · Per Üst B · Cum Alt B." },
  "3-4": { days: ["upA", "loA", "upB", "loB"], plan: "Pzt Üst A · Sal Alt A · Per Üst B · Cum Alt B." },
  "3-5": { days: ["upA", "loA", "push", "pull", "legs"], plan: "Pzt Üst · Sal Alt · Per İtme · Cum Çekme · Cmt Bacak." },
  "3-6": { days: ["push", "pull", "legs", "push", "pull", "legs"], plan: "Pzt–Cmt: İtme, Çekme, Bacak, İtme, Çekme, Bacak; Pazar dinlenme." }
};

/* Seviyeye göre hacim: ana / yardımcı / karın */
const VOLUME = {
  1: { main: [3, 10], acc: [2, 12], core: [2, 12], timeMul: 1 },
  2: { main: [3, 8], acc: [3, 12], core: [3, 15], timeMul: 1.3 },
  3: { main: [4, 6], acc: [3, 10], core: [3, 15], timeMul: 1.6 }
};

function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const loadRank = ex => ex.eq.includes("bb") ? 3 : (ex.eq.includes("db") || ex.eq.includes("kb") || ex.eq.includes("bar") || ex.eq.includes("dip")) ? 2 : ex.eq.includes("band") ? 1 : 0;
const hasEq = (ex, owned) => ex.eq.every(e => owned.includes(e));

function pickExercise(slot, main, level, owned, used, dayUsed, rand) {
  for (const pat of SLOTS[slot]) {
    const pool = EXERCISES.filter(ex => ex.p.includes(pat) && hasEq(ex, owned) && !dayUsed.has(ex.id));
    if (!pool.length) continue;
    const scored = pool.map(ex => {
      const [lo, hi] = ex.lv, fit = level >= lo && level <= hi ? 3 : (level === lo - 1 || level === hi + 1) ? 0 : -6;
      let s = fit + rand() * 1.5 - (used.get(ex.id) || 0) * 2.5;
      s += loadRank(ex) * (level === 1 ? 0.4 : main ? 1.2 : 0.6);
      if (ex.p[0] === pat) s += 0.5;   // kalıbın birincil hareketi
      if (ex.lv[1] === level || ex.lv[0] === level) s += 0.6;   // tam bu seviye için olan varyasyon
      return [s, ex];
    }).sort((a, b) => b[0] - a[0]);
    if (scored[0][0] > -4) return scored[0][1];
  }
  return null;
}

function targetFor(ex, role, level) {
  const v = VOLUME[level][role];
  if (ex.type === "time") { const t = Math.round(((ex.sec || 30) * VOLUME[level].timeMul) / 5) * 5; return [v[0], ex.sec >= 300 ? ex.sec : t]; }
  let reps = v[1];
  if (loadRank(ex) === 0) {   // yüksüz harekette yoğunluk tekrar sayısıyla sağlanır
    const leg = ["squat", "lunge", "hinge", "glute", "calf"].some(x => ex.p.includes(x));
    reps = Math.max(reps, leg ? [0, 12, 15, 15][level] : [0, 10, 12, 12][level]);
  }
  return [v[0], ex.cap ? Math.min(reps, ex.cap) : reps];
}

/* profile: {equipment:[...], level:1-3, days:n}  →  {plans:[{name, items, rest, note}], plan, level} */
function generateProgram(profile, seed) {
  const level = profile.level, owned = profile.equipment || [];
  const days = LEVELS[level].days.includes(profile.days) ? profile.days : LEVELS[level].days[LEVELS[level].days.length - 1];
  const split = SPLITS[level + "-" + days], rand = rng(seed), used = new Map(), seen = {};
  const plans = split.days.map(key => {
    const d = DAYS[key], dayUsed = new Set();
    seen[key] = (seen[key] || 0) + 1;
    const items = [];
    d.slots.forEach(([slot, main]) => {
      const ex = pickExercise(slot, !!main, level, owned, used, dayUsed, rand);
      if (!ex) return;
      dayUsed.add(ex.id); used.set(ex.id, (used.get(ex.id) || 0) + 1);
      const [sets, target] = targetFor(ex, slot === "core" ? "core" : main ? "main" : "acc", level);
      items.push({ ex: ex.id, sets, target });
    });
    for (const extra of ["core", "cardio", "core"]) {   // az hareketli günü tamamla
      if (items.length >= 4) break;
      const ex = pickExercise(extra, false, level, owned, used, dayUsed, rand);
      if (!ex) continue;
      dayUsed.add(ex.id); used.set(ex.id, (used.get(ex.id) || 0) + 1);
      const [sets, target] = targetFor(ex, "core", level);
      items.push({ ex: ex.id, sets, target });
    }
    const suffix = split.days.filter(k => k === key).length > 1 ? " " + "AB"[seen[key] - 1] : "";
    return { name: LEVELS[level].name + " · " + d.name + suffix, items, rest: LEVELS[level].rest };
  });
  return { plans, plan: split.plan, level, days };
}
