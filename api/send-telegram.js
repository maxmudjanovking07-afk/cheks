// Vercel Serverless Function: POST /api/send-telegram
// Telegram Bot API (sendDocument) orqali tayyor PDF chek faylini avtomatik yuboradi.
// Zarur Environment Variables (Vercel -> Settings -> Environment Variables):
//   TELEGRAM_BOT_TOKEN - @BotFather dan olingan bot tokeni
//   TELEGRAM_CHAT_ID   - Standart chat / guruh / kanal ID (ixtiyoriy, oynada kiritish ham mumkin)

async function readJsonBody(req) {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
        return req.body;
    }
    if (typeof req.body === 'string') {
        return JSON.parse(req.body);
    }
    if (Buffer.isBuffer(req.body)) {
        return JSON.parse(req.body.toString('utf8'));
    }

    const chunks = [];
    for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    return raw ? JSON.parse(raw) : {};
}

function humanizeTelegramError(description) {
    const desc = String(description || '');
    const lower = desc.toLowerCase();

    if (lower.includes('unauthorized')) {
        return "TELEGRAM_BOT_TOKEN noto'g'ri (@BotFather tokenini tekshiring).";
    }
    if (lower.includes('chat not found')) {
        return "Chat ID topilmadi. Botni guruh/kanalga admin qilib qo'shing yoki mijoz botga /start bossin.";
    }
    if (lower.includes('bot was blocked')) {
        return "Foydalanuvchi botni bloklagan.";
    }
    if (lower.includes('not enough rights') || lower.includes('need administrator rights')) {
        return "Botda bu guruh/kanalga fayl yuborish huquqi yo'q (admin qiling).";
    }
    if (lower.includes('chat_id is empty')) {
        return "Chat ID bo'sh. TELEGRAM_CHAT_ID ni sozlang yoki oynada Chat ID kiriting.";
    }
    return desc;
}

module.exports = async (req, res) => {
    const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const defaultChatId = String(process.env.TELEGRAM_CHAT_ID || '').trim();

    // Holatni tekshirish (tokenni qaytarmasdan)
    if (req.method === 'GET') {
        const result = {
            ok: true,
            provider: 'telegram-bot',
            configured: Boolean(botToken),
            hasDefaultChatId: Boolean(defaultChatId)
        };

        if (req.query?.verify === '1' && botToken) {
            try {
                const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
                const meData = await meRes.json().catch(() => ({}));
                result.tokenValid = Boolean(meRes.ok && meData.ok);
                result.botUsername = meData?.result?.username || null;
                if (!result.tokenValid) {
                    result.error = humanizeTelegramError(meData?.description);
                }
            } catch (err) {
                result.tokenValid = false;
                result.error = err?.message || "Telegram API bilan ulanib bo'lmadi";
            }
        }

        return res.status(200).json(result);
    }

    if (req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ ok: false, error: "Faqat GET va POST so'rovlari qabul qilinadi" });
    }

    if (!botToken) {
        return res.status(500).json({
            ok: false,
            error: "Serverda TELEGRAM_BOT_TOKEN sozlanmagan (Vercel -> Settings -> Environment Variables -> Redeploy)"
        });
    }

    let payload;
    try {
        payload = await readJsonBody(req);
    } catch {
        return res.status(400).json({ ok: false, error: "Noto'g'ri JSON format" });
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
        const cleanBase64 = pdfBase64.replace(/^data:[^,]+,/, '').replace(/\s+/g, '');
        const pdfBuffer = Buffer.from(cleanBase64, 'base64');

        if (pdfBuffer.length < 20 || pdfBuffer.subarray(0, 4).toString('ascii') !== '%PDF') {
            return res.status(400).json({
                ok: false,
                error: "Noto'g'ri PDF fayl formati"
            });
        }

        const pdfBytes = new Uint8Array(pdfBuffer);
        const form = new FormData();
        form.append('chat_id', chatId);
        form.append('caption', caption);
        form.append('document', new Blob([pdfBytes], { type: 'application/pdf' }), fileName);

        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
            method: 'POST',
            body: form
        });

        const data = await tgRes.json().catch(() => ({}));

        if (!tgRes.ok || !data.ok) {
            const msg = humanizeTelegramError(data?.description || `Telegram API xatosi (${tgRes.status})`);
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
