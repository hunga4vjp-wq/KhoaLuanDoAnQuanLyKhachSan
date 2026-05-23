(() => {
    "use strict";

    const page = window.customerTypePage;
    if (!page || !window.apiClient) {
        return;
    }

    page.elements.tableBody = document.getElementById("customerTypeCustomerTableBody");

    if (!page.elements.tableBody) {
        return;
    }

    page.formatDate = function formatDate(value) {
        if (!value) {
            return "-";
        }

        if (typeof value === "string" && value.includes("/")) {
            return value;
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return page.formatValue(value);
        }

        return date.toLocaleDateString("vi-VN");
    };

    page.renderTypeCustomers = function renderTypeCustomers(items) {
        const customers = Array.isArray(items) ? items : [];
        const emailCount = customers.filter(item => String(item?.mail ?? item?.Mail ?? "").trim()).length;
        const phoneCount = customers.filter(item => String(item?.phone ?? item?.Phone ?? "").trim()).length;

        page.elements.selectedCount.textContent = String(customers.length);
        page.elements.selectedEmailCount.textContent = String(emailCount);
        page.elements.selectedPhoneCount.textContent = String(phoneCount);
        page.elements.detailSummary.textContent = page.state.selectedType
            ? `${customers.length} khach hang thuoc loai ${page.state.selectedType.name}`
            : "Chua chon loai khach hang.";

        if (!customers.length) {
            page.elements.tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted">Khong co khach hang thuoc loai nay.</td>
                </tr>`;
            return;
        }

        page.elements.tableBody.innerHTML = customers.map(item => `
            <tr>
                <td>#${item?.id ?? item?.Id ?? ""}</td>
                <td>${page.formatValue(item?.fullName ?? item?.FullName ?? "")}</td>
                <td>${page.formatValue(item?.identify ?? item?.Identify ?? "")}</td>
                <td>${page.formatValue(item?.phone ?? item?.Phone ?? "")}</td>
                <td>${page.formatValue(item?.mail ?? item?.Mail ?? "")}</td>
                <td>${page.formatDate(item?.dobStr ?? item?.DobStr ?? item?.dob ?? item?.Dob ?? "")}</td>
            </tr>`).join("");
    };

    page.loadTypeCustomers = async function loadTypeCustomers(typeId) {
        if (!page.ensureAuthenticated()) {
            return;
        }

        page.elements.tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted">Dang tai danh sach khach hang...</td>
            </tr>`;
        page.elements.detailSummary.textContent = "Dang tai du lieu...";

        try {
            const response = await apiClient.Get(`${page.customerApiUrl}?page=1&itemsPerPage=200&customerTypeId=${typeId}&sortBy=fullName&sortDesc=false`);
            const result = page.getResultObject(response);
            const items = result?.data ?? result?.Data ?? [];
            page.renderTypeCustomers(items);
        } catch (error) {
            console.error("Load customers by type failed:", error);
            page.elements.tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-danger">Khong the tai danh sach khach hang.</td>
                </tr>`;
            page.elements.detailSummary.textContent = "Tai du lieu that bai";
            page.notifier?.error(error?.data?.message || error?.message || "Khong the tai danh sach khach hang theo loai.");
        }
    };
})();
