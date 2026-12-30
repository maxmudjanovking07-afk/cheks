// Vercel Serverless Function: POST /api/send-sms
// Eskiz.uz SMS gateway orqali mijozga SMS chek yuboradi.
// Zarur Environment Variables (Vercel -> Settings -> Environment Variables):
//   ESKIZ_EMAIL    - Eskiz.uz akkaunt emaili
//   ESKIZ_PASSWORD - Eskiz.uz API paroli (Secret key)
//   ESKIZ_FROM     - Yuboruvchi nomi (ixtiyoriy, standart: 4546)

const ESKIZ_BASE_URL = 'https://notify.eskiz.uz/api';
let cachedToken = null;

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

async function getEskizToken(email, password) {
    const body = new URLSearchParams({ email, password });

    const res = await fetch(`${ESKIZ_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.data?.token) {
        const reason = data?.message || `Eskiz auth xatosi (${res.status})`;
        throw new Error(reason);
    }

    cachedToken = data.data.token;
    return cachedToken;
}

async function sendViaEskiz(token, mobilePhone, message, from) {
    const body = new URLSearchParams({
        mobile_phone: mobilePhone,
        message,
        from
    });

    return fetch(`${ESKIZ_BASE_URL}/message/sms/send`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body
    });
}

function humanizeEskizError(message) {
    const msg = String(message || '');
    const lower = msg.toLowerCase();

    if (lower.includes('invalid email') || lower.includes('wrong password') || lower.includes('unauthorized')) {
        return "ESKIZ_EMAIL yoki ESKIZ_PASSWORD noto'g'ri.";
    }
    if (lower.includes('not enough money') || lower.includes('balance')) {
        return "Eskiz.uz balansida mablag' yetarli emas.";
    }
    if (lower.includes('test') || lower.includes('template') || lower.includes('moder')) {
        return `Eskiz test/moderatsiya cheklovi: ${msg}. Eskiz kabinetida chek shablonini tasdiqlating.`;
    }
    return msg;
}

module.exports = async (req, res) => {
    const email = String(process.env.ESKIZ_EMAIL || '').trim();
    const password = String(process.env.ESKIZ_PASSWORD || '').trim();
    const from = String(process.env.ESKIZ_FROM || '4546').trim() || '4546';

    // Holatni tekshirish (sirli kalitlarni qaytarmasdan)
    if (req.method === 'GET') {
        const result = {
            ok: true,
            provider: 'eskiz.uz',
            configured: Boolean(email && password),
            from
        };

        if (req.query?.verify === '1' && email && password) {
            try {
                await getEskizToken(email, password);
                result.authValid = true;
            } catch (err) {
                result.authValid = false;
                result.error = humanizeEskizError(err?.message);
            }
        }

        return res.status(200).json(result);
    }

    if (req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ ok: false, error: "Faqat GET va POST so'rovlari qabul qilinadi" });
    }

    if (!email || !password) {
        return res.status(500).json({
            ok: false,
            error: "Serverda ESKIZ_EMAIL va ESKIZ_PASSWORD sozlanmagan (Vercel Environment Variables -> Redeploy)"
        });
    }

    let payload;
    try {
        payload = await readJsonBody(req);
    } catch {
        return res.status(400).json({ ok: false, error: "Noto'g'ri JSON format" });
    }

    const rawPhone = String(payload?.phone || '').replace(/\D/g, '');
    const message = String(payload?.message || '').trim();

    if (!/^998\d{9}$/.test(rawPhone)) {
        return res.status(400).json({
            ok: false,
            error: "Telefon raqami 998XXXXXXXXX formatida bo'lishi kerak"
        });
    }

    if (!message) {
        return res.status(400).json({
            ok: false,
            error: "SMS matni bo'sh bo'lishi mumkin emas"
        });
    }

    if (message.length > 1000) {
        return res.status(400).json({
            ok: false,
            error: 'SMS matni juda uzun (maksimum 1000 belgi)'
        });
    }

    try {
        let token = cachedToken || (await getEskizToken(email, password));
        let eskizRes = await sendViaEskiz(token, rawPhone, message, from);

        // Token muddati tugagan bo'lsa, qayta olib urinamiz
        if (eskizRes.status === 401) {
            cachedToken = null;
            token = await getEskizToken(email, password);
            eskizRes = await sendViaEskiz(token, rawPhone, message, from);
        }

        const data = await eskizRes.json().catch(() => ({}));

        if (!eskizRes.ok) {
            const msg = humanizeEskizError(data?.message || `Eskiz SMS xatosi (${eskizRes.status})`);
            return res.status(eskizRes.status).json({ ok: false, error: msg });
        }

        return res.status(200).json({
            ok: true,
            id: data?.id || null,
            status: data?.status || 'sent'
        });
    } catch (error) {
        return res.status(502).json({
            ok: false,
            error: humanizeEskizError(error?.message || 'SMS serveriga ulanishda xatolik')
        });
    }
};
