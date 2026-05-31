
(function () {
    "use strict";

    const apiBaseUrl = window.appConfig?.apiBaseUrl || (window.location.protocol === "https:" ? "https://localhost:7003" : "http://localhost:5010");
    const stateElement = document.getElementById("roomsState");
    const gridElement = document.getElementById("roomsGrid");
    const paginationWrapperElement = document.getElementById("roomsPaginationWrapper");
    const paginationElement = document.getElementById("roomsPagination");
    const notifier = window.appNotifier;
    const roomDetailCacheKey = "clientRoomDetailPrefetch";
    const state = {
        page: 1,
        itemsPerPage: 9
    };

    if (!stateElement || !gridElement || !paginationWrapperElement || !paginationElement) {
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

    function parsePositiveInteger(value, fallbackValue) {
        const parsedValue = Number.parseInt(String(value || ""), 10);
        return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : fallbackValue;
    }

    function formatPrice(value) {
        return value === null || value === undefined
            ? "Contact us"
            : Number(value).toLocaleString("vi-VN");
    }

    function setState(message, isError) {
        stateElement.hidden = false;
        gridElement.hidden = true;
        paginationWrapperElement.hidden = true;
        paginationElement.innerHTML = "";
        stateElement.className = isError ? "text-danger text-center" : "text-center";
        stateElement.textContent = message;
    }

    function getImagePath(index) {
        const imageNumber = (index % 6) + 1;
        return `/images/room/room-${imageNumber}.jpg`;
    }

    function isRoomAvailableByStatus(roomStatusId) {
        return String(roomStatusId || "").trim().toUpperCase() === "AVAILABLE";
    }

    function syncQueryString() {
        const query = new URLSearchParams(window.location.search);
        query.set("page", String(state.page));
        query.set("itemsPerPage", String(state.itemsPerPage));
        window.history.replaceState({}, "", `${window.location.pathname}?${query.toString()}`);
    }

    async function prefetchRoomDetail(roomId) {
        const response = await fetch(`${apiBaseUrl}/api/client/room/${encodeURIComponent(String(roomId))}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data?.message || data?.Message || "Unable to load room detail.");
        }

        const room = data?.resultObj ?? data?.ResultObj;
        if (!room) {
            throw new Error("Room detail was not found.");
        }

        window.sessionStorage.setItem(roomDetailCacheKey, JSON.stringify({
            roomId: String(roomId),
            room
        }));
    }

    function createPaginationLink(label, page, disabled, active) {
        const activeClass = active ? " class=\"active\"" : "";
        const disabledAttr = disabled ? " aria-disabled=\"true\"" : "";
        return `<a href="#" data-page="${page}"${activeClass}${disabledAttr}>${label}</a>`;
    }

    function renderPagination(totalRows) {
        const totalPages = state.itemsPerPage > 0
            ? Math.max(1, Math.ceil(totalRows / state.itemsPerPage))
            : 1;

        if (totalPages <= 1) {
            paginationWrapperElement.hidden = true;
            paginationElement.innerHTML = "";
            return;
        }

        const items = [];
        for (let page = 1; page <= totalPages; page += 1) {
            items.push(createPaginationLink(String(page), page, false, page === state.page));
        }

        if (state.page < totalPages) {
            items.push(createPaginationLink("Next <i class=\"fa fa-long-arrow-right\"></i>", state.page + 1, false, false));
        }

        paginationElement.innerHTML = items.join("");
        paginationWrapperElement.hidden = false;
    }

    function renderRooms(rooms, totalRows, currentPage, pageSize) {
        const normalizedRooms = Array.isArray(rooms) ? rooms : [];
        state.page = currentPage;
        state.itemsPerPage = pageSize;

        if (normalizedRooms.length === 0) {
            setState("No rooms found.", false);
            return;
        }

        gridElement.innerHTML = normalizedRooms.map((room, index) => {
            const roomId = room?.id ?? room?.Id ?? "";
            const roomName = room?.roomName ?? room?.RoomName ?? "";
            const roomTypeId = room?.roomTypeId ?? room?.RoomTypeId ?? "";
            const roomStatusId = room?.roomStatusId ?? room?.RoomStatusId ?? "";
            const roomStatusName = room?.roomStatusName ?? room?.RoomStatusName ?? "";
            const isAvailable = isRoomAvailableByStatus(roomStatusId);
            const price = room?.price ?? room?.Price ?? null;
            const imagePath = getImagePath(((state.page - 1) * state.itemsPerPage) + index);

            return `
                <div class="col-lg-4 col-md-6 room-card-col">
                    <div class="room-item">
                        <img src="${escapeHtml(imagePath)}" alt="${escapeHtml(roomName)}">
                        <div class="ri-text">
                            <h4>${escapeHtml(roomName || `Room #${roomId}`)}</h4>
                            <h3>${escapeHtml(formatPrice(price))} VND<span>/Pernight</span></h3>
                            <table>
                                <tbody>
                                    <tr>
                                        <td class="r-o">Room ID:</td>
                                        <td>#${escapeHtml(roomId)}</td>
                                    </tr>
                                    <tr>
                                        <td class="r-o">Type:</td>
                                        <td>${escapeHtml(roomTypeId || "Updating")}</td>
                                    </tr>
                                    <tr>
                                        <td class="r-o">Status:</td>
                                        <td>${escapeHtml(roomStatusName || "Updating")}</td>
                                    </tr>
                                    <tr>
                                        <td class="r-o">Availability:</td>
                                        <td>${isAvailable ? "Con phong" : "Khong kha dung"}</td>
                                    </tr>
                                </tbody>
                            </table>
                            <a href="/Room/RoomDetail?roomId=${encodeURIComponent(String(roomId))}" class="primary-btn room-item__action room-detail-trigger" data-room-id="${escapeHtml(roomId)}">Xem chi tiết</a>
                        </div>
                    </div>
                </div>`;
        }).join("");

        stateElement.hidden = true;
        gridElement.hidden = false;
        syncQueryString();
        renderPagination(totalRows);
    }

    async function loadRooms() {
        setState("Loading rooms...", false);

        try {
            const query = new URLSearchParams({
                Page: String(state.page),
                ItemsPerPage: String(state.itemsPerPage)
            });

            const response = await fetch(`${apiBaseUrl}/api/client/room?${query.toString()}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data?.message || data?.Message || "Unable to load rooms.");
            }

            const pageResult = data?.resultObj ?? data?.ResultObj ?? {};
            const rooms = Array.isArray(pageResult?.data) ? pageResult.data : Array.isArray(pageResult?.Data) ? pageResult.Data : [];
            const totalRows = parsePositiveInteger(pageResult?.totalRows ?? pageResult?.TotalRows, 0);
            const currentPage = parsePositiveInteger(pageResult?.currentPage ?? pageResult?.CurrentPage, state.page);
            const pageSize = parsePositiveInteger(pageResult?.pageSize ?? pageResult?.PageSize, state.itemsPerPage);

            renderRooms(rooms, totalRows, currentPage, pageSize);
        } catch (error) {
            const message = error?.message || "Unable to load rooms.";
            notifier?.error(message);
            setState(message, true);
        }
    }

    function initializeState() {
        const query = new URLSearchParams(window.location.search);
        state.page = parsePositiveInteger(query.get("page"), 1);
        state.itemsPerPage = parsePositiveInteger(query.get("itemsPerPage"), 9);
    }

    paginationElement.addEventListener("click", event => {
        const link = event.target.closest("[data-page]");
        if (!link) {
            return;
        }

        event.preventDefault();

        const nextPage = Number.parseInt(String(link.dataset.page || ""), 10);
        if (!Number.isFinite(nextPage) || nextPage < 1 || nextPage === state.page) {
            return;
        }

        state.page = nextPage;
        loadRooms();
    });

    gridElement.addEventListener("click", async event => {
        const trigger = event.target.closest(".room-detail-trigger");
        if (!trigger) {
            return;
        }

        event.preventDefault();

        const roomId = String(trigger.dataset.roomId || "").trim();
        const nextUrl = String(trigger.getAttribute("href") || "").trim();
        if (!roomId || !nextUrl) {
            return;
        }

        const originalText = trigger.textContent;
        trigger.textContent = "Loading...";
        trigger.style.pointerEvents = "none";

        try {
            await prefetchRoomDetail(roomId);
        } catch (error) {
            notifier?.error(error?.message || "Unable to load room detail.");
        } finally {
            trigger.textContent = originalText;
            trigger.style.pointerEvents = "";
            window.location.href = nextUrl;
        }
    });

    initializeState();
    loadRooms();
})();
