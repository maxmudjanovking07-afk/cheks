# Savdo Kalkulyatori — SMS Chek (Eskiz.uz) va Telegram PDF Chek

`https://kassa1.vercel.app/` asosida yaratilgan kassa/savdo kalkulyatori. **"Chekni chiqarish (Print)"** tugmasi o'rniga **SMS chek (Eskiz.uz)** va **Telegram PDF chek (`xostavar xaridingiz uchun raxmat.pdf`)** funksiyalari qo'shildi.

## Fayllar
- [index.html](index.html) — asosiy sahifa, SMS chek va Telegram PDF chek oynalari
- [style.css](style.css) — asl saytga mos dizayn va mobil moslashuv
- [script.js](script.js) — mahsulotlar jadvali, summa hisoblash, Eskiz API va avtomatik PDF chek yaratish
- [api/send-sms.js](api/send-sms.js) — Vercel serverless endpoint (Eskiz.uz SMS yuborish)
- [api/send-telegram.js](api/send-telegram.js) — Vercel serverless endpoint (Telegram Bot orqali PDF chekni avtomatik yuborish)
- [.env.example](.env.example) — Vercel Environment Variables namunasi

## 1. Haqiqiy SMS chek (Eskiz.uz)
1. [my.eskiz.uz](https://my.eskiz.uz) da akkaunt oching va API parolini (**Secret key**) oling.
2. Vercel -> **Settings -> Environment Variables** ga qo'shing:
   - `ESKIZ_EMAIL`
   - `ESKIZ_PASSWORD`
   - `ESKIZ_FROM` (masalan, `4546`)
3. **Redeploy** qiling.

## 2. Telegram bot orqali **avtomatik PDF chek** yuborish
1. Telegramda [@BotFather](https://t.me/BotFather) ga yozib `/newbot` orqali bot yarating va **Bot Token** ni oling.
2. Do'koningiz guruhi/kanaliga botni admin qilib qo'shing (yoki mijoz botga `/start` bossin) va **Chat ID** ni oling (masalan, `@userinfobot` yoki guruh ID `-100...`).
3. Vercel -> **Settings -> Environment Variables** ga qo'shing:
   - `TELEGRAM_BOT_TOKEN` — @BotFather tokeni
   - `TELEGRAM_CHAT_ID` — standart guruh/kanal yoki foydalanuvchi Chat ID
4. **Redeploy** qiling.
5. Endi saytda **Telegram PDF -> Bot orqali PDF yuborish (avtomatik)** tugmasini bosishingiz bilan **`xostavar xaridingiz uchun raxmat.pdf`** fayli Telegramga avtomatik boradi!

> Qo'shimcha: bot ulamasdan ham **Telegram chatiga kirish + PDF** (`t.me/+998...`), **Ulashish (telefon)**, **Rasm nusxalash (`Ctrl+V`)** va **PDF yuklab olish** tugmalari ishlaydi.
