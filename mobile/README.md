# Aqcham CRM — Android ilova (Flutter / Dart)

Veb-CRM (`crm/`) bilan bir xil server va bir xil ma'lumotlar. Ilova yopiq bo'lsa ham telefonga bildirishnoma keladi.

## Imkoniyatlar
- Kirish (login + parol), 90 kun eslab qoladi
- **Leadlar**: qidiruv, status filtrlari, qo'ng'iroq tugmasi, "Natija" oynasi (izoh, status, keyingi aloqa, tarif), tarix
- **Aloqa**: ariza kelgan vaqt → gaplashilgan vaqt, reaksiya tezligi, kechikkan eslatmalar
- **Statistika**: davr tanlash, KPI, kunlik ustunlar, holat/tarif/manba bo'yicha foizlar
- **Qo'ng'iroqcha**: bugungi eslatmalar va yangi arizalar
- **Fon bildirishnomalari** (`lib/alerts.dart`): Android "foreground service" har 15 soniyada serverni tekshiradi
  - yangi ariza → "Yangi ariza · Ism · telefon"
  - aloqa vaqtiga 10 daqiqa qolganda → "Qo'ng'iroq qiling · 20:00"

## APK olish
GitHub → **Actions → Android APK → Run workflow** (yoki `mobile/` ga push). Tayyor bo'lgach APK
**Releases** bo'limida paydo bo'ladi — telefondan yuklab oling.

Imzo kaliti birinchi yig'ishda avtomatik yaratilib keshda saqlanadi. Mustahkamroq variant: lokal
`keytool` bilan kalit yarating, base64 qilib `ANDROID_KEYSTORE_BASE64` va `ANDROID_KEYSTORE_PASSWORD`
nomli GitHub Secrets'ga qo'shing (alias: `upload`).

## Lokal ishga tushirish
```
cd mobile
flutter create --platforms=android --org uz.aqcham --project-name aqcham_crm .   # android/ yaratadi
python3 tool/patch_android.py
flutter run --dart-define=API_BASE=https://aqcham-crmm.netlify.app
```

## Telefon sozlamalari (bildirishnoma ishonchli kelishi uchun)
Xiaomi/Samsung/Huawei kabi telefonlarda: Sozlamalar → Ilovalar → Aqcham CRM → Batareya → **Cheklovsiz**,
va "Avto-ishga tushirish"ni yoqing; bildirishnomalarga ruxsat bering.
