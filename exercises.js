/* Hareket kütüphanesi.
   type: "reps" (tekrar) | "time" (süre, sn)   p: hareket kalıpları (program oluşturucu için)
   eq: gereken aletler (hepsi gerekli; boş = vücut ağırlığı)   lv: [en düşük, en yüksek] uygun seviye (1 başlangıç, 2 orta, 3 ileri)
   cap: en fazla tekrar (zor vücut ağırlığı hareketleri)   sec: süreli hareketin başlangıç süresi
   ÖNEMLİ: id'ler kayıtlarda saklanır; mevcut id'leri değiştirme. */
const EQUIPMENT = [
  { id: "db", name: "Dumbbell", icon: "🏋️" },
  { id: "kb", name: "Kettlebell", icon: "🔔" },
  { id: "bb", name: "Halter (bar + plaka + sehpa)", icon: "🏋️‍♂️" },
  { id: "bench", name: "Bench / sağlam sehpa", icon: "🛋️" },
  { id: "bar", name: "Barfiks barı", icon: "➖" },
  { id: "band", name: "Direnç bandı", icon: "🎗️" },
  { id: "dip", name: "Paralel bar / dips istasyonu", icon: "🅿️" }
];

const EXERCISES = [
  /* ---- Vücut ağırlığı ---- */
  { id: "squat", name: "Squat", group: "Bacak", type: "reps", p: ["squat"], eq: [], lv: [1, 2], tip: "Dizler ayak ucu yönünde, topuklar yerde, göğüs dik." },
  { id: "lunge", name: "Lunge", group: "Bacak", type: "reps", p: ["lunge"], eq: [], lv: [1, 2], tip: "Adım at, arka diz yere yaklaşsın; her bacak için say." },
  { id: "bulgarian", name: "Bulgar Split Squat", group: "Bacak", type: "reps", p: ["lunge"], eq: [], lv: [2, 3], tip: "Arka ayak sandalyede; ön dizini kontrol et. Her bacak için say." },
  { id: "glute", name: "Kalça Köprüsü", group: "Kalça", type: "reps", p: ["glute"], eq: [], lv: [1, 2], tip: "Kalçayı yukarıda 1 sn sık, beli kavisleme." },
  { id: "singlehinge", name: "Tek Bacak RDL", group: "Kalça", type: "reps", p: ["hinge"], eq: [], lv: [1, 2], tip: "Sırt düz, kalçadan eğil; denge için duvara dokunabilirsin." },
  { id: "calf", name: "Baldır Kaldırma", group: "Bacak", type: "reps", p: ["calf"], eq: [], lv: [1, 3], tip: "Parmak ucunda yüksel, yavaş in." },
  { id: "wallsit", name: "Duvar Oturuşu", group: "Bacak", type: "time", p: ["extra"], eq: [], lv: [1, 2], sec: 40, tip: "Dizler 90 derece, sırt duvarda." },
  { id: "inclinepush", name: "Eğimli Şınav", group: "Göğüs", type: "reps", p: ["push_h"], eq: [], lv: [1, 1], tip: "Eller masa/tezgâh kenarında; vücut düz bir çizgi." },
  { id: "kneepush", name: "Dizüstü Şınav", group: "Göğüs", type: "reps", p: ["push_h"], eq: [], lv: [1, 1], tip: "Dizler yerde, kalça düşmesin." },
  { id: "pushup", name: "Şınav", group: "Göğüs", type: "reps", p: ["push_h", "push_inc"], eq: [], lv: [1, 3], tip: "Vücudu düz tut, göğüs yere yaklaşsın." },
  { id: "diamond", name: "Elmas Şınav", group: "Kol", type: "reps", p: ["tricep", "push_inc"], eq: [], lv: [2, 3], cap: 15, tip: "Eller göğüs altında elmas şeklinde." },
  { id: "pikepush", name: "Pike Şınav", group: "Omuz", type: "reps", p: ["push_v"], eq: [], lv: [1, 3], cap: 12, tip: "Kalça yukarıda ters V; baş ellerin arasına insin." },
  { id: "benchdips", name: "Sandalye Dips", group: "Kol", type: "reps", p: ["tricep"], eq: [], lv: [1, 2], tip: "Eller sandalyede, omuzlar kulaktan uzak." },
  { id: "tablerow", name: "Masa Altı Kürek", group: "Sırt", type: "reps", p: ["pull_h"], eq: [], lv: [1, 3], cap: 12, tip: "Yalnızca devrilmeyecek sağlam bir masa kullan; göğsü masaya çek." },
  { id: "superman", name: "Süpermen", group: "Sırt", type: "reps", p: ["back"], eq: [], lv: [1, 2], tip: "Yüzüstü; kol ve bacakları birlikte kaldır, 2 sn tut." },
  { id: "snowangel", name: "Yüzüstü Kol Açma", group: "Sırt", type: "reps", p: ["rear", "back"], eq: [], lv: [1, 2], tip: "Yüzüstü, kollar yerden kalkık; yay çizerek baş üstüne taşı." },
  { id: "crunch", name: "Mekik", group: "Karın", type: "reps", p: ["core"], eq: [], lv: [1, 2], tip: "Boynu çekme, karınla kalk." },
  { id: "legraise", name: "Bacak Kaldırma", group: "Karın", type: "reps", p: ["core"], eq: [], lv: [1, 3], tip: "Bel yerden kopmasın." },
  { id: "deadbug", name: "Dead Bug", group: "Karın", type: "reps", p: ["core"], eq: [], lv: [1, 2], tip: "Bel yere yapışık; karşı kol ve bacağı yavaşça uzat." },
  { id: "birddog", name: "Bird Dog", group: "Karın", type: "reps", p: ["core"], eq: [], lv: [1, 1], tip: "Dört ayak üstünde karşı kol-bacağı uzat, 2 sn tut." },
  { id: "plank", name: "Plank", group: "Karın", type: "time", p: ["core"], eq: [], lv: [1, 3], sec: 30, tip: "Baştan topuğa düz çizgi." },
  { id: "sideplank", name: "Yan Plank", group: "Karın", type: "time", p: ["core"], eq: [], lv: [1, 3], sec: 25, tip: "Kalça düşmesin; her taraf için." },
  { id: "mountain", name: "Dağcı", group: "Kardiyo", type: "time", p: ["core", "cardio"], eq: [], lv: [2, 3], sec: 30, tip: "Plank duruşunda dizleri hızlıca göğse çek." },
  { id: "burpee", name: "Burpee", group: "Kardiyo", type: "reps", p: ["cardio"], eq: [], lv: [2, 3], cap: 15, tip: "Akıcı tempo, nefesi düzenle." },
  { id: "jacks", name: "Jumping Jack", group: "Kardiyo", type: "time", p: ["cardio"], eq: [], lv: [1, 2], sec: 40, tip: "Hafif zıpla, tempoyu koru." },
  { id: "highknee", name: "Yüksek Diz Çekme", group: "Kardiyo", type: "time", p: ["cardio"], eq: [], lv: [1, 3], sec: 30, tip: "Dizleri kalça hizasına çıkar." },
  { id: "run", name: "Koşu", group: "Kardiyo", type: "time", p: ["extra"], eq: [], lv: [1, 3], sec: 600, tip: "Konuşabileceğin tempoda." },
  /* ---- Barfiks barı / paralel bar ---- */
  { id: "negpull", name: "Negatif Barfiks", group: "Sırt", type: "reps", p: ["pull_v"], eq: ["bar"], lv: [1, 1], cap: 5, tip: "Sandalyeyle yukarı çık, 3–5 sn'de yavaşça in." },
  { id: "pullup", name: "Barfiks", group: "Sırt", type: "reps", p: ["pull_v"], eq: ["bar"], lv: [2, 3], cap: 8, tip: "Çeneyi bara kadar çek, kontrollü in." },
  { id: "chinup", name: "Ters Tutuş Barfiks", group: "Sırt", type: "reps", p: ["pull_v", "bicep"], eq: ["bar"], lv: [2, 3], cap: 8, tip: "Avuçlar sana dönük; göğsü bara yaklaştır." },
  { id: "hangknee", name: "Asılı Diz Çekme", group: "Karın", type: "reps", p: ["core"], eq: ["bar"], lv: [2, 3], cap: 15, tip: "Sallanmadan dizleri göğse çek." },
  { id: "dips", name: "Dips", group: "Kol", type: "reps", p: ["tricep", "push_inc"], eq: ["dip"], lv: [2, 3], cap: 12, tip: "Omuzları kulaktan uzak tut, dirsekler 90°'ye insin." },
  /* ---- Dumbbell ---- */
  { id: "gobletdb", name: "Goblet Squat (dumbbell)", group: "Bacak", type: "reps", p: ["squat"], eq: ["db"], lv: [1, 3], tip: "Dumbbell göğüste, dirsekler dizlerin içinden geçsin." },
  { id: "dbrdl", name: "Dumbbell Romanian Deadlift", group: "Kalça", type: "reps", p: ["hinge"], eq: ["db"], lv: [1, 3], tip: "Dizler hafif bükük, kalçayı geri it; sırt düz." },
  { id: "dblunge", name: "Dumbbell Lunge", group: "Bacak", type: "reps", p: ["lunge"], eq: ["db"], lv: [2, 3], tip: "Dumbbell'lar yanlarda; her bacak için say." },
  { id: "dbpress", name: "Dumbbell Bench Press", group: "Göğüs", type: "reps", p: ["push_h"], eq: ["db", "bench"], lv: [1, 3], tip: "Kürek kemiklerini sık, dumbbell'ları göğüs hizasına indir." },
  { id: "dbfloor", name: "Dumbbell Yer Press", group: "Göğüs", type: "reps", p: ["push_h"], eq: ["db"], lv: [1, 3], tip: "Sırtüstü yerde; dirsekler yere değince it." },
  { id: "dbincline", name: "Eğimli Dumbbell Press", group: "Göğüs", type: "reps", p: ["push_inc"], eq: ["db", "bench"], lv: [2, 3], tip: "Sehpa ~30°; üst göğse doğru it." },
  { id: "shoulder", name: "Dumbbell Omuz Press", group: "Omuz", type: "reps", p: ["push_v"], eq: ["db"], lv: [1, 3], tip: "Beli kavisleme, kolları tam uzat." },
  { id: "row", name: "Dumbbell Kürek", group: "Sırt", type: "reps", p: ["pull_h"], eq: ["db"], lv: [1, 3], tip: "Dirseği gövdeye yakın, kalçaya doğru çek." },
  { id: "dbpullover", name: "Dumbbell Pullover", group: "Sırt", type: "reps", p: ["pull_v"], eq: ["db", "bench"], lv: [2, 3], tip: "Kollar hafif bükük; dumbbell'ı baş arkasından göğse getir." },
  { id: "lateral", name: "Yana Kaldırma", group: "Omuz", type: "reps", p: ["shoulder"], eq: ["db"], lv: [2, 3], tip: "Hafif ağırlık; dirsekler omuz hizasına kadar." },
  { id: "reardelt", name: "Eğilerek Arka Omuz", group: "Omuz", type: "reps", p: ["rear"], eq: ["db"], lv: [2, 3], tip: "Öne eğil, kolları yana aç; kürek kemiklerini sık." },
  { id: "curl", name: "Biceps Curl", group: "Kol", type: "reps", p: ["bicep"], eq: ["db"], lv: [1, 3], tip: "Dirsekler sabit, sallanma yok." },
  { id: "hammer", name: "Çekiç Curl", group: "Kol", type: "reps", p: ["bicep"], eq: ["db"], lv: [2, 3], tip: "Avuçlar birbirine dönük." },
  { id: "dbext", name: "Dumbbell Triceps Uzatma", group: "Kol", type: "reps", p: ["tricep"], eq: ["db"], lv: [1, 3], tip: "Dirsekler kulak yanında sabit." },
  { id: "dbhip", name: "Dumbbell Hip Thrust", group: "Kalça", type: "reps", p: ["glute"], eq: ["db", "bench"], lv: [2, 3], tip: "Sırt sehpada, dumbbell kalçada; tepede 1 sn sık." },
  { id: "dbcalf", name: "Tek Bacak Dumbbell Baldır", group: "Bacak", type: "reps", p: ["calf"], eq: ["db"], lv: [2, 3], tip: "Basamak kenarında tam açıklıkta çalış." },
  { id: "farmer", name: "Çiftçi Yürüyüşü", group: "Karın", type: "time", p: ["core"], eq: ["db"], lv: [2, 3], sec: 40, tip: "Ağır dumbbell'lar yanlarda, dik yürü." },
  /* ---- Kettlebell ---- */
  { id: "kbgoblet", name: "Kettlebell Goblet Squat", group: "Bacak", type: "reps", p: ["squat"], eq: ["kb"], lv: [1, 3], tip: "Kettlebell göğüste, topuklar yerde." },
  { id: "kbdl", name: "Kettlebell Deadlift", group: "Kalça", type: "reps", p: ["hinge"], eq: ["kb"], lv: [1, 2], tip: "Kettlebell ayakların arasında; kalçadan menteşe." },
  { id: "kbswing", name: "Kettlebell Swing", group: "Kalça", type: "reps", p: ["hinge"], eq: ["kb"], lv: [2, 3], cap: 20, tip: "Güç kalçadan gelir; kollar sadece yönlendirir." },
  { id: "kblunge", name: "Kettlebell Ters Lunge", group: "Bacak", type: "reps", p: ["lunge"], eq: ["kb"], lv: [2, 3], tip: "Geriye adım, gövde dik; her bacak için say." },
  { id: "kbrow", name: "Kettlebell Kürek", group: "Sırt", type: "reps", p: ["pull_h"], eq: ["kb"], lv: [1, 3], tip: "Destekli eğil, dirseği kalçaya çek." },
  { id: "kbpress", name: "Kettlebell Omuz Press", group: "Omuz", type: "reps", p: ["push_v"], eq: ["kb"], lv: [2, 3], tip: "Raf pozisyonundan baş üstüne, karın sıkı." },
  { id: "kbtgu", name: "Türk Kalkışı", group: "Karın", type: "reps", p: ["core"], eq: ["kb"], lv: [3, 3], cap: 3, tip: "Yavaş ve kontrollü; gözler kettlebell'de. Her taraf için." },
  /* ---- Halter ---- */
  { id: "bbsquat", name: "Halter Squat", group: "Bacak", type: "reps", p: ["squat"], eq: ["bb"], lv: [2, 3], tip: "Sehpada güvenlik pimlerini ayarla; kalça diz hizasına insin." },
  { id: "deadlift", name: "Deadlift", group: "Kalça", type: "reps", p: ["hinge"], eq: ["bb"], lv: [2, 3], cap: 8, tip: "Bar bacağa yakın, sırt nötr; yerden itilerek kalk." },
  { id: "bbrdl", name: "Halter Romanian Deadlift", group: "Kalça", type: "reps", p: ["hinge"], eq: ["bb"], lv: [2, 3], tip: "Bar uyluk boyunca insin, hamstring gerilimini hisset." },
  { id: "bbbench", name: "Bench Press", group: "Göğüs", type: "reps", p: ["push_h"], eq: ["bb", "bench"], lv: [2, 3], tip: "Güvenlik pimleri ya da yardımcı ile çalış." },
  { id: "ohp", name: "Ayakta Halter Omuz Press", group: "Omuz", type: "reps", p: ["push_v"], eq: ["bb"], lv: [2, 3], tip: "Kalça ve karın sıkı, bar yüzüne yakın yükselsin." },
  { id: "bbrow", name: "Halter Kürek", group: "Sırt", type: "reps", p: ["pull_h"], eq: ["bb"], lv: [2, 3], tip: "Gövde ~45°; barı göbeğe çek." },
  { id: "hipthrust", name: "Halter Hip Thrust", group: "Kalça", type: "reps", p: ["glute"], eq: ["bb", "bench"], lv: [3, 3], tip: "Bar pedli olsun; tepede kalçayı sık." },
  { id: "bbcurl", name: "Halter Curl", group: "Kol", type: "reps", p: ["bicep"], eq: ["bb"], lv: [2, 3], tip: "Dirsekler gövdeye yakın." },
  /* ---- Direnç bandı ---- */
  { id: "bandrow", name: "Bantla Kürek", group: "Sırt", type: "reps", p: ["pull_h"], eq: ["band"], lv: [1, 3], tip: "Bandı kapıya ya da ayağa sabitle; kürekleri sık." },
  { id: "bandpulldown", name: "Bantla Lat Çekiş", group: "Sırt", type: "reps", p: ["pull_v"], eq: ["band"], lv: [1, 2], tip: "Bant yukarıda sabit; dirsekleri kaburgaya çek." },
  { id: "bandpullapart", name: "Bant Açma", group: "Omuz", type: "reps", p: ["rear"], eq: ["band"], lv: [1, 3], tip: "Kollar düz, bandı göğüs hizasında aç." },
  { id: "bandpress", name: "Bantla Göğüs Press", group: "Göğüs", type: "reps", p: ["push_h"], eq: ["band"], lv: [1, 2], tip: "Bant sırtının arkasından; öne doğru it." },
  { id: "bandcurl", name: "Bantla Curl", group: "Kol", type: "reps", p: ["bicep"], eq: ["band"], lv: [1, 2], tip: "Bandın üstüne bas, dirsekler sabit." },
  { id: "bandpushdown", name: "Bantla Triceps İtiş", group: "Kol", type: "reps", p: ["tricep"], eq: ["band"], lv: [1, 2], tip: "Bant yukarıda; kolları aşağı tam uzat." },
  { id: "bandgm", name: "Bantla Good Morning", group: "Kalça", type: "reps", p: ["hinge"], eq: ["band"], lv: [1, 2], tip: "Bant ayak altı ve ensede; kalçadan eğil." }
];

// Hazır programlar: [hareket id, set, hedef (tekrar ya da saniye)]
const TEMPLATES = [
  { name: "Tüm Vücut (Başlangıç)", items: [["squat",3,12],["pushup",3,10],["row",3,12],["plank",3,30]] },
  { name: "Üst Vücut", items: [["pushup",4,12],["pullup",3,6],["shoulder",3,10],["curl",3,12],["dips",3,10]] },
  { name: "Alt Vücut", items: [["squat",4,15],["lunge",3,12],["glute",3,15],["calf",3,20],["wallsit",3,40]] },
  { name: "Karın & Kardiyo", items: [["crunch",3,20],["legraise",3,12],["plank",3,45],["jacks",3,40],["burpee",3,10]] }
];
