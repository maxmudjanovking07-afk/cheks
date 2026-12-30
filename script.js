document.addEventListener('DOMContentLoaded', () => {
    const pName = document.getElementById('p-name');
    const pQty = document.getElementById('p-qty');
    const pPrice = document.getElementById('p-price');
    const addItemBtn = document.getElementById('add-item');
    const customerPhoneInput = document.getElementById('customer-phone');
    const shopNameInput = document.getElementById('shop-name');
    const receiptShopTitle = document.getElementById('receipt-shop-title');
    const receiptPhonePreview = document.getElementById('receipt-phone-preview');
    const itemsList = document.getElementById('items-list');
    const emptyState = document.getElementById('empty-state');
    const totalAmountSpan = document.getElementById('total-amount');
    const currentTimeSpan = document.getElementById('current-time');
    const clearAllBtn = document.getElementById('clear-all');
    const sendSmsBtn = document.getElementById('send-sms-btn');
    const sendTgBtn = document.getElementById('send-tg-btn');
    const lastSmsInfo = document.getElementById('last-sms-info');

    // Telegram + PDF modal
    const tgModal = document.getElementById('tg-modal');
    const closeTgModalBtn = document.getElementById('close-tg-modal');
    const tgPhoneInput = document.getElementById('tg-phone');
    const tgChatIdInput = document.getElementById('tg-chat-id');
    const tgBotStatus = document.getElementById('tg-bot-status');
    const pdfStatusText = document.getElementById('pdf-status-text');
    const pdfFileNameInput = document.getElementById('pdf-file-name');
    const pdfPreviewImg = document.getElementById('pdf-preview-img');
    const tgPreviewText = document.getElementById('tg-preview-text');
    const tgSendBotBtn = document.getElementById('tg-send-bot-btn');
    const tgOpenChatBtn = document.getElementById('tg-open-chat-btn');
    const tgSharePdfBtn = document.getElementById('tg-share-pdf-btn');
    const tgCopyImgBtn = document.getElementById('tg-copy-img-btn');
    const tgDownloadPdfBtn = document.getElementById('tg-download-pdf-btn');
    const tgCopyTextBtn = document.getElementById('tg-copy-text-btn');
    const tgSentGuide = document.getElementById('tg-sent-guide');
    const tgGuideFilename = document.getElementById('tg-guide-filename');

    // SMS preview modal
    const smsModal = document.getElementById('sms-modal');
    const closeSmsModalBtn = document.getElementById('close-sms-modal');
    const modalPhoneInput = document.getElementById('modal-phone');
    const smsPreviewText = document.getElementById('sms-preview-text');
    const smsCharInfo = document.getElementById('sms-char-info');
    const smsModalNote = document.getElementById('sms-modal-note');
    const confirmSendSmsBtn = document.getElementById('confirm-send-sms');
    const copySmsTextBtn = document.getElementById('copy-sms-text');
    const openNativeSmsBtn = document.getElementById('open-native-sms');

    // Settings modal
    const settingsModal = document.getElementById('settings-modal');
    const openSettingsBtn = document.getElementById('open-settings');
    const closeSettingsModalBtn = document.getElementById('close-settings-modal');
    const cancelSettingsBtn = document.getElementById('cancel-settings');
    const saveSettingsBtn = document.getElementById('save-settings');
    const apiEndpointInput = document.getElementById('api-endpoint');
    const apiEndpointGroup = document.getElementById('api-endpoint-group');
    const smsModeBadge = document.getElementById('sms-mode-badge');

    const toastEl = document.getElementById('toast');

    const STORAGE_KEY_SETTINGS = 'kassa_sms_settings_v2';
    const STORAGE_KEY_SHOP = 'kassa_shop_name_v1';
    const STORAGE_KEY_PDF_NAME = 'kassa_tg_pdf_name_v1';
    const STORAGE_KEY_TG_CHAT_ID = 'kassa_tg_chat_id_v1';
    const DEFAULT_PDF_NAME = 'xostavar xaridingiz uchun raxmat.pdf';

    let items = [];
    let toastTimer = null;
    let currentPdfFile = null;
    let currentPdfDataUrl = '';
    let currentReceiptCanvas = null;

    // Load saved settings (default: Eskiz.uz automatic API mode)
    const loadSettings = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
            if (!raw) return { mode: 'api', endpoint: '/api/send-sms' };
            const parsed = JSON.parse(raw);
            return {
                mode: parsed.mode === 'native' ? 'native' : 'api',
                endpoint: (parsed.endpoint || '/api/send-sms').trim()
            };
        } catch {
            return { mode: 'api', endpoint: '/api/send-sms' };
        }
    };

    let smsSettings = loadSettings();

    const saveSettings = () => {
        localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(smsSettings));
        updateModeBadge();
        checkApiStatus();
    };

    const setStatusBadge = (text, tone = 'ok') => {
        smsModeBadge.textContent = text;
        smsModeBadge.className = 'sms-mode-label';
        if (tone === 'warn') smsModeBadge.classList.add('warn');
        if (tone === 'neutral') smsModeBadge.classList.add('neutral');
    };

    const updateModeBadge = () => {
        if (smsSettings.mode === 'native') {
            setStatusBadge('Rejim: Qurilma SMS (sms:)', 'neutral');
            return;
        }
        setStatusBadge('Rejim: Eskiz.uz API', 'ok');
    };

    const checkApiStatus = async () => {
        if (smsSettings.mode !== 'api') return;

        if (window.location.protocol === 'file:') {
            setStatusBadge('Eskiz: Vercel deploy kerak', 'warn');
            return;
        }

        try {
            const res = await fetch(smsSettings.endpoint || '/api/send-sms', {
                method: 'GET',
                cache: 'no-store'
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.configured) {
                setStatusBadge(`Eskiz.uz tayyor (${data.from || '4546'})`, 'ok');
            } else if (res.ok && data.configured === false) {
                setStatusBadge('Eskiz env sozlanmagan', 'warn');
            } else {
                setStatusBadge('SMS API topilmadi', 'warn');
            }
        } catch {
            setStatusBadge('SMS API ulanmadi', 'warn');
        }
    };

    // Load saved shop name
    const savedShop = localStorage.getItem(STORAGE_KEY_SHOP) || '';
    if (savedShop) {
        shopNameInput.value = savedShop;
    }

    const updateShopTitle = () => {
        const shop = shopNameInput.value.trim();
        receiptShopTitle.textContent = shop ? shop.toUpperCase() : 'XARID CHEKI';
        localStorage.setItem(STORAGE_KEY_SHOP, shop);
    };

    updateShopTitle();
    updateModeBadge();
    checkApiStatus();

    // Toast notification
    const showToast = (message, type = 'info') => {
        toastEl.textContent = message;
        toastEl.className = `toast ${type}`;
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.add('hidden');
        }, 3500);
    };

    // Date and time
    const getFormattedDateTime = () => {
        const now = new Date();
        const date = now.toLocaleDateString('uz-UZ', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        const time = now.toLocaleTimeString('uz-UZ', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
        return `${date} ${time}`;
    };

    const updateTime = () => {
        currentTimeSpan.textContent = getFormattedDateTime();
    };

    updateTime();
    setInterval(updateTime, 60000);

    // Format numbers to Uzbek currency style
    const formatNumber = (num) => {
        return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };

    const formatCurrency = (num) => `${formatNumber(num)} so'm`;

    // Phone helpers (Uzbekistan +998 XX XXX XX XX)
    const extractUzDigits = (raw) => {
        let digits = raw.replace(/\D/g, '');
        if (digits.startsWith('998') && digits.length > 9) {
            digits = digits.slice(3);
        }
        return digits.slice(0, 9);
    };

    const formatUzPhoneDisplay = (digits) => {
        const d = extractUzDigits(digits);
        const parts = [];
        if (d.length > 0) parts.push(d.slice(0, 2));
        if (d.length > 2) parts.push(d.slice(2, 5));
        if (d.length > 5) parts.push(d.slice(5, 7));
        if (d.length > 7) parts.push(d.slice(7, 9));
        return parts.join(' ');
    };

    const getFullE164Phone = (raw) => {
        const d = extractUzDigits(raw);
        if (d.length !== 9) return null;
        return `+998${d}`;
    };

    const updatePhonePreview = () => {
        const d = extractUzDigits(customerPhoneInput.value);
        if (d.length === 9) {
            receiptPhonePreview.textContent = `SMS: +998 ${formatUzPhoneDisplay(d)}`;
            receiptPhonePreview.classList.remove('hidden');
        } else {
            receiptPhonePreview.classList.add('hidden');
        }
    };

    const bindPhoneFormatter = (input, syncTargets = []) => {
        input.addEventListener('input', () => {
            const formatted = formatUzPhoneDisplay(input.value);
            input.value = formatted;
            syncTargets.forEach((target) => {
                if (target) target.value = formatted;
            });
            updatePhonePreview();
        });
    };

    bindPhoneFormatter(customerPhoneInput, [modalPhoneInput, tgPhoneInput]);
    bindPhoneFormatter(modalPhoneInput, [customerPhoneInput, tgPhoneInput]);
    bindPhoneFormatter(tgPhoneInput, [customerPhoneInput, modalPhoneInput]);
    shopNameInput.addEventListener('input', updateShopTitle);

    // Render receipt table safely without raw innerHTML for user strings
    const renderItems = () => {
        itemsList.innerHTML = '';
        let total = 0;

        emptyState.classList.toggle('hidden', items.length > 0);

        items.forEach((item, index) => {
            const row = document.createElement('tr');
            const itemSum = item.qty * item.price;
            total += itemSum;

            const nameTd = document.createElement('td');
            nameTd.textContent = item.name;

            const qtyTd = document.createElement('td');
            qtyTd.className = 'num';
            qtyTd.textContent = item.qty;

            const priceTd = document.createElement('td');
            priceTd.className = 'num';
            priceTd.textContent = formatCurrency(item.price);

            const sumTd = document.createElement('td');
            sumTd.className = 'num';
            sumTd.textContent = formatCurrency(itemSum);

            row.append(nameTd, qtyTd, priceTd, sumTd);
            row.title = "O'chirish uchun bosing";
            row.addEventListener('click', () => {
                items.splice(index, 1);
                renderItems();
            });

            itemsList.appendChild(row);
        });

        totalAmountSpan.textContent = formatCurrency(total);
    };

    const buildReceiptText = () => {
        const shop = shopNameInput.value.trim();
        const headerTitle = shop ? `${shop.toUpperCase()} - XARID CHEKI` : 'XARID CHEKI';
        const lines = [
            headerTitle,
            `Sana: ${currentTimeSpan.textContent}`,
            '--------------------'
        ];

        let total = 0;
        items.forEach((item, idx) => {
            const sum = item.qty * item.price;
            total += sum;
            lines.push(`${idx + 1}. ${item.name}`);
            lines.push(`   ${item.qty} x ${formatNumber(item.price)} = ${formatNumber(sum)} so'm`);
        });

        lines.push('--------------------');
        lines.push(`JAMI: ${formatCurrency(total)}`);
        lines.push('Xaridingiz uchun rahmat!');

        return lines.join('\n');
    };

    const updateSmsCharCount = () => {
        const text = smsPreviewText.value;
        const len = text.length;
        const hasUnicode = /[^\x00-\x7F]/.test(text);
        const perSegment = hasUnicode ? (len <= 70 ? 70 : 67) : (len <= 160 ? 160 : 153);
        const segments = len === 0 ? 0 : Math.ceil(len / perSegment);
        smsCharInfo.textContent = `${len} belgi · ${segments} SMS`;
    };

    const buildSmsUrl = (phoneE164, bodyText) => {
        const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
        const separator = isIOS ? '&' : '?';
        return `sms:${phoneE164}${separator}body=${encodeURIComponent(bodyText)}`;
    };

    const openNativeSms = (phoneE164, bodyText) => {
        const url = buildSmsUrl(phoneE164, bodyText);
        const link = document.createElement('a');
        link.href = url;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Add product item
    const addItem = () => {
        const name = pName.value.trim();
        const qty = parseInt(pQty.value, 10);
        const price = parseInt(pPrice.value, 10);

        if (!name) {
            showToast('Mahsulot nomini kiriting!', 'error');
            pName.focus();
            return;
        }

        if (Number.isNaN(qty) || qty <= 0) {
            showToast("Donasini to'g'ri kiriting!", 'error');
            pQty.focus();
            return;
        }

        if (Number.isNaN(price) || price < 0) {
            showToast("Narxini to'g'ri kiriting!", 'error');
            pPrice.focus();
            return;
        }

        items.push({ name, qty, price });
        renderItems();

        pName.value = '';
        pQty.value = '';
        pPrice.value = '';
        pName.focus();
    };

    addItemBtn.addEventListener('click', addItem);

    [pName, pQty, pPrice].forEach((input) => {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addItem();
            }
        });
    });

    // Clear all items
    clearAllBtn.addEventListener('click', () => {
        if (items.length === 0) return;
        if (confirm("Barcha ma'lumotlarni o'chirib tashlaysizmi?")) {
            items = [];
            renderItems();
            showToast('Chek tozalandi', 'info');
        }
    });

    // Open SMS Preview Modal
    const openSmsModal = () => {
        if (items.length === 0) {
            showToast("Avval kamida bitta mahsulot qo'shing!", 'error');
            pName.focus();
            return;
        }

        updateTime();
        modalPhoneInput.value = formatUzPhoneDisplay(customerPhoneInput.value);
        smsPreviewText.value = buildReceiptText();
        updateSmsCharCount();

        if (smsSettings.mode === 'api') {
            confirmSendSmsBtn.textContent = 'SMS yuborish (Eskiz.uz)';
            openNativeSmsBtn.classList.remove('hidden');
            if (window.location.protocol === 'file:') {
                smsModalNote.textContent = "Sayt hozir kompyuterda (file://) ochilgan. Haqiqiy avtomatik SMS ishlashi uchun loyihani Vercel'ga joylab, ESKIZ_EMAIL va ESKIZ_PASSWORD ni kiriting.";
            } else {
                smsModalNote.textContent = `Xabar ${smsSettings.endpoint} serveri orqali Eskiz.uz bilan mijozga avtomatik SMS sifatida yuboriladi.`;
            }
        } else {
            confirmSendSmsBtn.textContent = 'SMS yuborish (sms:)';
            openNativeSmsBtn.classList.add('hidden');
            smsModalNote.textContent = "Qurilmangizdagi SMS ilovasi tayyor chek matni bilan ochiladi. Avtomatik yuborish uchun SMS sozlamalaridan Eskiz.uz API rejimini yoqing.";
        }

        smsModal.classList.remove('hidden');
        if (extractUzDigits(modalPhoneInput.value).length < 9) {
            modalPhoneInput.focus();
        }
    };

    const closeSmsModal = () => {
        smsModal.classList.add('hidden');
    };

    sendSmsBtn.addEventListener('click', openSmsModal);
    closeSmsModalBtn.addEventListener('click', closeSmsModal);
    smsPreviewText.addEventListener('input', updateSmsCharCount);

    smsModal.addEventListener('click', (e) => {
        if (e.target === smsModal) closeSmsModal();
    });

    // Send via API or Native sms:
    confirmSendSmsBtn.addEventListener('click', async () => {
        const phoneE164 = getFullE164Phone(modalPhoneInput.value);
        if (!phoneE164) {
            showToast("Telefon raqamini to'liq kiriting (9 ta raqam)!", 'error');
            modalPhoneInput.focus();
            return;
        }

        const message = smsPreviewText.value.trim();
        if (!message) {
            showToast("SMS matni bo'sh bo'lishi mumkin emas!", 'error');
            return;
        }

        if (smsSettings.mode === 'native') {
            openNativeSms(phoneE164, message);
            showToast(`SMS ilovasi ${phoneE164} uchun ochildi`, 'success');
            closeSmsModal();
            return;
        }

        if (window.location.protocol === 'file:') {
            showToast(
                "Eskiz.uz avtomatik SMS faqat serverda (Vercel) ishlaydi. Hozir \"SMS ilovasida ochish\" dan foydalaning.",
                'error'
            );
            return;
        }

        // Send via backend API (Vercel /api/send-sms -> Eskiz.uz)
        confirmSendSmsBtn.disabled = true;
        confirmSendSmsBtn.textContent = 'Yuborilmoqda...';

        try {
            const response = await fetch(smsSettings.endpoint || '/api/send-sms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phone: phoneE164,
                    message
                })
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok || data.ok === false) {
                throw new Error(data.error || `Server xatosi (${response.status})`);
            }

            const sentTime = new Date().toLocaleTimeString('uz-UZ', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });
            lastSmsInfo.textContent = `Oxirgi SMS yuborildi: ${phoneE164} (${sentTime})`;
            lastSmsInfo.classList.remove('hidden');

            showToast(`SMS chek ${phoneE164} raqamiga yuborildi!`, 'success');
            closeSmsModal();
        } catch (err) {
            showToast(
                `Eskiz xatosi: ${err.message}`,
                'error'
            );
        } finally {
            confirmSendSmsBtn.disabled = false;
            confirmSendSmsBtn.textContent = smsSettings.mode === 'api'
                ? 'SMS yuborish (Eskiz.uz)'
                : 'SMS yuborish (sms:)';
        }
    });

    openNativeSmsBtn.addEventListener('click', () => {
        const phoneE164 = getFullE164Phone(modalPhoneInput.value);
        if (!phoneE164) {
            showToast("Telefon raqamini to'liq kiriting (9 ta raqam)!", 'error');
            modalPhoneInput.focus();
            return;
        }
        openNativeSms(phoneE164, smsPreviewText.value.trim());
        showToast(`SMS ilovasi ${phoneE164} uchun ochildi`, 'success');
    });

    copySmsTextBtn.addEventListener('click', async () => {
        const text = smsPreviewText.value;
        try {
            await navigator.clipboard.writeText(text);
            showToast('SMS chek matni nusxalandi!', 'success');
        } catch {
            smsPreviewText.select();
            document.execCommand('copy');
            showToast('SMS chek matni nusxalandi!', 'success');
        }
    });

    // Settings modal
    const syncSettingsVisibility = () => {
        const selected = document.querySelector('input[name="sms-mode"]:checked');
        const isApi = selected && selected.value === 'api';
        apiEndpointGroup.classList.toggle('hidden', !isApi);
    };

    const openSettingsModal = () => {
        const targetRadio = document.querySelector(`input[name="sms-mode"][value="${smsSettings.mode}"]`);
        if (targetRadio) targetRadio.checked = true;
        apiEndpointInput.value = smsSettings.endpoint;
        syncSettingsVisibility();
        settingsModal.classList.remove('hidden');
    };

    const closeSettingsModal = () => {
        settingsModal.classList.add('hidden');
    };

    openSettingsBtn.addEventListener('click', openSettingsModal);
    closeSettingsModalBtn.addEventListener('click', closeSettingsModal);
    cancelSettingsBtn.addEventListener('click', closeSettingsModal);
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) closeSettingsModal();
    });

    document.querySelectorAll('input[name="sms-mode"]').forEach((radio) => {
        radio.addEventListener('change', syncSettingsVisibility);
    });

    saveSettingsBtn.addEventListener('click', () => {
        const selected = document.querySelector('input[name="sms-mode"]:checked');
        smsSettings = {
            mode: selected && selected.value === 'api' ? 'api' : 'native',
            endpoint: (apiEndpointInput.value.trim() || '/api/send-sms')
        };
        saveSettings();
        closeSettingsModal();
        showToast('SMS sozlamalari saqlandi', 'success');
    });

    // Escape closes modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!smsModal.classList.contains('hidden')) closeSmsModal();
            if (!tgModal.classList.contains('hidden')) closeTgModal();
            if (!settingsModal.classList.contains('hidden')) closeSettingsModal();
        }
    });

    // --- Telegram + Automatic PDF Receipt Generator ---
    const savedPdfName = localStorage.getItem(STORAGE_KEY_PDF_NAME) || DEFAULT_PDF_NAME;
    pdfFileNameInput.value = savedPdfName;
    tgChatIdInput.value = localStorage.getItem(STORAGE_KEY_TG_CHAT_ID) || '';

    const checkTelegramBotStatus = async () => {
        if (window.location.protocol === 'file:') {
            tgBotStatus.textContent = "Bot orqali avtomatik yuborish Vercel'ga deploy qilinganda ishlaydi.";
            tgBotStatus.className = 'modal-note warn';
            return;
        }
        try {
            const res = await fetch('/api/send-telegram', { method: 'GET', cache: 'no-store' });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.configured) {
                tgBotStatus.textContent = data.hasDefaultChatId
                    ? 'Telegram bot tayyor (standart Chat ID ulangan).'
                    : 'Telegram bot tayyor. Chat ID kiriting.';
                tgBotStatus.className = 'modal-note ready';
            } else {
                tgBotStatus.textContent = 'TELEGRAM_BOT_TOKEN hali Vercel Environment Variables da sozlanmagan.';
                tgBotStatus.className = 'modal-note warn';
            }
        } catch {
            tgBotStatus.textContent = 'Telegram bot API ulanmadi (/api/send-telegram).';
            tgBotStatus.className = 'modal-note warn';
        }
    };

    const blobToBase64 = (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });

    const getNormalizedPdfName = () => {
        const raw = (pdfFileNameInput.value || DEFAULT_PDF_NAME).trim() || DEFAULT_PDF_NAME;
        const safe = raw.replace(/[\\/:*?"<>|]/g, '').trim() || 'xostavar xaridingiz uchun raxmat';
        return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
    };

    const savePdfName = () => {
        localStorage.setItem(STORAGE_KEY_PDF_NAME, getNormalizedPdfName());
    };

    const formatBytes = (bytes) => {
        if (!bytes) return '0 B';
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const wrapCanvasText = (ctx, text, maxWidth) => {
        const words = String(text || '').split(/\s+/);
        const lines = [];
        let line = '';
        for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;
            if (ctx.measureText(candidate).width > maxWidth && line) {
                lines.push(line);
                line = word;
            } else {
                line = candidate;
            }
        }
        if (line) lines.push(line);
        return lines.length > 0 ? lines : [''];
    };

    const renderReceiptCanvas = () => {
        const width = 760;
        const padX = 48;
        const innerW = width - padX * 2;
        const fontFamily = "'Inter', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif";

        const shop = shopNameInput.value.trim();
        const title = shop ? shop.toUpperCase() : 'XARID CHEKI';
        const subTitle = shop ? 'XARID CHEKI' : '';
        const dateText = `Sana: ${currentTimeSpan.textContent}`;
        const phoneFull = getFullE164Phone(tgPhoneInput.value || customerPhoneInput.value);
        const phoneText = phoneFull ? `Mijoz: +998 ${formatUzPhoneDisplay(phoneFull)}` : '';

        // Measure pass
        const measureCanvas = document.createElement('canvas');
        const mctx = measureCanvas.getContext('2d');
        mctx.font = `600 24px ${fontFamily}`;

        const nameColW = 300;
        const wrappedItems = items.map((item) => {
            const nameLines = wrapCanvasText(mctx, item.name, nameColW);
            const sum = item.qty * item.price;
            return {
                ...item,
                sum,
                nameLines,
                rowHeight: (nameLines.length - 1) * 30 + 50
            };
        });

        const totalSum = wrappedItems.reduce((acc, it) => acc + it.sum, 0);
        const tableRowsHeight = wrappedItems.reduce((acc, it) => acc + it.rowHeight, 0);

        let calcY = 66 + 38; // start + title
        if (subTitle) calcY += 32;
        calcY += 30; // date
        if (phoneText) calcY += 30;
        calcY += 10 + 36; // divider
        calcY += 14 + 32; // table header
        calcY += tableRowsHeight;
        calcY += 34; // total row after dashed divider
        calcY += 30 + 46; // bottom divider + thank you
        const totalHeight = calcY + 48; // bottom padding

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = Math.max(420, totalHeight);
        const ctx = canvas.getContext('2d');

        // Crisp white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Top blue accent bar
        ctx.fillStyle = '#229ed9';
        ctx.fillRect(0, 0, canvas.width, 14);

        let y = 66;

        // Shop title
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.font = `800 38px ${fontFamily}`;
        ctx.fillText(title, width / 2, y);
        y += 38;

        if (subTitle) {
            ctx.fillStyle = '#334155';
            ctx.font = `700 22px ${fontFamily}`;
            ctx.fillText(subTitle, width / 2, y);
            y += 32;
        }

        ctx.fillStyle = '#64748b';
        ctx.font = `500 21px ${fontFamily}`;
        ctx.fillText(dateText, width / 2, y);
        y += 30;

        if (phoneText) {
            ctx.fillStyle = '#059669';
            ctx.font = `600 21px ${fontFamily}`;
            ctx.fillText(phoneText, width / 2, y);
            y += 30;
        }

        const drawDashedLine = (lineY) => {
            ctx.save();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([10, 8]);
            ctx.beginPath();
            ctx.moveTo(padX, lineY);
            ctx.lineTo(width - padX, lineY);
            ctx.stroke();
            ctx.restore();
        };

        y += 10;
        drawDashedLine(y);
        y += 36;

        // Table headers
        const xName = padX;
        const xQty = padX + 380;
        const xPrice = padX + 520;
        const xSum = width - padX;

        ctx.fillStyle = '#64748b';
        ctx.font = `700 20px ${fontFamily}`;
        ctx.textAlign = 'left';
        ctx.fillText('Nomi', xName, y);
        ctx.textAlign = 'right';
        ctx.fillText('Dona', xQty, y);
        ctx.fillText('Narxi', xPrice, y);
        ctx.fillText('Summa', xSum, y);
        y += 14;

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(width - padX, y);
        ctx.stroke();
        y += 32;

        // Rows
        wrappedItems.forEach((item, index) => {
            ctx.fillStyle = '#0f172a';
            ctx.font = `600 23px ${fontFamily}`;
            ctx.textAlign = 'left';
            item.nameLines.forEach((ln, idx) => {
                ctx.fillText(ln, xName, y + idx * 30);
            });

            ctx.font = `500 22px ${fontFamily}`;
            ctx.textAlign = 'right';
            ctx.fillText(String(item.qty), xQty, y);
            ctx.fillText(formatNumber(item.price), xPrice, y);
            ctx.font = `700 22px ${fontFamily}`;
            ctx.fillText(formatNumber(item.sum), xSum, y);

            const rowBottom = y + (item.nameLines.length - 1) * 30 + 18;
            if (index < wrappedItems.length - 1) {
                ctx.strokeStyle = '#f1f5f9';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(padX, rowBottom);
                ctx.lineTo(width - padX, rowBottom);
                ctx.stroke();
            }
            y = rowBottom + 32;
        });

        drawDashedLine(y - 18);
        y += 34;

        // Total row
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 32px ${fontFamily}`;
        ctx.textAlign = 'left';
        ctx.fillText('Jami summa:', padX, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#059669';
        ctx.fillText(formatCurrency(totalSum), width - padX, y);
        y += 30;

        drawDashedLine(y);
        y += 46;

        // Footer thank you
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 24px ${fontFamily}`;
        ctx.fillText('xostavar xaridingiz uchun raxmat!', width / 2, y);

        return canvas;
    };

    const dataUrlToBytes = (dataUrl) => {
        const base64 = dataUrl.split(',')[1];
        const binStr = atob(base64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) {
            bytes[i] = binStr.charCodeAt(i);
        }
        return bytes;
    };

    // Pure-JS valid PDF 1.4 builder wrapping crisp receipt JPEG (zero external dependencies)
    const buildPdfFromCanvas = (canvas) => {
        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
        const jpegBytes = dataUrlToBytes(jpegDataUrl);
        const pdfWidth = 280; // points (~99mm, crisp on mobile screens)
        const pdfHeight = Math.round((canvas.height / canvas.width) * pdfWidth);

        const encoder = new TextEncoder();
        const chunks = [];
        let offset = 0;
        const pushBytes = (u8) => {
            chunks.push(u8);
            offset += u8.length;
        };
        const pushStr = (str) => pushBytes(encoder.encode(str));

        const contentStream = `q\n${pdfWidth} 0 0 ${pdfHeight} 0 0 cm\n/Im0 Do\nQ\n`;
        const contentBytes = encoder.encode(contentStream);

        const offsets = [0];

        pushStr('%PDF-1.4\n');
        pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

        offsets.push(offset);
        pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

        offsets.push(offset);
        pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

        offsets.push(offset);
        pushStr(
            `3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pdfWidth} ${pdfHeight}] /Contents 5 0 R >>\nendobj\n`
        );

        offsets.push(offset);
        pushStr(
            `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
        );
        pushBytes(jpegBytes);
        pushStr('\nendstream\nendobj\n');

        offsets.push(offset);
        pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
        pushBytes(contentBytes);
        pushStr('endstream\nendobj\n');

        const xrefOffset = offset;
        pushStr(`xref\n0 ${offsets.length}\n`);
        pushStr('0000000000 65535 f \n');
        for (let i = 1; i < offsets.length; i++) {
            pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
        }

        pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

        const blob = new Blob(chunks, { type: 'application/pdf' });
        return { blob, jpegDataUrl };
    };

    const regenerateReceiptPdf = () => {
        const canvas = renderReceiptCanvas();
        currentReceiptCanvas = canvas;
        const { blob, jpegDataUrl } = buildPdfFromCanvas(canvas);
        const fileName = getNormalizedPdfName();
        currentPdfFile = new File([blob], fileName, { type: 'application/pdf' });
        currentPdfDataUrl = jpegDataUrl;
        pdfPreviewImg.src = jpegDataUrl;
        pdfStatusText.textContent = `Tayyor (${formatBytes(currentPdfFile.size)})`;
        pdfStatusText.classList.add('ready');
        if (tgGuideFilename) tgGuideFilename.textContent = fileName;
    };

    const copyReceiptImageToClipboard = async () => {
        if (!currentReceiptCanvas) regenerateReceiptPdf();
        if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
            return false;
        }
        try {
            const pngBlob = await new Promise((resolve) => {
                currentReceiptCanvas.toBlob(resolve, 'image/png');
            });
            if (!pngBlob) return false;
            await navigator.clipboard.write([
                new ClipboardItem({ 'image/png': pngBlob })
            ]);
            return true;
        } catch {
            return false;
        }
    };

    const downloadCurrentPdf = () => {
        if (!currentPdfFile) regenerateReceiptPdf();
        const downloadUrl = URL.createObjectURL(currentPdfFile);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = currentPdfFile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
    };

    const buildTelegramText = () => {
        return `${buildReceiptText()}\nxostavar xaridingiz uchun raxmat!`;
    };

    const openTgModal = () => {
        if (items.length === 0) {
            showToast("Avval kamida bitta mahsulot qo'shing!", 'error');
            pName.focus();
            return;
        }
        updateTime();
        tgPhoneInput.value = formatUzPhoneDisplay(customerPhoneInput.value);
        tgPreviewText.value = buildTelegramText();
        tgSentGuide.classList.add('hidden');
        regenerateReceiptPdf();
        checkTelegramBotStatus();
        tgModal.classList.remove('hidden');
        tgPhoneInput.focus();
    };

    const closeTgModal = () => {
        tgModal.classList.add('hidden');
    };

    sendTgBtn.addEventListener('click', openTgModal);
    closeTgModalBtn.addEventListener('click', closeTgModal);
    tgModal.addEventListener('click', (e) => {
        if (e.target === tgModal) closeTgModal();
    });

    pdfFileNameInput.addEventListener('input', () => {
        savePdfName();
        if (!tgModal.classList.contains('hidden')) {
            regenerateReceiptPdf();
        }
    });

    tgPhoneInput.addEventListener('input', () => {
        if (!tgModal.classList.contains('hidden')) {
            regenerateReceiptPdf();
        }
    });

    const copyTelegramText = async () => {
        const text = tgPreviewText.value.trim();
        if (!text) return false;
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            try {
                tgPreviewText.select();
                return document.execCommand('copy');
            } catch {
                return false;
            }
        }
    };

    const openDirectTelegramChatWithPdf = async () => {
        const phoneE164 = getFullE164Phone(tgPhoneInput.value);
        if (!phoneE164) {
            showToast("Telegram telefon raqamini to'liq kiriting (9 ta raqam)!", 'error');
            tgPhoneInput.focus();
            return;
        }

        savePdfName();
        regenerateReceiptPdf();

        // Copy receipt image while tab still has focus (otherwise Chrome throws NotAllowedError)
        const imgCopied = await copyReceiptImageToClipboard();
        let textCopied = false;
        if (!imgCopied) {
            textCopied = await copyTelegramText();
        }

        // Download the PDF receipt for attaching as a file
        downloadCurrentPdf();
        tgSentGuide.classList.remove('hidden');

        // Open Telegram chat
        const chatUrl = `https://t.me/${phoneE164}`;
        const popup = window.open(chatUrl, '_blank', 'noopener,noreferrer');

        if (!popup) {
            showToast(
                `Brauzer Telegram oynasini blokladi. "${currentPdfFile.name}" yuklab olindi — t.me/${phoneE164} ni qo'lda oching.`,
                'error'
            );
            return;
        }

        if (imgCopied) {
            showToast(
                `${phoneE164} chati ochildi! Chek rasmi nusxalandi — chatda Ctrl+V + Enter bosing (PDF ham yuklab olindi).`,
                'success'
            );
        } else if (textCopied) {
            showToast(
                `${phoneE164} chati ochildi! "${currentPdfFile.name}" yuklab olindi va matn nusxalandi.`,
                'success'
            );
        } else {
            showToast(
                `${phoneE164} chati ochildi! "${currentPdfFile.name}" yuklab olindi — skrepka (📎) orqali yuboring.`,
                'success'
            );
        }
    };

    tgChatIdInput.addEventListener('input', () => {
        localStorage.setItem(STORAGE_KEY_TG_CHAT_ID, tgChatIdInput.value.trim());
    });

    tgSendBotBtn.addEventListener('click', async () => {
        if (window.location.protocol === 'file:') {
            showToast("Bot orqali avtomatik PDF yuborish Vercel'dagi saytda ishlaydi!", 'error');
            return;
        }

        savePdfName();
        regenerateReceiptPdf();
        const chatId = tgChatIdInput.value.trim();
        localStorage.setItem(STORAGE_KEY_TG_CHAT_ID, chatId);

        tgSendBotBtn.disabled = true;
        tgSendBotBtn.textContent = 'PDF yuborilmoqda...';

        try {
            const pdfBase64 = await blobToBase64(currentPdfFile);
            const res = await fetch('/api/send-telegram', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chatId,
                    fileName: currentPdfFile.name,
                    caption: tgPreviewText.value.trim(),
                    pdfBase64
                })
            });

            const data = await res.json().catch(() => ({}));
            if (res.status === 404) {
                throw new Error("Vercel'da /api/send-telegram topilmadi (redeploy qiling va Framework Preset: Other ekanini tekshiring).");
            }
            if (!res.ok || data.ok === false) {
                throw new Error(data.error || `Server xatosi (${res.status})`);
            }

            showToast(`"${currentPdfFile.name}" Telegramga avtomatik yuborildi!`, 'success');
        } catch (err) {
            showToast(`Telegram bot xatosi: ${err.message}`, 'error');
        } finally {
            tgSendBotBtn.disabled = false;
            tgSendBotBtn.textContent = 'Bot orqali PDF yuborish (avtomatik)';
        }
    });

    tgOpenChatBtn.addEventListener('click', openDirectTelegramChatWithPdf);
    tgPhoneInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            openDirectTelegramChatWithPdf();
        }
    });

    tgCopyImgBtn.addEventListener('click', async () => {
        regenerateReceiptPdf();
        const copied = await copyReceiptImageToClipboard();
        if (copied) {
            showToast('Chek rasmi nusxalandi! Telegram chatida Ctrl+V bosing.', 'success');
        } else {
            showToast("Brauzer rasm nusxalashni qo'llamadi (HTTPS/Vercel'da ishlaydi). PDF yuklab olib yuboring.", 'error');
        }
    });

    tgSharePdfBtn.addEventListener('click', async () => {
        savePdfName();
        regenerateReceiptPdf();

        const shareData = {
            title: currentPdfFile.name,
            text: tgPreviewText.value.trim(),
            files: [currentPdfFile]
        };

        if (navigator.canShare && navigator.canShare({ files: [currentPdfFile] })) {
            try {
                await navigator.share(shareData);
                showToast('PDF chek ulashish oynasi ochildi!', 'success');
                return;
            } catch (err) {
                if (err && err.name === 'AbortError') return;
            }
        }

        downloadCurrentPdf();
        showToast(
            `Brauzer to'g'ridan-to'g'ri fayl ulashishni qo'llamadi. "${currentPdfFile.name}" yuklab olindi — Telegram chatga tashlashingiz mumkin!`,
            'info'
        );
    });

    tgDownloadPdfBtn.addEventListener('click', () => {
        savePdfName();
        regenerateReceiptPdf();
        downloadCurrentPdf();
        showToast(`"${currentPdfFile.name}" yuklab olindi`, 'success');
    });

    tgCopyTextBtn.addEventListener('click', async () => {
        const copied = await copyTelegramText();
        showToast(
            copied ? 'Telegram chek matni nusxalandi!' : 'Matnni nusxalashda xatolik',
            copied ? 'success' : 'error'
        );
    });

    // Initial render
    renderItems();
});
