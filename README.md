# Aqcham Moliya akademiyasi — landing (React + Vite)

Qisqa mobil-birinchi landing: ism + telefon formasi.

## Ishga tushirish
```bash
npm install
npm run dev      # lokal
npm run build    # dist/ papkasiga yig'adi
```

## Netlify
`netlify.toml` tayyor: build `npm run build`, publish `dist`. Repo'ni Netlify'ga ulang (yoki mavjud saytda Build settings'ni shunga o'zgartiring).

## Arizalar qayerga tushadi
- Standart: **Netlify Forms** (`lead` formasi). Netlify → Forms bo'limida ko'rinadi, Settings → Notifications orqali emailga yoki Slack'ka yuborish mumkin.
- Boshqa joyga (Apps Script, Telegram bot, webhook) yuborish uchun `.env` ga `VITE_LEAD_ENDPOINT=https://...` qo'ying — forma shu manzilga JSON (`name, phone, source`) POST qiladi.
- Yuborish xato bersa, foydalanuvchiga Telegram (t.me/aqcham_admin) havolasi chiqadi.

## Tracking (ixtiyoriy)
`.env.example` ga qarang: `VITE_GA4_ID`, `VITE_META_PIXEL_ID`. Bo'sh bo'lsa tracker yuklanmaydi. Hodisalar: `application_form_open`, `lead_submit`, `phone_click`, `telegram_click`.

## Kontent
Sahifa ataylab qisqa (Shanghai Trailer uslubi): sarlavha, forma, 3 afzallik, 3 raqam, 6 mavzu, bitta CTA. Matnlar `src/data.jsx` da. Narx ko'rsatilmaydi — menejer aytadi.


## CRM

Arizalarni qabul qiluvchi CRM shu repoda, `crm/` papkasida (alohida Netlify sayt). Batafsil: [crm/README.md](crm/README.md).
