(() => {
    "use strict";

    const page = {
        customerApiUrl: "https://localhost:7003/api/admin/customer",
        notifier: window.appNotifier,
        elements: {
            typeList: document.getElementById("customerTypeList"),
            listSummary: document.getElementById("customerTypeListSummary"),
            detailSummary: document.getElementById("customerTypeDetailSummary"),
            selectedName: document.getElementById("selectedCustomerTypeName"),
            selectedDescription: document.getElementById("selectedCustomerTypeDescription"),
            selectedCount: document.getElementById("selectedCustomerTypeCount"),
            selectedEmailCount: document.getElementById("selectedCustomerTypeEmailCount"),
            selectedPhoneCount: document.getElementById("selectedCustomerTypePhoneCount")
        },
        state: {
            customerTypes: [],
            selectedType: null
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

    page.loadCustomerTypes = async function loadCustomerTypes() {
        const response = await apiClient.Get(`${page.customerApiUrl}/types`);
        page.state.customerTypes = (page.getResultObject(response) || []).map(item => ({
            id: item?.id ?? item?.Id ?? "",
            name: item?.name ?? item?.Name ?? ""
        }));
    };

    page.renderTypeList = function renderTypeList() {
        if (!page.state.customerTypes.length) {
            page.elements.typeList.innerHTML = `<div class="text-center text-muted py-5">Khong co loai khach hang.</div>`;
            page.elements.listSummary.textContent = "0 loai";
            return;
        }

        page.elements.listSummary.textContent = `${page.state.customerTypes.length} loai`;
        page.elements.typeList.innerHTML = page.state.customerTypes.map(item => {
            const isActive = Number(page.state.selectedType?.id) === Number(item.id);
            return `
                <div class="customer-type-card${isActive ? " is-active" : ""}" data-type-id="${item.id}">
                    <div class="customer-type-card-main">
                        <div>
                            <div class="customer-type-card-title">${page.formatValue(item.name)}</div>
                            <div class="customer-type-card-meta">Nhan vao de xem danh sach khach hang thuoc nhom nay.</div>
                        </div>
                        <div class="customer-type-card-action">
                            <button type="button" class="btn btn-outline-primary btn-sm" data-action="select" data-id="${item.id}">Chon</button>
                        </div>
                    </div>
                </div>`;
        }).join("");
    };

    page.setSelectedType = function setSelectedType(type) {
        page.state.selectedType = type;
        page.elements.selectedName.textContent = type?.name || "Chua chon loai khach hang";
        page.elements.selectedDescription.textContent = type
            ? `Dang hien thi danh sach khach hang thuoc nhom ${type.name}.`
            : "Chon mot loai o cot ben trai de xem danh sach khach hang thuoc nhom nay.";
        page.renderTypeList();
    };

    page.bindEvents = function bindEvents() {
        page.elements.typeList.addEventListener("click", event => {
            const button = event.target.closest("[data-action='select']");
            const wrapper = event.target.closest("[data-type-id]");
            const typeId = Number(button?.dataset.id || wrapper?.dataset.typeId);
            if (!typeId) {
                return;
            }

            const selectedType = page.state.customerTypes.find(item => Number(item.id) === typeId);
            if (!selectedType) {
                return;
            }

            page.setSelectedType(selectedType);
            if (typeof page.loadTypeCustomers === "function") {
                page.loadTypeCustomers(typeId);
            }
        });
    };

    window.customerTypePage = page;

    document.addEventListener("DOMContentLoaded", async () => {
        if (!page.ensureAuthenticated()) {
            return;
        }

        try {
            await page.loadCustomerTypes();
            page.renderTypeList();
            page.bindEvents();
        } catch (error) {
            console.error("Customer types page initialization failed:", error);
            page.elements.typeList.innerHTML = `<div class="text-center text-danger py-5">Khong the tai loai khach hang.</div>`;
            page.notifier?.error(error?.data?.message || error?.message || "Khong the khoi tao man hinh loai khach hang.");
        }
    });
})();
