# Aqcham CRM

Landing (`/`) dan kelgan arizalarni qabul qiladi va nazorat qiladi. Kirish login va parol bilan.

## Tuzilma

```
crm/
├─ netlify/
│  ├─ functions/   auth.mjs, leads.mjs      ← HTTP endpointlar (yupqa)
│  └─ lib/         auth, leads, store, ratelimit, http, env   ← biznes mantiq
├─ shared/         constants.js (statuslar, tariflar) — front va back uchun umumiy
├─ src/
│  ├─ pages/       Login, Leads, Stats
│  ├─ components/  Layout, LeadCard, modallar, Toast
│  ├─ lib/         api, stats, excel, format
│  └─ styles/      base, auth, layout, leads, stats
├─ scripts/        dev-server.mjs (lokal API), seed.mjs (demo ma'lumot)
└─ tests/          api.test.mjs
```

## API

| Metod | Yo'l | Kimga |
|---|---|---|
| POST | `/api/auth/login`, `/api/auth/logout` | hamma (login: bloklash yo‘q, xato urinishdan keyin 1 soniya kutish) |
| GET | `/api/auth/me` | sessiya |
| POST | `/api/leads` | **ommaviy** — landing formasi (CORS faqat `CRM_ALLOWED_ORIGINS`) |
| GET | `/api/leads` | sessiya |
| PATCH / DELETE | `/api/leads/:id` | sessiya + `X-Requested-With: crm` |

Takroriy telefon raqam yangi lid ochmaydi, tarixga "Qayta ariza qoldirdi" yoziladi.

## Lokal ishga tushirish

```bash
cd crm && npm install
npm run dev:api   # http://localhost:8787  (login: admin / demo-parol-123, demo lidlar)
npm run dev       # http://localhost:5173
npm test
```

## Netlify'ga joylash (alohida sayt)

1. Netlify → Add new site → shu repo, branch `main`, **Base directory: `crm`**.
2. Site configuration → Environment variables (scope: Functions):
   `CRM_ADMIN_USER`, `CRM_ADMIN_PASSWORD`, `CRM_JWT_SECRET` (32+ belgi), `CRM_ALLOWED_ORIGINS` (landing manzili).
3. Landing saytida env: `VITE_LEAD_ENDPOINT=https://<crm-sayt>.netlify.app/api/leads`, so'ng qayta deploy.

Parol va maxfiy qatorlar kodda saqlanmaydi, faqat Netlify environment variables'da.
