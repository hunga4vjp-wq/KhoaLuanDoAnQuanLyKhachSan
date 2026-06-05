(() => {
    "use strict";

    const page = {
        employeeApiUrl: "https://localhost:7003/api/admin/employee",
        roleApiUrl: "https://localhost:7003/api/admin/role/getlistroles",
        notifier: window.appNotifier,
        elements: {
            keyword: document.getElementById("employeeKeyword"),
            roleFilter: document.getElementById("employeeRoleFilter"),
            adminFilter: document.getElementById("employeeAdminFilter"),
            sortBy: document.getElementById("employeeSortBy"),
            sortDesc: document.getElementById("employeeSortDesc"),
            itemsPerPage: document.getElementById("employeeItemsPerPage"),
            searchButton: document.getElementById("employeeSearchButton"),
            resetButton: document.getElementById("employeeResetButton"),
            tableBody: document.getElementById("employeeTableBody"),
            pagination: document.getElementById("employeePagination"),
            summary: document.getElementById("employeeSummary"),
            paginationInfo: document.getElementById("employeePaginationInfo"),
            totalCount: document.getElementById("employeeTotalCount"),
            adminCount: document.getElementById("employeeAdminCount"),
            emailCount: document.getElementById("employeeEmailCount"),
            phoneCount: document.getElementById("employeePhoneCount")
        },
        state: {
            page: 1,
            itemsPerPage: Number(document.getElementById("employeeItemsPerPage")?.value) || 5,
            keyword: "",
            roleId: "",
            adminFilter: "",
            sortBy: document.getElementById("employeeSortBy")?.value || "id",
            sortDesc: document.getElementById("employeeSortDesc")?.value === "true",
            totalRows: 0,
            employees: [],
            roleOptions: []
        }
    };

    if (!window.apiClient || Object.values(page.elements).some(element => !element)) {
        return;
    }

    window.employeePage = page;

    page.ensureAuthenticated = function ensureAuthenticated() {
        const token = apiClient.getToken();
        if (token) {
            return true;
        }

        page.notifier?.redirectWithNotification("/Auth/Login", "Phiên đăng nhập đã hết hạn.", "error");
        return false;
    };

    page.getResultObject = function getResultObject(response) {
        return response?.resultObj
            || response?.ResultObj
            || response?.data
            || response?.Data
            || response;
    };

    page.getPagingPayload = function getPagingPayload(response) {
        if (response && (response.TotalRows !== undefined || response.totalRows !== undefined)
            && (Array.isArray(response.Data) || Array.isArray(response.data))) {
            return response;
        }

        return page.getResultObject(response);
    };

    page.escapeHtml = function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    };

    page.formatValue = function formatValue(value) {
        return value === null || value === undefined || value === "" ? "-" : value;
    };

    page.toBoolean = function toBoolean(value) {
        if (typeof value === "boolean") {
            return value;
        }

        if (typeof value === "string") {
            return value.toLowerCase() === "true";
        }

        return Boolean(value);
    };

    page.getEmployeeRoles = function getEmployeeRoles(item) {
        const roles = item?.roles ?? item?.Roles ?? [];
        return Array.isArray(roles) ? roles.filter(Boolean) : [];
    };

    page.normalizeEmployee = function normalizeEmployee(item) {
        return {
            id: item?.id ?? item?.Id ?? 0,
            userName: item?.userName ?? item?.UserName ?? "",
            fullName: item?.fullName ?? item?.FullName ?? "",
            email: item?.email ?? item?.Email ?? "",
            phoneNumber: item?.phoneNumber ?? item?.PhoneNumber ?? "",
            address: item?.address ?? item?.Address ?? "",
            createDate: item?.createDate ?? item?.CreateDate ?? "",
            roles: page.getEmployeeRoles(item),
            active: Number(item?.active ?? item?.Active ?? 0),
            isAdministrator: page.toBoolean(item?.isAdministrator ?? item?.IsAdministrator),
            backgroundImage: item?.backgroundImage ?? item?.BackgroundImage ?? item?.backgroundimage ?? ""
        };
    };

    page.resolveImageUrl = function resolveImageUrl(path) {
        const rawValue = String(path || "").trim();
        if (!rawValue) {
            return "/images/user.png";
        }

        if (/^https?:\/\//i.test(rawValue) || rawValue.startsWith("data:") || rawValue.startsWith("/")) {
            return rawValue;
        }

        const normalizedValue = rawValue.replace(/^\/+/, "").replace(/\\/g, "/");
        if (normalizedValue.includes("/")) {
            return `/${normalizedValue}`;
        }

        return `/images/${normalizedValue}`;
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

    page.renderRoleFilterOptions = function renderRoleFilterOptions() {
        page.elements.roleFilter.innerHTML = [`<option value="">Tat ca</option>`]
            .concat(page.state.roleOptions.map(item => `<option value="${item.id}">${page.escapeHtml(item.name)}</option>`))
            .join("");
    };

    page.renderPaginationItem = function renderPaginationItem(label, pageNumber, disabled, active) {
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

        page.elements.paginationInfo.textContent = `Hiển thị ${startItem}-${endItem} tren ${page.state.totalRows} ket qua | Trang ${page.state.page}/${totalPages}`;
        page.elements.summary.textContent = `Tổng ${page.state.totalRows} nhân viên`;
        page.elements.totalCount.textContent = String(page.state.totalRows);

        const items = [page.renderPaginationItem("Prev", page.state.page - 1, page.state.page <= 1, false)];
        const maxVisiblePages = 5;
        let startPage = Math.max(1, page.state.page - Math.floor(maxVisiblePages / 2));
        let endPage = startPage + maxVisiblePages - 1;

        if (endPage > totalPages) {
            endPage = totalPages;
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let pageNumber = startPage; pageNumber <= endPage; pageNumber += 1) {
            items.push(page.renderPaginationItem(String(pageNumber), pageNumber, false, pageNumber === page.state.page));
        }

        items.push(page.renderPaginationItem("Next", page.state.page + 1, page.state.page >= totalPages, false));
        page.elements.pagination.innerHTML = items.join("");
    };

    page.renderStats = function renderStats(items) {
        const normalizedItems = Array.isArray(items) ? items.map(page.normalizeEmployee) : [];
        const adminCount = normalizedItems.filter(item => item.isAdministrator).length;
        const emailCount = normalizedItems.filter(item => item.email.trim()).length;
        const phoneCount = normalizedItems.filter(item => item.phoneNumber.trim()).length;

        page.elements.adminCount.textContent = String(adminCount);
        page.elements.emailCount.textContent = String(emailCount);
        page.elements.phoneCount.textContent = String(phoneCount);
    };

    page.matchesRoleFilter = function matchesRoleFilter(item) {
        if (!page.state.roleId) {
            return true;
        }

        const role = page.state.roleOptions.find(option => String(option.id) === String(page.state.roleId));
        if (!role) {
            return true;
        }

        return page.getEmployeeRoles(item).some(roleName => String(roleName).toLowerCase() === String(role.name).toLowerCase());
    };

    page.matchesAdminFilter = function matchesAdminFilter(item) {
        if (page.state.adminFilter === "") {
            return true;
        }

        const isAdministrator = page.toBoolean(item?.isAdministrator ?? item?.IsAdministrator);
        return String(isAdministrator) === String(page.state.adminFilter);
    };

    page.renderRows = function renderRows(items) {
        page.state.employees = Array.isArray(items) ? items : [];
        page.renderStats(page.state.employees);

        const filteredItems = page.state.employees
            .filter(page.matchesRoleFilter)
            .filter(page.matchesAdminFilter)
            .map(page.normalizeEmployee);

        if (filteredItems.length === 0) {
            page.elements.tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted">Không có nhân viên phù hợp.</td>
                </tr>`;
            return;
        }

        page.elements.tableBody.innerHTML = filteredItems.map(item => {
            const roleBadges = item.roles.length > 0
                ? item.roles.map(role => `<span class="employee-role-badge">${page.escapeHtml(role)}</span>`).join("")
                : `<span class="text-muted">-</span>`;
            const activeBadge = item.active === 1
                ? `<span class="badge badge-success">Đã active</span>`
                : `<span class="badge badge-warning">Chờ duyệt</span>`;
            const activeButton = item.active === 1
                ? ""
                : `<button type="button" class="btn btn-outline-success btn-sm" data-action="activate" data-id="${item.id}" title="Active">
                            <i class="fas fa-user-check"></i>
                        </button>`;

            return `
                <tr>
                    <td>#${item.id}</td>
                    <td>
                        <div class="employee-identity">
                            <img class="employee-avatar-thumb" src="${page.escapeHtml(page.resolveImageUrl(item.backgroundImage))}" alt="${page.escapeHtml(item.fullName || item.userName)}">
                            <div>
                                <div class="employee-name">${page.escapeHtml(item.fullName || item.userName || `#${item.id}`)}</div>
                                <div class="employee-subtitle">@${page.escapeHtml(item.userName || "-")}</div>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div class="employee-contact-line">${page.escapeHtml(item.email || "-")}</div>
                        <div class="employee-contact-line">${page.escapeHtml(item.phoneNumber || "-")}</div>
                    </td>
                    <td>
                        <div class="employee-table-role-stack">
                            <div class="employee-role-badges">${roleBadges}</div>
                            <span class="employee-admin-badge ${item.isAdministrator ? "is-admin" : "is-staff"}">${item.isAdministrator ? "Quản trị viên" : "Nhân viên thường"}</span>
                        </div>
                    </td>
                    <td>${activeBadge}</td>
                    <td>${page.escapeHtml(page.formatDate(item.createDate))}</td>
                    <td class="text-center">
                        ${activeButton}
                        <button type="button" class="btn btn-outline-info btn-sm" data-action="detail" data-id="${item.id}" title="Chi tiet">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete" data-id="${item.id}" title="Xóa">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </td>
                </tr>`;
        }).join("");
    };

    page.renderLoading = function renderLoading() {
        page.elements.tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted">Đang tải dữ liệu...</td>
            </tr>`;
        page.elements.summary.textContent = "Đang tải dữ liệu...";
        page.elements.paginationInfo.textContent = "Đang tải dữ liệu...";
    };

    page.syncStateFromFilters = function syncStateFromFilters(resetPage) {
        page.state.keyword = page.elements.keyword.value.trim();
        page.state.roleId = page.elements.roleFilter.value || "";
        page.state.adminFilter = page.elements.adminFilter.value;
        page.state.sortBy = page.elements.sortBy.value || "id";
        page.state.sortDesc = page.elements.sortDesc.value === "true";
        page.state.itemsPerPage = Number(page.elements.itemsPerPage.value) || 5;

        if (resetPage) {
            page.state.page = 1;
        }
    };

    page.buildQueryString = function buildQueryString() {
        return new URLSearchParams({
            page: String(page.state.page),
            itemsPerPage: String(page.state.itemsPerPage),
            keyword: page.state.keyword,
            sortBy: page.state.sortBy,
            sortDesc: String(page.state.sortDesc)
        }).toString();
    };

    page.loadRoleOptions = async function loadRoleOptions() {
        const response = await apiClient.Get(`${page.roleApiUrl}?page=1&itemsPerPage=200&sortBy=id&sortDesc=false`, { showLoading: false });
        const result = page.getResultObject(response);
        const roleItems = Array.isArray(result?.data ?? result?.Data)
            ? (result?.data ?? result?.Data)
            : Array.isArray(result)
                ? result
                : [];

        page.state.roleOptions = roleItems
            .map(item => ({
                id: item?.id ?? item?.Id ?? 0,
                name: item?.name ?? item?.Name ?? "",
                description: item?.description ?? item?.Description ?? ""
            }))
            .filter(item => item.id && item.name && item.name.toLowerCase() !== "customer");

        page.renderRoleFilterOptions();
    };

    page.loadEmployees = async function loadEmployees() {
        if (!page.ensureAuthenticated()) {
            return;
        }

        page.renderLoading();

        try {
            const response = await apiClient.Get(`${page.employeeApiUrl}?${page.buildQueryString()}`);
            const result = page.getPagingPayload(response);
            const items = Array.isArray(result?.data ?? result?.Data) ? (result?.data ?? result?.Data) : [];
            const totalRows = result?.totalRows ?? result?.TotalRows ?? result?.totalRecords ?? result?.TotalRecords ?? items.length;

            page.renderRows(items);
            page.renderPagination(totalRows);
        } catch (error) {
            console.error("Load employees failed:", error);
            page.elements.tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-danger">Không thể tải danh sách nhân viên.</td>
                </tr>`;
            page.notifier?.error(error?.data?.message || error?.message || "Không thể tải danh sách nhân viên.");
        }
    };

    page.resetFilters = function resetFilters() {
        page.elements.keyword.value = "";
        page.elements.roleFilter.value = "";
        page.elements.adminFilter.value = "";
        page.elements.sortBy.value = "id";
        page.elements.sortDesc.value = "false";
        page.elements.itemsPerPage.value = "5";
        page.syncStateFromFilters(true);
        page.loadEmployees();
    };

    page.handleTableAction = function handleTableAction(event) {
        const trigger = event.target.closest("[data-action][data-id]");
        if (!trigger) {
            return;
        }

        const employeeId = Number(trigger.getAttribute("data-id"));
        const action = trigger.getAttribute("data-action");
        if (!employeeId || !action) {
            return;
        }

        if (action === "detail" && typeof page.openEmployeeDetail === "function") {
            page.openEmployeeDetail(employeeId);
        }

        if (action === "activate" && typeof page.activateEmployee === "function") {
            page.activateEmployee(employeeId);
        }

        if (action === "delete" && typeof page.openEmployeeDeleteModal === "function") {
            page.openEmployeeDeleteModal(employeeId);
        }
    };

    page.handlePaginationClick = function handlePaginationClick(event) {
        const button = event.target.closest("button[data-page]");
        if (!button || button.disabled) {
            return;
        }

        const pageNumber = Number(button.getAttribute("data-page"));
        if (!pageNumber || pageNumber === page.state.page) {
            return;
        }

        page.state.page = pageNumber;
        page.loadEmployees();
    };

    page.bindEvents = function bindEvents() {
        page.elements.searchButton.addEventListener("click", () => {
            page.syncStateFromFilters(true);
            page.loadEmployees();
        });

        page.elements.resetButton.addEventListener("click", page.resetFilters);
        page.elements.tableBody.addEventListener("click", page.handleTableAction);
        page.elements.pagination.addEventListener("click", page.handlePaginationClick);

        page.elements.keyword.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();
                page.syncStateFromFilters(true);
                page.loadEmployees();
            }
        });

        page.elements.itemsPerPage.addEventListener("change", () => {
            page.syncStateFromFilters(true);
            page.loadEmployees();
        });
    };

    document.addEventListener("DOMContentLoaded", async () => {
        if (!page.ensureAuthenticated()) {
            return;
        }

        try {
            await page.loadRoleOptions();
            page.syncStateFromFilters(true);
            page.bindEvents();
            await page.loadEmployees();
        } catch (error) {
            console.error("Employee page initialization failed:", error);
            page.notifier?.error(error?.data?.message || error?.message || "Không thể khởi tạo man nhân viên.");
        }
    });
})();
