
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
        dateEnd: "",
        selectedDateStatus: "",
        isAvailableForSelectedDates: null,
        isCheckingAvailability: false,
        availabilityRequestKey: "",
        availabilityPromise: null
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
            ? "Liên hệ"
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

    function getSelectedDateStatusLabel() {
        if (state.isCheckingAvailability) {
            return "DANG KIEM TRA";
        }

        const normalizedStatus = String(state.selectedDateStatus || "").trim().toUpperCase();
        if (normalizedStatus === "BOOKED_IN_SELECTED_DATES") {
            return "DA DUOC DAT";
        }

        if (normalizedStatus) {
            return normalizedStatus;
        }

        return state.roomStatusId || "--";
    }

    function isRoomAvailable() {
        return String(state.roomStatusId || "").trim().toUpperCase() === "AVAILABLE";
    }

    function syncBookingAvailability() {
        const hasRoomStatus = Boolean(String(state.roomStatusId || "").trim());
        const roomAvailable = isRoomAvailable();
        const hasDateAvailability = typeof state.isAvailableForSelectedDates === "boolean";
        const hasDateConflict = hasDateAvailability && !state.isAvailableForSelectedDates;

        submitButtonElement.disabled = state.isCheckingAvailability
            || (hasRoomStatus && !roomAvailable)
            || hasDateConflict;

        if (hasRoomStatus && !roomAvailable) {
            setState(`Phòng hiện tại có trạng thái ${state.roomStatusId} nên không thể đặt.`, true);
            return;
        }

        if (hasDateConflict) {
            setState("Phòng đã được đặt trong khoảng thời gian này.", true);
            return;
        }

        if (state.isCheckingAvailability) {
            setState("Đang kiểm tra tình trạng phòng theo khoảng ngày đã chọn...", false);
            return;
        }

        if (hasRoomStatus && roomAvailable && stateElement.classList.contains("text-danger") && stateElement.textContent.includes("trang thai")) {
            setState("", false);
        }

        if (stateElement.classList.contains("text-danger") && stateElement.textContent.includes("khoang thoi gian nay")) {
            setState("", false);
        }

        if (!stateElement.classList.contains("text-danger") && stateElement.textContent.includes("Đang kiểm tra tình trạng phòng")) {
            setState("", false);
        }
    }

    function populateFromSession() {
        const session = getAuthSession();
        if (!session?.accessToken) {
            notifier?.warning("Bạn chưa đăng nhập để sử dụng dữ liệu tài khoản.");
            return;
        }

        fields.fullName.value = session.fullName || session.username || "";
        fields.phone.value = session.phoneNumber || "";
        fields.mail.value = session.email || "";
        setState("Đã nạp dữ liệu từ tài khoản đăng nhập.", false);
    }

    function syncAuthState() {
        const session = getAuthSession();
        const isLoggedIn = Boolean(session?.accessToken);

        if (authNoteElement) {
            authNoteElement.textContent = isLoggedIn
                ? "Bạn đã đăng nhập. Có thể dùng nhanh dữ liệu tài khoản hoặc chỉnh sửa lại trước khi gửi."
                : "Bạn chưa đăng nhập. Có thể nhập thủ công trước, sau đó đăng nhập để gửi yêu cầu đặt phòng.";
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
            summaryStatusElement.textContent = getSelectedDateStatusLabel();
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

    function syncStayDates(options) {
        const shouldCheckAvailability = options?.shouldCheckAvailability !== false;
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
        if (shouldCheckAvailability) {
            checkRoomAvailability();
        }
    }

    async function checkRoomAvailability() {
        if (!state.roomId || !state.dateStart || !state.dateEnd) {
            state.selectedDateStatus = "";
            state.isAvailableForSelectedDates = null;
            state.isCheckingAvailability = false;
            state.availabilityRequestKey = "";
            state.availabilityPromise = null;
            renderSummary();
            return;
        }

        const requestKey = `${state.roomId}|${state.dateStart}|${state.dateEnd}`;
        if (state.isCheckingAvailability && state.availabilityRequestKey === requestKey && state.availabilityPromise) {
            return state.availabilityPromise;
        }

        state.isCheckingAvailability = true;
        state.availabilityRequestKey = requestKey;
        state.selectedDateStatus = "";
        renderSummary();

        state.availabilityPromise = (async () => {
            const query = new URLSearchParams({
                roomId: String(state.roomId),
                dateStart: state.dateStart,
                dateEnd: state.dateEnd
            });
            const response = await fetch(`${apiBaseUrl}/api/client/booking/room-availability?${query.toString()}`);
            const data = await parseJsonResponse(response);
            if (!response.ok) {
                throw new Error(data?.message || data?.Message || "Không thể kiểm tra tình trạng phòng.");
            }

            const result = data?.resultObj ?? data?.ResultObj;
            state.isAvailableForSelectedDates = result?.isAvailable ?? result?.IsAvailable ?? null;
            state.selectedDateStatus = String(result?.statusLabel ?? result?.StatusLabel ?? "").trim();
        })();

        try {
            await state.availabilityPromise;
        } catch (error) {
            state.isAvailableForSelectedDates = null;
            state.selectedDateStatus = "";
            setState(error?.message || "Không thể kiểm tra tình trạng phòng.", true);
        } finally {
            if (state.availabilityRequestKey === requestKey) {
                state.isCheckingAvailability = false;
                state.availabilityPromise = null;
                renderSummary();
            }
        }
    }

    async function loadRoomDetail() {
        if (!state.roomId) {
            setState("Không tìm thấy mã phòng trong đường dẫn.", true);
            return;
        }

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/room/${encodeURIComponent(String(state.roomId))}`);
            const data = await parseJsonResponse(response);
            if (!response.ok) {
                throw new Error(data?.message || data?.Message || "Không thể tải thông tin phòng.");
            }

            const room = data?.resultObj ?? data?.ResultObj;
            if (!room) {
                throw new Error("Không tìm thấy thông tin phòng.");
            }

            state.roomName = room?.roomName ?? room?.RoomName ?? state.roomName;
            state.roomTypeId = room?.roomTypeId ?? room?.RoomTypeId ?? state.roomTypeId;
            state.roomStatusId = room?.roomStatusId ?? room?.RoomStatusId ?? state.roomStatusId;
            state.price = room?.price ?? room?.Price ?? state.price;
            state.roomName = String(state.roomName || "").trim();
            state.roomTypeId = String(state.roomTypeId || "").trim();
            state.roomStatusId = String(state.roomStatusId || "").trim();
            renderSummary();
            await checkRoomAvailability();
        } catch (error) {
            setState(error?.message || "Không thể tải thông tin phòng.", true);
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

        syncStayDates({ shouldCheckAvailability: false });
    }

    function buildPayload() {
        syncStayDates({ shouldCheckAvailability: false });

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
            return "Vui lòng nhập họ và tên.";
        }

        if (!payload.RoomId) {
            return "Không xác định được phòng cần đặt.";
        }

        if (!isRoomAvailable()) {
            return `Phòng hiện tại có trạng thái ${state.roomStatusId || "--"} nên không thể đặt.`;
        }

        if (state.isCheckingAvailability) {
            return "Đang kiểm tra tình trạng phòng. Vui lòng đợi trong giây lát.";
        }

        if (state.isAvailableForSelectedDates === false) {
            return "Phòng đã được đặt trong khoảng thời gian này.";
        }

        if (!payload.DateStart || !payload.DateEnd) {
            return "Không đủ thông tin ngày nhận và ngày trả phòng.";
        }

        if (payload.DateEnd < payload.DateStart) {
            return "Ngày trả phòng phải lớn hơn hoặc bằng ngày nhận phòng.";
        }

        return "";
    }

    async function submitBooking() {
        syncStayDates({ shouldCheckAvailability: false });
        if (state.isCheckingAvailability && state.availabilityPromise) {
            setState("Đang kiểm tra tình trạng phòng theo khoảng ngày đã chọn...", false);
            try {
                await state.availabilityPromise;
            } catch (error) {
                const message = error?.message || "Không thể kiểm tra tình trạng phòng.";
                notifier?.error(message);
                setState(message, true);
                return;
            }
        }

        const payload = buildPayload();
        const validationMessage = validatePayload(payload);
        if (validationMessage) {
            notifier?.warning(validationMessage);
            setState(validationMessage, true);
            return;
        }

        submitButtonElement.disabled = true;
        setState("Đang gửi yêu cầu đặt phòng...", false);

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/booking`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            const data = await parseJsonResponse(response);
            const statusCode = Number(data?.statusCode ?? data?.StatusCode ?? response.status);

            if (!response.ok || statusCode >= 400) {
                throw new Error(data?.message || data?.Message || "Không thể tạo đặt phòng.");
            }

            const result = data?.resultObj ?? data?.ResultObj ?? {};
            const bookingId = result?.bookingId ?? result?.BookingId ?? "";
            const successMessage = data?.message || data?.Message || "Đặt phòng thành công.";

            notifier?.success(successMessage);
            setState(bookingId ? `Đặt phòng thành công. Mã booking: #${bookingId}` : successMessage, false);
            window.setTimeout(() => {
                window.location.href = bookingId
                    ? `/Payment/Checkout?bookingId=${encodeURIComponent(String(bookingId))}`
                    : "/";
            }, 1200);
        } catch (error) {
            const message = error?.message || "Không thể tạo đặt phòng.";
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
