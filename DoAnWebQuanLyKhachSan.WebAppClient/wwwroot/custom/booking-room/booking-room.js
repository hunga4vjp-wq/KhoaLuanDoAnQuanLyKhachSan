
(function () {
    "use strict";

    const apiBaseUrl = window.appConfig?.apiBaseUrl || (window.location.protocol === "https:" ? "https://localhost:7003" : "http://localhost:5010");
    const notifier = window.appNotifier;
    const formElement = document.getElementById("bookingRoomForm");
    const stateElement = document.getElementById("bookingRoomState");
    const submitButtonElement = document.getElementById("bookingRoomSubmitButton");
    const useSessionButtonElement = document.getElementById("bookingRoomUseSessionButton");
    const loginLinkElement = document.getElementById("bookingRoomLoginLink");
    const authNoteElement = document.getElementById("bookingRoomAuthNote");
    const summaryNameElement = document.getElementById("bookingRoomSummaryName");
    const summaryPriceElement = document.getElementById("bookingRoomSummaryPrice");
    const summaryIdElement = document.getElementById("bookingRoomSummaryId");
    const summaryTypeElement = document.getElementById("bookingRoomSummaryType");
    const summaryDatesElement = document.getElementById("bookingRoomSummaryDates");
    const summaryStatusElement = document.getElementById("bookingRoomSummaryStatus");
    const summaryDescriptionElement = document.getElementById("bookingRoomSummaryDescription");
    const imageElement = document.getElementById("bookingRoomImage");
    const fields = {
        fullName: document.getElementById("bookingRoomFullName"),
        identify: document.getElementById("bookingRoomIdentify"),
        phone: document.getElementById("bookingRoomPhone"),
        mail: document.getElementById("bookingRoomMail"),
        dob: document.getElementById("bookingRoomDob"),
        deposit: document.getElementById("bookingRoomDeposit"),
        dateStart: document.getElementById("bookingRoomDateStart"),
        dateEnd: document.getElementById("bookingRoomDateEnd"),
        voucherId: document.getElementById("bookingRoomVoucherId")
    };
    const state = {
        roomId: 0,
        roomName: "",
        roomTypeId: "",
        roomStatusId: "",
        price: null,
        dateStart: "",
        dateEnd: ""
    };

    if (!formElement || !stateElement || !submitButtonElement) {
        return;
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    async function parseJsonResponse(response) {
        const rawText = await response.text();
        if (!rawText) {
            return null;
        }

        try {
            return JSON.parse(rawText);
        } catch (error) {
            return null;
        }
    }

    function formatPrice(value) {
        return value === null || value === undefined || value === ""
            ? "Lien he"
            : `${Number(value).toLocaleString("vi-VN")} VND`;
    }

    function formatDisplayDate(value) {
        if (!value) {
            return "--";
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return "--";
        }

        return date.toLocaleDateString("vi-VN");
    }

    function getImagePath(roomId) {
        const resolvedId = Number.parseInt(String(roomId || ""), 10);
        const imageNumber = Number.isFinite(resolvedId)
            ? ((Math.abs(resolvedId) - 1) % 6) + 1
            : 1;
        return `/images/room/room-${imageNumber}.jpg`;
    }

    function getAuthSession() {
        return window.webAppClientAuth?.getSession?.() || null;
    }

    function getAuthHeaders() {
        const session = getAuthSession();
        const headers = {
            "Content-Type": "application/json"
        };

        if (session?.accessToken) {
            headers.Authorization = `Bearer ${session.accessToken}`;
        }

        return headers;
    }

    function setState(message, isError) {
        stateElement.className = isError ? "booking-room-state text-danger" : "booking-room-state";
        stateElement.textContent = message;
    }

    function isRoomAvailable() {
        return String(state.roomStatusId || "").trim().toUpperCase() === "AVAILABLE";
    }

    function syncBookingAvailability() {
        const hasRoomStatus = Boolean(String(state.roomStatusId || "").trim());
        const roomAvailable = isRoomAvailable();

        submitButtonElement.disabled = hasRoomStatus && !roomAvailable;

        if (hasRoomStatus && !roomAvailable) {
            setState(`Phong hien tai co trang thai ${state.roomStatusId} nen khong the dat.`, true);
            return;
        }

        if (hasRoomStatus && roomAvailable && stateElement.classList.contains("text-danger") && stateElement.textContent.includes("trang thai")) {
            setState("", false);
        }
    }

    function populateFromSession() {
        const session = getAuthSession();
        if (!session?.accessToken) {
            notifier?.warning("Ban chua dang nhap de su dung du lieu tai khoan.");
            return;
        }

        fields.fullName.value = session.fullName || session.username || "";
        fields.phone.value = session.phoneNumber || "";
        fields.mail.value = session.email || "";
        setState("Da nap du lieu tu tai khoan dang nhap.", false);
    }

    function syncAuthState() {
        const session = getAuthSession();
        const isLoggedIn = Boolean(session?.accessToken);

        if (authNoteElement) {
            authNoteElement.textContent = isLoggedIn
                ? "Ban da dang nhap. Co the dung nhanh du lieu tai khoan hoac chinh sua lai truoc khi gui."
                : "Ban chua dang nhap. Co the nhap thu cong truoc, sau do dang nhap de gui yeu cau dat phong.";
        }

        if (useSessionButtonElement) {
            useSessionButtonElement.disabled = !isLoggedIn;
            useSessionButtonElement.style.display = isLoggedIn ? "inline-flex" : "none";
        }

        if (loginLinkElement) {
            loginLinkElement.style.display = isLoggedIn ? "none" : "inline-flex";
        }
    }

    function renderSummary() {
        if (summaryNameElement) {
            summaryNameElement.textContent = state.roomName || `Phong #${state.roomId || "--"}`;
        }

        if (summaryPriceElement) {
            summaryPriceElement.innerHTML = `${escapeHtml(formatPrice(state.price))}<span>/đêm</span>`;
        }

        if (summaryIdElement) {
            summaryIdElement.textContent = state.roomId ? `#${state.roomId}` : "#--";
        }

        if (summaryTypeElement) {
            summaryTypeElement.textContent = state.roomTypeId || "--";
        }

        if (summaryDatesElement) {
            summaryDatesElement.textContent = `${formatDisplayDate(state.dateStart)} - ${formatDisplayDate(state.dateEnd)}`;
        }

        if (summaryStatusElement) {
            summaryStatusElement.textContent = state.roomStatusId || "--";
        }

        if (summaryDescriptionElement) {
            summaryDescriptionElement.textContent = state.roomName
                ? `${state.roomName} đã được chọn sẵn. Kiểm tra lại thông tin khách đặt trước khi gửi booking.`
                : "Màn hình này sẽ dùng dữ liệu phòng từ API để bạn xác nhận trước khi gửi yêu cầu đặt phòng.";
        }

        if (imageElement) {
            imageElement.src = getImagePath(state.roomId);
            imageElement.alt = state.roomName || "Room preview";
        }

        syncBookingAvailability();
    }

    function syncStayDates() {
        const dateStartValue = String(fields.dateStart?.value || "").trim();
        const dateEndValue = String(fields.dateEnd?.value || "").trim();

        state.dateStart = dateStartValue;
        state.dateEnd = dateEndValue;

        if (fields.dateEnd) {
            fields.dateEnd.min = dateStartValue || "";
        }

        if (fields.dateStart && dateEndValue) {
            fields.dateStart.max = dateEndValue;
        } else if (fields.dateStart) {
            fields.dateStart.removeAttribute("max");
        }

        if (dateStartValue && dateEndValue && dateEndValue < dateStartValue) {
            fields.dateEnd.value = dateStartValue;
            state.dateEnd = dateStartValue;
        }

        renderSummary();
    }

    async function loadRoomDetail() {
        if (!state.roomId) {
            setState("Khong tim thay ma phong trong duong dan.", true);
            return;
        }

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/room/${encodeURIComponent(String(state.roomId))}`);
            const data = await parseJsonResponse(response);
            if (!response.ok) {
                throw new Error(data?.message || data?.Message || "Khong the tai thong tin phong.");
            }

            const room = data?.resultObj ?? data?.ResultObj;
            if (!room) {
                throw new Error("Khong tim thay thong tin phong.");
            }

            state.roomName = room?.roomName ?? room?.RoomName ?? state.roomName;
            state.roomTypeId = room?.roomTypeId ?? room?.RoomTypeId ?? state.roomTypeId;
            state.roomStatusId = room?.roomStatusId ?? room?.RoomStatusId ?? state.roomStatusId;
            state.price = room?.price ?? room?.Price ?? state.price;
            state.roomName = String(state.roomName || "").trim();
            state.roomTypeId = String(state.roomTypeId || "").trim();
            state.roomStatusId = String(state.roomStatusId || "").trim();
            renderSummary();
        } catch (error) {
            setState(error?.message || "Khong the tai thong tin phong.", true);
        }
    }

    function initializeFromQuery() {
        const query = new URLSearchParams(window.location.search);
        state.roomId = Number.parseInt(String(query.get("roomId") || ""), 10) || 0;
        state.roomName = String(query.get("roomName") || "").trim();
        state.roomTypeId = String(query.get("roomTypeId") || "").trim();
        state.price = query.get("price");
        state.dateStart = String(query.get("dateStart") || "").trim();
        state.dateEnd = String(query.get("dateEnd") || "").trim();

        if (fields.dateStart) {
            fields.dateStart.value = state.dateStart;
        }

        if (fields.dateEnd) {
            fields.dateEnd.value = state.dateEnd;
        }

        syncStayDates();
    }

    function buildPayload() {
        syncStayDates();

        return {
            FullName: String(fields.fullName.value || "").trim(),
            Identify: String(fields.identify.value || "").trim() || null,
            Phone: String(fields.phone.value || "").trim() || null,
            Mail: String(fields.mail.value || "").trim() || null,
            Dob: String(fields.dob.value || "").trim() || null,
            RoomId: state.roomId,
            DateStart: state.dateStart,
            DateEnd: state.dateEnd,
            Deposit: String(fields.deposit.value || "").trim() ? Number(fields.deposit.value) : null,
            VoucherId: String(fields.voucherId.value || "").trim() ? Number.parseInt(fields.voucherId.value, 10) : null
        };
    }

    function validatePayload(payload) {
        if (!payload.FullName) {
            return "Vui long nhap ho va ten.";
        }

        if (!payload.RoomId) {
            return "Khong xac dinh duoc phong can dat.";
        }

        if (!isRoomAvailable()) {
            return `Phong hien tai co trang thai ${state.roomStatusId || "--"} nen khong the dat.`;
        }

        if (!payload.DateStart || !payload.DateEnd) {
            return "Khong du thong tin ngay nhan va ngay tra phong.";
        }

        if (payload.DateEnd < payload.DateStart) {
            return "Ngay tra phong phai lon hon hoac bang ngay nhan phong.";
        }

        return "";
    }

    async function submitBooking() {
        const payload = buildPayload();
        const validationMessage = validatePayload(payload);
        if (validationMessage) {
            notifier?.warning(validationMessage);
            setState(validationMessage, true);
            return;
        }

        submitButtonElement.disabled = true;
        setState("Dang gui yeu cau dat phong...", false);

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/booking`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const data = await parseJsonResponse(response);
            const statusCode = Number(data?.statusCode ?? data?.StatusCode ?? response.status);

            if (!response.ok || statusCode >= 400) {
                throw new Error(data?.message || data?.Message || "Khong the tao dat phong.");
            }

            const result = data?.resultObj ?? data?.ResultObj ?? {};
            const bookingId = result?.bookingId ?? result?.BookingId ?? "";
            const successMessage = data?.message || data?.Message || "Dat phong thanh cong.";

            notifier?.success(successMessage);
            setState(bookingId ? `Dat phong thanh cong. Ma booking: #${bookingId}` : successMessage, false);
            window.setTimeout(() => {
                window.location.href = bookingId
                    ? `/Payment/Checkout?bookingId=${encodeURIComponent(String(bookingId))}`
                    : "/";
            }, 1200);
        } catch (error) {
            const message = error?.message || "Khong the tao dat phong.";
            notifier?.error(message);
            setState(message, true);
        } finally {
            submitButtonElement.disabled = false;
        }
    }

    if (useSessionButtonElement) {
        useSessionButtonElement.addEventListener("click", populateFromSession);
    }

    if (fields.dateStart) {
        fields.dateStart.addEventListener("input", syncStayDates);
        fields.dateStart.addEventListener("change", syncStayDates);
    }

    if (fields.dateEnd) {
        fields.dateEnd.addEventListener("input", syncStayDates);
        fields.dateEnd.addEventListener("change", syncStayDates);
    }

    formElement.addEventListener("submit", event => {
        event.preventDefault();
        submitBooking();
    });

    initializeFromQuery();
    syncAuthState();
    loadRoomDetail();
})();
