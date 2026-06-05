(function () {
    "use strict";

    const apiBaseUrl = window.appConfig?.apiBaseUrl || (window.location.protocol === "https:" ? "https://localhost:7003" : "http://localhost:5010");
    const notifier = window.appNotifier;
    const guestBookingStorageKey = "webappclient_guest_booking_access";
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

    function isLoggedIn() {
        return Boolean(getAuthSession()?.accessToken);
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
            // Ignore storage errors and keep booking flow moving.
        }
    }

    function generateGuestAccessToken() {
        if (window.crypto?.randomUUID) {
            return window.crypto.randomUUID().replace(/-/g, "");
        }

        return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    }

    function persistGuestBookingAccess(bookingId, guestAccessToken, guestFullName, guestEmail) {
        const normalizedBookingId = Number.parseInt(String(bookingId || ""), 10);
        if (!normalizedBookingId || !guestAccessToken) {
            return;
        }

        const store = parseGuestBookingStore();
        store[String(normalizedBookingId)] = {
            guestAccessToken: String(guestAccessToken),
            guestFullName: String(guestFullName || "").trim(),
            guestEmail: String(guestEmail || "").trim(),
            savedAt: new Date().toISOString()
        };
        saveGuestBookingStore(store);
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
        const checkingMessage = "Dang kiem tra tinh trang phong theo khoang ngay da chon...";
        const hasRoomStatus = Boolean(String(state.roomStatusId || "").trim());
        const roomAvailable = isRoomAvailable();
        const hasDateAvailability = typeof state.isAvailableForSelectedDates === "boolean";
        const hasDateConflict = hasDateAvailability && !state.isAvailableForSelectedDates;

        submitButtonElement.disabled = state.isCheckingAvailability
            || (hasRoomStatus && !roomAvailable)
            || hasDateConflict;

        if (hasRoomStatus && !roomAvailable) {
            setState(`Phong hien tai co trang thai ${state.roomStatusId} nen khong the dat.`, true);
            return;
        }

        if (hasDateConflict) {
            setState("Phong da duoc dat trong khoang thoi gian nay.", true);
            return;
        }

        if (state.isCheckingAvailability) {
            setState(checkingMessage, false);
            return;
        }

        if (stateElement.textContent === checkingMessage || stateElement.classList.contains("text-danger")) {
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
        if (authNoteElement) {
            authNoteElement.textContent = isLoggedIn()
                ? "Ban da dang nhap. Co the dung nhanh du lieu tai khoan hoac chinh sua truoc khi gui."
                : "Khong can dang nhap van dat duoc. He thong se tao guest token de ban tiep tuc thanh toan sau khi dat phong.";
        }

        if (useSessionButtonElement) {
            useSessionButtonElement.disabled = !isLoggedIn();
            useSessionButtonElement.style.display = isLoggedIn() ? "inline-flex" : "none";
        }

        if (loginLinkElement) {
            loginLinkElement.style.display = isLoggedIn() ? "none" : "inline-flex";
        }
    }

    function renderSummary() {
        if (summaryNameElement) {
            summaryNameElement.textContent = state.roomName || `Phong #${state.roomId || "--"}`;
        }

        if (summaryPriceElement) {
            summaryPriceElement.innerHTML = `${escapeHtml(formatPrice(state.price))}<span>/dem</span>`;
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
                ? `${state.roomName} da duoc chon san. Kiem tra lai thong tin khach dat truoc khi gui booking.`
                : "Man hinh nay se dung du lieu phong tu API de ban xac nhan truoc khi gui yeu cau dat phong.";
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
                throw new Error(data?.message || data?.Message || "Khong the kiem tra tinh trang phong.");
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
            setState(error?.message || "Khong the kiem tra tinh trang phong.", true);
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

            state.roomName = String(room?.roomName ?? room?.RoomName ?? (state.roomName || "")).trim();
            state.roomTypeId = String(room?.roomTypeId ?? room?.RoomTypeId ?? (state.roomTypeId || "")).trim();
            state.roomStatusId = String(room?.roomStatusId ?? room?.RoomStatusId ?? (state.roomStatusId || "")).trim();
            state.price = room?.price ?? room?.Price ?? state.price;
            renderSummary();
            await checkRoomAvailability();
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

        syncStayDates({ shouldCheckAvailability: false });
    }

    function buildPayload() {
        syncStayDates({ shouldCheckAvailability: false });

        const guestToken = isLoggedIn() ? null : generateGuestAccessToken();
        return {
            FullName: String(fields.fullName.value || "").trim(),
            Identify: String(fields.identify.value || "").trim() || null,
            Phone: String(fields.phone.value || "").trim() || null,
            Mail: String(fields.mail.value || "").trim() || null,
            GuestFullName: isLoggedIn() ? null : (String(fields.fullName.value || "").trim() || null),
            GuestEmail: isLoggedIn() ? null : (String(fields.mail.value || "").trim() || null),
            GuestAccessToken: guestToken,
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

        if (state.isCheckingAvailability) {
            return "Dang kiem tra tinh trang phong. Vui long doi trong giay lat.";
        }

        if (state.isAvailableForSelectedDates === false) {
            return "Phong da duoc dat trong khoang thoi gian nay.";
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
        syncStayDates({ shouldCheckAvailability: false });
        if (state.isCheckingAvailability && state.availabilityPromise) {
            setState("Dang kiem tra tinh trang phong theo khoang ngay da chon...", false);
            try {
                await state.availabilityPromise;
            } catch (error) {
                const message = error?.message || "Khong the kiem tra tinh trang phong.";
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
            const guestAccessToken = result?.guestAccessToken ?? result?.GuestAccessToken ?? payload.GuestAccessToken ?? "";
            const guestFullName = result?.guestFullName ?? result?.GuestFullName ?? payload.GuestFullName ?? "";
            const guestEmail = result?.guestEmail ?? result?.GuestEmail ?? payload.GuestEmail ?? "";
            const successMessage = data?.message || data?.Message || "Dat phong thanh cong.";

            if (!isLoggedIn() && bookingId && guestAccessToken) {
                persistGuestBookingAccess(bookingId, guestAccessToken, guestFullName, guestEmail);
            }

            notifier?.success(successMessage);
            setState(bookingId ? `Dat phong thanh cong. Ma booking: #${bookingId}` : successMessage, false);
            window.setTimeout(() => {
                if (bookingId) {
                    const checkoutUrl = new URL("/Payment/Checkout", window.location.origin);
                    checkoutUrl.searchParams.set("bookingId", String(bookingId));
                    if (!isLoggedIn() && guestAccessToken) {
                        checkoutUrl.searchParams.set("guestAccessToken", String(guestAccessToken));
                    }

                    window.location.href = checkoutUrl.toString();
                    return;
                }

                window.location.href = "/";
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
