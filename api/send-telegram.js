// Vercel Serverless Function: POST /api/send-telegram
// Telegram Bot API (sendDocument) orqali tayyor PDF chek faylini avtomatik yuboradi.
// Zarur Environment Variables (Vercel -> Settings -> Environment Variables):
//   TELEGRAM_BOT_TOKEN - @BotFather dan olingan bot tokeni
//   TELEGRAM_CHAT_ID   - Standart chat / guruh / kanal ID (ixtiyoriy, requestda yuborish ham mumkin)

module.exports = async (req, res) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const defaultChatId = process.env.TELEGRAM_CHAT_ID || '';

    // Holatni tekshirish (tokenni qaytarmasdan)
    if (req.method === 'GET') {
        return res.status(200).json({
            ok: true,
            provider: 'telegram-bot',
            configured: Boolean(botToken),
            hasDefaultChatId: Boolean(defaultChatId)
        });
    }

    if (req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ ok: false, error: "Faqat GET va POST so'rovlari qabul qilinadi" });
    }

    if (!botToken) {
        return res.status(500).json({
            ok: false,
            error: "Serverda TELEGRAM_BOT_TOKEN sozlanmagan (Vercel Environment Variables)"
        });
    }

    let payload = req.body;
    if (typeof payload === 'string') {
        try {
            payload = JSON.parse(payload);
        } catch {
            return res.status(400).json({ ok: false, error: "Noto'g'ri JSON format" });
        }
    }

    const chatId = String(payload?.chatId || defaultChatId).trim();
    const pdfBase64 = String(payload?.pdfBase64 || '').trim();
    const rawFileName = String(payload?.fileName || 'xostavar xaridingiz uchun raxmat.pdf').trim();
    const safeName = rawFileName.replace(/[\\/:*?"<>|]/g, '').trim() || 'xostavar xaridingiz uchun raxmat';
    const fileName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
    const caption = String(payload?.caption || 'xostavar xaridingiz uchun raxmat!').trim().slice(0, 1024);

    if (!chatId) {
        return res.status(400).json({
            ok: false,
            error: "Chat ID kiritilmagan (TELEGRAM_CHAT_ID ni sozlang yoki oynada Chat ID kiriting)"
        });
    }

    if (!pdfBase64) {
        return res.status(400).json({
            ok: false,
            error: "PDF fayl ma'lumoti bo'sh"
        });
    }

    // 5 MB dan katta base64 payloadni rad etamiz
    if (pdfBase64.length > 7 * 1024 * 1024) {
        return res.status(413).json({
            ok: false,
            error: 'PDF fayl hajmi juda katta'
        });
    }

    try {
        const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, '');
        const pdfBuffer = Buffer.from(cleanBase64, 'base64');

        if (pdfBuffer.length < 20 || pdfBuffer.subarray(0, 4).toString('ascii') !== '%PDF') {
            return res.status(400).json({
                ok: false,
                error: "Noto'g'ri PDF fayl formati"
            });
        }

        const form = new FormData();
        form.append('chat_id', chatId);
        form.append('caption', caption);
        form.append('document', new Blob([pdfBuffer], { type: 'application/pdf' }), fileName);

        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
            method: 'POST',
            body: form
        });

        const data = await tgRes.json().catch(() => ({}));

        if (!tgRes.ok || !data.ok) {
            const msg = data?.description || `Telegram API xatosi (${tgRes.status})`;
            return res.status(502).json({ ok: false, error: msg });
        }

        return res.status(200).json({
            ok: true,
            messageId: data?.result?.message_id || null,
            fileName
        });
    } catch (error) {
        return res.status(502).json({
            ok: false,
            error: error?.message || "Telegram serveriga ulanishda xatolik"
        });
    }
};
