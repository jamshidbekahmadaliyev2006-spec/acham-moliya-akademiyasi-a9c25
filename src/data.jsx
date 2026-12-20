export const CONTACT = {
  phone: '+998700527055',
  phoneText: '+998 70 052 70 55',
  telegram: 'https://t.me/aqcham_admin',
}

export const STATS = [
  { n: 10, label: <>offline<br />dars</> },
  { n: 5, label: <>moliya<br />moduli</> },
  { n: 20, label: <>kun amaliy<br />nazorat*</> },
  { n: 22, label: <>joy Premium<br />va VIP uchun</> },
]

export const STRIP = [
  ['10', 'offline dars', 'shanba–yakshanba'],
  ['7-fev', 'yanvar hisobotlari', 'tayyor'],
  ['20 kun', 'online nazorat', 'Premium/VIP'],
  ['Sertifikat', 'kurs yakunida', 'beriladi'],
]

export const PAIN = [
  ['Pul qayerga ketayotgani noaniq', 'Kassa va bankdagi pul nazoratdan chiqadi, qayerda qotib qolgani ko‘rinmaydi.'],
  ['Kirim yaxshi, foyda kam', 'Oylik foydani aniq aytib bo‘lmaydi — xarajatlar uni yeb qo‘yadi.'],
  ['Qarorlar taxmin bilan', 'Hisobot yo‘q yoki chala yuritiladi — reja ham sezgiga tayanadi.'],
  ['Moliyachidan nima talab qilishni bilmaysiz', 'Buxgalter ishlaydi, lekin boshqaruv uchun kerakli raqamlar qo‘lingizda emas.'],
]

export const RESULTS = [
  ['01', 'Pul oqimi', 'Pul qayerdan keladi, qayerga ketadi.'],
  ['02', 'Foyda va zarar', 'Sof foydangiz aslida qancha.'],
  ['03', 'Balans', 'Biznesingiz nimaga ega, nimadan qarzdor.'],
]

export const GOALS = [
  'Hisobotlar mantig‘ini aniq tushunasiz',
  ['Yanvar hisobotlaringiz tayyor bo‘ladi', '(1–8-yanvarni tiklay olsangiz)'],
  'Raqamlarni o‘qiysiz va tahlil qilasiz',
  'Moliyachiga aniq vazifa berasiz',
  'Kelajakni moliya modeli bilan rejalashtirasiz',
]

export const MODULES = [
  { when: '1-modul · 9–15-yanvar', title: 'Kirish va Bevosita pul oqimi', days: [
    ['9-yanvar, shanba', 'A nuqta diagnostikasi, hisobotlar tizimi arxitekturasi'],
    ['10-yanvar, yakshanba', 'Bevosita pul oqimi: moddalar klassifikatori, kassa va bank']],
    online: ['11–15-yanvar · online nazorat', 'Kassani yuritishni boshlash, moddalarga ajratish'] },
  { when: '2-modul · 16–22-yanvar', title: 'Bevosita pul oqimi, Foyda va zarar', days: [
    ['16-yanvar, shanba', 'Bevosita pul oqimi: to‘liq hisobot'],
    ['17-yanvar, yakshanba', 'Foyda va zarar: daromad va xarajatni tan olish, tannarx']],
    online: ['18–22-yanvar · online nazorat', 'Hisobotlar qoralamasi'] },
  { when: '3-modul · 23–29-yanvar', title: 'Foyda va zarar, Balans', days: [
    ['23-yanvar, shanba', 'Foyda va zarar: to‘liq hisobot, marjalar, pul oqimidan farqi'],
    ['24-yanvar, yakshanba', 'Balans: aktivlar, majburiyatlar, kapital']],
    online: ['25–29-yanvar · online nazorat', 'Boshlang‘ich balansni yig‘ish'] },
  { when: '4-modul · 30-yanvar — 5-fevral', title: 'Balans va Bilvosita pul oqimi', days: [
    ['30-yanvar, shanba', 'Balans: tekshiruvlar, 3 hisobotning bog‘liqligi'],
    ['31-yanvar, yakshanba', 'Bilvosita pul oqimi: Bevosita bilan solishtirish']],
    online: ['1–5-fevral · online nazorat', 'To‘liq hisobotlar to‘plamini yig‘ish'] },
  { when: '5-modul · 6–7-fevral', title: 'Moliya modeli va yakun', last: true, days: [
    ['6-fevral, shanba', 'Moliya modeli: prognoz asoslari, drayverlar'],
    ['7-fevral, yakshanba', 'Moliya modeli: ssenariylar. Sertifikat va kurs yakuni']] },
]

export const STEPS = [
  ['Ariza qoldiring', 'Menejer qo‘ng‘iroq qilib, mos tarifni tushuntiradi. Ro‘yxatdan o‘tish 8-yanvargacha.'],
  ['10 ta offline dars', 'Shanba va yakshanba, 10:00–17:00. Toshkent, Chilonzor tumani, Orion Plaza.'],
  ['Biznesda joriy qiling', 'Premium va VIP’da ish kunlari jamoamiz 20 kun davomida kompaniyangizdagi ishni kuzatib boradi.'],
]

export const LOGOS = [
  ['hilol', 'Hilol dasturlari'], ['solar-nature', 'Solar Nature'], ['veva', 'Veva'], ['epco', 'Epco'],
  ['alif', 'Alif'], ['romay', 'Romay'], ['skyroad', 'Skyroad'], ['nufuz', 'Nufuz'],
  ['ansor', 'Ansor'], ['upgrow', 'Upgrow'], ['ezgutech', 'Ezgutech'], ['aspect', 'Aspect'],
  ['btd', 'BTD'], ['abdullox-azim', 'Abdullox-Azim'], ['yashin', 'Yashin'], ['kishmish', 'Kish Mish'],
]

export const TARIFFS = [
  { tag: 'STANDART', title: 'Mustaqil qo‘llash', items: [
    '10 ta offline dars, 5 modul', 'Mehmon spiker — Jamshidbek To‘ychiyev',
    'Moliyachi to‘plami: tarqatma materiallar va brend bloknot', 'Coffee break', 'Sertifikat'] },
  { tag: 'PREMIUM · KO‘P TANLANADI', title: 'Jamoa bilan joriy qilish', best: true, items: [
    'Standartdagi hammasi', 'Natija: yanvar oyi boshqaruv hisobotlari',
    '20 kunlik online nazorat — o‘z kompaniyangizda', 'Kompaniyangiz moliyasi bo‘yicha konsultatsiya',
    'Offline darslardan biriga +1 xodim', 'Moliyachi bilan to‘g‘ridan-to‘g‘ri aloqa', 'Ustozlar bilan kechki ovqat'] },
  { tag: 'VIP · ATIGI 10 TA JOY', title: 'Tayyor moliya modeli', foot: '* Toshkent shahridan tashqaridagi bizneslarga tashrif uchun safar xarajatlari alohida.', items: [
    'Premiumdagi hammasi', '2027-yil uchun biznesingizning tayyor moliya modeli', 'Ustozning kompaniyangizga tashrifi*'] },
]

export const FAQ = [
  ['Moliya bilimim yo‘q. Tushunamanmi?', 'Ha. Kurs biznes egalari uchun — oddiy tilda, o‘z raqamlaringiz misolida.'],
  ['Darslar qayerda va qachon?', '9-yanvardan 7-fevralgacha, har shanba va yakshanba, 10:00–17:00. Manzil: Toshkent, Chilonzor tumani, Orion Plaza. Yakun va sertifikat — 7-fevral.'],
  ['Ro‘yxatdan o‘tish qachongacha?', '8-yanvargacha. Premium va VIP’da joylar cheklangan: jami 22 ta, shundan VIP — 10 ta.'],
  ['Narxi qancha?', 'Tarifga bog‘liq. Ariza qoldiring — menejer amaldagi narx va shartlarni tushuntiradi.'],
  ['Natija kafolatlanadimi?', 'Barcha tariflarda kerakli bilim beriladi. Premium va VIP’da jamoamiz har ish kuni kuzatib boradi va natijaga birga erishamiz. Sharti — ma’lumotlarni o‘z vaqtida va to‘g‘ri kiritib borish: buni biznes egasi yoki kompaniyaning o‘z xodimi bajaradi.'],
  ['Xodimimni olib kelsam bo‘ladimi?', 'Premium va VIP tariflarida offline darslardan biriga +1 xodim olib kelishingiz mumkin.'],
  ['Darslar video yozib olinadimi?', 'Yo‘q. Darslar faqat offline o‘tadi.'],
]
