(function () {
    "use strict";

    var ADMIN_PHONE = "12345678911";
    var ADMIN_NICKNAME = "pyy";
    var currentUser = window.dataService.getCurrentUser();

    // 权限拦截优先执行，不向非管理员渲染任何全站反馈数据。
    if (!currentUser || currentUser.phone !== ADMIN_PHONE ||
        currentUser.nickname !== ADMIN_NICKNAME || currentUser.role !== "admin") {
        window.alert("无权访问");
        window.location.replace("index.html");
        return;
    }

    var listElement = document.getElementById("adminFeedbackList");
    var emptyState = document.getElementById("emptyState");
    var statusFilter = document.getElementById("statusFilter");
    var refreshButton = document.getElementById("refreshButton");
    var globalMessage = document.getElementById("globalMessage");
    var totalCount = document.getElementById("totalCount");
    var pendingCount = document.getElementById("pendingCount");
    var resolvedCount = document.getElementById("resolvedCount");
    var userCount = document.getElementById("userCount");
    var bannerPendingCount = document.getElementById("bannerPendingCount");
    var bannerRepliedCount = document.getElementById("bannerRepliedCount");
    var processingRate = document.getElementById("processingRate");
    var processingTrack = document.getElementById("processingTrack");
    var processingBar = document.getElementById("processingBar");
    var progressSummary = document.getElementById("progressSummary");
    var categoryPieChart = document.getElementById("categoryPieChart");
    var categoryLegend = document.getElementById("categoryLegend");
    var CATEGORY_COLORS = ["#ef8b4d", "#f3c969", "#72a9c9", "#72b99a", "#d98b8b", "#a995c7", "#d6a56f"];

    function isResolved(record) {
        return record.status === "resolved" || record.status === "closed";
    }

    function formatTime(timestamp) {
        var date = new Date(timestamp);
        if (Number.isNaN(date.getTime())) return "时间未知";
        return new Intl.DateTimeFormat("zh-CN", {
            year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", hour12: false
        }).format(date);
    }

    function element(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function closeReplyPanel(card) {
        var panel = card.querySelector(".reply-panel");
        var toggle = card.querySelector(".reply-toggle");
        if (panel) panel.hidden = true;
        if (toggle) toggle.setAttribute("aria-expanded", "false");
        card.classList.remove("replying");
    }

    function createCard(record) {
        var resolved = isResolved(record);
        var card = element("article", "feedback-card " + (resolved ? "is-resolved" : "unresolved"));
        card.dataset.id = record.id;

        var contentBox = element("div", "card-content");
        var meta = element("div", "feedback-meta");
        var identity = element("div", "");
        identity.appendChild(element("span", "user-phone", record.userPhone));
        identity.appendChild(element("time", "timestamp", formatTime(record.timestamp)));
        var status = element("span", "status" + (resolved ? " resolved" : ""), resolved ? "已处理" : "待处理");
        meta.appendChild(identity);
        meta.appendChild(status);
        contentBox.appendChild(meta);
        contentBox.appendChild(element("span", "feedback-category", record.category || "未分类"));
        contentBox.appendChild(element("p", "user-content", record.content));

        if (record.reply) {
            var existingReply = element("div", "existing-reply");
            existingReply.appendChild(element("strong", "", "管理员回复"));
            existingReply.appendChild(element("p", "", record.reply));
            contentBox.appendChild(existingReply);
        }

        var actions = element("div", "card-actions");
        var toggle = element("button", "reply-toggle", record.reply ? "修改回复" : "回复");
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", "reply-" + record.id);
        actions.appendChild(toggle);
        contentBox.appendChild(actions);
        card.appendChild(contentBox);

        var panel = element("form", "reply-panel");
        panel.id = "reply-" + record.id;
        panel.hidden = true;
        var label = element("label", "", record.reply ? "修改回复内容" : "输入回复内容");
        label.htmlFor = "reply-input-" + record.id;
        var textarea = element("textarea", "");
        textarea.id = "reply-input-" + record.id;
        textarea.maxLength = 1000;
        textarea.required = true;
        textarea.placeholder = "请输入针对这条反馈的处理结果或说明……";
        textarea.value = record.reply || "";
        var replyActions = element("div", "reply-actions");
        var cancel = element("button", "cancel-reply", "取消");
        cancel.type = "button";
        var submit = element("button", "submit-reply", "提交回复");
        submit.type = "submit";
        var error = element("p", "reply-error");
        error.setAttribute("role", "alert");
        replyActions.appendChild(cancel);
        replyActions.appendChild(submit);
        panel.appendChild(label);
        panel.appendChild(textarea);
        panel.appendChild(replyActions);
        panel.appendChild(error);
        card.appendChild(panel);

        toggle.addEventListener("click", function () {
            var opening = panel.hidden;
            document.querySelectorAll(".feedback-card.replying").forEach(closeReplyPanel);
            panel.hidden = !opening;
            toggle.setAttribute("aria-expanded", String(opening));
            card.classList.toggle("replying", opening);
            if (opening) textarea.focus();
        });
        cancel.addEventListener("click", function () { closeReplyPanel(card); });
        panel.addEventListener("submit", function (event) {
            event.preventDefault();
            var reply = textarea.value.trim();
            if (!reply) {
                error.textContent = "回复内容不能为空。";
                textarea.focus();
                return;
            }
            try {
                // dataService 将回复写回对应记录，并把状态更新为 resolved（界面显示“已处理”）。
                window.dataService.replyFeedback(record.id, reply, "resolved");
                globalMessage.textContent = "已成功回复用户 " + record.userPhone + " 的反馈。";
                renderDashboard();
            } catch (saveError) {
                error.textContent = saveError.message;
            }
        });

        return card;
    }

    function renderCategoryChart(records) {
        var categoryCounts = records.reduce(function (counts, record) {
            var category = String(record.category || "未分类").trim() || "未分类";
            counts[category] = (counts[category] || 0) + 1;
            return counts;
        }, Object.create(null));
        var entries = Object.keys(categoryCounts).map(function (category, index) {
            return { category: category, count: categoryCounts[category], color: CATEGORY_COLORS[index % CATEGORY_COLORS.length] };
        }).sort(function (a, b) { return b.count - a.count; });
        var total = records.length;

        categoryLegend.replaceChildren();
        if (!entries.length) {
            var emptyLegend = element("div", "legend-item");
            emptyLegend.append(element("span", "legend-color"), element("span", "legend-label", "暂无反馈数据"), element("span", "legend-value", "0 条"));
            emptyLegend.querySelector(".legend-color").style.background = "#ddd2ca";
            categoryLegend.appendChild(emptyLegend);
        } else {
            entries.forEach(function (entry) {
                var item = element("div", "legend-item");
                var swatch = element("span", "legend-color"); swatch.style.background = entry.color;
                var percent = Math.round(entry.count / total * 100);
                item.append(swatch, element("span", "legend-label", entry.category), element("span", "legend-value", entry.count + " 条 · " + percent + "%"));
                categoryLegend.appendChild(item);
            });
        }

        var size = Math.max(210, Math.round(categoryPieChart.getBoundingClientRect().width || 260));
        var dpr = Math.max(1, globalThis.devicePixelRatio || 1);
        categoryPieChart.width = Math.round(size * dpr);
        categoryPieChart.height = Math.round(size * dpr);
        var context = categoryPieChart.getContext("2d");
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        context.clearRect(0, 0, size, size);
        var center = size / 2; var radius = size * 0.42;

        if (!total) {
            context.beginPath(); context.arc(center, center, radius, 0, Math.PI * 2); context.fillStyle = "#eee5de"; context.fill();
            context.fillStyle = "#94857b"; context.font = "14px sans-serif"; context.textAlign = "center"; context.textBaseline = "middle"; context.fillText("暂无数据", center, center);
            return;
        }

        var startAngle = -Math.PI / 2;
        entries.forEach(function (entry) {
            var endAngle = startAngle + entry.count / total * Math.PI * 2;
            context.beginPath(); context.moveTo(center, center); context.arc(center, center, radius, startAngle, endAngle); context.closePath();
            context.fillStyle = entry.color; context.fill();
            context.strokeStyle = "rgba(255,255,255,.9)"; context.lineWidth = 2; context.stroke();
            startAngle = endAngle;
        });
    }

    function renderDashboard() {
        var records = window.dataService.getFeedbackList();
        var pending = records.filter(function (record) { return !isResolved(record); });
        var resolved = records.filter(isResolved);
        var awaitingReply = records.filter(function (record) {
            return !String(record.reply || "").trim();
        });
        var replied = records.filter(function (record) {
            return Boolean(String(record.reply || "").trim());
        });
        var uniqueUsers = new Set(records.map(function (record) { return record.userPhone; }));

        totalCount.textContent = records.length;
        pendingCount.textContent = pending.length;
        resolvedCount.textContent = resolved.length;
        userCount.textContent = uniqueUsers.size;
        bannerPendingCount.textContent = awaitingReply.length;
        bannerRepliedCount.textContent = replied.length;
        renderCategoryChart(records);

        // 以状态为 resolved/closed 的记录作为“已处理”，无数据时安全回退为 0%。
        var rate = records.length === 0 ? 0 : Math.round(resolved.length / records.length * 100);
        processingRate.textContent = rate + "%";
        processingTrack.setAttribute("aria-valuenow", String(rate));
        progressSummary.textContent = records.length === 0
            ? "当前暂无反馈数据"
            : "已处理 " + resolved.length + " 条，共 " + records.length + " 条反馈";

        // 先归零再于下一帧设置目标宽度，让首次加载和手动刷新都有平滑生长动画。
        processingBar.style.width = "0%";
        window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () { processingBar.style.width = rate + "%"; });
        });

        var filter = statusFilter.value;
        var visibleRecords = records.filter(function (record) {
            if (filter === "unresolved") return !isResolved(record);
            if (filter === "resolved") return isResolved(record);
            return true;
        });
        // 未处理优先，其次按提交时间从新到旧排列。
        visibleRecords.sort(function (a, b) {
            var stateDifference = Number(isResolved(a)) - Number(isResolved(b));
            return stateDifference || new Date(b.timestamp) - new Date(a.timestamp);
        });

        listElement.replaceChildren();
        visibleRecords.forEach(function (record) { listElement.appendChild(createCard(record)); });
        emptyState.hidden = visibleRecords.length !== 0;
    }

    statusFilter.addEventListener("change", function () {
        globalMessage.textContent = "";
        renderDashboard();
    });
    refreshButton.addEventListener("click", function () {
        globalMessage.textContent = "数据已刷新。";
        renderDashboard();
    });
    window.addEventListener("resize", function () { renderCategoryChart(window.dataService.getFeedbackList()); });

    renderDashboard();
})();
