# Savdo Kalkulyatori — Eskiz.uz SMS Chek

`https://kassa1.vercel.app/` asosida yaratilgan kassa/savdo kalkulyatori. **"Chekni chiqarish (Print)"** tugmasi o'rniga **SMS chek (Eskiz.uz)** va **Telegram + APK yuborish** tugmalari qo'shildi.

## Fayllar
- [index.html](index.html) — asosiy sahifa, `+998` telefon raqami, SMS chek oynasi va sozlamalar modali
- [style.css](style.css) — asl saytga mos dizayn, mobil moslashuv va status indikatori
- [script.js](script.js) — mahsulotlar jadvali, summa hisoblash, GSM-7 (arzon SMS) matn formati va Eskiz API integratsiyasi
- [api/send-sms.js](api/send-sms.js) — Vercel serverless endpoint (`GET` holat tekshiruvi, `POST` Eskiz.uz SMS yuborish)
- [.env.example](.env.example) — Vercel Environment Variables namunasi

## Haqiqiy SMS (Eskiz.uz) ni ishga tushirish

1. [my.eskiz.uz](https://my.eskiz.uz) da akkaunt oching va balansni to'ldiring.
2. Eskiz kabinetidan **API paroli (Secret key)** ni oling.
3. Loyihani (`d:\sss` papkasini) **GitHub** ga yuklab, [vercel.com](https://vercel.com) ga ulang (Deploy).
4. Vercel -> loyiha -> **Settings -> Environment Variables** bo'limiga quyidagilarni qo'shing:
   - `ESKIZ_EMAIL` — Eskiz.uz akkaunt emaili
   - `ESKIZ_PASSWORD` — Eskiz.uz API paroli (Secret key)
   - `ESKIZ_FROM` — yuboruvchi nomi (masalan, `4546`)
5. Vercel'da **Redeploy** qiling.
6. Saytni ochganingizda chap panel pastida **`Eskiz.uz tayyor (4546)`** yashil yozuvi chiqadi. Endi mijoz raqamini kiritib **Chekni SMS yuborish -> SMS yuborish (Eskiz.uz)** tugmasini bossangiz, haqiqiy SMS chek boradi!

> **Telegram + APK yuborish (bot tokensiz):**
> 1. **Telegram + APK** tugmasini bosing.
> 2. **Telegram telefon raqami** (`+998...`) ni kiriting va **Telegram chatiga kirish** tugmasini bosing — `t.me/+998...` orqali to'g'ridan-to'g'ri shu odamning chatiga kiradi va chek matni avtomatik nusxalanadi (chatga `Ctrl+V` / Paste qilib yuborasiz).
> 3. O'zingizning `.apk` faylingizni tanlang — u brauzerda (IndexedDB) saqlanib qoladi va **`xostavar xaridingiz uchun raxmat.apk`** nomi bilan ulashiladi/yuklab olinadi.
> 4. Telefonda **APK fayl bilan ulashish** tugmasi tanlangan `.apk` faylni bevosita Telegramga biriktirib yuboradi. Kompyuterda esa faylni shu nom bilan yuklab beradi.

> **Muhim eslatma (Eskiz moderatsiya):** Eskiz.uz yangi akkauntlarda faqat tasdiqlangan SMS matn shablonlarini o'tkazadi. Har xil mahsulot nomlari bilan chek yuborish uchun Eskiz kabinetining **Shablonlar (Templates)** bo'limiga o'xshash chek matnini yuborib, moderatsiyadan o'tkazing.
>
> Agar serverga joylamasdan oldin kompyuterda sinamoqchi bo'lsangiz, SMS oynasidagi **SMS ilovasida ochish** tugmasi yoki **SMS sozlamalari -> Qurilma SMS ilovasi (sms:)** rejimi ham ishlaydi.
