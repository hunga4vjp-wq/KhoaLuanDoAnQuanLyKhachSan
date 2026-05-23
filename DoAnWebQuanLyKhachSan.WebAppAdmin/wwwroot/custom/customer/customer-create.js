(() => {
    "use strict";

    const page = {
        customerApiUrl: "https://localhost:7003/api/admin/customer",
        notifier: window.appNotifier,
        elements: {
            fullName: document.getElementById("customerCreateFullName"),
            identify: document.getElementById("customerCreateIdentify"),
            phone: document.getElementById("customerCreatePhone"),
            mail: document.getElementById("customerCreateMail"),
            dob: document.getElementById("customerCreateDob"),
            type: document.getElementById("customerCreateType"),
            submitButton: document.getElementById("customerCreateSubmitButton")
        },
        state: {
            customerTypes: [],
            isSubmitting: false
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

    page.renderOptions = function renderOptions(element, items, placeholder) {
        element.innerHTML = [`<option value="">${placeholder}</option>`]
            .concat(items.map(item => `<option value="${item.id}">${item.name}</option>`))
            .join("");
    };

    page.loadLookups = async function loadLookups() {
        const response = await apiClient.Get(`${page.customerApiUrl}/types`, { showLoading: false });
        page.state.customerTypes = (page.getResultObject(response) || []).map(item => ({
            id: item?.id ?? item?.Id ?? "",
            name: item?.name ?? item?.Name ?? ""
        }));

        page.renderOptions(page.elements.type, page.state.customerTypes, "Chon loai khach hang");
    };

    page.buildPayload = function buildPayload() {
        return {
            fullName: page.elements.fullName.value.trim(),
            identify: page.elements.identify.value.trim() || null,
            phone: page.elements.phone.value.trim() || null,
            mail: page.elements.mail.value.trim() || null,
            dob: page.elements.dob.value || null,
            customer_Type: page.elements.type.value ? Number(page.elements.type.value) : null
        };
    };

    page.validatePayload = function validatePayload(payload) {
        if (!payload.fullName) {
            return "Ten khach hang khong duoc de trong.";
        }

        return "";
    };

    page.submit = async function submit() {
        if (page.state.isSubmitting || !page.ensureAuthenticated()) {
            return;
        }

        const payload = page.buildPayload();
        const validationMessage = page.validatePayload(payload);
        if (validationMessage) {
            page.notifier?.warning?.(validationMessage) || page.notifier?.error(validationMessage);
            return;
        }

        page.state.isSubmitting = true;
        page.elements.submitButton.disabled = true;

        try {
            await apiClient.Post(page.customerApiUrl, payload);
            page.notifier?.redirectWithNotification("/Customer/Customers", "Tao khach hang thanh cong.", "success");
        } catch (error) {
            console.error("Create customer failed:", error);
            page.notifier?.error(error?.data?.message || error?.message || "Khong the tao khach hang.");
        } finally {
            page.state.isSubmitting = false;
            page.elements.submitButton.disabled = false;
        }
    };

    page.bindEvents = function bindEvents() {
        page.elements.submitButton.addEventListener("click", page.submit);
        [page.elements.fullName, page.elements.identify, page.elements.phone, page.elements.mail].forEach(element => {
            element.addEventListener("keydown", event => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    page.submit();
                }
            });
        });
    };

    document.addEventListener("DOMContentLoaded", async () => {
        if (!page.ensureAuthenticated()) {
            return;
        }

        try {
            await page.loadLookups();
            page.bindEvents();
        } catch (error) {
            console.error("Create customer page initialization failed:", error);
            page.notifier?.error(error?.data?.message || error?.message || "Khong the khoi tao man tao khach hang.");
        }
    });
})();
