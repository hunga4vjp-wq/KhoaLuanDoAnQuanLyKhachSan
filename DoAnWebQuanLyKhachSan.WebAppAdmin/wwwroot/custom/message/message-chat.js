(() => {
    "use strict";

    const page = window.messagePage;
    if (!page || !window.apiClient) {
        return;
    }

    page.elements.chatHistory = document.getElementById("messageChatHistory");
    page.elements.composerInput = document.getElementById("messageComposerInput");
    page.elements.attachmentInput = document.getElementById("messageAttachmentInput");
    page.elements.attachmentButton = document.getElementById("messageAttachmentButton");
    page.elements.attachmentPreview = document.getElementById("messageAttachmentPreview");
    page.elements.attachmentName = document.getElementById("messageAttachmentName");
    page.elements.attachmentImage = document.getElementById("messageAttachmentImage");
    page.elements.attachmentRemoveButton = document.getElementById("messageAttachmentRemoveButton");
    page.elements.sendButton = document.getElementById("messageSendButton");

    if (!page.elements.chatHistory
        || !page.elements.composerInput
        || !page.elements.attachmentInput
        || !page.elements.attachmentButton
        || !page.elements.attachmentPreview
        || !page.elements.attachmentName
        || !page.elements.attachmentImage
        || !page.elements.attachmentRemoveButton
        || !page.elements.sendButton) {
        return;
    }

    page.state.attachment = null;
    page.state.isSending = false;
    page.state.isMarkingSeen = false;

    page.serializeMessageContent = function serializeMessageContent(text, attachment) {
        const payload = {
            text: text || "",
            attachments: attachment ? [attachment] : []
        };

        if (!payload.text && payload.attachments.length === 0) {
            return "";
        }

        return JSON.stringify(payload);
    };

    page.resetAttachment = function resetAttachment() {
        page.state.attachment = null;
        page.elements.attachmentInput.value = "";
        page.elements.attachmentPreview.classList.add("d-none");
        page.elements.attachmentName.textContent = "";
        page.elements.attachmentImage.removeAttribute("src");
    };

    page.showAttachmentPreview = function showAttachmentPreview(attachment) {
        page.state.attachment = attachment;
        page.elements.attachmentName.textContent = attachment.name || "image.png";
        page.elements.attachmentImage.src = attachment.dataUrl;
        page.elements.attachmentPreview.classList.remove("d-none");
    };

    page.renderChat = function renderChat() {
        const customerName = page.state.selectedCustomerName;
        if (!customerName) {
            page.elements.chatHistory.innerHTML = `<div class="text-center text-muted py-5">Chọn một hội thoại ở cột bên phải để hiển thị phần chat.</div>`;
            return;
        }

        const messages = page.getMessagesByCustomerName(customerName);
        if (!messages.length) {
            page.elements.chatHistory.innerHTML = `<div class="text-center text-muted py-5">Chưa có tin nhắn nào trong hội thoại này.</div>`;
            return;
        }

        page.elements.chatHistory.innerHTML = messages.map(item => {
            const parsed = page.parseMessageContent(item?.content ?? item?.Content ?? "");
            const isSeen = item?.seen ?? item?.Seen ?? false;
            const attachmentHtml = parsed.attachments
                .filter(attachment => attachment?.type === "image" && attachment?.dataUrl)
                .map(attachment => `
                    <div class="message-bubble-image">
                        <img src="${attachment.dataUrl}" alt="${page.escapeHtml(attachment.name || "attachment")}" />
                    </div>`)
                .join("");

            return `
                <div class="message-bubble ${isSeen ? "is-read" : "is-unread"}">
                    <div class="message-bubble-header">
                        <div class="message-bubble-author">${page.escapeHtml(item?.customerName ?? item?.CustomerName ?? customerName)}</div>
                        <div class="message-bubble-status">${page.formatDateTime(item?.createDate ?? item?.CreateDate ?? "")} | ${isSeen ? "Đã đọc" : "Chưa đọc"}</div>
                    </div>
                    <div class="message-bubble-text">${page.escapeHtml(parsed.text || "") || (attachmentHtml ? "" : "<em>Không có nội dung văn bản.</em>")}</div>
                    ${attachmentHtml}
                </div>`;
        }).join("");

        page.elements.chatHistory.scrollTop = page.elements.chatHistory.scrollHeight;
    };

    page.markSelectedThreadAsSeen = async function markSelectedThreadAsSeen() {
        if (page.state.isMarkingSeen || !page.state.selectedCustomerName) {
            return;
        }

        const threadMessages = page.getMessagesByCustomerName(page.state.selectedCustomerName)
            .filter(item => !(item?.seen ?? item?.Seen ?? false));

        if (!threadMessages.length) {
            return;
        }

        page.state.isMarkingSeen = true;

        try {
            await Promise.all(threadMessages.map(item => {
                const id = item?.id ?? item?.Id;
                return apiClient.Put(`${page.messageApiUrl}/${id}/seen`, { seen: true }, { showLoading: false });
            }));

            page.state.messages.forEach(item => {
                if (String(item?.customerName ?? item?.CustomerName ?? "") === page.state.selectedCustomerName) {
                    item.seen = true;
                    item.Seen = true;
                }
            });

            page.renderThreads();
            page.renderChat();
        } catch (error) {
            console.error("Mark messages as seen failed:", error);
        } finally {
            page.state.isMarkingSeen = false;
        }
    };

    page.sendMessage = async function sendMessage() {
        if (page.state.isSending || !page.state.selectedCustomerName || !page.ensureAuthenticated()) {
            return;
        }

        const text = page.elements.composerInput.value.trim();
        const attachment = page.state.attachment;

        if (!text && !attachment) {
            page.notifier?.warning?.("Vui long nhap noi dung hoac dinh kem mot hinh anh.") || page.notifier?.error("Vui long nhap noi dung hoac dinh kem mot hinh anh.");
            return;
        }

        const currentUser = page.getCurrentUser();
        const userId = Number(currentUser?.userId || 0);
        if (!userId) {
            page.notifier?.error("Khong xac dinh duoc tai khoan dang dang nhap.");
            return;
        }

        const payload = {
            customerName: page.state.selectedCustomerName,
            userId: userId,
            createDate: new Date().toISOString(),
            content: page.serializeMessageContent(text, attachment),
            seen: true
        };

        page.state.isSending = true;
        page.elements.sendButton.disabled = true;

        try {
            await apiClient.Post(page.messageApiUrl, payload);
            page.elements.composerInput.value = "";
            page.resetAttachment();
            await page.loadMessages();
            page.setSelectedThread(page.state.selectedCustomerName);
            page.renderChat();
        } catch (error) {
            console.error("Send message failed:", error);
            page.notifier?.error(error?.data?.message || error?.message || "Khong the gui tin nhan.");
        } finally {
            page.state.isSending = false;
            page.elements.sendButton.disabled = false;
        }
    };

    page.bindChatEvents = function bindChatEvents() {
        page.elements.attachmentButton.addEventListener("click", () => {
            if (!page.state.selectedCustomerName) {
                page.notifier?.warning?.("Vui long chon hoi thoai truoc khi dinh kem anh.") || page.notifier?.error("Vui long chon hoi thoai truoc khi dinh kem anh.");
                return;
            }

            page.elements.attachmentInput.click();
        });

        page.elements.attachmentInput.addEventListener("change", event => {
            const file = event.target.files && event.target.files[0];
            if (!file) {
                return;
            }

            if (!file.type.startsWith("image/")) {
                page.notifier?.warning?.("Chi ho tro dinh kem tep hinh anh.") || page.notifier?.error("Chi ho tro dinh kem tep hinh anh.");
                page.resetAttachment();
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                page.showAttachmentPreview({
                    type: "image",
                    name: file.name,
                    dataUrl: String(reader.result || "")
                });
            };
            reader.readAsDataURL(file);
        });

        page.elements.attachmentRemoveButton.addEventListener("click", page.resetAttachment);

        page.elements.sendButton.addEventListener("click", page.sendMessage);

        page.elements.composerInput.addEventListener("keydown", event => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                page.sendMessage();
            }
        });
    };

    document.addEventListener("DOMContentLoaded", () => {
        page.bindChatEvents();
    });
})();
