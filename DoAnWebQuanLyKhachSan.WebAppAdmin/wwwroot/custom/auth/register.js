
(() => {
    "use strict";

    const registerApiUrl = "https://localhost:7003/api/auth/register";
    const registerForm = document.getElementById("registerForm");

    if (!registerForm) {
        return;
    }

    const userNameInput = document.getElementById("userName");
    const fullNameInput = document.getElementById("fullName");
    const emailInput = document.getElementById("email");
    const phoneNumberInput = document.getElementById("phoneNumber");
    const addressInput = document.getElementById("address");
    const passwordInput = document.getElementById("password");
    const repeatPasswordInput = document.getElementById("repeatPassword");
    const registerButton = document.getElementById("registerButton");
    const notifier = window.appNotifier;

    function buildPayload() {
        return {
            id: 0,
            userName: userNameInput.value.trim(),
            fullName: fullNameInput.value.trim(),
            email: emailInput.value.trim(),
            phoneNumber: phoneNumberInput.value.trim(),
            address: addressInput.value.trim(),
            password: passwordInput.value,
            isAdministrator: false,
            backgroundImage: "avatar.png",
            roleIds: []
        };
    }

    function validatePayload(payload, repeatPassword) {
        if (!payload.userName || !payload.fullName || !payload.email || !payload.password) {
            return "Vui long nhap day du thong tin bat buoc.";
        }

        if (payload.password.length < 6) {
            return "Mat khau phai co it nhat 6 ky tu.";
        }

        if (payload.password !== repeatPassword) {
            return "Mat khau nhap lai khong khop.";
        }

        return "";
    }

    function toFormData(payload) {
        const formData = new FormData();

        formData.append("Id", payload.id.toString());
        formData.append("UserName", payload.userName);
        formData.append("FullName", payload.fullName);
        formData.append("Email", payload.email);
        formData.append("PhoneNumber", payload.phoneNumber);
        formData.append("Address", payload.address);
        formData.append("Password", payload.password);
        formData.append("IsAdministrator", payload.isAdministrator.toString());
        formData.append("backgroundImage", payload.backgroundImage);

        payload.roleIds.forEach((roleId) => {
            formData.append("RoleIds", roleId.toString());
        });

        return formData;
    }

    async function register(event) {
        event.preventDefault();

        const payload = buildPayload();
        const validationMessage = validatePayload(payload, repeatPasswordInput.value);

        if (validationMessage) {
            notifier?.error(validationMessage);
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "Dang tao tai khoan...";

        try {
            const response = await fetch(registerApiUrl, {
                method: "POST",
                body: toFormData(payload)
            });

            const contentType = response.headers.get("content-type") || "";
            const responseData = contentType.includes("application/json")
                ? await response.json()
                : await response.text();

            if (!response.ok || (responseData?.statusCode || 200) >= 400) {
                throw new Error(responseData?.message || responseData?.Message || "Dang ky that bai.");
            }

            notifier?.redirectWithNotification("/Auth/Login", "Đăng kí thành công.", "success");
        } catch (error) {
            notifier?.error(error?.message || "Đăng kí thất bại.");
        } finally {
            registerButton.disabled = false;
            registerButton.textContent = "Register Account";
        }
    }

    registerForm.addEventListener("submit", register);
})();
