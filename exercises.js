// Hareket kütüphanesi. type: "reps" (tekrar) | "time" (süre, saniye)
const EXERCISES = [
  { id: "pushup", name: "Şınav", group: "Göğüs", type: "reps", tip: "Vücudu düz tut, göğüs yere yaklaşsın." },
  { id: "diamond", name: "Elmas Şınav", group: "Triceps", type: "reps", tip: "Eller göğüs altında elmas şeklinde." },
  { id: "pullup", name: "Barfiks", group: "Sırt", type: "reps", tip: "Çeneyi bara kadar çek, kontrollü in." },
  { id: "row", name: "Dumbbell Kürek", group: "Sırt", type: "reps", tip: "Dirseği gövdeye yakın çek." },
  { id: "squat", name: "Squat", group: "Bacak", type: "reps", tip: "Dizler ayak ucunu geçmesin, topuklar yerde." },
  { id: "lunge", name: "Lunge", group: "Bacak", type: "reps", tip: "Adım at, arka diz yere yaklaşsın." },
  { id: "glute", name: "Kalça Köprüsü", group: "Bacak", type: "reps", tip: "Kalçayı yukarıda 1 sn sık." },
  { id: "calf", name: "Baldır Kaldırma", group: "Bacak", type: "reps", tip: "Parmak ucunda yüksel, yavaş in." },
  { id: "shoulder", name: "Omuz Press", group: "Omuz", type: "reps", tip: "Beli kavisleme, kolları tam uzat." },
  { id: "curl", name: "Biceps Curl", group: "Kol", type: "reps", tip: "Dirsekler sabit, sallanma yok." },
  { id: "dips", name: "Dips", group: "Triceps", type: "reps", tip: "Omuzları kulaktan uzak tut." },
  { id: "crunch", name: "Mekik", group: "Karın", type: "reps", tip: "Boynu çekme, karınla kalk." },
  { id: "legraise", name: "Bacak Kaldırma", group: "Karın", type: "reps", tip: "Bel yerden kopmasın." },
  { id: "burpee", name: "Burpee", group: "Kardiyo", type: "reps", tip: "Akıcı tempo, nefesi düzenle." },
  { id: "plank", name: "Plank", group: "Karın", type: "time", tip: "Baştan topuğa düz çizgi." },
  { id: "sideplank", name: "Yan Plank", group: "Karın", type: "time", tip: "Kalça düşmesin." },
  { id: "wallsit", name: "Duvar Oturuşu", group: "Bacak", type: "time", tip: "Dizler 90 derece." },
  { id: "jacks", name: "Jumping Jack", group: "Kardiyo", type: "time", tip: "Hafif zıpla, tempoyu koru." },
  { id: "highknee", name: "Yüksek Diz Çekme", group: "Kardiyo", type: "time", tip: "Dizleri kalça hizasına çıkar." },
  { id: "run", name: "Koşu", group: "Kardiyo", type: "time", tip: "Konuşabileceğin tempoda." }
];

// Hazır programlar: [hareket id, set, hedef (tekrar ya da saniye)]
const TEMPLATES = [
  { name: "Tüm Vücut (Başlangıç)", items: [["squat",3,12],["pushup",3,10],["row",3,12],["plank",3,30]] },
  { name: "Üst Vücut", items: [["pushup",4,12],["pullup",3,6],["shoulder",3,10],["curl",3,12],["dips",3,10]] },
  { name: "Alt Vücut", items: [["squat",4,15],["lunge",3,12],["glute",3,15],["calf",3,20],["wallsit",3,40]] },
  { name: "Karın & Kardiyo", items: [["crunch",3,20],["legraise",3,12],["plank",3,45],["jacks",3,40],["burpee",3,10]] }
];
