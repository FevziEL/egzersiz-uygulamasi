#!/usr/bin/env python3
"""Web paketinin sürüm bildirimini (update.json) üretir ve sw.js önbellek adını günceller.
Kullanım: version.js içinde APP_VERSION / APP_BUILD'i artır, sonra:  python3 tools/release.py
update.json'u main'e (varsayılan dala) push'lamak, kurulu uygulamalara güncellemeyi dağıtır."""
import hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["index.html", "style.css", "app.js", "exercises.js", "generator.js", "figures.js", "extras.js", "version.js",
         "manifest.json", "icons/icon.svg", "migrate.html"]
REPO = "FevziEL/egzersiz-uygulamasi"

src = open(os.path.join(ROOT, "version.js"), encoding="utf-8").read()
def val(name):
    m = re.search(r"const\s+%s\s*=\s*\"?([^\";]+)\"?\s*;" % name, src)
    if not m: sys.exit("version.js içinde %s bulunamadı" % name)
    return m.group(1)
version, build, min_apk = val("APP_VERSION"), int(val("APP_BUILD")), int(val("MIN_APK"))
gradle = open(os.path.join(ROOT, "android/app/build.gradle"), encoding="utf-8").read()
apk_code = int(re.search(r"versionCode\s+(\d+)", gradle).group(1))
apk_name = re.search(r'versionName\s+"([^"]+)"', gradle).group(1)
if min_apk > apk_code:
    sys.exit("MIN_APK (%d) build.gradle versionCode'dan (%d) büyük olamaz" % (min_apk, apk_code))

files = {}
for f in FILES:
    with open(os.path.join(ROOT, f), "rb") as fh:
        files[f] = hashlib.sha256(fh.read()).hexdigest()
manifest = {
    "version": version, "build": build, "minApk": min_apk, "files": files,
    "apk": {"versionCode": apk_code, "versionName": apk_name,
            "url": "https://github.com/%s/releases/latest/download/Egzersiz.apk" % REPO},
}
with open(os.path.join(ROOT, "update.json"), "w", encoding="utf-8") as fh:
    json.dump(manifest, fh, ensure_ascii=False, indent=1); fh.write("\n")

sw = os.path.join(ROOT, "sw.js"); s = open(sw, encoding="utf-8").read()
s = re.sub(r'const CACHE = "[^"]*";', 'const CACHE = "egzersiz-%s-%d";' % (version, build), s)
open(sw, "w", encoding="utf-8").write(s)
print("update.json yazıldı: sürüm %s, yapı %d, %d dosya, APK %s (%d)" % (version, build, len(files), apk_name, apk_code))
