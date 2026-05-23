(() => {
    "use strict";

    const page = {
        customerApiUrl: "https://localhost:7003/api/admin/customer",
        reviewApiUrl: "https://localhost:7003/api/admin/review",
        notifier: window.appNotifier,
        elements: {
            keyword: document.getElementById("reviewCustomerKeyword"),
            typeFilter: document.getElementById("reviewCustomerTypeFilter"),
            itemsPerPage: document.getElementById("reviewCustomerItemsPerPage"),
            searchButton: document.getElementById("reviewCustomerSearchButton"),
            resetButton: document.getElementById("reviewCustomerResetButton"),
            customerList: document.getElementById("reviewCustomerList"),
            pagination: document.getElementById("reviewCustomerPagination"),
            summary: document.getElementById("reviewCustomerSummary"),
            paginationInfo: document.getElementById("reviewCustomerPaginationInfo"),
            historySummary: document.getElementById("reviewHistorySummary"),
            selectedName: document.getElementById("reviewSelectedCustomerName"),
            selectedMeta: document.getElementById("reviewSelectedCustomerMeta"),
            reviewCount: document.getElementById("reviewCount"),
            reviewAverageRating: document.getElementById("reviewAverageRating"),
            reviewLatestDate: document.getElementById("reviewLatestDate")
        },
        state: {
            page: 1,
            itemsPerPage: Number(document.getElementById("reviewCustomerItemsPerPage")?.value) || 8,
            keyword: "",
            customerTypeId: "",
            totalRows: 0,
            customerTypes: [],
            customers: [],
            selectedCustomer: null
        }
    };

    if (!window.apiClient || Object.values(page.elements).some(element => !element)) {
        return;
    }

    page.ensureAuthenticated = function ensureAuthenticated() {
        const token = apiClient.getToken();
        if (token) {
            return true;
        }

        page.notifier?.redirectWithNotification("/Auth/Login", "Phien dang nhap da het han.", "error");
        return false;
    };

    page.getResultObject = function getResultObject(response) {
        return response?.resultObj
            || response?.ResultObj
            || response?.data
            || response?.Data
            || response;
    };

    page.formatValue = function formatValue(value) {
        return value === null || value === undefined || value === "" ? "-" : value;
    };

    page.formatDate = function formatDate(value) {
        if (!value) {
            return "-";
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return page.formatValue(value);
        }

        return date.toLocaleDateString("vi-VN");
    };

    page.renderOptions = function renderOptions(selectElement, items, includeAllLabel) {
        const prefix = includeAllLabel ? `<option value="">${includeAllLabel}</option>` : "";
        selectElement.innerHTML = `${prefix}${items.map(item => `<option value="${item.id}">${item.name}</option>`).join("")}`;
    };

    page.loadCustomerTypes = async function loadCustomerTypes() {
        const response = await apiClient.Get(`${page.customerApiUrl}/types`, { showLoading: false });
        page.state.customerTypes = (page.getResultObject(response) || []).map(item => ({
            id: item?.id ?? item?.Id ?? "",
            name: item?.name ?? item?.Name ?? ""
        }));

        page.renderOptions(page.elements.typeFilter, page.state.customerTypes, "Tat ca");
    };

    page.syncStateFromFilters = function syncStateFromFilters(resetPage) {
        page.state.keyword = page.elements.keyword.value.trim();
        page.state.customerTypeId = page.elements.typeFilter.value || "";
        page.state.itemsPerPage = Number(page.elements.itemsPerPage.value) || 8;

        if (resetPage) {
            page.state.page = 1;
        }
    };

    page.buildQueryString = function buildQueryString() {
        return new URLSearchParams({
            page: String(page.state.page),
            itemsPerPage: String(page.state.itemsPerPage),
            keyword: page.state.keyword,
            customerTypeId: page.state.customerTypeId,
            sortBy: "fullName",
            sortDesc: "false"
        }).toString();
    };

    page.createPaginationItem = function createPaginationItem(label, pageNumber, disabled, active) {
        return `
            <li class="page-item${disabled ? " disabled" : ""}${active ? " active" : ""}">
                <button type="button" class="page-link" data-page="${pageNumber}" ${disabled ? "disabled" : ""}>${label}</button>
            </li>`;
    };

    page.renderPagination = function renderPagination(totalRows) {
        page.state.totalRows = Number(totalRows) || 0;
        const totalPages = page.state.itemsPerPage > 0
            ? Math.max(1, Math.ceil(page.state.totalRows / page.state.itemsPerPage))
            : 1;

        page.state.page = Math.min(Math.max(1, page.state.page), totalPages);
        const startItem = page.state.totalRows === 0 ? 0 : ((page.state.page - 1) * page.state.itemsPerPage) + 1;
        const endItem = page.state.totalRows === 0 ? 0 : Math.min(page.state.page * page.state.itemsPerPage, page.state.totalRows);

        page.elements.paginationInfo.textContent = `Hiển thị ${startItem}-${endItem} trên ${page.state.totalRows}`;
        page.elements.summary.textContent = `Tổng ${page.state.totalRows} khách hàng`;

        const items = [page.createPaginationItem("Prev", page.state.page - 1, page.state.page <= 1, false)];
        const maxVisiblePages = 5;
        let startPage = Math.max(1, page.state.page - Math.floor(maxVisiblePages / 2));
        let endPage = startPage + maxVisiblePages - 1;
        if (endPage > totalPages) {
            endPage = totalPages;
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let pageNumber = startPage; pageNumber <= endPage; pageNumber += 1) {
            items.push(page.createPaginationItem(String(pageNumber), pageNumber, false, pageNumber === page.state.page));
        }

        items.push(page.createPaginationItem("Next", page.state.page + 1, page.state.page >= totalPages, false));
        page.elements.pagination.innerHTML = items.join("");
    };

    page.renderCustomerRows = function renderCustomerRows(items) {
        page.state.customers = Array.isArray(items) ? items : [];

        if (!Array.isArray(items) || items.length === 0) {
            page.elements.customerList.innerHTML = `<div class="text-center text-muted py-5">Khong co khach hang phu hop.</div>`;
            return;
        }

        page.elements.customerList.innerHTML = items.map(item => {
            const id = item?.id ?? item?.Id ?? "";
            const fullName = item?.fullName ?? item?.FullName ?? "";
            const phone = item?.phone ?? item?.Phone ?? "";
            const mail = item?.mail ?? item?.Mail ?? "";
            const typeName = item?.customerTypeName ?? item?.CustomerTypeName ?? "";
            const isActive = Number(page.state.selectedCustomer?.id ?? page.state.selectedCustomer?.Id) === Number(id);

            return `
                <div class="customer-list-item${isActive ? " is-active" : ""}" data-customer-id="${id}">
                    <div class="customer-list-item-main">
                        <div>
                            <div class="customer-list-item-title">${page.formatValue(fullName)}</div>
                            <div class="customer-list-item-meta">
                                <div>SDT: ${page.formatValue(phone)}</div>
                                <div>Email: ${page.formatValue(mail)}</div>
                                <div>Loai: ${page.formatValue(typeName)}</div>
                            </div>
                        </div>
                        <div class="customer-list-item-action">
                            <button type="button" class="btn btn-outline-primary btn-sm" data-action="select" data-id="${id}">Chon</button>
                        </div>
                    </div>
                </div>`;
        }).join("");
    };

    page.renderLoading = function renderLoading() {
        page.elements.customerList.innerHTML = `<div class="text-center text-muted py-5">Dang tai du lieu...</div>`;
        page.elements.summary.textContent = "Dang tai du lieu...";
        page.elements.paginationInfo.textContent = "Dang tai du lieu...";
    };

    page.loadCustomers = async function loadCustomers() {
        if (!page.ensureAuthenticated()) {
            return;
        }

        page.renderLoading();

        try {
            const response = await apiClient.Get(`${page.customerApiUrl}?${page.buildQueryString()}`);
            const result = page.getResultObject(response);
            const items = result?.data ?? result?.Data ?? [];
            const totalRows = result?.totalRows ?? result?.TotalRows ?? items.length;
            page.renderCustomerRows(items);
            page.renderPagination(totalRows);

            if (page.state.selectedCustomer) {
                const matched = items.find(item => Number(item?.id ?? item?.Id) === Number(page.state.selectedCustomer?.id ?? page.state.selectedCustomer?.Id));
                if (matched) {
                    page.state.selectedCustomer = matched;
                    page.renderCustomerRows(items);
                }
            }
        } catch (error) {
            console.error("Load review customers failed:", error);
            page.elements.customerList.innerHTML = `<div class="text-center text-danger py-5">Khong the tai danh sach khach hang.</div>`;
            page.notifier?.error(error?.data?.message || error?.message || "Khong the tai danh sach khach hang.");
        }
    };

    page.setSelectedCustomer = function setSelectedCustomer(customer) {
        page.state.selectedCustomer = customer;

        if (!customer) {
            page.elements.selectedName.textContent = "Chua chon khach hang";
            page.elements.selectedMeta.textContent = "Chon mot khach hang tu danh sach ben trai de tai lich su binh luan.";
            return;
        }

        const phone = customer?.phone ?? customer?.Phone ?? "";
        const mail = customer?.mail ?? customer?.Mail ?? "";
        const typeName = customer?.customerTypeName ?? customer?.CustomerTypeName ?? "";
        page.elements.selectedName.textContent = customer?.fullName ?? customer?.FullName ?? "-";
        page.elements.selectedMeta.textContent = `SDT: ${page.formatValue(phone)} | Email: ${page.formatValue(mail)} | Loai: ${page.formatValue(typeName)}`;
        page.renderCustomerRows(page.state.customers);
    };

    page.resetFilters = function resetFilters() {
        page.elements.keyword.value = "";
        page.elements.typeFilter.value = "";
        page.elements.itemsPerPage.value = "8";
        page.syncStateFromFilters(true);
        page.loadCustomers();
    };

    page.bindEvents = function bindEvents() {
        page.elements.searchButton.addEventListener("click", () => {
            page.syncStateFromFilters(true);
            page.loadCustomers();
        });

        page.elements.resetButton.addEventListener("click", page.resetFilters);

        [page.elements.typeFilter, page.elements.itemsPerPage].forEach(element => {
            element.addEventListener("change", () => {
                page.syncStateFromFilters(true);
                page.loadCustomers();
            });
        });

        page.elements.keyword.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();
                page.syncStateFromFilters(true);
                page.loadCustomers();
            }
        });

        page.elements.pagination.addEventListener("click", event => {
            const button = event.target.closest("[data-page]");
            if (!button) {
                return;
            }

            const targetPage = Number(button.dataset.page);
            const totalPages = page.state.itemsPerPage > 0 ? Math.max(1, Math.ceil(page.state.totalRows / page.state.itemsPerPage)) : 1;
            if (!Number.isFinite(targetPage) || targetPage < 1 || targetPage > totalPages || targetPage === page.state.page) {
                return;
            }

            page.state.page = targetPage;
            page.loadCustomers();
        });

        page.elements.customerList.addEventListener("click", event => {
            const button = event.target.closest("[data-action='select']");
            const itemElement = event.target.closest("[data-customer-id]");
            const customerId = Number(button?.dataset.id || itemElement?.dataset.customerId);
            if (!customerId) {
                return;
            }

            const customer = page.state.customers.find(item => Number(item?.id ?? item?.Id) === customerId);
            if (!customer) {
                return;
            }

            page.setSelectedCustomer(customer);
            if (typeof page.loadReviewHistory === "function") {
                page.loadReviewHistory(customerId);
            }
        });
    };

    window.customerReviewPage = page;

    document.addEventListener("DOMContentLoaded", async () => {
        if (!page.ensureAuthenticated()) {
            return;
        }

        try {
            await page.loadCustomerTypes();
            page.bindEvents();
            page.syncStateFromFilters(true);
            await page.loadCustomers();
        } catch (error) {
            console.error("Review page initialization failed:", error);
            page.notifier?.error(error?.data?.message || error?.message || "Khong the khoi tao man hinh review.");
        }
    });
})();
