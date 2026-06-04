(() => {
    "use strict";

    const page = window.employeePage;
    if (!page || !window.apiClient) {
        return;
    }

    page.activateEmployee = async function activateEmployee(employeeId) {
        if (!page.ensureAuthenticated()) {
            return;
        }

        const employee = page.state.employees
            .map(page.normalizeEmployee)
            .find(item => Number(item.id) === Number(employeeId));

        if (!employeeId) {
            page.notifier?.error("Không xác định được tài khoản cần kích hoạt.");
            return;
        }

        if (employee?.active === 1) {
            page.notifier?.warning?.("Tài khoản này đã được active.");
            return;
        }

        try {
            await apiClient.Put(`${page.employeeApiUrl}/${employeeId}/activate`, {});
            page.notifier?.success("Kích hoạt tài khoản thành công.");
            await page.loadEmployees();
        } catch (error) {
            console.error("Activate employee failed:", error);
            page.notifier?.error(error?.data?.message || error?.message || "Không thể kích hoạt tài khoản.");
        }
    };
})();
