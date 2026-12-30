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

    // Telegram + APK modal
    const tgModal = document.getElementById('tg-modal');
    const closeTgModalBtn = document.getElementById('close-tg-modal');
    const tgPhoneInput = document.getElementById('tg-phone');
    const apkStatusText = document.getElementById('apk-status-text');
    const apkFileNameInput = document.getElementById('apk-file-name');
    const apkFileInput = document.getElementById('apk-file-input');
    const removeApkBtn = document.getElementById('remove-apk-btn');
    const apkUrlInput = document.getElementById('apk-url-input');
    const tgPreviewText = document.getElementById('tg-preview-text');
    const tgOpenChatBtn = document.getElementById('tg-open-chat-btn');
    const tgShareLinkBtn = document.getElementById('tg-share-link-btn');
    const tgShareApkBtn = document.getElementById('tg-share-apk-btn');
    const tgDownloadApkBtn = document.getElementById('tg-download-apk-btn');
    const tgCopyTextBtn = document.getElementById('tg-copy-text-btn');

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
    const STORAGE_KEY_APK_META = 'kassa_tg_apk_meta_v1';
    const DEFAULT_APK_NAME = 'xostavar xaridingiz uchun raxmat.apk';
    const APK_DB_NAME = 'kassa_apk_store';
    const APK_STORE_NAME = 'files';
    const APK_RECORD_KEY = 'current_apk';

    let items = [];
    let toastTimer = null;
    let storedApkBlob = null;
    let storedApkSize = 0;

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

    // --- Telegram + APK Share ---
    const loadApkMeta = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY_APK_META);
            if (!raw) return { name: DEFAULT_APK_NAME, url: '' };
            const parsed = JSON.parse(raw);
            return {
                name: (parsed.name || DEFAULT_APK_NAME).trim() || DEFAULT_APK_NAME,
                url: (parsed.url || '').trim()
            };
        } catch {
            return { name: DEFAULT_APK_NAME, url: '' };
        }
    };

    const apkMeta = loadApkMeta();
    apkFileNameInput.value = apkMeta.name;
    apkUrlInput.value = apkMeta.url;

    const saveApkMeta = () => {
        const cleanName = getNormalizedApkName();
        localStorage.setItem(STORAGE_KEY_APK_META, JSON.stringify({
            name: cleanName,
            url: apkUrlInput.value.trim()
        }));
    };

    const getNormalizedApkName = () => {
        const raw = (apkFileNameInput.value || DEFAULT_APK_NAME).trim() || DEFAULT_APK_NAME;
        const safe = raw.replace(/[\\/:*?"<>|]/g, '').trim() || 'xostavar xaridingiz uchun raxmat';
        return safe.toLowerCase().endsWith('.apk') ? safe : `${safe}.apk`;
    };

    const formatBytes = (bytes) => {
        if (!bytes) return '0 B';
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    // IndexedDB helpers so the chosen APK persists across reloads
    const openApkDb = () => new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) {
            reject(new Error('IndexedDB qo\'llab-quvvatlanmaydi'));
            return;
        }
        const request = indexedDB.open(APK_DB_NAME, 1);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(APK_STORE_NAME)) {
                db.createObjectStore(APK_STORE_NAME);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    const persistApkBlob = async (blob) => {
        const db = await openApkDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(APK_STORE_NAME, 'readwrite');
            tx.objectStore(APK_STORE_NAME).put(blob, APK_RECORD_KEY);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    };

    const readApkBlob = async () => {
        const db = await openApkDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(APK_STORE_NAME, 'readonly');
            const req = tx.objectStore(APK_STORE_NAME).get(APK_RECORD_KEY);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    };

    const clearApkBlob = async () => {
        const db = await openApkDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(APK_STORE_NAME, 'readwrite');
            tx.objectStore(APK_STORE_NAME).delete(APK_RECORD_KEY);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    };

    const updateApkStatus = () => {
        if (storedApkBlob) {
            apkStatusText.textContent = `Tayyor: ${getNormalizedApkName()} (${formatBytes(storedApkSize)})`;
            apkStatusText.classList.add('ready');
            removeApkBtn.classList.remove('hidden');
            tgDownloadApkBtn.disabled = false;
            tgShareApkBtn.disabled = false;
        } else {
            apkStatusText.textContent = 'Fayl tanlanmagan';
            apkStatusText.classList.remove('ready');
            removeApkBtn.classList.add('hidden');
            tgDownloadApkBtn.disabled = true;
            tgShareApkBtn.disabled = false;
        }
    };

    const buildTelegramText = () => {
        const lines = [buildReceiptText()];
        const apkName = getNormalizedApkName();
        const apkUrl = apkUrlInput.value.trim();
        lines.push('');
        lines.push(`APK: ${apkName}`);
        if (apkUrl) {
            lines.push(`Yuklab olish: ${apkUrl}`);
        }
        lines.push('xostavar xaridingiz uchun raxmat!');
        return lines.join('\n');
    };

    // Restore saved APK file on load
    readApkBlob()
        .then((blob) => {
            if (blob) {
                storedApkBlob = blob;
                storedApkSize = blob.size || 0;
            }
            updateApkStatus();
        })
        .catch(() => {
            updateApkStatus();
        });

    const openTgModal = () => {
        updateTime();
        tgPhoneInput.value = formatUzPhoneDisplay(customerPhoneInput.value);
        tgPreviewText.value = items.length > 0 ? buildTelegramText() : 'xostavar xaridingiz uchun raxmat!';
        updateApkStatus();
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

    apkFileNameInput.addEventListener('input', () => {
        saveApkMeta();
        updateApkStatus();
    });

    apkUrlInput.addEventListener('input', () => {
        saveApkMeta();
        tgPreviewText.value = buildTelegramText();
    });

    apkFileInput.addEventListener('change', async () => {
        const file = apkFileInput.files && apkFileInput.files[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.apk')) {
            showToast("Faqat .apk fayl tanlang!", 'error');
            apkFileInput.value = '';
            return;
        }

        storedApkBlob = file;
        storedApkSize = file.size;
        updateApkStatus();

        try {
            await persistApkBlob(file);
            showToast(`APK saqlandi: ${getNormalizedApkName()}`, 'success');
        } catch {
            showToast('APK fayl vaqtincha yuklandi (saqlashda cheklov bor)', 'info');
        }
    });

    removeApkBtn.addEventListener('click', async () => {
        storedApkBlob = null;
        storedApkSize = 0;
        apkFileInput.value = '';
        updateApkStatus();
        try {
            await clearApkBlob();
        } catch {
            // ignore
        }
        showToast('APK fayl olib tashlandi', 'info');
    });

    const getNamedApkFile = () => {
        if (!storedApkBlob) return null;
        const name = getNormalizedApkName();
        return new File([storedApkBlob], name, {
            type: 'application/vnd.android.package-archive'
        });
    };

    const openDirectTelegramChat = async () => {
        const phoneE164 = getFullE164Phone(tgPhoneInput.value);
        if (!phoneE164) {
            showToast("Telegram telefon raqamini to'liq kiriting (9 ta raqam)!", 'error');
            tgPhoneInput.focus();
            return;
        }

        saveApkMeta();
        const text = tgPreviewText.value.trim();
        let copied = false;
        if (text) {
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch {
                try {
                    tgPreviewText.select();
                    copied = document.execCommand('copy');
                } catch {
                    copied = false;
                }
            }
        }

        const chatUrl = `https://t.me/${phoneE164}`;
        window.open(chatUrl, '_blank', 'noopener,noreferrer');

        if (copied) {
            showToast(
                `${phoneE164} chatiga o'tildi! Chek matni nusxalandi — chatga joylab (Ctrl+V) yuboring.`,
                'success'
            );
        } else {
            showToast(`${phoneE164} Telegram chatiga o'tildi`, 'success');
        }
    };

    tgOpenChatBtn.addEventListener('click', openDirectTelegramChat);
    tgPhoneInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            openDirectTelegramChat();
        }
    });

    tgShareLinkBtn.addEventListener('click', () => {
        saveApkMeta();
        const text = tgPreviewText.value.trim();
        const apkUrl = apkUrlInput.value.trim();
        const shareUrl = apkUrl
            ? `https://t.me/share/url?url=${encodeURIComponent(apkUrl)}&text=${encodeURIComponent(text)}`
            : `https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(text)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
        showToast('Telegram ulashish oynasi ochildi', 'success');
    });

    tgShareApkBtn.addEventListener('click', async () => {
        saveApkMeta();
        const apkFile = getNamedApkFile();
        if (!apkFile) {
            showToast("Avval \"APK fayl tanlash (.apk)\" tugmasi bilan fayl tanlang!", 'error');
            return;
        }

        const text = tgPreviewText.value.trim();
        const shareData = {
            title: getNormalizedApkName(),
            text,
            files: [apkFile]
        };

        if (navigator.canShare && navigator.canShare({ files: [apkFile] })) {
            try {
                await navigator.share(shareData);
                showToast('APK fayl ulashish oynasi ochildi!', 'success');
                return;
            } catch (err) {
                if (err && err.name === 'AbortError') return;
            }
        }

        // Fallback: download renamed APK so user can send it directly in Telegram
        const downloadUrl = URL.createObjectURL(apkFile);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = apkFile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

        showToast(
            `Brauzer to'g'ridan-to'g'ri fayl ulashishni qo'llamadi. "${apkFile.name}" yuklab olindi — Telegramga tashlashingiz mumkin!`,
            'info'
        );
    });

    tgDownloadApkBtn.addEventListener('click', () => {
        const apkFile = getNamedApkFile();
        if (!apkFile) {
            showToast("Avval APK fayl tanlang!", 'error');
            return;
        }
        const downloadUrl = URL.createObjectURL(apkFile);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = apkFile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
        showToast(`"${apkFile.name}" yuklab olindi`, 'success');
    });

    tgCopyTextBtn.addEventListener('click', async () => {
        const text = tgPreviewText.value;
        try {
            await navigator.clipboard.writeText(text);
            showToast('Telegram chek matni nusxalandi!', 'success');
        } catch {
            tgPreviewText.select();
            document.execCommand('copy');
            showToast('Telegram chek matni nusxalandi!', 'success');
        }
    });

    // Initial render
    renderItems();
});
