(function (window, document) {
    "use strict";

    const containerId = "app-notification-container";
    const styleId = "app-notification-style";
    const flashStorageKey = "app-flash-notification";

    function ensureStyles() {
        if (document.getElementById(styleId)) {
            return;
        }

        const style = document.createElement("style");
        style.id = styleId;
        style.textContent = `
            #${containerId} {
                position: fixed;
                top: 24px;
                right: 24px;
                z-index: 9999;
                display: flex;
                flex-direction: column;
                gap: 12px;
                max-width: 360px;
                width: calc(100% - 32px);
            }

            .app-notification {
                border-radius: 12px;
                padding: 14px 16px;
                box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18);
                color: #fff;
                font-size: 14px;
                line-height: 1.5;
                animation: appNotificationIn 0.2s ease-out;
            }

            .app-notification-success {
                background: #1cc88a;
            }

            .app-notification-error {
                background: #e74a3b;
            }

            .app-notification-info {
                background: #36b9cc;
            }

            @keyframes appNotificationIn {
                from {
                    opacity: 0;
                    transform: translateY(-8px);
                }

                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
        `;

        document.head.appendChild(style);
    }

    function ensureContainer() {
        let container = document.getElementById(containerId);

        if (!container) {
            container = document.createElement("div");
            container.id = containerId;
            document.body.appendChild(container);
        }

        return container;
    }

    function show(message, type, duration) {
        if (!message) {
            return;
        }

        ensureStyles();
        const container = ensureContainer();
        const notification = document.createElement("div");
        const timeout = typeof duration === "number" ? duration : 3000;

        notification.className = `app-notification app-notification-${type || "info"}`;
        notification.textContent = message;
        container.appendChild(notification);

        window.setTimeout(() => {
            notification.remove();
        }, timeout);
    }

    function push(message, type, duration) {
        if (!message || !window.sessionStorage) {
            return;
        }

        const payload = {
            message,
            type: type || "info",
            duration: typeof duration === "number" ? duration : 3000
        };

        window.sessionStorage.setItem(flashStorageKey, JSON.stringify(payload));
    }

    function redirectWithNotification(url, message, type, duration) {
        push(message, type, duration);

        if (url) {
            window.location.href = url;
        }
    }

    function consumeFlashNotification() {
        if (!window.sessionStorage) {
            return;
        }

        const rawValue = window.sessionStorage.getItem(flashStorageKey);

        if (!rawValue) {
            return;
        }

        window.sessionStorage.removeItem(flashStorageKey);

        try {
            const payload = JSON.parse(rawValue);
            show(payload?.message, payload?.type, payload?.duration);
        } catch (error) {
            show(rawValue, "info", 3000);
        }
    }

    function registerFlashConsumer() {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", consumeFlashNotification, { once: true });
            return;
        }

        consumeFlashNotification();
    }

    window.appNotifier = {
        show,
        push,
        redirectWithNotification,
        success(message, duration) {
            show(message, "success", duration);
        },
        error(message, duration) {
            show(message, "error", duration);
        },
        info(message, duration) {
            show(message, "info", duration);
        }
    };

    registerFlashConsumer();
})(window, document);
