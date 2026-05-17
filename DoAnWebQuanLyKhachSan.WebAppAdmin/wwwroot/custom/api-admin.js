(function (window) {
    "use strict";

    const authExcludedPaths = [
        "/auth/login",
        "/auth/register"
    ];
    const accessTokenKey = "accessToken";
    const legacyTokenKey = "token";
    const refreshTokenKey = "refreshToken";
    const currentUserKey = "currentUser";

    function getPrimaryStorage() {
        return localStorage.getItem(accessTokenKey) || localStorage.getItem(legacyTokenKey)
            ? localStorage
            : sessionStorage;
    }

    function getAccessToken() {
        return localStorage.getItem(accessTokenKey)
            || localStorage.getItem(legacyTokenKey)
            || sessionStorage.getItem(accessTokenKey)
            || sessionStorage.getItem(legacyTokenKey)
            || "";
    }

    function getCurrentUser() {
        const rawValue = localStorage.getItem(currentUserKey)
            || sessionStorage.getItem(currentUserKey);

        if (!rawValue) {
            return null;
        }

        try {
            return JSON.parse(rawValue);
        } catch (error) {
            return null;
        }
    }

    function clearStorage(storage) {
        storage.removeItem(accessTokenKey);
        storage.removeItem(legacyTokenKey);
        storage.removeItem(refreshTokenKey);
        storage.removeItem(currentUserKey);
    }

    function shouldSkipAuth(url, options) {
        if (options?.skipAuth === true) {
            return true;
        }

        const normalizedUrl = (url || "").toLowerCase();
        return authExcludedPaths.some(path => normalizedUrl.includes(path));
    }

    async function request(url, method, data, options) {
        const config = options || {};
        const headers = {
            "Content-Type": "application/json",
            ...(config.headers || {})
        };
        const token = getAccessToken();

        if (!shouldSkipAuth(url, config) && token && !headers.Authorization) {
            headers.Authorization = `Bearer ${token}`;
        }

        const fetchOptions = {
            method: method,
            headers: headers
        };

        if (data !== undefined && data !== null) {
            fetchOptions.body = JSON.stringify(data);
        }

        const response = await fetch(url, fetchOptions);
        const contentType = response.headers.get("content-type") || "";
        const isJson = contentType.includes("application/json");
        const responseData = isJson ? await response.json() : await response.text();

        if (!response.ok) {
            throw {
                status: response.status,
                message: responseData?.message || response.statusText,
                data: responseData
            };
        }

        return responseData;
    }

    const apiClient = {
        Get(url, options) {
            return request(url, "GET", null, options);
        },
        Post(url, data, options) {
            return request(url, "POST", data, options);
        },
        Put(url, data, options) {
            return request(url, "PUT", data, options);
        },
        Delete(url, options) {
            return request(url, "DELETE", null, options);
        },
        setToken(token, useSessionStorage) {
            clearStorage(localStorage);
            clearStorage(sessionStorage);

            const storage = useSessionStorage ? sessionStorage : localStorage;
            storage.setItem(accessTokenKey, token);
        },
        setAuthSession(authData, useSessionStorage) {
            clearStorage(localStorage);
            clearStorage(sessionStorage);

            const storage = useSessionStorage ? sessionStorage : localStorage;
            const token = authData?.access_token || authData?.accessToken || authData?.token || "";
            const refreshToken = authData?.refresh_token || authData?.refreshToken || "";
            const currentUser = {
                userId: authData?.userId || 0,
                username: authData?.username || "",
                fullName: authData?.fullName || "",
                claims: Array.isArray(authData?.claims) ? authData.claims : [],
                privileges: Array.isArray(authData?.privileges) ? authData.privileges : [],
                expires: authData?.expires || null,
                expiresString: authData?.expiresString || ""
            };

            console.log(currentUser);

            if (token) {
                storage.setItem(accessTokenKey, token);
            }

            if (refreshToken) {
                storage.setItem(refreshTokenKey, refreshToken);
            }

            storage.setItem(currentUserKey, JSON.stringify(currentUser));
        },
        clearToken() {
            clearStorage(localStorage);
            clearStorage(sessionStorage);
        },
        getToken() {
            return getAccessToken();
        },
        getCurrentUser() {
            return getCurrentUser();
        },
        getRefreshToken() {
            return getPrimaryStorage().getItem(refreshTokenKey) || "";
        }
    };

    apiClient.Detete = apiClient.Delete;
    window.apiClient = apiClient;
})(window);
