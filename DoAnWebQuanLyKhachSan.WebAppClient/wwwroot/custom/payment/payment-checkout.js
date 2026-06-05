(function (window, document) {
    "use strict";

    const apiBaseUrl = window.appConfig?.apiBaseUrl || (window.location.protocol === "https:" ? "https://localhost:7003" : "http://localhost:5010");
    const guestBookingStorageKey = "webappclient_guest_booking_access";
    const paymentCountdownMinutes = 15;
    const paymentCountdownDurationMs = paymentCountdownMinutes * 60 * 1000;
    const stateElement = document.getElementById("paymentState");
    const formElement = document.getElementById("paymentCheckoutForm");
    const methodsContainer = document.getElementById("paymentMethodsContainer");
    const submitButton = document.getElementById("paymentSubmitButton");
    const resultSection = document.getElementById("paymentResultSection");
    const countdownElement = document.getElementById("paymentCountdown");
    const countdownClockElement = document.getElementById("paymentCountdownClock");
    const countdownMessageElement = document.getElementById("paymentCountdownMessage");
    const expiredModalElement = document.getElementById("paymentExpiredModal");
    const expiredModalMessageElement = document.getElementById("paymentExpiredModalMessage");
    const bookingIdElement = document.getElementById("paymentBookingId");
    const customerNameElement = document.getElementById("paymentCustomerName");
    const roomNameElement = document.getElementById("paymentRoomName");
    const roomPriceElement = document.getElementById("paymentRoomPrice");
    const stayDatesElement = document.getElementById("paymentStayDates");
    const depositElement = document.getElementById("paymentDeposit");
    const qrImageElement = document.getElementById("paymentQrImage");
    const qrEmptyElement = document.getElementById("paymentQrEmpty");
    const qrContentElement = document.getElementById("paymentQrContent");
    const resultInvoiceIdElement = document.getElementById("paymentResultInvoiceId");
    const resultMethodElement = document.getElementById("paymentResultMethod");
    const resultTotalAmountElement = document.getElementById("paymentResultTotalAmount");
    const resultQrElement = document.getElementById("paymentResultQr");

    if (!formElement || !methodsContainer || !submitButton || !stateElement) {
        return;
    }

    const state = {
        bookingId: 0,
        payments: [],
        selectedPaymentId: 0,
        guestAccessToken: "",
        countdownExpiresAt: 0,
        countdownTimerId: null,
        bookingStatus: 0,
        isExpired: false,
        isCancellingExpiredBooking: false,
        hasCancelledExpiredBooking: false
    };

    function getSession() {
        return window.webAppClientAuth?.getSession?.() || null;
    }

    function parseGuestBookingStore() {
        try {
            const rawValue = window.localStorage.getItem(guestBookingStorageKey);
            return rawValue ? (JSON.parse(rawValue) || {}) : {};
        } catch (error) {
            return {};
        }
    }

    function saveGuestBookingStore(store) {
        try {
            window.localStorage.setItem(guestBookingStorageKey, JSON.stringify(store || {}));
        } catch (error) {
            // Ignore storage errors and keep checkout usable in current page.
        }
    }

    function persistGuestAccessForBooking(bookingId, guestAccessToken) {
        const normalizedBookingId = Number.parseInt(String(bookingId || ""), 10);
        if (!normalizedBookingId || !guestAccessToken) {
            return;
        }

        const store = parseGuestBookingStore();
        store[String(normalizedBookingId)] = {
            ...(store[String(normalizedBookingId)] || {}),
            guestAccessToken: String(guestAccessToken),
            savedAt: new Date().toISOString()
        };
        saveGuestBookingStore(store);
    }

    function clearBookingStoreEntry(bookingId) {
        const normalizedBookingId = Number.parseInt(String(bookingId || ""), 10);
        if (!normalizedBookingId) {
            return;
        }

        const store = parseGuestBookingStore();
        delete store[String(normalizedBookingId)];
        saveGuestBookingStore(store);
    }

    function resolveGuestAccessToken() {
        const query = new URLSearchParams(window.location.search);
        const queryToken = String(query.get("guestAccessToken") || "").trim();
        if (queryToken) {
            persistGuestAccessForBooking(state.bookingId, queryToken);
            query.delete("guestAccessToken");
            const cleanedQuery = query.toString();
            const cleanedUrl = `${window.location.pathname}${cleanedQuery ? `?${cleanedQuery}` : ""}`;
            window.history.replaceState({}, document.title, cleanedUrl);
            return queryToken;
        }

        const store = parseGuestBookingStore();
        return String(store[String(state.bookingId)]?.guestAccessToken || "").trim();
    }

    function getAuthHeaders() {
        const session = getSession();
        const headers = {
            "Content-Type": "application/json"
        };

        if (session?.accessToken) {
            headers.Authorization = `Bearer ${session.accessToken}`;
        } else if (state.guestAccessToken) {
            headers["X-Guest-Access-Token"] = state.guestAccessToken;
        }

        return headers;
    }

    function formatCurrency(value) {
        const amount = Number(value || 0);
        if (Number.isNaN(amount)) {
            return "--";
        }

        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
            maximumFractionDigits: 0
        }).format(amount);
    }

    function formatDate(value) {
        if (!value) {
            return "--";
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return "--";
        }

        return new Intl.DateTimeFormat("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }).format(date);
    }

    function formatValue(value) {
        return value === null || value === undefined || value === "" ? "--" : String(value);
    }

    function normalizeMethodKey(method) {
        return String(method || "")
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "");
    }

    function formatMethod(method) {
        const normalized = normalizeMethodKey(method);
        if (normalized === "cash" || normalized === "tienmat") {
            return "Tien mat";
        }

        if (normalized === "banktransfer" || normalized === "chuyenkhoan") {
            return "Chuyen khoan";
        }

        if (normalized === "momo") {
            return "Momo";
        }

        if (normalized === "zalopay") {
            return "Zalo Pay";
        }

        return formatValue(method);
    }

    function isBankTransfer(method) {
        const normalized = normalizeMethodKey(method);
        return normalized === "banktransfer"
            || normalized === "chuyenkhoan"
            || normalized === "momo"
            || normalized === "zalopay";
    }

    function setState(message, isError) {
        stateElement.textContent = message;
        stateElement.classList.toggle("is-error", Boolean(isError));
    }

    function formatRemainingTime(remainingMs) {
        const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    function syncPaymentAvailability() {
        submitButton.disabled = state.isExpired || state.isCancellingExpiredBooking;
    }

    function showExpiredModal(message) {
        if (expiredModalMessageElement) {
            expiredModalMessageElement.textContent = message || "Phòng đã bị hủy do quá hạn thanh toán.";
        }

        if (expiredModalElement) {
            expiredModalElement.classList.add("is-visible");
            expiredModalElement.setAttribute("aria-hidden", "false");
        }
    }

    async function cancelExpiredBooking() {
        if (state.hasCancelledExpiredBooking || state.isCancellingExpiredBooking || !state.bookingId) {
            return;
        }

        state.isCancellingExpiredBooking = true;
        syncPaymentAvailability();

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/booking/${state.bookingId}/cancel`, {
                method: "POST",
                headers: getAuthHeaders()
            });
            const payload = await parseJsonResponse(response);
            const statusCode = Number(payload?.statusCode ?? payload?.StatusCode ?? response.status);
            if (!response.ok || statusCode >= 400) {
                throw new Error(payload?.message || payload?.Message || "Khong the huy booking khi het han thanh toan.");
            }

            state.hasCancelledExpiredBooking = true;
            clearBookingStoreEntry(state.bookingId);
            window.appNotifier?.warning?.("Phòng đã bị hủy do quá hạn thanh toán.");
            showExpiredModal("Phòng đã bị hủy do quá hạn thanh toán.");
        } catch (error) {
            setState(error?.message || "Khong the huy booking khi het han thanh toan.", true);
            window.appNotifier?.error?.(error?.message || "Khong the huy booking khi het han thanh toan.");
        } finally {
            state.isCancellingExpiredBooking = false;
            syncPaymentAvailability();
        }
    }

    function updateCountdownView() {
        if (!countdownElement || !countdownClockElement || !countdownMessageElement) {
            return;
        }

        const remainingMs = state.countdownExpiresAt - Date.now();
        const isExpired = remainingMs <= 0;
        const isWarning = remainingMs > 0 && remainingMs <= 5 * 60 * 1000;

        state.isExpired = isExpired;
        countdownClockElement.textContent = formatRemainingTime(remainingMs);
        countdownElement.classList.toggle("is-warning", isWarning || isExpired);

        if (isExpired) {
            countdownMessageElement.textContent = "Đã hết 15 phút thanh toán. Vui lòng tạo lại giao dịch nếu cần tiếp tục.";
            setState("Da het thoi gian thanh toan cho booking nay.", true);
            if (state.countdownTimerId) {
                window.clearInterval(state.countdownTimerId);
                state.countdownTimerId = null;
            }

            cancelExpiredBooking();
        } else if (isWarning) {
            countdownMessageElement.textContent = "Thời gian còn lại sắp hết. Hãy xác nhận thanh toán trước khi đồng hồ về 00:00.";
        } else {
            countdownMessageElement.textContent = "Bạn có 15 phút để hoàn tất giao dịch cho booking này.";
        }

        syncPaymentAvailability();
    }

    function startCountdown() {
        if (!state.countdownExpiresAt) {
            state.countdownExpiresAt = Date.now() + paymentCountdownDurationMs;
        }

        updateCountdownView();

        if (state.countdownTimerId) {
            window.clearInterval(state.countdownTimerId);
        }

        state.countdownTimerId = window.setInterval(updateCountdownView, 1000);
    }

    function parseJsonResponse(response) {
        return response.text().then(rawText => {
            if (!rawText) {
                return null;
            }

            try {
                return JSON.parse(rawText);
            } catch (error) {
                return null;
            }
        });
    }

    function getResultObject(payload) {
        return payload?.resultObj ?? payload?.ResultObj ?? payload ?? null;
    }

    function buildQrContent(payment) {
        if (!payment || !isBankTransfer(payment.method ?? payment.Method)) {
            return "";
        }

        const accountNumber = String(payment.accountNumber ?? payment.AccountNumber ?? "").trim();
        if (!accountNumber) {
            return "";
        }

        const bankName = String(payment.bankName ?? payment.BankName ?? "").trim();
        const accountName = String(payment.accountName ?? payment.AccountName ?? "").trim();
        return `BANK:${bankName}|ACCOUNT:${accountNumber}|NAME:${accountName}`;
    }

    function buildQrImageUrl(content) {
        return `https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(content)}`;
    }

    function getSelectedPayment() {
        return state.payments.find(item => Number(item?.id ?? item?.Id) === Number(state.selectedPaymentId)) || null;
    }

    function renderMethods() {
        if (!state.payments.length) {
            methodsContainer.innerHTML = "<div class='payment-text'>Khong co cau hinh thanh toan kha dung.</div>";
            return;
        }

        methodsContainer.innerHTML = state.payments.map(payment => {
            const id = Number(payment?.id ?? payment?.Id ?? 0);
            const method = payment?.method ?? payment?.Method ?? "";
            const accountName = payment?.accountName ?? payment?.AccountName ?? "";
            const accountNumber = payment?.accountNumber ?? payment?.AccountNumber ?? "";
            const bankName = payment?.bankName ?? payment?.BankName ?? "";
            const selected = id === state.selectedPaymentId;
            const title = formatMethod(method);
            const provider = bankName || "Khong co nha cung cap";
            const reference = accountNumber || "Khong yeu cau so tai khoan";

            return `
                <label class="payment-method${selected ? " is-selected" : ""}" data-payment-id="${id}">
                    <div class="payment-method__body">
                        <div class="payment-method__content">
                            <strong class="payment-method__name">${title}</strong>
                            <span class="payment-method__line">Ten tai khoan: ${formatValue(accountName || "--")}</span>
                            <span class="payment-method__line">So tai khoan / So vi: ${formatValue(reference)}</span>
                            <span class="payment-method__line">Ngan hang / Nha cung cap: ${formatValue(provider)}</span>
                        </div>
                        <input class="payment-method__check" type="checkbox" name="paymentMethodCheckbox" value="${id}" ${selected ? "checked" : ""}>
                    </div>
                </label>`;
        }).join("");
    }

    function renderSelectedPayment() {
        const payment = getSelectedPayment();
        const qrContent = buildQrContent(payment);
        qrContentElement.textContent = qrContent || "--";

        if (qrContent) {
            qrImageElement.src = buildQrImageUrl(qrContent);
            qrImageElement.hidden = false;
            qrEmptyElement.hidden = true;
        } else {
            qrImageElement.src = "";
            qrImageElement.hidden = true;
            qrEmptyElement.hidden = false;
        }
    }

    async function loadBookingDetail() {
        const response = await fetch(`${apiBaseUrl}/api/client/booking/${state.bookingId}`, {
            headers: getAuthHeaders()
        });
        const payload = await parseJsonResponse(response);
        const result = getResultObject(payload);
        if (!response.ok || Number(payload?.statusCode ?? payload?.StatusCode ?? response.status) >= 400 || !result) {
            throw new Error(payload?.message || payload?.Message || "Khong the tai thong tin booking.");
        }

        state.bookingStatus = Number(result.bookingStatus ?? result.BookingStatus ?? 0);
        const bookingExpireValue = result.bookingExpire ?? result.BookingExpire ?? null;
        const parsedBookingExpire = bookingExpireValue ? Date.parse(String(bookingExpireValue)) : Number.NaN;
        state.countdownExpiresAt = Number.isFinite(parsedBookingExpire) ? parsedBookingExpire : (Date.now() + paymentCountdownDurationMs);

        bookingIdElement.textContent = `#${result.id ?? result.Id ?? state.bookingId}`;
        customerNameElement.textContent = result.customerName ?? result.CustomerName ?? "--";
        roomNameElement.textContent = result.roomName ?? result.RoomName ?? "--";
        roomPriceElement.textContent = formatCurrency(result.roomPrice ?? result.RoomPrice);
        stayDatesElement.textContent = `${formatDate(result.dateStart ?? result.DateStart)} - ${formatDate(result.dateEnd ?? result.DateEnd)}`;
        depositElement.textContent = formatCurrency(result.deposit ?? result.Deposit);
    }

    async function loadPayments() {
        const response = await fetch(`${apiBaseUrl}/api/client/payment/checkout-options`, {
            headers: getAuthHeaders()
        });
        const payload = await parseJsonResponse(response);
        const result = getResultObject(payload);
        if (!response.ok || Number(payload?.statusCode ?? payload?.StatusCode ?? response.status) >= 400 || !Array.isArray(result)) {
            throw new Error(payload?.message || payload?.Message || "Khong the tai danh sach thanh toan.");
        }

        state.payments = result;
        state.selectedPaymentId = Number(result[0]?.id ?? result[0]?.Id ?? 0);
        renderMethods();
        renderSelectedPayment();
    }

    function buildPayload() {
        const payment = getSelectedPayment();
        return {
            BookingId: state.bookingId,
            PaymentId: payment ? Number(payment.id ?? payment.Id) : null,
            GuestAccessToken: state.guestAccessToken || null,
            Method: payment?.method ?? payment?.Method ?? "",
            AccountName: payment?.accountName ?? payment?.AccountName ?? null,
            AccountNumber: payment?.accountNumber ?? payment?.AccountNumber ?? null,
            BankName: payment?.bankName ?? payment?.BankName ?? null
        };
    }

    function validatePayload(payload) {
        if (!state.bookingId) {
            return "Khong tim thay booking de thanh toan.";
        }

        if (state.bookingStatus === -1) {
            return "Booking nay da bi huy.";
        }

        if (state.bookingStatus === 1) {
            return "Booking nay da duoc thanh toan.";
        }

        if (state.isExpired) {
            return "Da het thoi gian thanh toan 15 phut cho booking nay.";
        }

        if (!getSession()?.accessToken && !state.guestAccessToken) {
            return "Khong tim thay quyen truy cap booking cho khach vang lai.";
        }

        if (!payload.PaymentId) {
            return "Vui long chon mot cau hinh thanh toan.";
        }

        return "";
    }

    function renderResult(result) {
        resultSection.hidden = false;
        resultInvoiceIdElement.textContent = `#${result.invoiceId ?? result.InvoiceId ?? "--"}`;
        resultMethodElement.textContent = formatMethod(result.method ?? result.Method ?? "--");
        resultTotalAmountElement.textContent = formatCurrency(result.totalAmount ?? result.TotalAmount);
        resultQrElement.textContent = result.qrContent ?? result.QrContent ?? "--";
    }

    async function submitPayment(event) {
        event.preventDefault();

        const payload = buildPayload();
        const validationMessage = validatePayload(payload);
        if (validationMessage) {
            setState(validationMessage, true);
            window.appNotifier?.warning(validationMessage);
            return;
        }

        submitButton.disabled = true;
        setState("Dang tao giao dich thanh toan...", false);

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/payment/online`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const body = await parseJsonResponse(response);
            const result = getResultObject(body);
            if (!response.ok || Number(body?.statusCode ?? body?.StatusCode ?? response.status) >= 400 || !result) {
                throw new Error(body?.message || body?.Message || "Khong the tao giao dich thanh toan.");
            }

            setState(body?.message || body?.Message || "Da tao giao dich thanh toan.", false);
            renderResult(result);
            if (state.countdownTimerId) {
                window.clearInterval(state.countdownTimerId);
                state.countdownTimerId = null;
            }
            window.appNotifier?.success?.(body?.message || body?.Message || "Thanh toan thanh cong.");
        } catch (error) {
            setState(error?.message || "Khong the tao giao dich thanh toan.", true);
            window.appNotifier?.error(error?.message || "Khong the tao giao dich thanh toan.");
        } finally {
            syncPaymentAvailability();
        }
    }

    function initializeBookingId() {
        const query = new URLSearchParams(window.location.search);
        state.bookingId = Number.parseInt(String(query.get("bookingId") || ""), 10) || 0;
    }

    function bindEvents() {
        methodsContainer.addEventListener("click", event => {
            const methodCard = event.target.closest(".payment-method");
            if (!methodCard) {
                return;
            }

            state.selectedPaymentId = Number(methodCard.dataset.paymentId || 0);
            renderMethods();
            renderSelectedPayment();
        });

        methodsContainer.addEventListener("change", event => {
            const input = event.target.closest("input[name='paymentMethodCheckbox']");
            if (!input) {
                return;
            }

            state.selectedPaymentId = Number(input.value || 0);
            renderMethods();
            renderSelectedPayment();
        });

        formElement.addEventListener("submit", submitPayment);
    }

    async function initialize() {
        initializeBookingId();
        state.guestAccessToken = resolveGuestAccessToken();

        if (!state.bookingId) {
            setState("Khong tim thay booking de thanh toan.", true);
            return;
        }

        if (!getSession()?.accessToken && !state.guestAccessToken) {
            setState("Khong tim thay guest access token cho booking nay. Vui long dat phong lai hoac dang nhap.", true);
            return;
        }

        try {
            await Promise.all([
                loadBookingDetail(),
                loadPayments()
            ]);

            if (state.bookingStatus === -1) {
                state.isExpired = true;
                showExpiredModal("Phòng đã bị hủy do quá hạn thanh toán.");
                setState("Booking nay da bi huy.", true);
                syncPaymentAvailability();
                return;
            }

            startCountdown();
            setState("Chon cau hinh thanh toan va xac nhan de tao giao dich.", false);
        } catch (error) {
            setState(error?.message || "Khong the khoi tao man hinh thanh toan.", true);
        }
    }

    bindEvents();
    initialize();
})(window, document);
