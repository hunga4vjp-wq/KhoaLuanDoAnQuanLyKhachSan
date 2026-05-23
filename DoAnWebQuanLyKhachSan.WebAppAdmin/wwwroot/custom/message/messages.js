(() => {
    "use strict";

    const page = {
        messageApiUrl: "https://localhost:7003/api/admin/message",
        notifier: window.appNotifier,
        elements: {
            threadKeyword: document.getElementById("messageThreadKeyword"),
            threadList: document.getElementById("messageThreadList"),
            threadSummary: document.getElementById("messageThreadSummary"),
            chatSummary: document.getElementById("messageChatSummary"),
            selectedCustomerName: document.getElementById("messageSelectedCustomerName"),
            selectedCustomerMeta: document.getElementById("messageSelectedCustomerMeta")
        },
        state: {
            messages: [],
            filteredThreads: [],
            selectedCustomerName: "",
            currentUser: null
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

    page.getCurrentUser = function getCurrentUser() {
        if (!page.state.currentUser) {
            page.state.currentUser = apiClient.getCurrentUser?.() || null;
        }

        return page.state.currentUser;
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

    page.formatDateTime = function formatDateTime(value) {
        if (!value) {
            return "-";
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return page.formatValue(value);
        }

        return date.toLocaleString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    page.parseMessageContent = function parseMessageContent(rawContent) {
        const fallback = {
            text: String(rawContent || ""),
            attachments: []
        };

        if (!rawContent) {
            return fallback;
        }

        try {
            const parsed = JSON.parse(rawContent);
            if (!parsed || typeof parsed !== "object") {
                return fallback;
            }

            const text = typeof parsed.text === "string" ? parsed.text : "";
            const attachments = Array.isArray(parsed.attachments)
                ? parsed.attachments.filter(item => item && typeof item === "object")
                : [];

            if (!text && attachments.length === 0) {
                return fallback;
            }

            return { text, attachments };
        } catch (error) {
            return fallback;
        }
    };

    page.buildThreads = function buildThreads() {
        const grouped = new Map();
        const keyword = page.elements.threadKeyword.value.trim().toLowerCase();

        page.state.messages.forEach(message => {
            const customerName = message?.customerName ?? message?.CustomerName ?? "";
            const threadKey = String(customerName).trim();
            if (!threadKey) {
                return;
            }

            if (!grouped.has(threadKey)) {
                grouped.set(threadKey, []);
            }

            grouped.get(threadKey).push(message);
        });

        const threads = Array.from(grouped.entries()).map(([customerName, messages]) => {
            const sortedMessages = messages.slice().sort((left, right) => new Date(right.createDate ?? right.CreateDate ?? 0) - new Date(left.createDate ?? left.CreateDate ?? 0));
            const latestMessage = sortedMessages[0];
            const latestPayload = page.parseMessageContent(latestMessage?.content ?? latestMessage?.Content ?? "");
            const previewText = latestPayload.text
                || (latestPayload.attachments.length > 0 ? "[Hình ảnh]" : "")
                || "";
            const latestSeen = latestMessage?.seen ?? latestMessage?.Seen ?? false;

            return {
                customerName,
                latestMessage,
                previewText,
                latestSeen,
                totalCount: sortedMessages.length,
                latestDate: latestMessage?.createDate ?? latestMessage?.CreateDate ?? null
            };
        }).sort((left, right) => {
            if (left.latestSeen !== right.latestSeen) {
                return left.latestSeen ? 1 : -1;
            }

            return new Date(right.latestDate || 0) - new Date(left.latestDate || 0);
        });

        page.state.filteredThreads = keyword
            ? threads.filter(thread => {
                const composite = `${thread.customerName} ${thread.previewText}`.toLowerCase();
                return composite.includes(keyword);
            })
            : threads;

        return page.state.filteredThreads;
    };

    page.renderThreads = function renderThreads() {
        const threads = page.buildThreads();
        page.elements.threadSummary.textContent = `${threads.length} hội thoại`;

        if (threads.length === 0) {
            page.elements.threadList.innerHTML = `<div class="text-center text-muted py-5">Khong co hoi thoai phu hop.</div>`;
            return;
        }

        page.elements.threadList.innerHTML = threads.map(thread => {
            const isActive = thread.customerName === page.state.selectedCustomerName;
            const isUnseenThread = thread.latestSeen === false;
            const preview = page.escapeHtml(thread.previewText || "Không có nội dung");

            return `
                <div class="message-thread-item${isActive ? " is-active" : ""}${isUnseenThread ? " is-priority" : " is-normal"}" data-customer-name="${page.escapeHtml(thread.customerName)}">
                    <div class="message-thread-header">
                        <div class="message-thread-name">${page.escapeHtml(thread.customerName)}</div>
                        <div class="message-thread-date">${page.formatDateTime(thread.latestDate)}</div>
                    </div>
                    <div class="message-thread-preview">${preview}</div>
                    <div class="message-thread-meta">
                        <span>${thread.totalCount} tin nhan</span>
                        ${isUnseenThread ? `<span class="message-priority-badge">Chưa xem</span>` : `<span>Đã xem</span>`}
                    </div>
                </div>`;
        }).join("");
    };

    page.getMessagesByCustomerName = function getMessagesByCustomerName(customerName) {
        return page.state.messages
            .filter(item => String(item?.customerName ?? item?.CustomerName ?? "") === String(customerName || ""))
            .sort((left, right) => new Date(left?.createDate ?? left?.CreateDate ?? 0) - new Date(right?.createDate ?? right?.CreateDate ?? 0));
    };

    page.setSelectedThread = function setSelectedThread(customerName) {
        page.state.selectedCustomerName = customerName || "";

        if (!customerName) {
            page.elements.selectedCustomerName.textContent = "Chua chon khach hang";
            page.elements.selectedCustomerMeta.textContent = "Chon mot hoi thoai o cot ben phai de xem lich su chat.";
            page.elements.chatSummary.textContent = "Chua chon hoi thoai.";
            page.renderThreads();
            return;
        }

        const messages = page.getMessagesByCustomerName(customerName);
        const latestMessage = messages[messages.length - 1];
        page.elements.selectedCustomerName.textContent = customerName;
        page.elements.selectedCustomerMeta.textContent = `${messages.length} tin nhan | Moi nhat: ${page.formatDateTime(latestMessage?.createDate ?? latestMessage?.CreateDate ?? "")}`;
        page.elements.chatSummary.textContent = `${messages.length} tin nhan trong hoi thoai`;
        page.renderThreads();
    };

    page.loadMessages = async function loadMessages() {
        if (!page.ensureAuthenticated()) {
            return;
        }

        page.elements.threadList.innerHTML = `<div class="text-center text-muted py-5">Dang tai du lieu...</div>`;
        page.elements.threadSummary.textContent = "Dang tai...";

        try {
            const response = await apiClient.Get(`${page.messageApiUrl}?page=1&itemsPerPage=500&sortBy=createDate&sortDesc=true`);
            const result = page.getResultObject(response);
            page.state.messages = Array.isArray(result?.data ?? result?.Data) ? (result?.data ?? result?.Data) : [];
            page.renderThreads();

            if (page.state.selectedCustomerName) {
                const hasThread = page.state.filteredThreads.some(item => item.customerName === page.state.selectedCustomerName);
                if (!hasThread) {
                    page.setSelectedThread("");
                }
            }

            if (typeof page.renderChat === "function") {
                page.renderChat();
            }
        } catch (error) {
            console.error("Load messages failed:", error);
            page.elements.threadList.innerHTML = `<div class="text-center text-danger py-5">Khong the tai hoi thoai.</div>`;
            page.notifier?.error(error?.data?.message || error?.message || "Khong the tai hoi thoai.");
        }
    };

    page.bindThreadEvents = function bindThreadEvents() {
        page.elements.threadKeyword.addEventListener("input", () => {
            page.renderThreads();
        });

        page.elements.threadList.addEventListener("click", event => {
            const item = event.target.closest("[data-customer-name]");
            if (!item) {
                return;
            }

            const customerName = item.getAttribute("data-customer-name") || "";
            if (!customerName) {
                return;
            }

            page.setSelectedThread(customerName);
            if (typeof page.renderChat === "function") {
                page.renderChat();
            }
            if (typeof page.markSelectedThreadAsSeen === "function") {
                page.markSelectedThreadAsSeen();
            }
        });
    };

    window.messagePage = page;

    document.addEventListener("DOMContentLoaded", async () => {
        if (!page.ensureAuthenticated()) {
            return;
        }

        page.getCurrentUser();
        page.bindThreadEvents();
        await page.loadMessages();
    });
})();
