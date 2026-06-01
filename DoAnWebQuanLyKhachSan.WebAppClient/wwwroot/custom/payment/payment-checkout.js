(function (window, document) {
    "use strict";

    const apiBaseUrl = window.appConfig?.apiBaseUrl || (window.location.protocol === "https:" ? "https://localhost:7003" : "http://localhost:5010");
    const stateElement = document.getElementById("paymentState");
    const formElement = document.getElementById("paymentCheckoutForm");
    const methodsContainer = document.getElementById("paymentMethodsContainer");
    const submitButton = document.getElementById("paymentSubmitButton");
    const resultSection = document.getElementById("paymentResultSection");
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
        selectedPaymentId: 0
    };

    function getSession() {
        return window.webAppClientAuth?.getSession?.() || null;
    }

    function getAuthHeaders() {
        const session = getSession();
        return session?.accessToken
            ? {
                "Authorization": `Bearer ${session.accessToken}`,
                "Content-Type": "application/json"
            }
            : {
                "Content-Type": "application/json"
            };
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
            return "Ti?n m?t";
        }

        if (normalized === "banktransfer" || normalized === "chuyenkhoan") {
            return "Chuy?n kho?n";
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

    function getMethodBadge(method) {
        const normalized = normalizeMethodKey(method);
        if (normalized === "banktransfer"
            || normalized === "chuyenkhoan"
            || normalized === "momo"
            || normalized === "zalopay") {
            return "QR";
        }

        if (normalized === "cash" || normalized === "tienmat") {
            return "OFFLINE";
        }

        return "PAY";
    }

    function setState(message, isError) {
        stateElement.textContent = message;
        stateElement.classList.toggle("is-error", Boolean(isError));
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
            methodsContainer.innerHTML = "<div class='payment-text'>Kh�ng c� c?u h�nh thanh to�n kh? d?ng.</div>";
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
            const provider = bankName || "Kh�ng c� nh� cung c?p";
            const reference = accountNumber || "Kh�ng y�u c?u s? t�i kho?n";

            return `
                <label class="payment-method${selected ? " is-selected" : ""}" data-payment-id="${id}">
                    <div class="payment-method__body">
                        <div class="payment-method__content">
                            <strong class="payment-method__name">${title}</strong>
                            <span class="payment-method__line">T�n t�i kho?n: ${formatValue(accountName || "--")}</span>
                            <span class="payment-method__line">S? t�i kho?n / S? v�: ${formatValue(reference)}</span>
                            <span class="payment-method__line">Ng�n h�ng / Nh� cung c?p: ${formatValue(provider)}</span>
                        </div>
                        <input class="payment-method__check" type="checkbox" name="paymentMethodCheckbox" value="${id}" ${selected ? "checked" : ""}>
                    </div>
                </label>`;
        }).join("");
    }

    function renderSelectedPayment() {
        const payment = getSelectedPayment();
        const method = payment?.method ?? payment?.Method;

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
            throw new Error(payload?.message || payload?.Message || "Kh�ng th? t?i th�ng tin booking.");
        }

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
            throw new Error(payload?.message || payload?.Message || "Kh�ng th? t?i danh s�ch thanh to�n.");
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
            Method: payment?.method ?? payment?.Method ?? "",
            AccountName: payment?.accountName ?? payment?.AccountName ?? null,
            AccountNumber: payment?.accountNumber ?? payment?.AccountNumber ?? null,
            BankName: payment?.bankName ?? payment?.BankName ?? null
        };
    }

    function validatePayload(payload) {
        if (!state.bookingId) {
            return "Kh�ng t�m th?y booking d? thanh to�n.";
        }

        if (!payload.PaymentId) {
            return "Vui l�ng ch?n m?t c?u h�nh thanh to�n.";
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
        setState("�ang t?o giao d?ch thanh to�n...", false);

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/payment/online`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const body = await parseJsonResponse(response);
            const result = getResultObject(body);
            if (!response.ok || Number(body?.statusCode ?? body?.StatusCode ?? response.status) >= 400 || !result) {
                throw new Error(body?.message || body?.Message || "Kh�ng th? t?o giao d?ch thanh to�n.");
            }

            setState(body?.message || body?.Message || "�� t?o giao d?ch thanh to�n.", false);
            renderResult(result);
            window.appNotifier?.success?.(body?.message || body?.Message || "Thanh to�n th�nh c�ng.");
        } catch (error) {
            setState(error?.message || "Kh�ng th? t?o giao d?ch thanh to�n.", true);
            window.appNotifier?.error(error?.message || "Kh�ng th? t?o giao d?ch thanh to�n.");
        } finally {
            submitButton.disabled = false;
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
        const session = getSession();
        if (!session?.accessToken) {
            window.appNotifier?.redirectWithNotification("/Auth/Login", "Vui l�ng dang nh?p d? ti?p t?c thanh to�n.", "warning");
            return;
        }

        initializeBookingId();
        if (!state.bookingId) {
            setState("Kh�ng t�m th?y booking d? thanh to�n.", true);
            return;
        }

        try {
            await Promise.all([
                loadBookingDetail(),
                loadPayments()
            ]);
            setState("Ch?n c?u h�nh thanh to�n v� x�c nh?n d? t?o giao d?ch.", false);
        } catch (error) {
            setState(error?.message || "Kh�ng th? kh?i t?o m�n h�nh thanh to�n.", true);
        }
    }

    bindEvents();
    initialize();
})(window, document);
