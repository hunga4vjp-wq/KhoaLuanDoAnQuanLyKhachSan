
(function () {
    "use strict";

    const apiBaseUrl = window.appConfig?.apiBaseUrl || (window.location.protocol === "https:" ? "https://localhost:7003" : "http://localhost:5010");
    const notifier = window.appNotifier;
    const roomDetailCacheKey = "clientRoomDetailPrefetch";
    const stateElement = document.getElementById("roomDetailState");
    const contentElement = document.getElementById("roomDetailContent");
    const sidebarElement = document.getElementById("roomDetailSidebar");

    if (!stateElement || !contentElement || !sidebarElement) {
        return;
    }

    const breadcrumbTitleElement = document.getElementById("roomDetailBreadcrumbTitle");
    const breadcrumbCurrentElement = document.getElementById("roomDetailBreadcrumbCurrent");
    const imageElement = document.getElementById("roomDetailImage");
    const nameElement = document.getElementById("roomDetailName");
    const priceElement = document.getElementById("roomDetailPrice");
    const idElement = document.getElementById("roomDetailId");
    const typeElement = document.getElementById("roomDetailType");
    const statusElement = document.getElementById("roomDetailStatus");
    const availabilityElement = document.getElementById("roomDetailAvailability");
    const summaryElement = document.getElementById("roomDetailSummary");
    const descriptionElement = document.getElementById("roomDetailDescription");
    const bookingActionElement = document.getElementById("roomDetailBookingAction");
    const reviewsStateElement = document.getElementById("roomDetailReviewsState");
    const reviewsListElement = document.getElementById("roomDetailReviewsList");
    const reviewRatingInputElement = document.getElementById("roomDetailReviewRatingInput");
    const reviewRatingStarsElement = document.getElementById("roomDetailReviewRatingStars");
    const submitReviewFormElement = document.getElementById("roomDetailSubmitReviewForm");
    const reviewerNameElement = document.getElementById("roomDetailReviewerName");
    const reviewerEmailElement = document.getElementById("roomDetailReviewerEmail");
    const reviewFeedbackElement = document.getElementById("roomDetailReviewFeedback");
    const submitReviewButtonElement = document.getElementById("roomDetailSubmitReviewButton");
    const sidebarTypeElement = document.getElementById("roomDetailSidebarType");
    const sidebarStatusElement = document.getElementById("roomDetailSidebarStatus");
    const sidebarAvailabilityElement = document.getElementById("roomDetailSidebarAvailability");
    const sidebarPriceElement = document.getElementById("roomDetailSidebarPrice");
    const sidebarActionElement = document.getElementById("roomDetailSidebarAction");
    const pageState = {
        roomId: ""
    };

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatPrice(value) {
        return value === null || value === undefined
            ? "Li�n h?"
            : `${Number(value).toLocaleString("vi-VN")} VND`;
    }

    function getImagePath(roomId) {
        const normalizedId = Number.parseInt(String(roomId || ""), 10);
        const imageNumber = Number.isFinite(normalizedId)
            ? ((Math.abs(normalizedId) - 1) % 4) + 1
            : 1;

        return `/images/room/room-b${imageNumber}.jpg`;
    }

    function setState(message, isError) {
        stateElement.hidden = false;
        stateElement.className = isError ? "text-center text-danger" : "text-center";
        stateElement.textContent = message;
        contentElement.hidden = true;
        sidebarElement.hidden = true;
    }

    function buildCreateBookingUrl(room) {
        const query = new URLSearchParams();
        const roomId = room?.id ?? room?.Id ?? "";
        const roomName = room?.roomName ?? room?.RoomName ?? "";
        const roomTypeId = room?.roomTypeId ?? room?.RoomTypeId ?? "";
        const price = room?.price ?? room?.Price ?? "";

        if (roomId) {
            query.set("roomId", String(roomId));
        }

        if (roomName) {
            query.set("roomName", String(roomName));
        }

        if (roomTypeId) {
            query.set("roomTypeId", String(roomTypeId));
        }

        if (price !== null && price !== undefined && price !== "") {
            query.set("price", String(price));
        }

        return `/BookingRoom/CreateBooking?${query.toString()}`;
    }

    function formatDate(value) {
        if (!value) {
            return "--";
        }

        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return "--";
        }

        return parsed.toLocaleDateString("vi-VN");
    }

    function renderStars(ratingValue) {
        const rating = Math.max(0, Math.min(5, Number(ratingValue) || 0));
        let html = "";

        for (let index = 1; index <= 5; index += 1) {
            if (rating >= index) {
                html += "<i class=\"icon_star\"></i>";
                continue;
            }

            if (rating >= index - 0.5) {
                html += "<i class=\"icon_star-half_alt\"></i>";
                continue;
            }

            html += "<i class=\"icon_star_alt\"></i>";
        }

        return html;
    }

    function normalizeRatingInput(value) {
        const parsed = Number.parseFloat(String(value || "").trim());
        if (!Number.isFinite(parsed)) {
            return null;
        }

        return Math.min(5, Math.max(1, parsed));
    }

    function updateReviewRatingPreview(rawValue) {
        if (!reviewRatingInputElement || !reviewRatingStarsElement) {
            return;
        }

        const normalizedRating = normalizeRatingInput(rawValue);
        if (normalizedRating === null) {
            reviewRatingStarsElement.innerHTML = renderStars(0);
            return;
        }

        reviewRatingInputElement.value = String(normalizedRating);
        reviewRatingStarsElement.innerHTML = renderStars(normalizedRating);
    }

    function getAuthSession() {
        return window.webAppClientAuth?.getSession?.() || null;
    }

    function getAuthHeaders(contentType) {
        const session = getAuthSession();
        const headers = {};

        if (contentType) {
            headers["Content-Type"] = contentType;
        }

        if (session?.accessToken) {
            headers.Authorization = `Bearer ${session.accessToken}`;
        }

        return headers;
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

    function getResponseMessage(response, data, fallbackMessage) {
        if (response.status === 401) {
            return "Phi�n dang nh?p d� h?t h?n ho?c b?n chua dang nh?p.";
        }

        return data?.message || data?.Message || fallbackMessage;
    }

    function isRoomAvailableByStatus(roomStatusId) {
        return String(roomStatusId || "").trim().toUpperCase() === "AVAILABLE";
    }

    function isCompletedBooking(item) {
        const rawStatus = String(item?.status ?? item?.Status ?? "").trim().toLowerCase();
        if (rawStatus.includes("upcoming") || rawStatus.includes("ongoing") || rawStatus.includes("cho")) {
            return false;
        }

        const endDateValue = item?.dateEnd ?? item?.DateEnd ?? null;
        if (!endDateValue) {
            return true;
        }

        const endDate = new Date(endDateValue);
        if (Number.isNaN(endDate.getTime())) {
            return true;
        }

        return endDate.getTime() < Date.now();
    }

    async function findReviewableBooking(roomId) {
        const session = getAuthSession();
        if (!session?.accessToken) {
            throw new Error("Vui l�ng dang nh?p d? g?i d�nh gi�.");
        }

        const mail = String(session.email || "").trim();
        const phone = String(session.phoneNumber || "").trim();
        if (!mail && !phone) {
            throw new Error("Kh�ng t�m th?y th�ng tin t�i kho?n d? d?i chi?u booking.");
        }

        const params = new URLSearchParams({
            Page: "1",
            ItemsPerPage: "100",
            SortBy: "DateEnd",
            SortDesc: "true"
        });

        if (mail) {
            params.set("Mail", mail);
        } else {
            params.set("Phone", phone);
        }

        const response = await fetch(`${apiBaseUrl}/api/client/booking-history?${params.toString()}`, {
            method: "GET",
            headers: getAuthHeaders()
        });
        const data = await parseJsonResponse(response);

        if (!response.ok) {
            throw new Error(getResponseMessage(response, data, "Kh�ng th? ki?m tra l?ch s? d?t ph�ng."));
        }

        const result = data?.resultObj ?? data?.ResultObj ?? {};
        const items = Array.isArray(result?.data) ? result.data : Array.isArray(result?.Data) ? result.Data : [];
        const matchedBooking = items.find(item => {
            const bookingRoomId = item?.roomId ?? item?.RoomId ?? 0;
            return Number(bookingRoomId) === Number(roomId) && isCompletedBooking(item);
        });

        if (!matchedBooking) {
            throw new Error("B?n ch? c� th? review sau khi d� ho�n t?t luu tr� cho ph�ng n�y.");
        }

        return {
            bookingId: Number(matchedBooking?.bookingId ?? matchedBooking?.BookingId ?? 0),
            customerId: matchedBooking?.customerId ?? matchedBooking?.CustomerId ?? null,
            customerName: matchedBooking?.customerName ?? matchedBooking?.CustomerName ?? "",
            customerMail: matchedBooking?.customerMail ?? matchedBooking?.CustomerMail ?? "",
            customerPhone: matchedBooking?.customerPhone ?? matchedBooking?.CustomerPhone ?? ""
        };
    }

    async function submitReview() {
        const session = getAuthSession();
        if (!session?.accessToken) {
            notifier?.warning("Vui l�ng dang nh?p tru?c khi g?i d�nh gi�.");
            return;
        }

        if (!pageState.roomId) {
            notifier?.error("Kh�ng x�c d?nh du?c ph�ng d? g?i d�nh gi�.");
            return;
        }

        const ratingValue = normalizeRatingInput(reviewRatingInputElement?.value);
        if (ratingValue === null) {
            notifier?.warning("Vui l�ng nh?p s? sao h?p l? t? 1 d?n 5.");
            return;
        }

        const feedback = String(reviewFeedbackElement?.value || "").trim();
        if (!feedback) {
            notifier?.warning("Vui l�ng nh?p n?i dung d�nh gi�.");
            return;
        }

        submitReviewButtonElement.disabled = true;

        try {
            const booking = await findReviewableBooking(pageState.roomId);

            if (reviewerNameElement && !reviewerNameElement.value) {
                reviewerNameElement.value = booking.customerName || session.fullName || session.username || "";
            }

            if (reviewerEmailElement && !reviewerEmailElement.value) {
                reviewerEmailElement.value = booking.customerMail || session.email || "";
            }

            const payload = {
                BookingId: booking.bookingId,
                CustomerId: booking.customerId,
                Phone: booking.customerPhone || session.phoneNumber || null,
                Rating: ratingValue,
                Feedback: feedback
            };

            const response = await fetch(`${apiBaseUrl}/api/client/review`, {
                method: "POST",
                headers: getAuthHeaders("application/json"),
                body: JSON.stringify(payload)
            });
            const data = await parseJsonResponse(response);

            if (!response.ok) {
                throw new Error(getResponseMessage(response, data, "Kh�ng th? g?i d�nh gi�."));
            }

            notifier?.success(data?.message || data?.Message || "G?i d�nh gi� th�nh c�ng.");
            if (reviewFeedbackElement) {
                reviewFeedbackElement.value = "";
            }

            await loadReviews(pageState.roomId);
        } catch (error) {
            notifier?.error(error?.message || "Kh�ng th? g?i d�nh gi�.");
        } finally {
            submitReviewButtonElement.disabled = false;
        }
    }

    function setReviewsState(message, isError) {
        if (!reviewsStateElement || !reviewsListElement) {
            return;
        }

        reviewsStateElement.hidden = false;
        reviewsStateElement.className = isError ? "text-danger" : "text-muted";
        reviewsStateElement.textContent = message;
        reviewsListElement.innerHTML = "";
    }

    function renderReviews(reviews) {
        if (!reviewsStateElement || !reviewsListElement) {
            return;
        }

        const normalizedReviews = Array.isArray(reviews) ? reviews : [];
        if (normalizedReviews.length === 0) {
            setReviewsState("Ph�ng n�y chua c� review.", false);
            return;
        }

        reviewsListElement.innerHTML = normalizedReviews.map((review, index) => {
            const customerName = review?.customerName ?? review?.CustomerName ?? "Khach hang";
            const feedback = review?.feedback ?? review?.Feedback ?? "";
            const rating = review?.rating ?? review?.Rating ?? 0;
            const createdAt = review?.createdAt ?? review?.CreatedAt ?? "";
            const avatarNumber = (index % 2) + 1;

            return `
                <div class="review-item">
                    <div class="ri-pic">
                        <img src="/images/room/avatar/avatar-${avatarNumber}.jpg" alt="${escapeHtml(customerName)}">
                    </div>
                    <div class="ri-text">
                        <span>${escapeHtml(formatDate(createdAt))}</span>
                        <div class="rating">
                            ${renderStars(rating)}
                        </div>
                        <h5>${escapeHtml(customerName)}</h5>
                        <p>${escapeHtml(feedback || "Kh�ch h�ng chua d? l?i n?i dung d�nh gi�.")}</p>
                    </div>
                </div>`;
        }).join("");

        reviewsStateElement.hidden = true;
    }

    async function loadReviews(roomId) {
        if (!roomId || !reviewsStateElement || !reviewsListElement) {
            return;
        }

        setReviewsState("�ang t?i review...", false);

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/review/room/${encodeURIComponent(String(roomId))}?take=10`);
            const data = await parseJsonResponse(response);

            if (!response.ok) {
                throw new Error(getResponseMessage(response, data, "Kh�ng th? t?i review c?a ph�ng."));
            }

            const reviews = Array.isArray(data?.resultObj)
                ? data.resultObj
                : Array.isArray(data?.ResultObj)
                    ? data.ResultObj
                    : [];

            renderReviews(reviews);
        } catch (error) {
            setReviewsState(error?.message || "Kh�ng th? t?i review c?a ph�ng.", true);
        }
    }

    function renderRoom(room) {
        const roomId = room?.id ?? room?.Id ?? "";
        const roomName = room?.roomName ?? room?.RoomName ?? `Room #${roomId}`;
        const roomTypeId = room?.roomTypeId ?? room?.RoomTypeId ?? "";
        const roomStatusId = room?.roomStatusId ?? room?.RoomStatusId ?? "";
        const roomStatusName = room?.roomStatusName ?? room?.RoomStatusName ?? "�ang c?p nh?t";
        const isAvailable = isRoomAvailableByStatus(roomStatusId);
        const price = room?.price ?? room?.Price ?? null;
        const availabilityText = isAvailable ? "C�n ph�ng" : "Kh�ng kh? d?ng";
        const createBookingUrl = buildCreateBookingUrl(room);

        if (breadcrumbTitleElement) {
            breadcrumbTitleElement.textContent = roomName;
        }

        if (breadcrumbCurrentElement) {
            breadcrumbCurrentElement.textContent = roomName;
        }

        if (imageElement) {
            imageElement.src = getImagePath(roomId);
            imageElement.alt = roomName;
        }

        if (nameElement) {
            nameElement.textContent = roomName;
        }

        if (priceElement) {
            priceElement.innerHTML = `${escapeHtml(formatPrice(price))}<span>/Pernight</span>`;
        }

        if (idElement) {
            idElement.textContent = `#${roomId}`;
        }

        if (typeElement) {
            typeElement.textContent = roomTypeId || "--";
        }

        if (statusElement) {
            statusElement.textContent = roomStatusName || "--";
        }

        if (availabilityElement) {
            availabilityElement.textContent = availabilityText;
        }

        if (summaryElement) {
            summaryElement.textContent = `${roomName} thu?c lo?i ${roomTypeId || "--"}, ph� h?p cho kh�ch c?n m?t l?a ch?n r� r�ng v? gi� v� t�nh tr?ng ph�ng tru?c khi d?t.`;
        }

        if (descriptionElement) {
            descriptionElement.textContent = `Ph�ng hi?n dang ? tr?ng th�i ${String(roomStatusName || "--").toLowerCase()} v� ${availabilityText.toLowerCase()}. �? xem th�m l?a ch?n c�ng lo?i, b?n c� th? quay l?i danh s�ch ph�ng.`;
        }

        if (bookingActionElement) {
            bookingActionElement.href = isAvailable ? createBookingUrl : "#";
            bookingActionElement.textContent = isAvailable ? "�?T PH�NG NGAY" : "KH�NG KH? D?NG";
            bookingActionElement.setAttribute("aria-disabled", isAvailable ? "false" : "true");
            bookingActionElement.classList.toggle("disabled", !isAvailable);
            bookingActionElement.tabIndex = isAvailable ? 0 : -1;
        }

        if (sidebarTypeElement) {
            sidebarTypeElement.textContent = roomTypeId || "--";
        }

        if (sidebarStatusElement) {
            sidebarStatusElement.textContent = roomStatusId || "--";
        }

        if (sidebarAvailabilityElement) {
            sidebarAvailabilityElement.textContent = availabilityText;
        }

        if (sidebarPriceElement) {
            sidebarPriceElement.textContent = formatPrice(price);
        }

        if (sidebarActionElement) {
            sidebarActionElement.href = isAvailable ? createBookingUrl : "#";
            sidebarActionElement.textContent = isAvailable ? "�?T PH�NG NGAY" : "KH�NG KH? D?NG";
            sidebarActionElement.setAttribute("aria-disabled", isAvailable ? "false" : "true");
            sidebarActionElement.classList.toggle("disabled", !isAvailable);
            sidebarActionElement.tabIndex = isAvailable ? 0 : -1;
        }

        pageState.roomId = String(roomId || "");
        stateElement.hidden = true;
        contentElement.hidden = false;
        sidebarElement.hidden = false;
    }

    async function loadRoomDetail() {
        const query = new URLSearchParams(window.location.search);
        const roomId = String(query.get("roomId") || "").trim();

        if (!roomId) {
            const message = "Kh�ng t�m th?y m� ph�ng trong du?ng d?n.";
            notifier?.warning(message);
            setState(message, true);
            return;
        }

        const cachedPayload = window.sessionStorage.getItem(roomDetailCacheKey);
        if (cachedPayload) {
            try {
                const cachedData = JSON.parse(cachedPayload);
                if (String(cachedData?.roomId || "") === roomId && cachedData?.room) {
                    renderRoom(cachedData.room);
                    window.sessionStorage.removeItem(roomDetailCacheKey);
                    loadReviews(roomId);
                    return;
                }
            } catch (error) {
                window.sessionStorage.removeItem(roomDetailCacheKey);
            }
        }

        setState("�ang t?i chi ti?t ph�ng...", false);

        try {
            const response = await fetch(`${apiBaseUrl}/api/client/room/${encodeURIComponent(roomId)}`);
            const data = await parseJsonResponse(response);

            if (!response.ok) {
                throw new Error(getResponseMessage(response, data, "Kh�ng th? t?i chi ti?t ph�ng."));
            }

            const room = data?.resultObj ?? data?.ResultObj;
            if (!room) {
                throw new Error("Kh�ng t�m th?y chi ti?t ph�ng.");
            }

            renderRoom(room);
            loadReviews(roomId);
        } catch (error) {
            const message = error?.message || "Kh�ng th? t?i chi ti?t ph�ng.";
            notifier?.error(message);
            setState(message, true);
        }
    }

    if (reviewRatingInputElement && reviewRatingStarsElement) {
        reviewRatingInputElement.addEventListener("input", event => {
            updateReviewRatingPreview(event.target.value);
        });

        reviewRatingInputElement.addEventListener("change", event => {
            updateReviewRatingPreview(event.target.value);
        });

        updateReviewRatingPreview(reviewRatingInputElement.value);
    }

    if (submitReviewFormElement) {
        submitReviewFormElement.addEventListener("submit", async event => {
            event.preventDefault();
            await submitReview();
        });
    }

    loadRoomDetail();
})();
