(function (window, document) {
    "use strict";

    const apiBaseUrl = "https://localhost:7003";
    const elements = {
        keyword: document.getElementById("messageThreadKeyword"),
        threadList: document.getElementById("messageThreadList"),
        threadSummary: document.getElementById("messageThreadSummary"),
        chatSummary: document.getElementById("messageChatSummary"),
        selectedName: document.getElementById("messageSelectedCustomerName"),
        selectedMeta: document.getElementById("messageSelectedCustomerMeta"),
        history: document.getElementById("messageChatHistory"),
        composer: document.getElementById("messageComposerInput"),
        sendButton: document.getElementById("messageSendButton"),
        attachmentButton: document.getElementById("messageAttachmentButton"),
        attachmentInput: document.getElementById("messageAttachmentInput"),
        attachmentPreview: document.getElementById("messageAttachmentPreview")
    };

    if (!window.apiClient || Object.values(elements).some(element => !element)) {
        return;
    }

    const state = {
        connection: null,
        threads: [],
        messages: [],
        selectedConversationKey: "",
        tempMessageSeed: -1
    };

    function upsertMessage(message) {
        const messageId = Number(message?.id ?? message?.Id ?? 0);
        if (messageId > 0) {
            const pendingIndex = state.messages.findIndex(item => Boolean(item?.isPending ?? item?.IsPending)
                && String(item?.content ?? item?.Content ?? "") === String(message?.content ?? message?.Content ?? "")
                && String(item?.senderRole ?? item?.SenderRole ?? "").toLowerCase() === String(message?.senderRole ?? message?.SenderRole ?? "").toLowerCase());
            if (pendingIndex >= 0) {
                state.messages[pendingIndex] = {
                    ...message,
                    isPending: false,
                    IsPending: false
                };
                return;
            }
        }

        const currentIndex = state.messages.findIndex(item => Number(item?.id ?? item?.Id ?? 0) === messageId);
        if (currentIndex >= 0) {
            state.messages[currentIndex] = message;
            return;
        }

        state.messages.push(message);
        state.messages.sort((left, right) => new Date(left?.createDate ?? left?.CreateDate ?? 0) - new Date(right?.createDate ?? right?.CreateDate ?? 0));
    }

    function removeMessageById(messageId) {
        state.messages = state.messages.filter(item => Number(item?.id ?? item?.Id ?? 0) !== messageId);
    }

    function upsertThread(thread) {
        const conversationKey = String(thread?.conversationKey ?? thread?.ConversationKey ?? "");
        if (!conversationKey) {
            return;
        }

        const currentIndex = state.threads.findIndex(item => String(item?.conversationKey ?? item?.ConversationKey ?? "") === conversationKey);
        if (currentIndex >= 0) {
            state.threads[currentIndex] = {
                ...state.threads[currentIndex],
                ...thread
            };
        } else {
            state.threads.push(thread);
        }

        state.threads.sort((left, right) => new Date(right?.lastMessageDate ?? right?.LastMessageDate ?? 0) - new Date(left?.lastMessageDate ?? left?.LastMessageDate ?? 0));
    }

    function clearUnreadState(conversationKey) {
        if (!conversationKey) {
            return;
        }

        const thread = state.threads.find(item => String(item?.conversationKey ?? item?.ConversationKey ?? "") === conversationKey);
        if (!thread) {
            return;
        }

        thread.unseenCount = 0;
        thread.UnseenCount = 0;
        renderThreads();
    }

    function createPendingAdminMessage(content) {
        const currentUser = getCurrentUser();
        const tempId = state.tempMessageSeed--;

        return {
            id: tempId,
            Id: tempId,
            conversationKey: state.selectedConversationKey,
            ConversationKey: state.selectedConversationKey,
            content,
            Content: content,
            createDate: new Date().toISOString(),
            CreateDate: new Date().toISOString(),
            senderRole: "Admin",
            SenderRole: "Admin",
            senderName: String(currentUser?.fullName || currentUser?.userName || "Administrator"),
            SenderName: String(currentUser?.fullName || currentUser?.userName || "Administrator"),
            isPending: true,
            IsPending: true
        };
    }

    function getToken() {
        return apiClient.getToken?.() || "";
    }

    function getCurrentUser() {
        return apiClient.getCurrentUser?.() || null;
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatDateTime(value) {
        const date = value ? new Date(value) : null;
        if (!date || Number.isNaN(date.getTime())) {
            return "-";
        }

        return date.toLocaleString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function renderThreads() {
        const keyword = String(elements.keyword.value || "").trim().toLowerCase();
        const filteredThreads = keyword
            ? state.threads.filter(item => `${item.customerName || item.CustomerName} ${item.lastMessage || item.LastMessage}`.toLowerCase().includes(keyword))
            : state.threads;

        elements.threadSummary.textContent = `${filteredThreads.length} hội thoại`;

        if (!filteredThreads.length) {
            elements.threadList.innerHTML = `<div class="text-center text-muted py-5">Không có hội thoại phù hợp.</div>`;
            return;
        }

        elements.threadList.innerHTML = filteredThreads.map(item => {
            const customerId = Number(item.customerId ?? item.CustomerId ?? 0);
            const conversationKey = String(item.conversationKey ?? item.ConversationKey ?? "");
            const encodedConversationKey = encodeURIComponent(conversationKey);
            const isGuest = Boolean(item.isGuest ?? item.IsGuest);
            const verificationStatus = String(item.verificationStatus ?? item.VerificationStatus ?? "");
            const guestEmail = String(item.guestEmail ?? item.GuestEmail ?? "");
            const guestPhone = String(item.guestPhone ?? item.GuestPhone ?? "");
            const isActive = conversationKey === state.selectedConversationKey;
            const unseenCount = Number(item.unseenCount ?? item.UnseenCount ?? 0);
            return `
                <div class="message-thread-item${isActive ? " is-active" : ""}${unseenCount > 0 ? " is-priority" : ""}" data-conversation-key="${encodedConversationKey}">
                    <div class="message-thread-header">
                        <div class="message-thread-name">${escapeHtml(item.customerName || item.CustomerName || `#${customerId}`)}</div>
                        <div class="message-thread-date">${escapeHtml(formatDateTime(item.lastMessageDate || item.LastMessageDate))}</div>
                    </div>
                    <div class="message-thread-preview">${escapeHtml(item.lastMessage || item.LastMessage || "")}</div>
                    <div class="message-thread-meta">
                        <span>${escapeHtml((item.assignedAdminName || item.AssignedAdminName)
                            ? `Đang phụ trách: ${item.assignedAdminName || item.AssignedAdminName}`
                            : (isGuest ? "Khach vang lai" : "Chua gan admin"))}</span>
                        ${isGuest ? `<span>${escapeHtml(guestEmail || guestPhone || (verificationStatus === "Verified" ? "Đã xác minh" : "Chưa xác minh"))}</span>` : ""}
                        ${unseenCount > 0 ? `<span class="message-priority-badge">${unseenCount} chua doc</span>` : `<span>Da doc</span>`}
                    </div>
                </div>`;
        }).join("");
    }

    function renderMessages() {
        if (!state.selectedConversationKey) {
            elements.history.innerHTML = `<div class="text-center text-muted py-5">Chưa chọn hội thoại.</div>`;
            elements.chatSummary.textContent = "Chưa chọn hội thoại.";
            return;
        }

        if (!state.messages.length) {
            elements.history.innerHTML = `<div class="text-center text-muted py-5">Chưa có tin nhắn nào trong hội thoại này.</div>`;
            elements.chatSummary.textContent = "0 tin nhan";
            return;
        }

        elements.history.innerHTML = state.messages.map(item => {
            const isAdmin = String(item.senderRole || item.SenderRole || "").toLowerCase() === "admin";
            const isPending = Boolean(item?.isPending ?? item?.IsPending);
            const timeLabel = isPending
                ? "Đang gửi..."
                : escapeHtml(formatDateTime(item.createDate || item.CreateDate));
            return `
                <div class="message-bubble ${isAdmin ? "is-admin is-read" : "is-customer is-unread"}${isPending ? " is-pending" : ""}">
                    <div class="message-bubble-header">
                        <div class="message-bubble-author">${escapeHtml(item.senderName || item.SenderName || item.customerName || item.CustomerName || "")}</div>
                        <div class="message-bubble-status">${timeLabel}</div>
                    </div>
                    <div class="message-bubble-text">${escapeHtml(item.content || item.Content || "")}</div>
                </div>`;
        }).join("");

        elements.history.scrollTop = elements.history.scrollHeight;
        elements.chatSummary.textContent = `${state.messages.length} tin nhan`;
    }

    async function loadThreads() {
        const keyword = encodeURIComponent(String(elements.keyword.value || "").trim());
        const response = await apiClient.Get(`${apiBaseUrl}/api/admin/chat/threads?keyword=${keyword}`, { showLoading: false });
        state.threads = response?.resultObj ?? response?.ResultObj ?? [];
        renderThreads();
    }

    async function loadMessages(conversationKey) {
        const response = await apiClient.Get(`${apiBaseUrl}/api/admin/chat/messages?conversationKey=${encodeURIComponent(conversationKey)}`, { showLoading: false });
        state.messages = response?.resultObj ?? response?.ResultObj ?? [];
        renderMessages();
        await markConversationAsSeen(conversationKey);
    }

    async function markConversationAsSeen(conversationKey) {
        if (!conversationKey) {
            return;
        }

        await apiClient.Put(`${apiBaseUrl}/api/admin/chat/seen?conversationKey=${encodeURIComponent(conversationKey)}`, {}, { showLoading: false });
        const thread = state.threads.find(item => String(item.conversationKey ?? item.ConversationKey ?? "") === conversationKey);
        if (thread) {
            thread.unseenCount = 0;
            thread.UnseenCount = 0;
        }
        renderThreads();
    }

    async function ensureConnection() {
        if (state.connection || !window.signalR) {
            return state.connection;
        }

        state.connection = new window.signalR.HubConnectionBuilder()
            .withUrl(`${apiBaseUrl}/chat`, {
                accessTokenFactory: () => getToken()
            })
            .withAutomaticReconnect()
            .build();

        state.connection.on("ChatMessageReceived", message => {
            const conversationKey = String(message?.conversationKey ?? message?.ConversationKey ?? "");
            if (!conversationKey) {
                return;
            }

            const threadIndex = state.threads.findIndex(item => String(item.conversationKey ?? item.ConversationKey ?? "") === conversationKey);
            if (threadIndex >= 0) {
                const currentThread = state.threads[threadIndex];
                currentThread.lastMessage = message?.content ?? message?.Content ?? "";
                currentThread.LastMessage = currentThread.lastMessage;
                currentThread.lastMessageDate = message?.createDate ?? message?.CreateDate ?? null;
                currentThread.LastMessageDate = currentThread.lastMessageDate;
                if (String(message?.senderRole ?? message?.SenderRole ?? "").toLowerCase() === "customer"
                    && conversationKey !== state.selectedConversationKey) {
                    const unseen = Number(currentThread.unseenCount ?? currentThread.UnseenCount ?? 0) + 1;
                    currentThread.unseenCount = unseen;
                    currentThread.UnseenCount = unseen;
                }
            } else {
                loadThreads().catch(() => {});
            }

            if (conversationKey === state.selectedConversationKey) {
                upsertMessage(message);
                renderMessages();
                if (String(message?.senderRole ?? message?.SenderRole ?? "").toLowerCase() === "customer") {
                    markConversationAsSeen(conversationKey).catch(() => {});
                }
            }

            renderThreads();
        });

        state.connection.on("ChatThreadUpdated", thread => {
            upsertThread(thread);

            if (String(thread?.conversationKey ?? thread?.ConversationKey ?? "") === state.selectedConversationKey) {
                const selectedThread = state.threads.find(item => String(item?.conversationKey ?? item?.ConversationKey ?? "") === state.selectedConversationKey);
                if (selectedThread) {
                    const customerId = Number(selectedThread?.customerId ?? selectedThread?.CustomerId ?? 0);
                    const verificationStatus = String(selectedThread?.verificationStatus ?? selectedThread?.VerificationStatus ?? "");
                    const guestEmail = String(selectedThread?.guestEmail ?? selectedThread?.GuestEmail ?? "");
                    const guestPhone = String(selectedThread?.guestPhone ?? selectedThread?.GuestPhone ?? "");
                    elements.selectedName.textContent = selectedThread?.customerName ?? selectedThread?.CustomerName ?? `#${customerId || "guest"}`;
                    elements.selectedMeta.textContent = [
                        selectedThread?.assignedAdminName || selectedThread?.AssignedAdminName
                            ? `Đang phụ trách: ${selectedThread.assignedAdminName || selectedThread.AssignedAdminName}`
                            : "Chua gan admin.",
                        customerId <= 0
                            ? `Xac minh: ${verificationStatus || "Unverified"}`
                            : "",
                        customerId <= 0 && guestEmail ? `Email: ${guestEmail}` : "",
                        customerId <= 0 && guestPhone ? `Phone: ${guestPhone}` : ""
                    ].filter(Boolean).join(" | ");
                }
            }

            renderThreads();
        });

        await state.connection.start();
        return state.connection;
    }

    async function selectThread(conversationKey) {
        state.selectedConversationKey = conversationKey;
        const thread = state.threads.find(item => String(item.conversationKey ?? item.ConversationKey ?? "") === conversationKey);
        const customerId = Number(thread?.customerId ?? thread?.CustomerId ?? 0);
        const verificationStatus = String(thread?.verificationStatus ?? thread?.VerificationStatus ?? "");
        const guestEmail = String(thread?.guestEmail ?? thread?.GuestEmail ?? "");
        const guestPhone = String(thread?.guestPhone ?? thread?.GuestPhone ?? "");
        elements.selectedName.textContent = thread?.customerName ?? thread?.CustomerName ?? `#${customerId || "guest"}`;
        elements.selectedMeta.textContent = [
            thread?.assignedAdminName || thread?.AssignedAdminName
                ? `Đang phụ trách: ${thread.assignedAdminName || thread.AssignedAdminName}`
                : "Chua gan admin.",
            customerId <= 0
                ? `Xac minh: ${verificationStatus || "Unverified"}`
                : "",
            customerId <= 0 && guestEmail ? `Email: ${guestEmail}` : "",
            customerId <= 0 && guestPhone ? `Phone: ${guestPhone}` : ""
        ].filter(Boolean).join(" | ");
        renderThreads();
        await loadMessages(conversationKey);
        const connection = await ensureConnection();
        if (connection) {
            await connection.invoke("JoinConversation", conversationKey);
        }
    }

    async function sendMessage() {
        const content = String(elements.composer.value || "").trim();
        if (!state.selectedConversationKey || !content) {
            return;
        }

        try {
            const connection = await ensureConnection();
            if (connection) {
                const pendingMessage = createPendingAdminMessage(content);
                upsertMessage(pendingMessage);
                renderMessages();

                elements.composer.value = "";
                const message = await connection.invoke("SendAdminMessage", state.selectedConversationKey, content);
                if (message) {
                    upsertMessage(message);
                    renderMessages();
                }
            }
        } catch (error) {
            const failedPendingMessage = state.messages.find(item => Boolean(item?.isPending ?? item?.IsPending)
                && String(item?.content ?? item?.Content ?? "") === content
                && String(item?.senderRole ?? item?.SenderRole ?? "").toLowerCase() === "admin");
            if (failedPendingMessage) {
                removeMessageById(Number(failedPendingMessage?.id ?? failedPendingMessage?.Id ?? 0));
                renderMessages();
            }

            elements.composer.value = content;
            window.appNotifier?.error(error?.message || "Không thể gui tin nhan.");
        }
    }

    elements.keyword.addEventListener("input", renderThreads);
    elements.threadList.addEventListener("click", event => {
        const item = event.target.closest("[data-conversation-key]");
        if (!item) {
            return;
        }

        const conversationKey = decodeURIComponent(item.getAttribute("data-conversation-key") || "");
        selectThread(conversationKey).catch(error => {
            window.appNotifier?.error(error?.message || "Không thể tải hội thoại.");
        });
    });

    elements.sendButton.addEventListener("click", sendMessage);
    elements.composer.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });
    elements.composer.addEventListener("input", () => {
        const content = String(elements.composer.value || "").trim();
        if (!content || !state.selectedConversationKey) {
            return;
        }

        clearUnreadState(state.selectedConversationKey);
    });

    if (elements.attachmentButton) {
        elements.attachmentButton.addEventListener("click", () => {
            window.appNotifier?.warning?.("Bản đầu cấu hình chat realtime chỉ hỗ trợ nội dung text.");
        });
    }

    if (elements.attachmentInput) {
        elements.attachmentInput.disabled = true;
    }

    if (elements.attachmentPreview) {
        elements.attachmentPreview.classList.add("d-none");
    }

    document.addEventListener("DOMContentLoaded", async () => {
        const currentUser = getCurrentUser();
        if (!currentUser?.userId) {
            window.appNotifier?.redirectWithNotification("/Auth/Login", "Phiên đăng nhập đã hết hạn.", "error");
            return;
        }

        await loadThreads();
        await ensureConnection();
    });
})(window, document);
