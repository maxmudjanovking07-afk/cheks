# Savdo Kalkulyatori — SMS Chek (Eskiz.uz)

`https://kassa1.vercel.app/` asosida yaratilgan kassa/savdo kalkulyatori. **"Chekni chiqarish (Print)"** tugmasi o'rniga **Eskiz.uz orqali real SMS chek yuborish** qo'shildi.

## Fayllar
- [index.html](index.html) — asosiy sahifa, `+998` telefon raqami, SMS chek oynasi va sozlamalar modali
- [style.css](style.css) — asl saytga mos dizayn, mobil moslashuv va status indikatori
- [script.js](script.js) — mahsulotlar jadvali, summa hisoblash, GSM-7 (arzon SMS) matn formati va Eskiz API integratsiyasi
- [api/send-sms.js](api/send-sms.js) — Vercel serverless endpoint (`GET` holat tekshiruvi, `GET ?verify=1` login tekshiruvi, `POST` SMS yuborish)
- [.env.example](.env.example) — Vercel Environment Variables namunasi

## Eskiz.uz ni ishga tushirish (Vercel)

1. [my.eskiz.uz](https://my.eskiz.uz) da akkaunt oching, balansni to'ldiring va **API parolini (Secret key)** oling.
2. Vercel -> **`cheks`** -> **Settings -> Environment Variables** bo'limiga qo'shing:
   - `ESKIZ_EMAIL` — Eskiz.uz emaili
   - `ESKIZ_PASSWORD` — Eskiz.uz API paroli (Secret key)
   - `ESKIZ_FROM` — yuboruvchi nomi (standart: `4546`)
3. **Deployments -> ... -> Redeploy** qiling.
4. Tekshirish uchun `https://cheks-psi.vercel.app/api/send-sms?verify=1` ni oching (`"configured": true, "authValid": true` chiqishi kerak).

> **Eskiz moderatsiya eslatmasi:** Yangi Eskiz akkauntlarida dastlab test rejimi bo'ladi. Har xil mahsulot nomlari bilan chek yuborish uchun Eskiz kabinetining **Shablonlar (Templates)** bo'limida chek matni shablonini tasdiqlating.
