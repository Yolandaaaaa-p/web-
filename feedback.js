(function () {
    "use strict";

    var currentUser = window.dataService.getCurrentUser();
    if (!currentUser || !currentUser.phone) { window.location.href = "index.html"; return; }

    var REVIEWS_KEY = "reviews";
    var TRANSACTIONS_KEY = "feedbackSystem.transactions." + currentUser.phone;
    var DEMO_USER_PHONE = "12345678910";
    var MOCK_ORDERS_FLAG = "mock_orders_injected_12345678910";
    var MOCK_ORDERS_TIMELINE_UPGRADE_FLAG = "mock_orders_fixed_timeline_v2_12345678910";
    var activeTransactionId = null;
    var selectedStars = 0;
    var lastFocusedElement = null;
    var activeRecordTab = "reservations";
    var feedbackForm = document.getElementById("feedbackForm");
    var feedbackContent = document.getElementById("feedbackContent");
    var feedbackMessage = document.getElementById("feedbackMessage");
    var feedbackCategory = document.getElementById("feedbackCategory");
    var otherCategoryField = document.getElementById("otherCategoryField");
    var otherCategory = document.getElementById("otherCategory");
    var reviewModal = document.getElementById("reviewModal");
    var ratingText = document.getElementById("rating-text");
    var RATING_MESSAGES = {
        1: "哎呀，非常抱歉让您有了不好的体验！我们会深刻反思，立刻督促阿姨整改，感谢您的严厉监督！🥺",
        2: "十分抱歉没能让您完全满意。我们会认真改进服务细节，争取下次为您提供更好的体验，谢谢您的反馈！🙏",
        3: "感谢您的中肯评价！服务还有进步空间，我们会继续努力，期待下次能给您带来惊喜！加油！💪",
        4: "太棒了！很高兴能得到您的认可，感谢您的支持，我们会继续保持高质量服务！✨",
        5: "哇！完美的五星好评！您的满意是对我们最大的鼓励，阿姨也会超开心的！期待再次为您服务，爱您哟！💖"
    };

    var STATUS_LABELS = { pending: "待处理", processing: "处理中", resolved: "已回复", closed: "已关闭" };

    function readJson(key, fallback) {
        try { var value = JSON.parse(localStorage.getItem(key)); return value === null ? fallback : value; }
        catch (error) { return fallback; }
    }
    function writeJson(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
    function makeElement(tag, className, text) {
        var element = document.createElement(tag); if (className) element.className = className;
        if (text !== undefined) element.textContent = text; return element;
    }
    function setMessage(element, text, success) {
        element.textContent = text; element.classList.toggle("success", Boolean(success));
    }
    function formatTime(timestamp) {
        var date = new Date(timestamp); if (Number.isNaN(date.getTime())) return "时间未知";
        return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
    }
    function getReviews() {
        var reviews = readJson(REVIEWS_KEY, []); return Array.isArray(reviews) ? reviews : [];
    }
    function isLegacyWorker16(auntie) {
        return auntie && (
            String(auntie.id == null ? "" : auntie.id) === "16" ||
            String(auntie.name || "").trim() === "张秀芳" ||
            String(auntie.phone || "") === "12345678909"
        );
    }
    function getTransactions() {
        var transactions = readJson(TRANSACTIONS_KEY, []);
        if (!Array.isArray(transactions)) transactions = [];
        // 严格白名单：除测试账号外，任何账号都不会进入虚拟订单注入分支。
        if (String(currentUser.phone) !== DEMO_USER_PHONE) {
            if (localStorage.getItem(TRANSACTIONS_KEY) === null) writeJson(TRANSACTIONS_KEY, []);
            return transactions;
        }

        // 测试账号也仅在完全没有历史订单时初始化一次。
        if (transactions.length) return transactions;
        var aunties = Array.isArray(window.auntiesDataForReviews)
            ? window.auntiesDataForReviews.filter(function (auntie) { return !isLegacyWorker16(auntie); })
            : [];
        var now = Date.now();
        transactions = aunties.slice(0, 3).map(function (auntie, index) {
            return {
                id: "service_" + currentUser.phone + "_" + auntie.id,
                auntId: auntie.id,
                auntName: auntie.name,
                serviceTime: new Date(now - [3, 12, 25][index] * 86400000).toISOString(),
                serviceType: auntie.serviceType,
                reviewId: null,
                status: "completed",
                source: "demo_for_12345678910"
            };
        });
        if (transactions.length) writeJson(TRANSACTIONS_KEY, transactions);
        return transactions;
    }
    function getRealAuntiesForMockOrders() {
        var storageKeys = ["auntsData", "auntiesData", "aunts", "aunties"];
        for (var index = 0; index < storageKeys.length; index += 1) {
            var stored = readJson(storageKeys[index], []);
            if (Array.isArray(stored) && stored.length) return stored;
        }
        return Array.isArray(window.auntiesDataForReviews) ? window.auntiesDataForReviews : [];
    }
    function injectMockLifecycleOrders() {
        if (String(currentUser.phone) !== DEMO_USER_PHONE) return false;
        if (localStorage.getItem(MOCK_ORDERS_TIMELINE_UPGRADE_FLAG) !== "true") {
            localStorage.removeItem(MOCK_ORDERS_FLAG);
        }
        if (localStorage.getItem(MOCK_ORDERS_FLAG) === "true") return false;
        var aunties = getRealAuntiesForMockOrders().filter(function (auntie) {
            return auntie && auntie.id !== undefined && auntie.name && !isLegacyWorker16(auntie);
        });
        if (!aunties.length) return false;

        var previousOrders = getTransactions();
        var obsoleteReviewIds = previousOrders.filter(function (order) {
            return order && (order.isMock === true || order.source === "mock_lifecycle_for_12345678910");
        }).map(function (order) { return order.reviewId; }).filter(Boolean);
        var existingOrders = previousOrders.filter(function (order) {
            return order && order.isMock !== true && order.source !== "mock_lifecycle_for_12345678910";
        });
        var existingReviews = getReviews().filter(function (review) {
            return review && review.isMock !== true && review.source !== "mock_lifecycle_for_12345678910" && obsoleteReviewIds.indexOf(review.id) === -1;
        });

        var schedules = [
            { status: "pending", time: new Date("2026-07-26T10:00:00+08:00"), location: "社区服务中心会客区" },
            { status: "success", time: new Date("2026-07-27T15:30:00+08:00"), location: "阳光小区南门会客室" },
            { status: "failed", time: new Date("2026-07-23T11:00:00+08:00"), location: "邻里互助服务站" },
            { status: "completed", time: new Date("2026-07-22T09:00:00+08:00"), location: "社区服务中心会客区" }
        ];
        var batchId = Date.now();
        var orders = schedules.map(function (schedule, index) {
            var auntie = aunties[index % aunties.length];
            return {
                id: "mock_lifecycle_" + DEMO_USER_PHONE + "_" + (index + 1) + "_" + batchId,
                auntId: auntie.id,
                auntName: auntie.name,
                auntAvatar: auntie.avatar || "",
                serviceType: auntie.serviceType || "家政服务",
                serviceTime: schedule.time.toISOString(),
                time: schedule.time.toISOString(),
                bookingLocation: schedule.location,
                bookedAt: new Date(batchId - (index + 1) * 3600000).toISOString(),
                reviewId: null,
                status: schedule.status,
                isMock: true,
                source: "mock_lifecycle_for_12345678910"
            };
        });
        var reviewId = "mock_lifecycle_review_" + DEMO_USER_PHONE + "_" + batchId;
        orders[3].reviewId = reviewId;
        var completedAuntie = aunties[3 % aunties.length];
        var reviews = existingReviews.slice();
        reviews.unshift({
            id: reviewId,
            auntId: completedAuntie.id,
            auntName: completedAuntie.name,
            authorPhone: currentUser.phone,
            authorName: currentUser.nickname || currentUser.phone,
            authorAvatar: currentUser.avatar || window.generateAvatar(currentUser.nickname || currentUser.phone),
            stars: 5,
            content: "服务认真细致，沟通也很耐心，是一次非常满意的体验！",
            createdAt: schedules[3].time.toISOString(),
            date: schedules[3].time.toLocaleString("zh-CN", { hour12: false }),
            isMock: true,
            source: "mock_lifecycle_for_12345678910"
        });

        try {
            writeJson(TRANSACTIONS_KEY, existingOrders.concat(orders));
            writeJson(REVIEWS_KEY, reviews);
            localStorage.setItem(MOCK_ORDERS_FLAG, "true");
            localStorage.setItem(MOCK_ORDERS_TIMELINE_UPGRADE_FLAG, "true");
            return true;
        } catch (error) {
            try {
                writeJson(TRANSACTIONS_KEY, existingOrders);
                writeJson(REVIEWS_KEY, existingReviews);
                localStorage.removeItem(MOCK_ORDERS_FLAG);
                localStorage.removeItem(MOCK_ORDERS_TIMELINE_UPGRADE_FLAG);
            } catch (rollbackError) { /* 存储不可用时只能保留浏览器当前状态 */ }
            window.console.warn("模拟预约数据注入失败：", error);
            return false;
        }
    }
    function transactionHasReview(transaction) {
        return transaction.reviewId != null && getReviews().some(function (review) { return String(review.id) === String(transaction.reviewId); });
    }
    function normalizeTransactionStatuses(transactions) {
        var changed = false;
        transactions.forEach(function (transaction) {
            if (!transaction.status || transaction.status === "pending_review" || transaction.status === "reviewed") {
                transaction.status = "completed";
                changed = true;
            }
        });
        if (changed) writeJson(TRANSACTIONS_KEY, transactions);
        return transactions;
    }
    function appendEmptyState(list, text) {
        list.appendChild(makeElement("div", "record-empty", text));
    }
    function createTransactionCard(transaction, isHistory) {
        var reviewed = transactionHasReview(transaction);
        var stateClass = transaction.status === "failed" ? "status-failed"
            : transaction.status === "pending" ? "status-waiting"
            : "status-success";
        var card = makeElement("article", "transaction-card " + stateClass);
        var serviceType = String(transaction.serviceType || "");
        var serviceIcon = serviceType.indexOf("保洁") !== -1 ? "🧹"
            : serviceType.indexOf("做饭") !== -1 ? "🍳"
            : serviceType.indexOf("带娃") !== -1 ? "🍼"
            : "📝";
        var icon = makeElement("div", "transaction-icon", serviceIcon); var body = makeElement("div", "transaction-body");
        var title = makeElement("h3", "", transaction.auntName);
        title.appendChild(makeElement("span", "service-tag", transaction.serviceType || "家政服务"));
        var schedule = makeElement("div", "transaction-schedule");
        schedule.appendChild(makeElement("span", "transaction-time", "🕒 " + formatTime(transaction.serviceTime)));
        if (transaction.bookingLocation) {
            schedule.appendChild(makeElement("span", "transaction-location", "📍 " + transaction.bookingLocation));
        }
        body.append(title, schedule);
        var action = makeElement("div", "transaction-action");
        var labels = { pending: "等待中", success: "预约成功", failed: "预约失败", completed: "交易完成" };
        action.appendChild(makeElement("span", "order-status " + transaction.status, labels[transaction.status] || "交易完成"));
        if (!isHistory && transaction.status === "pending") {
            var urgeButton = makeElement("button", "urge-button", "催促阿姨"); urgeButton.type = "button";
            urgeButton.addEventListener("click", function () { window.alert("已向阿姨发送催促提醒！"); }); action.appendChild(urgeButton);
        }
        if (isHistory) {
            if (reviewed) {
                action.append(makeElement("span", "reviewed-badge", "已评价"));
                var link = makeElement("a", "view-review-link", "查看评价"); link.href = "review.html?id=" + encodeURIComponent(transaction.auntId) + "&name=" + encodeURIComponent(transaction.auntName); action.append(link);
                var deleteButton = makeElement("button", "delete-review-button", "删除评价"); deleteButton.type = "button";
                deleteButton.addEventListener("click", function () { deleteTransactionReview(transaction.id); }); action.append(deleteButton);
            } else {
                var reviewButton = makeElement("button", "review-button", "去评价"); reviewButton.type = "button";
                reviewButton.addEventListener("click", function () { openReviewModal(transaction.id, reviewButton); }); action.append(reviewButton);
            }
            var rebookButton = makeElement("button", "rebook-button", "再次预约"); rebookButton.type = "button";
            rebookButton.dataset.auntId = transaction.auntId; rebookButton.dataset.auntName = transaction.auntName;
            rebookButton.addEventListener("click", function () { openRebooking(transaction, rebookButton); }); action.append(rebookButton);
        }
        card.append(icon, body, action); return card;
    }
    function renderTransactions() {
        var reservationList = document.getElementById("reservation-list"); var historyList = document.getElementById("history-list");
        var transactions = normalizeTransactionStatuses(getTransactions()); reservationList.replaceChildren(); historyList.replaceChildren();
        document.getElementById("transactionCount").textContent = transactions.length + " 条";
        var reservations = transactions.filter(function (transaction) { return transaction.status !== "completed"; });
        var history = transactions.filter(function (transaction) { return transaction.status === "completed"; });
        if (!reservations.length) appendEmptyState(reservationList, "暂无进行中的预约记录，去找一位心仪的阿姨吧～");
        else reservations.forEach(function (transaction) { reservationList.appendChild(createTransactionCard(transaction, false)); });
        if (!history.length) appendEmptyState(historyList, "暂无已完成的历史交易记录。");
        else history.forEach(function (transaction) { historyList.appendChild(createTransactionCard(transaction, true)); });
    }

    function activateRecordTab(tab) {
        activeRecordTab = tab;
        var showReservations = tab === "reservations";
        var reservationsTab = document.getElementById("reservationsRecordTab"); var historyTab = document.getElementById("historyRecordTab");
        reservationsTab.classList.toggle("active", showReservations); reservationsTab.setAttribute("aria-selected", String(showReservations));
        historyTab.classList.toggle("active", !showReservations); historyTab.setAttribute("aria-selected", String(!showReservations));
        document.getElementById("reservation-list").hidden = !showReservations; document.getElementById("history-list").hidden = showReservations;
    }

    function openRebooking(transaction, trigger) {
        var aunties = Array.isArray(window.auntiesDataForReviews) ? window.auntiesDataForReviews : [];
        var worker = aunties.find(function (auntie) { return String(auntie.id) === String(trigger.dataset.auntId); });
        window.BookingModal.open(worker || { id: transaction.auntId, name: transaction.auntName, serviceType: transaction.serviceType });
    }

    function paintStarPreview(stars) {
        document.getElementById("reviewStars").classList.toggle("is-previewing", stars > 0);
        document.querySelectorAll(".star-rating").forEach(function (star) {
            star.classList.toggle("preview-lit", Number(star.dataset.stars) <= stars);
        });
    }
    function setStars(stars, animate) {
        selectedStars = stars;
        document.getElementById("reviewStars").classList.remove("is-previewing");
        document.querySelectorAll(".star-rating").forEach(function (star) {
            var value = Number(star.dataset.stars);
            star.classList.remove("preview-lit", "magic-sparkle");
            star.classList.toggle("active", value <= stars); star.setAttribute("aria-checked", String(value === stars));
            star.tabIndex = value === (stars || 1) ? 0 : -1;
            if (animate && value <= stars) {
                void star.offsetWidth;
                star.classList.add("magic-sparkle");
            }
        });
        ratingText.textContent = stars ? RATING_MESSAGES[stars] : "点击星星，为本次服务打分";
        ratingText.classList.remove("has-rating");
        if (stars) { void ratingText.offsetWidth; ratingText.classList.add("has-rating"); }
    }
    function openReviewModal(transactionId, trigger) {
        var transaction = getTransactions().find(function (item) { return item.id === transactionId; }); if (!transaction) return;
        activeTransactionId = transactionId; lastFocusedElement = trigger; setStars(0); document.getElementById("reviewContent").value = "";
        setMessage(document.getElementById("reviewMessage"), "", false);
        document.getElementById("reviewServiceInfo").textContent = transaction.auntName + " · " + transaction.serviceType + " · " + formatTime(transaction.serviceTime);
        reviewModal.hidden = false; document.body.classList.add("modal-open"); document.querySelector(".star-rating").focus();
    }
    function closeReviewModal() {
        reviewModal.hidden = true; document.body.classList.remove("modal-open"); activeTransactionId = null;
        if (lastFocusedElement) lastFocusedElement.focus();
    }
    function saveReview() {
        var content = document.getElementById("reviewContent").value.trim(); var message = document.getElementById("reviewMessage");
        if (!selectedStars || !content) { setMessage(message, "请选择星级并填写文字评价。", false); return; }
        var transactions = getTransactions(); var index = transactions.findIndex(function (item) { return item.id === activeTransactionId; });
        if (index === -1) { setMessage(message, "未找到本次服务记录，请刷新后重试。", false); return; }
        var now = new Date(); var reviewId = "review_" + now.getTime() + "_" + Math.random().toString(36).slice(2, 8); var reviews = getReviews();
        reviews.unshift({ id: reviewId, auntId: transactions[index].auntId, auntName: transactions[index].auntName, authorPhone: currentUser.phone, authorName: currentUser.nickname || currentUser.phone, authorAvatar: currentUser.avatar || window.generateAvatar(currentUser.nickname || currentUser.phone), stars: selectedStars, content: content, createdAt: now.toISOString(), date: now.toLocaleString("zh-CN", { hour12: false }) });
        try { writeJson(REVIEWS_KEY, reviews); transactions[index].reviewId = reviewId; transactions[index].status = "completed"; writeJson(TRANSACTIONS_KEY, transactions); }
        catch (error) { setMessage(message, "评价保存失败，本地存储空间可能不足。", false); return; }
        closeReviewModal(); renderTransactions(); window.alert(selectedStars < 3 ? "感谢您的真实反馈！社区工作人员会关注本次服务体验。" : "评价发布成功，感谢您的支持！");
    }

    function deleteTransactionReview(transactionId) {
        var transactions = getTransactions(); var index = transactions.findIndex(function (item) { return item.id === transactionId; });
        if (index === -1 || transactions[index].reviewId == null) return;
        if (!window.confirm("确定删除这条评价吗？删除后该订单将恢复为待评价。")) return;
        var reviewId = transactions[index].reviewId;
        var remainingReviews = getReviews().filter(function (review) { return String(review.id) !== String(reviewId); });
        try {
            writeJson(REVIEWS_KEY, remainingReviews); transactions[index].reviewId = null; transactions[index].status = "completed"; writeJson(TRANSACTIONS_KEY, transactions);
            renderTransactions();
        } catch (error) { window.alert("删除失败，请检查浏览器存储空间后重试。"); }
    }

    function createFeedbackCard(record) {
        var isReplied = Boolean(record.reply) || ["replied", "resolved", "closed"].indexOf(record.status) !== -1;
        var article = makeElement("article", "feedback-item " + (isReplied ? "feedback-replied" : "feedback-pending")); var main = makeElement("div", "feedback-main"); var meta = makeElement("div", "feedback-meta");
        var time = makeElement("time", "", formatTime(record.timestamp)); time.dateTime = record.timestamp;
        meta.append(time, makeElement("span", "status " + (record.status || "pending"), STATUS_LABELS[record.status] || "待处理"));
        main.append(meta, makeElement("span", "feedback-category-tag", record.category || "未分类"), makeElement("p", "feedback-content", record.content)); article.append(main);
        var replyBox = makeElement("div", "admin-reply"); replyBox.append(makeElement("strong", "", "管理员回复"), makeElement("p", record.reply ? "" : "waiting-reply", record.reply || "暂未回复，我们会尽快处理。")); article.append(replyBox); return article;
    }
    function renderFeedbackList() {
        var list = document.getElementById("feedbackList"); var records = window.dataService.getFeedbackList({ userPhone: currentUser.phone });
        records.sort(function (a, b) { return new Date(b.timestamp) - new Date(a.timestamp); }); list.replaceChildren();
        document.getElementById("recordCount").textContent = records.length + " 条"; document.getElementById("emptyState").hidden = records.length !== 0;
        records.forEach(function (record) { list.appendChild(createFeedbackCard(record)); });
    }
    function activateTab(tab) {
        var showTransactions = tab === "transactions";
        document.getElementById("transactionsTab").classList.toggle("active", showTransactions); document.getElementById("transactionsTab").setAttribute("aria-selected", String(showTransactions));
        document.getElementById("systemTab").classList.toggle("active", !showTransactions); document.getElementById("systemTab").setAttribute("aria-selected", String(!showTransactions));
        document.getElementById("transactionsPanel").hidden = !showTransactions; document.getElementById("systemPanel").hidden = showTransactions;
    }

    document.getElementById("transactionsTab").addEventListener("click", function () { activateTab("transactions"); renderTransactions(); });
    document.getElementById("systemTab").addEventListener("click", function () { activateTab("system"); renderFeedbackList(); });
    document.getElementById("reservationsRecordTab").addEventListener("click", function () { activateRecordTab("reservations"); });
    document.getElementById("historyRecordTab").addEventListener("click", function () { activateRecordTab("history"); });
    document.querySelectorAll(".star-rating").forEach(function (star) {
        star.addEventListener("mouseenter", function () { paintStarPreview(Number(star.dataset.stars)); });
        star.addEventListener("focus", function () { paintStarPreview(Number(star.dataset.stars)); });
        star.addEventListener("click", function () { setStars(Number(star.dataset.stars), true); });
        star.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setStars(Number(star.dataset.stars), true); }
        });
    });
    document.getElementById("reviewStars").addEventListener("mouseleave", function () { paintStarPreview(0); });
    document.getElementById("reviewStars").addEventListener("focusout", function (event) {
        if (!event.currentTarget.contains(event.relatedTarget)) paintStarPreview(0);
    });
    window.addEventListener("booking:submitted", renderTransactions);
    document.getElementById("closeReviewModal").addEventListener("click", closeReviewModal); document.getElementById("cancelReview").addEventListener("click", closeReviewModal); document.getElementById("saveReview").addEventListener("click", saveReview);
    document.getElementById("closeReviewModal").addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); closeReviewModal(); }
    });
    reviewModal.addEventListener("click", function (event) { if (event.target === reviewModal) closeReviewModal(); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !reviewModal.hidden) closeReviewModal(); });
    feedbackContent.addEventListener("input", function () { document.getElementById("charCount").textContent = feedbackContent.value.length + " / 1000"; setMessage(feedbackMessage, "", false); });
    function syncFeedbackCategoryTags() {
        document.querySelectorAll("#feedbackCategoryTags .feedback-category-tag").forEach(function (tag) {
            tag.classList.toggle("active", tag.dataset.category === feedbackCategory.value);
        });
    }
    document.getElementById("feedbackCategoryTags").addEventListener("click", function (event) {
        var tag = event.target.closest(".feedback-category-tag");
        if (!tag) return;
        feedbackCategory.value = tag.dataset.category;
        feedbackCategory.dispatchEvent(new Event("change"));
    });
    feedbackCategory.addEventListener("change", function () {
        var isOther = feedbackCategory.value === "其他";
        otherCategoryField.hidden = !isOther;
        otherCategory.required = isOther;
        if (!isOther) otherCategory.value = "";
        else otherCategory.focus();
        syncFeedbackCategoryTags();
        setMessage(feedbackMessage, "", false);
    });
    feedbackForm.addEventListener("submit", function (event) {
        event.preventDefault(); var activeUser = window.dataService.getCurrentUser(); if (!activeUser || !activeUser.phone) { window.location.href = "index.html"; return; }
        var category = feedbackCategory.value === "其他" ? otherCategory.value.trim() : feedbackCategory.value;
        if (!category) { setMessage(feedbackMessage, "请一句话概括您的问题。", false); otherCategory.focus(); return; }
        try { window.dataService.createFeedback({ userPhone: activeUser.phone, category: category, content: feedbackContent.value }); feedbackForm.reset(); otherCategoryField.hidden = true; otherCategory.required = false; syncFeedbackCategoryTags(); document.getElementById("charCount").textContent = "0 / 1000"; setMessage(feedbackMessage, "反馈已提交，我们会尽快查看。", true); renderFeedbackList(); }
        catch (error) { setMessage(feedbackMessage, error.message, false); }
    });

    injectMockLifecycleOrders(); renderTransactions(); activateRecordTab(activeRecordTab); renderFeedbackList();
})();
