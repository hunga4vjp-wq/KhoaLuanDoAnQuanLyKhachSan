(() => {
    "use strict";

    const dashboardSummaryApiUrl = "https://localhost:7003/api/admin/dashboard/summary";
    const notifier = window.appNotifier;

    const revenueThisMonthElement = document.getElementById("revenueThisMonth");
    const totalRevenueElement = document.getElementById("totalRevenue");
    const occupiedRoomsRatioElement = document.getElementById("occupiedRoomsRatio");
    const occupiedRoomsProgressElement = document.getElementById("occupiedRoomsProgress");
    const stayingGuestCountElement = document.getElementById("stayingGuestCount");
    const serviceTypeListElement = document.getElementById("serviceTypeList");

    if (!window.apiClient
        || !revenueThisMonthElement
        || !totalRevenueElement
        || !occupiedRoomsRatioElement
        || !occupiedRoomsProgressElement
        || !stayingGuestCountElement
        || !serviceTypeListElement) {
        return;
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
            maximumFractionDigits: 0
        }).format(Number(value) || 0);
    }

    function formatNumber(value) {
        return new Intl.NumberFormat("vi-VN").format(Number(value) || 0);
    }

    function getSummaryPayload(response) {
        return response?.resultObj
            || response?.ResultObj
            || response?.data
            || response;
    }

    function getRevenue(summary) {
        return summary?.revenue || summary?.Revenue || {};
    }

    function getRooms(summary) {
        return summary?.rooms || summary?.Rooms || {};
    }

    function getServiceTypes(summary) {
        return summary?.serviceTypes
            || summary?.ServiceTypes
            || summary?.services
            || summary?.Services
            || [];
    }

    function renderServiceTypes(serviceTypes) {
        const palette = [
            { cardClass: "bg-primary text-white", metaClass: "text-white-50", code: "#4e73df" },
            { cardClass: "bg-success text-white", metaClass: "text-white-50", code: "#1cc88a" },
            { cardClass: "bg-info text-white", metaClass: "text-white-50", code: "#36b9cc" },
            { cardClass: "bg-warning text-white", metaClass: "text-white-50", code: "#f6c23e" },
            { cardClass: "bg-danger text-white", metaClass: "text-white-50", code: "#e74a3b" },
            { cardClass: "bg-secondary text-white", metaClass: "text-white-50", code: "#858796" },
            { cardClass: "bg-light text-dark", metaClass: "text-black-50", code: "#f8f9fc" },
            { cardClass: "bg-dark text-white", metaClass: "text-white-50", code: "#5a5c69" }
        ];
        const fakeDescriptions = {
            "Ăn uống": "Thực đơn phòng phụ, phục vụ nhanh trong ngày.",
            "Giặt là": "Nhận và trả đồ đúng giờ, hỗ trợ theo yêu cầu.",
            "Spa": "Không gian thư giãn với liệu trình chăm sóc cao cấp.",
            "Minibar": "Đồ uống và đồ ăn nhẹ luôn sẵn sàng trong phòng.",
            "Đồ uống": "Nước giải khát, cà phê và thức uống tiện lợi.",
            "Giặt ủi": "Dịch vụ làm sạch quần áo gọn gàng, tiện lợi.",
            "Đồ ăn nhẹ": "Các món ăn nhanh phù hợp dùng mọi thời điểm.",
            "Bể bơi": "Khu vực thư giãn, phù hợp nghỉ dưỡng và giải trí."
        };

        if (!Array.isArray(serviceTypes) || serviceTypes.length === 0) {
            serviceTypeListElement.innerHTML = `
                <div class="col-12">
                    <div class="text-muted small">Không có service nao de hien thi.</div>
                </div>`;
            return;
        }

        serviceTypeListElement.innerHTML = serviceTypes.map((item, index) => {
            const color = palette[index % palette.length];
            const name = item?.name || item?.Name || item?.serviceTypeName || item?.ServiceTypeName || item?.nameService || item?.NameService || "Service";
            const description = fakeDescriptions[name] || "Dịch vụ bổ trợ được thiết kế để nâng cao trải nghiệm lưu trú.";

            return `
                <div class="col-lg-6 mb-4">
                    <div class="card ${color.cardClass} shadow h-100">
                        <div class="card-body">
                            ${name}
                            <div class="${color.metaClass} small mt-1">${description}</div>
                        </div>
                    </div>
                </div>`;
        }).join("");
    }

    async function loadDashboardSummary() {
        const token = apiClient.getToken();

        if (!token) {
            notifier?.redirectWithNotification("/Auth/Login", "Phiên đăng nhập đã hết hạn.", "warning");
            return;
        }

        try {
            const response = await fetch(dashboardSummaryApiUrl, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                }
            });

            const contentType = response.headers.get("content-type") || "";
            const isJson = contentType.includes("application/json");
            const responseData = isJson ? await response.json() : null;

            if (!response.ok) {
                throw new Error(responseData?.message || response.statusText || "Không thể tải dữ liệu dashboard.");
            }

            const summary = getSummaryPayload(responseData);
            const revenue = getRevenue(summary);
            const rooms = getRooms(summary);
            const serviceTypes = getServiceTypes(summary);
            const totalRooms = Number(rooms?.totalRooms ?? rooms?.TotalRooms ?? 0);
            const occupiedRooms = Number(rooms?.occupiedRooms ?? rooms?.OccupiedRooms ?? 0);
            const stayingGuestCount = Number(summary?.stayingGuestCount ?? summary?.StayingGuestCount ?? 0);
            const occupiedRoomsRatio = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

            revenueThisMonthElement.textContent = formatCurrency(revenue?.revenueThisMonth ?? revenue?.RevenueThisMonth ?? 0);
            totalRevenueElement.textContent = formatCurrency(revenue?.totalRevenue ?? revenue?.TotalRevenue ?? 0);
            stayingGuestCountElement.textContent = formatNumber(stayingGuestCount);
            occupiedRoomsRatioElement.textContent = `${occupiedRoomsRatio}%`;
            occupiedRoomsProgressElement.style.width = `${occupiedRoomsRatio}%`;
            occupiedRoomsProgressElement.setAttribute("aria-valuenow", occupiedRoomsRatio.toString());
            occupiedRoomsProgressElement.setAttribute("title", `${occupiedRooms}/${totalRooms} phòng dang thue`);
            renderServiceTypes(serviceTypes);
        } catch (error) {
            console.error("Load dashboard summary failed:", error);
            notifier?.error(error?.message || "Không thể tải dữ liệu dashboard.");
        }
    }

    document.addEventListener("DOMContentLoaded", loadDashboardSummary);
})();
