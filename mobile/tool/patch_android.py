#!/usr/bin/env python3
"""`flutter create` yaratgan android/ papkasini shu ilovaga moslaydi:
ruxsatlar, nom, fon xizmati, release imzosi, desugaring, ikonka.
Ishlatish: python3 tool/patch_android.py   (mobile/ papkasidan)"""
import os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
APP = os.path.join(ROOT, 'android', 'app')


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def write(p, s):
    with open(p, 'w', encoding='utf-8') as f:
        f.write(s)


# ---------- AndroidManifest.xml ----------
mp = os.path.join(APP, 'src', 'main', 'AndroidManifest.xml')
m = read(mp)
if 'xmlns:tools' not in m:
    m = m.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ', 1)
perms = [
    'android.permission.INTERNET',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.READ_MEDIA_AUDIO',
    'android.permission.READ_EXTERNAL_STORAGE',
]
add = ''.join(f'    <uses-permission android:name="{p}"/>\n' for p in perms if p not in m)
m = re.sub(r'(<manifest[^>]*>\s*\n)', lambda x: x.group(1) + add, m, count=1)
m = re.sub(r'android:label="[^"]*"', 'android:label="Aqcham CRM"', m, count=1)
service = (
    '        <service android:name="id.flutter.flutter_background_service.BackgroundService"\n'
    '            android:foregroundServiceType="dataSync"\n'
    '            android:exported="true"\n'
    '            tools:replace="android:exported,android:foregroundServiceType"/>\n'
)
if 'flutter_background_service.BackgroundService' not in m:
    m = m.replace('</application>', service + '    </application>', 1)
# tel: havolalarini ochish uchun (url_launcher, Android 11+)
if '<queries>' not in m:
    m = m.replace('</manifest>', '    <queries>\n        <intent>\n            <action android:name="android.intent.action.DIAL"/>\n            <data android:scheme="tel"/>\n        </intent>\n    </queries>\n</manifest>', 1)
write(mp, m)

# ---------- app/build.gradle (Groovy) yoki build.gradle.kts ----------
gp = os.path.join(APP, 'build.gradle')
if not os.path.exists(gp):
    sys.exit('android/app/build.gradle topilmadi (Flutter 3.24.x kutilgan: Groovy shablon)')
g = read(gp)

if 'keystoreProperties' not in g:
    loader = (
        "def keystoreProperties = new Properties()\n"
        "def keystorePropertiesFile = rootProject.file('key.properties')\n"
        "if (keystorePropertiesFile.exists()) {\n"
        "    keystorePropertiesFile.withInputStream { keystoreProperties.load(it) }\n"
        "}\n\n"
    )
    g = g.replace('\nandroid {', '\n' + loader + 'android {', 1)
    signing = (
        "    signingConfigs {\n"
        "        release {\n"
        "            if (keystorePropertiesFile.exists()) {\n"
        "                keyAlias keystoreProperties['keyAlias']\n"
        "                keyPassword keystoreProperties['keyPassword']\n"
        "                storeFile file(keystoreProperties['storeFile'])\n"
        "                storePassword keystoreProperties['storePassword']\n"
        "            }\n"
        "        }\n"
        "    }\n\n"
    )
    g = g.replace('    buildTypes {', signing + '    buildTypes {', 1)
    g = re.sub(r'signingConfig\s*=?\s*signingConfigs\.debug', 'signingConfig signingConfigs.release', g)

if 'coreLibraryDesugaringEnabled' not in g:
    g = re.sub(r'(compileOptions\s*\{)', r'\1\n        coreLibraryDesugaringEnabled true', g, count=1)
if 'desugar_jdk_libs' not in g:
    g += "\ndependencies {\n    coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs:2.0.4'\n}\n"
write(gp, g)

# ---------- ikonka: assets/aqcham-logo.png dan (Pillow kerak) ----------
try:
    from PIL import Image
    logo = Image.open(os.path.join(ROOT, 'assets', 'aqcham-logo.png')).convert('RGBA')
    res = os.path.join(APP, 'src', 'main', 'res')
    for name, px in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
        out = os.path.join(res, f'mipmap-{name}')
        os.makedirs(out, exist_ok=True)
        logo.resize((px, px), Image.LANCZOS).save(os.path.join(out, 'ic_launcher.png'))
    # Status-bar bildirishnoma ikonkasi: oq siluet (rangli bo'lsa Android oq dog' qilib ko'rsatadi)
    sil = logo.resize((96, 96), Image.LANCZOS)
    px_ = sil.load()
    for y in range(96):
        for x in range(96):
            r, g, b, a = px_[x, y]
            keep = a > 0 and not (r > 225 and g > 225 and b > 225)
            px_[x, y] = (255, 255, 255, 255 if keep else 0)
    d = os.path.join(res, 'drawable')
    os.makedirs(d, exist_ok=True)
    sil.save(os.path.join(d, 'ic_stat.png'))
except Exception as e:
    print('ikonka yaratilmadi:', e)
    sys.exit(1)

print('android/ moslashtirildi')
