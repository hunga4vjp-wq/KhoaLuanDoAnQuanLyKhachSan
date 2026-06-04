(() => {
    "use strict";

    const page = {
        apiUrl: "https://localhost:7003/api/admin/usersystem/information",
        notifier: window.appNotifier,
        elements: {
            avatar: document.getElementById("profileAvatar"),
            fullName: document.getElementById("profileFullName"),
            subline: document.getElementById("profileSubline"),
            usernameChip: document.getElementById("profileUsernameChip"),
            administratorChip: document.getElementById("profileAdministratorChip"),
            activeChip: document.getElementById("profileActiveChip"),
            userId: document.getElementById("profileUserId"),
            createDate: document.getElementById("profileCreateDate"),
            statusText: document.getElementById("profileStatusText"),
            informationList: document.getElementById("profileInformationList"),
            roleList: document.getElementById("profileRoleList")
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

        page.notifier?.redirectWithNotification("/Auth/Login", "Phiên đăng nhập đã hết hạn.", "error");
        return false;
    };

    page.getCurrentUser = function getCurrentUser() {
        return apiClient.getCurrentUser?.() || null;
    };

    page.getResultObject = function getResultObject(response) {
        return response?.resultObj
            || response?.ResultObj
            || response?.data
            || response?.Data
            || response;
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

    page.resolveImageUrl = function resolveImageUrl(path) {
        const rawValue = String(path || "").trim();
        if (!rawValue) {
            return "/images/user.png";
        }

        if (/^data:/i.test(rawValue) || /^https?:\/\//i.test(rawValue) || rawValue.startsWith("/")) {
            return rawValue;
        }

        return `/images/${rawValue.replace(/^\/+/, "")}`;
    };

    page.normalizeProfile = function normalizeProfile(item) {
        return {
            id: item?.id ?? item?.Id ?? 0,
            userName: item?.userName ?? item?.UserName ?? "",
            fullName: item?.fullName ?? item?.FullName ?? "",
            email: item?.email ?? item?.Email ?? "",
            phoneNumber: item?.phoneNumber ?? item?.PhoneNumber ?? "",
            address: item?.address ?? item?.Address ?? "",
            createDate: item?.createDate ?? item?.CreateDate ?? "",
            roleNames: Array.isArray(item?.roleNames ?? item?.RoleNames) ? (item?.roleNames ?? item?.RoleNames) : [],
            isAdministrator: page.toBoolean(item?.isAdministrator ?? item?.IsAdministrator),
            active: Number(item?.active ?? item?.Active ?? 0),
            backgroundImage: item?.backgroundImage ?? item?.BackgroundImage ?? ""
        };
    };

    page.renderSessionSkeleton = function renderSessionSkeleton() {
        const currentUser = page.getCurrentUser();
        page.elements.fullName.textContent = currentUser?.fullName || currentUser?.username || "Tài khoản đăng nhập";
        page.elements.usernameChip.textContent = currentUser?.username || "-";
        page.elements.userId.textContent = currentUser?.userId || "-";
        page.elements.subline.textContent = "Đang đồng bộ thêm thông tin chi tiết từ hệ thống...";
    };

    page.renderRoleList = function renderRoleList(roleNames) {
        if (!Array.isArray(roleNames) || roleNames.length === 0) {
            page.elements.roleList.innerHTML = `<span class="profile-empty-role">Chưa có vai trò được hiển thị.</span>`;
            return;
        }

        page.elements.roleList.innerHTML = roleNames
            .map(roleName => `<span class="profile-role-badge">${page.escapeHtml(roleName)}</span>`)
            .join("");
    };

    page.renderInformationList = function renderInformationList(profile) {
        const items = [
            { icon: "fas fa-user", label: "Họ và tên", value: profile.fullName || profile.userName || "-" },
            { icon: "fas fa-at", label: "Tên đăng nhập", value: profile.userName || "-" },
            { icon: "fas fa-envelope", label: "Email", value: profile.email || "-" },
            { icon: "fas fa-phone-alt", label: "Số điện thoại", value: profile.phoneNumber || "-" },
            { icon: "fas fa-map-marker-alt", label: "Địa chỉ", value: profile.address || "-" },
            { icon: "fas fa-id-badge", label: "Loại tài khoản", value: profile.isAdministrator ? "Quản trị viên" : "Nhân viên" }
        ];

        page.elements.informationList.innerHTML = items.map(item => `
            <div class="profile-list-item">
                <div class="profile-list-icon"><i class="${item.icon}"></i></div>
                <div>
                    <div class="profile-list-label">${page.escapeHtml(item.label)}</div>
                    <div class="profile-list-value">${page.escapeHtml(page.formatValue(item.value))}</div>
                </div>
            </div>`).join("");
    };

    page.renderProfile = function renderProfile(profile) {
        page.elements.avatar.src = page.resolveImageUrl(profile.backgroundImage);
        page.elements.fullName.textContent = profile.fullName || profile.userName || "Tài khoản đăng nhập";
        page.elements.subline.textContent = profile.email
            ? `Tài khoản này đang sử dụng email ${profile.email} để nhận thông báo từ hệ thống.`
            : "Tài khoản này chưa có email liên hệ được cập nhật.";
        page.elements.usernameChip.textContent = profile.userName || "-";
        page.elements.administratorChip.textContent = profile.isAdministrator ? "Quản trị viên" : "Nhân viên";
        page.elements.activeChip.textContent = profile.active === 1 ? "Đã kích hoạt" : "Chờ duyệt";
        page.elements.userId.textContent = profile.id || "-";
        page.elements.createDate.textContent = profile.createDate || "-";
        page.elements.statusText.textContent = "Đã tải thông tin cá nhân.";

        page.renderInformationList(profile);
        page.renderRoleList(profile.roleNames);
    };

    page.renderErrorState = function renderErrorState(message) {
        page.elements.statusText.textContent = "Không thể tải hồ sơ.";
        page.elements.informationList.innerHTML = `
            <div class="profile-list-item">
                <div class="profile-list-icon"><i class="fas fa-exclamation-circle"></i></div>
                <div>
                    <div class="profile-list-label">Lỗi</div>
                    <div class="profile-list-value">${page.escapeHtml(message)}</div>
                </div>
            </div>`;
        page.elements.roleList.innerHTML = `<span class="profile-empty-role">Không có dữ liệu vai trò.</span>`;
    };

    page.loadProfile = async function loadProfile() {
        if (!page.ensureAuthenticated()) {
            return;
        }

        page.renderSessionSkeleton();
        page.elements.statusText.textContent = "Đang tải thông tin cá nhân...";

        try {
            const response = await apiClient.Get(page.apiUrl);
            const profile = page.normalizeProfile(page.getResultObject(response));
            page.renderProfile(profile);
        } catch (error) {
            console.error("Load profile failed:", error);
            const message = error?.data?.message || error?.data?.Message || error?.message || "Không thể tải thông tin cá nhân.";
            page.renderErrorState(message);
            page.notifier?.error(message);
        }
    };

    document.addEventListener("DOMContentLoaded", page.loadProfile);
})();
