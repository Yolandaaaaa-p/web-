(function () {
    "use strict";

    var currentUser = window.dataService.getCurrentUser();
    if (!currentUser || !currentUser.phone) { window.location.href = "worker-index.html"; return; }

    var TRANSACTION_PREFIX = "feedbackSystem.transactions.";
    var STATUS_LABELS = { pending: "等待处理", success: "预约成功", failed: "预约失败", completed: "交易完成" };
    var feedbackForm = document.getElementById("feedbackForm");
    var feedbackContent = document.getElementById("feedbackContent");
    var feedbackCategory = document.getElementById("feedbackCategory");
    var otherCategoryField = document.getElementById("otherCategoryField");
    var otherCategory = document.getElementById("otherCategory");
    var feedbackMessage = document.getElementById("feedbackMessage");

    function readJson(key, fallback) {
        try { var value = JSON.parse(localStorage.getItem(key)); return value === null ? fallback : value; }
        catch (error) { return fallback; }
    }
    function makeElement(tag, className, text) {
        var element = document.createElement(tag); if (className) element.className = className;
        if (text !== undefined) element.textContent = text; return element;
    }
    function formatTime(value) {
        var date = new Date(value); if (Number.isNaN(date.getTime())) return "时间待确认";
        return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
    }
    function maskPhone(phone) {
        var value = String(phone || "");
        return /^\d{11}$/.test(value)
            ? value.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2")
            : "雇主信息已保护";
    }
    var EMPLOYER_NAME_REPLACEMENTS = {
        "李先生": "李浩宇",
        "李女士": "李欣怡",
        "王女士": "王雅琪",
        "王先生": "王志远",
        "赵先生": "赵建国",
        "赵女士": "赵雨桐",
        "陈女士": "陈静",
        "陈先生": "陈昊然",
        "张先生": "张伟",
        "张女士": "张婉清",
        "刘女士": "刘雅婷",
        "刘先生": "刘嘉诚",
        "周先生": "周明远",
        "周女士": "周雨欣",
        "孙女士": "孙晓雨",
        "孙先生": "孙志强",
        "吴女士": "吴佳宁",
        "吴先生": "吴承泽",
        "林先生": "林俊杰",
        "林女士": "林舒雅",
        "徐女士": "徐梦瑶",
        "徐先生": "徐浩然",
        "郭女士": "郭晓彤",
        "郭先生": "郭文博"
    };
    function normalizeEmployerName(name) {
        var value = String(name || "").trim();
        return EMPLOYER_NAME_REPLACEMENTS[value] || value || "雇主用户";
    }
    function defaultEmployerAvatar(name) {
        if (typeof window.generateAvatar === "function") return window.generateAvatar(normalizeEmployerName(name));
        var label = Array.from(normalizeEmployerName(name))[0] || "雇";
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="75" fill="#a0c4ff"/><text x="75" y="82" text-anchor="middle" font-family="sans-serif" font-size="68" font-weight="700" fill="#fff">' + label + '</text></svg>';
        return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
    }
    function repairTestWorkerEmployerProfiles() {
        var targetPhone = "12345678909";
        var targetAuntId = "16";
        var keys = [];
        for (var index = 0; index < localStorage.length; index += 1) {
            var key = localStorage.key(index);
            if (key && key.indexOf(TRANSACTION_PREFIX) === 0) keys.push(key);
        }
        keys.forEach(function (key) {
            var orders = readJson(key, []);
            if (!Array.isArray(orders)) return;
            var changed = false;
            orders.forEach(function (order) {
                if (!order) return;
                var workerPhone = order.workerPhone || order.providerPhone || order.auntPhone;
                var isTarget = String(workerPhone || "") === targetPhone || String(order.auntId || "") === targetAuntId;
                if (!isTarget) return;
                var originalName = order.employerName || order.customerName || order.userName || order.clientName || order.contactName || order.authorName || (order.employer && order.employer.name);
                var fixedName = normalizeEmployerName(originalName);
                if (order.employerName !== fixedName) { order.employerName = fixedName; changed = true; }
                ["customerName", "userName", "clientName", "contactName", "authorName"].forEach(function (field) {
                    if (order[field] && order[field] !== fixedName) { order[field] = fixedName; changed = true; }
                });
                if (order.employer && order.employer.name && order.employer.name !== fixedName) {
                    order.employer.name = fixedName; changed = true;
                }
                if (!order.employerAvatar || !/^(data:image\/|https?:\/\/|\/|\.\/|\.\.\/)/i.test(order.employerAvatar)) {
                    order.employerAvatar = defaultEmployerAvatar(fixedName); changed = true;
                }
            });
            if (changed) localStorage.setItem(key, JSON.stringify(orders));
        });

        var reviews = readJson("reviews", []);
        if (!Array.isArray(reviews)) return;
        var reviewsChanged = false;
        reviews.forEach(function (review) {
            if (!review) return;
            var isTarget = String(review.auntId || "") === targetAuntId || review.auntName === "测试用户" || review.auntName === "张秀芳";
            if (!isTarget) return;
            var fixedName = normalizeEmployerName(review.authorName || review.employerName || review.customerName || review.userName);
            if (review.authorName !== fixedName) { review.authorName = fixedName; reviewsChanged = true; }
            ["employerName", "customerName", "userName"].forEach(function (field) {
                if (review[field] && review[field] !== fixedName) { review[field] = fixedName; reviewsChanged = true; }
            });
            if (!review.authorAvatar || !/^(data:image\/|https?:\/\/|\/|\.\/|\.\.\/)/i.test(review.authorAvatar)) {
                review.authorAvatar = defaultEmployerAvatar(fixedName); reviewsChanged = true;
            }
        });
        if (reviewsChanged) localStorage.setItem("reviews", JSON.stringify(reviews));
    }
    function getWorkerProfile() {
        var users = readJson("registeredUsers", []);
        var profile = Array.isArray(users) && users.find(function (user) { return user && String(user.phone) === String(currentUser.phone); });
        return Object.assign({}, currentUser, profile || {});
    }
    function injectWorkerMockOrders() {
        if (String(currentUser.phone) !== "12345678909") return false;

        var profile = getWorkerProfile();
        var publishedAunties = readJson("auntiesData", []);
        if (!Array.isArray(publishedAunties)) publishedAunties = [];
        var auntie = publishedAunties.find(function (item) {
            return item && String(item.phone || "") === "12345678909";
        }) || {
            id: profile.auntId === undefined ? 16 : profile.auntId,
            name: "测试用户",
            avatar: "",
            serviceType: "家政服务"
        };

        var mockDefinitions = [
            { id: "pending", employerName: "李明华", employerPhone: "13852671234", address: "朝阳区阳光100小区3栋", status: "pending", time: "2026-07-26T09:30:00+08:00" },
            { id: "success", employerName: "王晓敏", employerPhone: "13968435678", address: "海淀区紫竹院街道怡景园8号楼", status: "success", time: "2026-07-27T14:00:00+08:00" },
            { id: "failed", employerName: "周建国", employerPhone: "13679124567", address: "东城区和平里社区12号院", status: "failed", time: "2026-07-23T10:00:00+08:00" },
            { id: "completed", employerName: "陈淑兰", employerPhone: "15843769821", address: "西城区金融街幸福家园5栋", status: "completed", time: "2026-07-21T16:00:00+08:00" },
            { id: "reviewed_20", employerName: "赵文静", employerPhone: "13724681120", address: "幸福家园2栋1单元", status: "completed", time: "2026-07-20T10:00:00+08:00", rating: 5, comment: "服务非常专业，准时到达！", reviewDate: "2026-07-20" },
            { id: "reviewed_21", employerName: "孙志强", employerPhone: "13590842671", address: "翠湖雅苑6栋802室", status: "completed", time: "2026-07-21T11:30:00+08:00", rating: 5, comment: "做事认真细致，家里收拾得非常整洁。", reviewDate: "2026-07-21" },
            { id: "reviewed_22", employerName: "钱雅琴", employerPhone: "18631570942", address: "阳光花园9栋3单元", status: "completed", time: "2026-07-22T13:00:00+08:00", rating: 4, comment: "沟通耐心，服务过程很让人放心。", reviewDate: "2026-07-22" }
        ];
        var originalValues = {};
        var transactionKeys = [];
        for (var storageIndex = 0; storageIndex < localStorage.length; storageIndex += 1) {
            var existingKey = localStorage.key(storageIndex);
            if (existingKey && existingKey.indexOf(TRANSACTION_PREFIX) === 0) transactionKeys.push(existingKey);
        }
        mockDefinitions.forEach(function (definition) {
            var key = TRANSACTION_PREFIX + definition.employerPhone;
            if (transactionKeys.indexOf(key) === -1) transactionKeys.push(key);
        });

        try {
            originalValues.reviews = localStorage.getItem("reviews");
            var publicReviews = readJson("reviews", []);
            if (!Array.isArray(publicReviews)) publicReviews = [];
            publicReviews = publicReviews.filter(function (review) {
                return review && review.isMockWorkerReviewData !== true;
            });

            transactionKeys.forEach(function (key) {
                originalValues[key] = localStorage.getItem(key);
                var cleanOrders = readJson(key, []);
                if (!Array.isArray(cleanOrders)) cleanOrders = [];
                cleanOrders = cleanOrders.filter(function (order) { return order && order.isMockWorkerData !== true; });
                var definition = mockDefinitions.find(function (item) { return key === TRANSACTION_PREFIX + item.employerPhone; });
                if (definition) {
                    var fixedTime = new Date(definition.time).toISOString();
                    var reviewId = definition.comment ? "mock_worker_review_09_" + definition.id : null;
                    cleanOrders.push({
                        id: "mock_worker_09_" + definition.id,
                        employerName: definition.employerName,
                        employerAvatar: defaultEmployerAvatar(definition.employerName),
                        employerPhone: definition.employerPhone,
                        userPhone: definition.employerPhone,
                        workerPhone: currentUser.phone,
                        auntId: auntie.id,
                        auntName: "测试用户",
                        auntAvatar: auntie.avatar || "",
                        serviceType: auntie.serviceType || "家政服务",
                        serviceTime: fixedTime,
                        time: fixedTime,
                        bookingLocation: definition.address,
                        status: definition.status,
                        reviewId: reviewId,
                        rating: definition.rating,
                        comment: definition.comment,
                        reviewDate: definition.reviewDate,
                        isMockWorkerData: true,
                        source: "mock_worker_orders_for_12345678909"
                    });
                    if (reviewId) {
                        publicReviews.push({
                            id: reviewId,
                            auntId: auntie.id,
                            auntName: "测试用户",
                            authorPhone: definition.employerPhone,
                            authorName: definition.employerName,
                            authorAvatar: defaultEmployerAvatar(definition.employerName),
                            stars: definition.rating,
                            content: definition.comment,
                            createdAt: new Date(definition.reviewDate + "T12:00:00+08:00").toISOString(),
                            date: definition.reviewDate,
                            isMockWorkerReviewData: true,
                            source: "mock_worker_reviews_for_12345678909"
                        });
                    }
                }
                localStorage.setItem(key, JSON.stringify(cleanOrders));
            });
            publicReviews.sort(function (left, right) {
                return new Date(right.createdAt || right.date || 0) - new Date(left.createdAt || left.date || 0);
            });
            localStorage.setItem("reviews", JSON.stringify(publicReviews));

            var injectedOrders = getWorkerOrders().filter(function (reference) {
                return reference.order && reference.order.isMockWorkerData === true;
            });
            if (injectedOrders.length !== mockDefinitions.length) {
                throw new Error("测试订单写入后未通过服务者列表过滤校验");
            }
            renderOrders();
            return true;
        } catch (error) {
            Object.keys(originalValues).forEach(function (key) {
                if (originalValues[key] === null) localStorage.removeItem(key);
                else localStorage.setItem(key, originalValues[key]);
            });
            window.console.warn("服务者模拟订单注入失败：", error);
            return false;
        }
    }
    function belongsToCurrentWorker(order, profile) {
        var linkedPhone = order.workerPhone || order.providerPhone || order.auntPhone;
        if (linkedPhone) return String(linkedPhone) === String(profile.phone);
        return profile.auntId !== undefined && String(order.auntId) === String(profile.auntId);
    }
    function getWorkerOrders() {
        var profile = getWorkerProfile(); var result = [];
        for (var index = 0; index < localStorage.length; index += 1) {
            var key = localStorage.key(index);
            if (!key || key.indexOf(TRANSACTION_PREFIX) !== 0) continue;
            var employerPhone = key.slice(TRANSACTION_PREFIX.length); var orders = readJson(key, []);
            if (!Array.isArray(orders)) continue;
            orders.forEach(function (order) {
                if (order && belongsToCurrentWorker(order, profile)) result.push({ key: key, employerPhone: order.employerPhone || order.userPhone || employerPhone, order: order });
            });
        }
        return result.sort(function (left, right) {
            var pendingDifference = Number(right.order.status === "pending") - Number(left.order.status === "pending");
            if (pendingDifference) return pendingDifference;
            return new Date(right.order.serviceTime || 0) - new Date(left.order.serviceTime || 0);
        });
    }
    function updateOrderStatus(reference, status) {
        var orders = readJson(reference.key, []); if (!Array.isArray(orders)) return false;
        var index = orders.findIndex(function (order) { return order && String(order.id) === String(reference.order.id); });
        if (index === -1) return false;
        orders[index].status = status;
        try { localStorage.setItem(reference.key, JSON.stringify(orders)); return true; }
        catch (error) { window.alert("订单状态保存失败，请检查浏览器存储空间。"); return false; }
    }
    function createOrderCard(reference) {
        var order = reference.order;
        var stateClass = order.status === "failed" ? "status-failed"
            : order.status === "pending" ? "status-waiting"
            : "status-success";
        var card = makeElement("article", "transaction-card worker-order-card " + stateClass);
        var serviceType = String(order.serviceType || "家政服务");
        var serviceIcon = serviceType.indexOf("保洁") !== -1 ? "🧹"
            : serviceType.indexOf("做饭") !== -1 ? "🍳"
            : serviceType.indexOf("带娃") !== -1 || serviceType.indexOf("育儿") !== -1 ? "🍼"
            : "📝";
        var icon = makeElement("div", "transaction-icon worker-order-icon", serviceIcon);
        icon.setAttribute("aria-label", serviceType);
        var body = makeElement("div", "transaction-body");
        var title = makeElement("h3", "", (order.employerName || "雇主") + " · " + maskPhone(reference.employerPhone));
        title.appendChild(makeElement("span", "service-tag", serviceType));
        var details = makeElement("div", "transaction-schedule worker-order-schedule");
        details.append(
            makeElement("span", "transaction-time", "🕒 " + formatTime(order.serviceTime)),
            makeElement("span", "transaction-location", "📍 " + (order.bookingLocation || "雇主暂未填写"))
        );
        body.append(title, details);
        var action = makeElement("div", "transaction-action");
        var statusClass = order.status === "failed" ? "failed" : order.status === "pending" ? "pending" : "success";
        action.appendChild(makeElement("span", "order-status " + statusClass, STATUS_LABELS[order.status] || "交易完成"));
        if (order.status === "pending") {
            var accept = makeElement("button", "worker-accept-button", "同意"); accept.type = "button";
            var reject = makeElement("button", "worker-reject-button", "婉拒"); reject.type = "button";
            accept.addEventListener("click", function () { if (updateOrderStatus(reference, "success")) { window.alert("已同意预约，状态已更新为“预约成功”。"); renderOrders(); } });
            reject.addEventListener("click", function () { if (updateOrderStatus(reference, "failed")) { window.alert("已婉拒预约，状态已更新为“预约失败”。"); renderOrders(); } });
            action.append(accept, reject);
        }
        card.append(icon, body, action);
        if (order.comment) {
            var reviewBlock = makeElement("div", "worker-order-review");
            var stars = Math.max(0, Math.min(5, Number(order.rating) || 0));
            reviewBlock.append(
                makeElement("div", "worker-order-review-stars", "★".repeat(stars) + "☆".repeat(5 - stars)),
                makeElement("p", "worker-order-review-comment", order.comment),
                makeElement("time", "worker-order-review-date", order.reviewDate || "")
            );
            card.appendChild(reviewBlock);
        }
        return card;
    }
    function renderOrders() {
        var pendingList = document.getElementById("worker-pending-list"); var historyList = document.getElementById("worker-history-list");
        var references = getWorkerOrders(); pendingList.replaceChildren(); historyList.replaceChildren();
        var active = references.filter(function (reference) { return reference.order.status !== "completed"; });
        var history = references.filter(function (reference) { return reference.order.status === "completed"; });
        document.getElementById("transactionCount").textContent = references.length + " 条";
        if (!active.length) pendingList.appendChild(makeElement("div", "record-empty", "目前没有需要处理的预约。"));
        else active.forEach(function (reference) { pendingList.appendChild(createOrderCard(reference)); });
        if (!history.length) historyList.appendChild(makeElement("div", "record-empty", "暂无已完成的历史交易。"));
        else history.forEach(function (reference) { historyList.appendChild(createOrderCard(reference)); });
    }
    function activateRecordTab(showPending) {
        document.getElementById("workerPendingTab").classList.toggle("active", showPending);
        document.getElementById("workerPendingTab").setAttribute("aria-selected", String(showPending));
        document.getElementById("workerHistoryTab").classList.toggle("active", !showPending);
        document.getElementById("workerHistoryTab").setAttribute("aria-selected", String(!showPending));
        document.getElementById("worker-pending-list").hidden = !showPending; document.getElementById("worker-history-list").hidden = showPending;
    }
    function activateServiceTab(showOrders) {
        document.getElementById("transactionsTab").classList.toggle("active", showOrders); document.getElementById("transactionsTab").setAttribute("aria-selected", String(showOrders));
        document.getElementById("systemTab").classList.toggle("active", !showOrders); document.getElementById("systemTab").setAttribute("aria-selected", String(!showOrders));
        document.getElementById("transactionsPanel").hidden = !showOrders; document.getElementById("systemPanel").hidden = showOrders;
    }
    function renderFeedbackList() {
        var list = document.getElementById("feedbackList"); var records = window.dataService.getFeedbackList({ userPhone: currentUser.phone }); list.replaceChildren();
        records.sort(function (a, b) { return new Date(b.timestamp) - new Date(a.timestamp); });
        document.getElementById("recordCount").textContent = records.length + " 条"; document.getElementById("emptyState").hidden = records.length !== 0;
        records.forEach(function (record) {
            var isReplied = Boolean(record.reply) || ["replied", "resolved", "closed"].indexOf(record.status) !== -1;
            var card = makeElement("article", "feedback-item " + (isReplied ? "feedback-replied" : "feedback-pending")); var main = makeElement("div", "feedback-main");
            main.append(makeElement("span", "feedback-category-tag", record.category || "未分类"), makeElement("p", "feedback-content", record.content));
            var reply = makeElement("div", "admin-reply"); reply.append(makeElement("strong", "", "管理员回复"), makeElement("p", record.reply ? "" : "waiting-reply", record.reply || "暂未回复，我们会尽快处理。"));
            card.append(main, reply); list.appendChild(card);
        });
    }

    document.getElementById("workerPendingTab").addEventListener("click", function () { activateRecordTab(true); });
    document.getElementById("workerHistoryTab").addEventListener("click", function () { activateRecordTab(false); });
    document.getElementById("transactionsTab").addEventListener("click", function () { activateServiceTab(true); renderOrders(); });
    document.getElementById("systemTab").addEventListener("click", function () { activateServiceTab(false); renderFeedbackList(); });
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
    feedbackCategory.addEventListener("change", function () { var show = feedbackCategory.value === "其他"; otherCategoryField.hidden = !show; otherCategory.required = show; if (!show) otherCategory.value = ""; syncFeedbackCategoryTags(); });
    feedbackContent.addEventListener("input", function () { document.getElementById("charCount").textContent = feedbackContent.value.length + " / 1000"; });
    feedbackForm.addEventListener("submit", function (event) {
        event.preventDefault(); var category = feedbackCategory.value === "其他" ? otherCategory.value.trim() : feedbackCategory.value;
        if (!category || !feedbackContent.value.trim()) { feedbackMessage.textContent = "请完整填写反馈类型和内容。"; return; }
        try {
            window.dataService.createFeedback({ userPhone: currentUser.phone, category: category, content: feedbackContent.value });
            feedbackForm.reset(); otherCategoryField.hidden = true; syncFeedbackCategoryTags(); document.getElementById("charCount").textContent = "0 / 1000"; feedbackMessage.textContent = "反馈已提交，我们会尽快查看。"; feedbackMessage.classList.add("success"); renderFeedbackList();
        } catch (error) { feedbackMessage.textContent = error.message; feedbackMessage.classList.remove("success"); }
    });

    window.injectWorkerMockOrders = injectWorkerMockOrders;
    repairTestWorkerEmployerProfiles();
    if (!injectWorkerMockOrders()) renderOrders();
    renderFeedbackList();
})();
