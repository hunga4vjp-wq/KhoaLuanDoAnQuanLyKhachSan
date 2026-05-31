(function (window, document) {
    "use strict";

    const apiBaseUrl = window.appConfig?.apiBaseUrl || (window.location.protocol === "https:" ? "https://localhost:7003" : "http://localhost:5010");
    const stateElement = document.getElementById("paymentState");
    const formElement = document.getElementById("paymentCheckoutForm");
    const methodsContainer = document.getElementById("paymentMethodsContainer");
    const submitButton = document.getElementById("paymentSubmitButton");
    const resultSection = document.getElementById("paymentResultSection");
    const accountNameInput = document.getElementById("paymentAccountName");
    const accountNumberInput = document.getElementById("paymentAccountNumber");
    const bankNameInput = document.getElementById("paymentBankName");
    const qrContentInput = document.getElementById("paymentQrContent");
    const noteInput = document.getElementById("paymentNote");
    const bookingIdElement = document.getElementById("paymentBookingId");
    const customerNameElement = document.getElementById("paymentCustomerName");
    const roomNameElement = document.getElementById("paymentRoomName");
    const roomPriceElement = document.getElementById("paymentRoomPrice");
    const stayDatesElement = document.getElementById("paymentStayDates");
    const depositElement = document.getElementById("paymentDeposit");
    const resultInvoiceIdElement = document.getElementById("paymentResultInvoiceId");
    const resultMethodElement = document.getElementById("paymentResultMethod");
    const resultTotalAmountElement = document.getElementById("paymentResultTotalAmount");
    const resultQrElement = document.getElementById("paymentResultQr");
    const resultNoteElement = document.getElementById("paymentResultNote");

    if (!formElement || !methodsContainer || !submitButton || !stateElement) {
        return;
    }

    const state = {
        bookingId: 0,
        methods: [],
        selectedMethod: ""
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

    function syncMethodFields() {
        const requiresTransferFields = state.selectedMethod === "Chuyen khoan" || state.selectedMethod === "Momo";
        accountNameInput.disabled = !requiresTransferFields;
        accountNumberInput.disabled = !requiresTransferFields;
        bankNameInput.disabled = !requiresTransferFields;
        qrContentInput.disabled = !requiresTransferFields;

        if (!requiresTransferFields) {
            accountNameInput.value = "";
            accountNumberInput.value = "";
            bankNameInput.value = "";
            qrContentInput.value = "";
        }
    }

    function renderMethods() {
        if (!state.methods.length) {
            methodsContainer.innerHTML = "<div class='payment-text'>Khong co phuong thuc thanh toan kha dung.</div>";
            return;
        }

        methodsContainer.innerHTML = state.methods.map(method => {
            const value = String(method?.value ?? method?.Value ?? "");
            const name = String(method?.name ?? method?.Name ?? value);
            const isSelected = value === state.selectedMethod;
            const description = value === "Tien mat"
                ? "Tao giao dich tai quay va ghi nhan da thu tien mat."
                : value === "Chuyen khoan"
                    ? "Nhap thong tin chuyen khoan de tao giao dich ngan hang."
                    : "Su dung noi dung vi / QR de hoan tat thanh toan.";

            return `
                <label class="payment-method${isSelected ? " is-selected" : ""}">
                    <input type="radio" name="paymentMethod" value="${value}" ${isSelected ? "checked" : ""}>
                    <div class="payment-method__body">
                        <span class="payment-method__name">${name}</span>
                        <span class="payment-method__text">${description}</span>
                    </div>
                </label>`;
        }).join("");
    }

    function bindMethodEvents() {
        methodsContainer.addEventListener("change", event => {
            const input = event.target.closest("input[name='paymentMethod']");
            if (!input) {
                return;
            }

            state.selectedMethod = String(input.value || "");
            renderMethods();
            syncMethodFields();
        });
    }

    async function loadBookingDetail() {
        const response = await fetch(`${apiBaseUrl}/api/client/booking/${state.bookingId}`, {
            headers: getAuthHeaders()
        });
        const payload = await parseJsonResponse(response);
        const result = payload?.resultObj ?? payload?.ResultObj ?? null;
        if (!response.ok || Number(payload?.statusCode ?? payload?.StatusCode ?? response.status) >= 400 || !result) {
            throw new Error(payload?.message || payload?.Message || "Khong the tai thong tin booking.");
        }

        bookingIdElement.textContent = `#${result.id ?? result.Id ?? state.bookingId}`;
        customerNameElement.textContent = result.customerName ?? result.CustomerName ?? "--";
        roomNameElement.textContent = result.roomName ?? result.RoomName ?? "--";
        roomPriceElement.textContent = formatCurrency(result.roomPrice ?? result.RoomPrice);
        stayDatesElement.textContent = `${formatDate(result.dateStart ?? result.DateStart)} - ${formatDate(result.dateEnd ?? result.DateEnd)}`;
        depositElement.textContent = formatCurrency(result.deposit ?? result.Deposit);
    }

    async function loadPaymentMethods() {
        const response = await fetch(`${apiBaseUrl}/api/client/payment/methods`, {
            headers: getAuthHeaders()
        });
        const payload = await parseJsonResponse(response);
        const result = payload?.resultObj ?? payload?.ResultObj ?? [];
        if (!response.ok || Number(payload?.statusCode ?? payload?.StatusCode ?? response.status) >= 400) {
            throw new Error(payload?.message || payload?.Message || "Khong the tai phuong thuc thanh toan.");
        }

        state.methods = Array.isArray(result) ? result : [];
        state.selectedMethod = String(state.methods[0]?.value ?? state.methods[0]?.Value ?? "");
        renderMethods();
        syncMethodFields();
    }

    function buildPayload() {
        return {
            BookingId: state.bookingId,
            Method: state.selectedMethod,
            AccountName: String(accountNameInput.value || "").trim() || null,
            AccountNumber: String(accountNumberInput.value || "").trim() || null,
            BankName: String(bankNameInput.value || "").trim() || null,
            QrContent: String(qrContentInput.value || "").trim() || null,
            Note: String(noteInput.value || "").trim() || null
        };
    }

    function validatePayload(payload) {
        if (!state.bookingId) {
            return "Khong tim thay booking de thanh toan.";
        }

        if (!payload.Method) {
            return "Vui long chon phuong thuc thanh toan.";
        }

        if ((payload.Method === "Chuyen khoan" || payload.Method === "Momo")
            && (!payload.AccountNumber || !payload.BankName || !payload.QrContent)) {
            return "Vui long nhap du thong tin thanh toan cho phuong thuc da chon.";
        }

        return "";
    }

    function renderResult(result) {
        resultSection.hidden = false;
        resultInvoiceIdElement.textContent = `#${result.invoiceId ?? result.InvoiceId ?? "--"}`;
        resultMethodElement.textContent = result.method ?? result.Method ?? "--";
        resultTotalAmountElement.textContent = formatCurrency(result.totalAmount ?? result.TotalAmount);
        resultQrElement.textContent = result.qrContent ?? result.QrContent ?? "--";
        resultNoteElement.textContent = result.note ?? result.Note ?? "--";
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
            const result = body?.resultObj ?? body?.ResultObj ?? null;
            if (!response.ok || Number(body?.statusCode ?? body?.StatusCode ?? response.status) >= 400 || !result) {
                throw new Error(body?.message || body?.Message || "Khong the tao giao dich thanh toan.");
            }

            setState(body?.message || body?.Message || "Da tao giao dich thanh toan.", false);
            renderResult(result);
            window.appNotifier?.success?.(body?.message || body?.Message || "Thanh toan thanh cong.");
        } catch (error) {
            setState(error?.message || "Khong the tao giao dich thanh toan.", true);
            window.appNotifier?.error(error?.message || "Khong the tao giao dich thanh toan.");
        } finally {
            submitButton.disabled = false;
        }
    }

    function initializeBookingId() {
        const query = new URLSearchParams(window.location.search);
        state.bookingId = Number.parseInt(String(query.get("bookingId") || ""), 10) || 0;
    }

    async function initialize() {
        const session = getSession();
        if (!session?.accessToken) {
            window.appNotifier?.redirectWithNotification("/Auth/Login", "Vui long dang nhap de tiep tuc thanh toan.", "warning");
            return;
        }

        initializeBookingId();
        if (!state.bookingId) {
            setState("Khong tim thay booking de thanh toan.", true);
            return;
        }

        try {
            await Promise.all([
                loadBookingDetail(),
                loadPaymentMethods()
            ]);
            setState("Kiem tra lai thong tin va xac nhan thanh toan.", false);
        } catch (error) {
            setState(error?.message || "Khong the khoi tao man hinh thanh toan.", true);
        }
    }

    bindMethodEvents();
    formElement.addEventListener("submit", submitPayment);
    initialize();
})(window, document);
