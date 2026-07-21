(function (global) {
    "use strict";

    var STORAGE_KEYS = Object.freeze({
        users: "feedbackSystem.users",
        feedback: "feedbackSystem.feedback",
        currentUser: "currentUser"
    });

    var ADMIN_PHONE = "12345678911";
    var MOCK_FEEDBACK_FLAG = "mock_feedbacks_injected_v2";
    var LEGACY_WORKER_CLEANUP_FLAG = "legacy_worker_16_cleanup_v1";
    var TRANSACTION_PREFIX = "feedbackSystem.transactions.";
    var ADMIN_USER = Object.freeze({
        phone: ADMIN_PHONE,
        nickname: "pyy",
        role: "admin"
    });
    var ALLOWED_STATUSES = ["pending", "processing", "resolved", "closed"];
    var DEFAULT_FEEDBACK = [
        { id: "demo_feedback_01", user: "13847261122", userPhone: "13847261122", category: "系统功能异常", content: "评价提交时，偶尔要点两次才有反应。", status: "resolved", reply: "感谢反馈，我们已优化了按钮的防抖逻辑和本地存储的异步写入速度，现已修复。", timestamp: "2026-07-01T01:10:00.000Z" },
        { id: "demo_feedback_02", user: "13958373344", userPhone: "13958373344", category: "系统功能异常", content: "找阿姨界面的搜索框，输入拼音搜不到人。", status: "resolved", reply: "非常抱歉，目前搜索仅支持汉字。我们已将‘拼音模糊搜索’列入下个版本的开发计划。", timestamp: "2026-07-02T02:20:00.000Z" },
        { id: "demo_feedback_03", user: "13526485566", userPhone: "13526485566", category: "系统功能异常", content: "点击返回找阿姨时，有时候列表加载有点卡。", status: "pending", reply: "", timestamp: "2026-07-03T03:30:00.000Z" },
        { id: "demo_feedback_04", user: "18873917788", userPhone: "18873917788", category: "系统功能异常", content: "苹果手机用Safari浏览器看的时候，排版有点错位。", status: "resolved", reply: "已紧急修复了 Safari 浏览器下的 Flex 兼容性问题，感谢您的严厉监督！", timestamp: "2026-07-04T04:40:00.000Z" },
        { id: "demo_feedback_05", user: "13741829900", userPhone: "13741829900", category: "界面与体验建议", content: "评价弹窗的魔法星星特效太好看了！希望能多加点类似的设计。", status: "resolved", reply: "哈哈，太开心能得到您的认可！我们会继续在各个环节增加这种温馨的情感化设计。", timestamp: "2026-07-05T05:50:00.000Z" },
        { id: "demo_feedback_06", user: "18652742211", userPhone: "18652742211", category: "界面与体验建议", content: "历史交易记录的卡片阴影有点重，看着有点压抑。", status: "resolved", reply: "感谢建议！我们已经调整了卡片的阴影参数，现在的毛玻璃效果更加轻盈透气啦。", timestamp: "2026-07-06T06:10:00.000Z" },
        { id: "demo_feedback_07", user: "15930684433", userPhone: "15930684433", category: "界面与体验建议", content: "晚上的模式有点亮，能不能加个黑夜模式？", status: "pending", reply: "", timestamp: "2026-07-07T07:20:00.000Z" },
        { id: "demo_feedback_08", user: "15869126655", userPhone: "15869126655", category: "界面与体验建议", content: "筛选按钮的文字如果能再大一号就好了，老年人看着费劲。", status: "resolved", reply: "收到您的反馈。我们已经在最新版本中放大了全局核心按钮的字号，提升了无障碍阅读体验。", timestamp: "2026-07-08T08:30:00.000Z" },
        { id: "demo_feedback_09", user: "13184568877", userPhone: "13184568877", category: "账号与订单问题", content: "我换了手机号，怎么修改当前绑定的账号？", status: "resolved", reply: "您好，目前可以在‘个人中心-设置’里进行手机号换绑。后续我们会优化这个入口，让它更明显。", timestamp: "2026-07-09T01:40:00.000Z" },
        { id: "demo_feedback_10", user: "18237450099", userPhone: "18237450099", category: "账号与订单问题", content: "再次预约时，弹出来的日期还是上一次的，希望能自动选今天。", status: "resolved", reply: "非常抱歉给您带来困扰！已经修复了数据穿透时的日期默认赋值逻辑。", timestamp: "2026-07-10T02:50:00.000Z" },
        { id: "demo_feedback_11", user: "13362891100", userPhone: "13362891100", category: "账号与订单问题", content: "历史订单能导出成账单吗？需要报销用。", status: "resolved", reply: "暂时不支持一键导出，但您的需求非常有价值，已记录并提交给产品团队评估。", timestamp: "2026-07-11T03:10:00.000Z" },
        { id: "demo_feedback_12", user: "15547012233", userPhone: "15547012233", category: "账号与订单问题", content: "刚注册的账号，找不到怎么取消订单。", status: "pending", reply: "", timestamp: "2026-07-12T04:20:00.000Z" },
        { id: "demo_feedback_13", user: "17631573344", userPhone: "17631573344", category: "平台规则与政策", content: "为什么评分低于 3 星的阿姨不能直接下架？", status: "resolved", reply: "您好，平台实行末位淘汰制。如果阿姨连续多次获得低分，系统会自动触发降级甚至下架处理，单次低分会先进行内部警告和培训。", timestamp: "2026-07-13T05:30:00.000Z" },
        { id: "demo_feedback_14", user: "18964285566", userPhone: "18964285566", category: "平台规则与政策", content: "建议增加阿姨的健康证和背景调查在线查看功能。", status: "resolved", reply: "这是非常核心的信任诉求！我们正在和相关部门对接接口，预计下个月初上线‘档案透明化’功能。", timestamp: "2026-07-14T06:40:00.000Z" },
        { id: "demo_feedback_15", user: "13075897788", userPhone: "13075897788", category: "平台规则与政策", content: "退款政策能不能更灵活一点？临时有事取消被扣费了。", status: "pending", reply: "", timestamp: "2026-07-15T07:50:00.000Z" },
        { id: "demo_feedback_16", user: "13240659900", userPhone: "13240659900", category: "需要长期包月服务", content: "每次都要重新预约太麻烦了，能不能推出长期雇佣的包月套餐？", status: "resolved", reply: "正在规划中！预计下个月就会推出‘省心包月’和‘季度卡’服务，敬请期待。", timestamp: "2026-07-16T01:10:00.000Z" },
        { id: "demo_feedback_17", user: "15678341122", userPhone: "15678341122", category: "增加厨艺分类", content: "现在主要是保洁，能不能增加能做江浙菜的专门阿姨？", status: "resolved", reply: "‘厨娘/私厨’业务正在火热招募中，后续会专门上线美食品类标签，满足您的胃！", timestamp: "2026-07-17T02:20:00.000Z" },
        { id: "demo_feedback_18", user: "18752963344", userPhone: "18752963344", category: "增加钟点工选项", content: "希望增加按小时计费的临时钟点工，有时候只需要打扫个客厅。", status: "pending", reply: "", timestamp: "2026-07-18T03:30:00.000Z" },
        { id: "demo_feedback_19", user: "13686425566", userPhone: "13686425566", category: "多人拼单功能", content: "和邻居一起预约能不能便宜点？建议出个拼单功能。", status: "resolved", reply: "这个主意太棒了！‘社区邻里拼单’功能已经在我们的蓝图里了，感谢您的绝佳创意！", timestamp: "2026-07-19T04:40:00.000Z" },
        { id: "demo_feedback_20", user: "18531797788", userPhone: "18531797788", category: "系统功能异常", content: "综合排序功能非常好用，但是偶尔点取消排序时动画有点僵硬。", status: "resolved", reply: "收到！我们已经为列表重新排列增加了平滑的 CSS 过渡动画，现在丝滑多了。", timestamp: "2026-07-20T05:50:00.000Z" }
    ];

    function read(key, fallback) {
        try {
            var raw = global.localStorage.getItem(key);
            if (raw === null) return fallback;
            var value = JSON.parse(raw);
            return value === null ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function write(key, value) {
        try {
            global.localStorage.setItem(key, JSON.stringify(value));
            return value;
        } catch (error) {
            throw new Error("本地数据保存失败，请检查浏览器存储空间或隐私设置。", { cause: error });
        }
    }

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function normalizePhone(phone) {
        var normalized = String(phone == null ? "" : phone).trim();
        if (!/^\d{11}$/.test(normalized)) {
            throw new TypeError("手机号必须是 11 位数字。");
        }
        return normalized;
    }

    // 一次性清除张秀芳（ID 16）遗留的订单和评价数据。
    function cleanupLegacyWorker16Data() {
        if (global.localStorage.getItem(LEGACY_WORKER_CLEANUP_FLAG) === "true") return;

        var targetEmployerPhone = "12345678910";
        var targetWorkerPhone = "12345678909";
        var targetAuntId = "16";
        var legacyAuntName = "张秀芳";

        function isTargetAunt(record) {
            if (!record || typeof record !== "object") return false;
            var workerPhone = record.workerPhone || record.providerPhone || record.auntPhone;
            var linkedAuntId = record.auntId == null ? (record.targetAuntId == null ? record.workerId : record.targetAuntId) : record.auntId;
            var isAuntProfile16 = String(record.id == null ? "" : record.id) === targetAuntId &&
                (String(record.name || "").trim() === legacyAuntName || String(record.phone || "") === targetWorkerPhone);
            return String(linkedAuntId == null ? "" : linkedAuntId) === targetAuntId || isAuntProfile16 ||
                String(record.auntName || record.workerName || record.name || "").trim() === legacyAuntName ||
                String(workerPhone || "") === targetWorkerPhone;
        }

        function removeEmbeddedTargetReviews(record) {
            if (!record || typeof record !== "object") return record;
            var parentIsTargetAunt = isTargetAunt(record);
            ["reviews", "reviewList", "evaluations"].forEach(function (field) {
                if (Array.isArray(record[field])) {
                    record[field] = parentIsTargetAunt ? [] : record[field].filter(function (review) { return !isTargetAunt(review); });
                }
            });
            ["review", "evaluation"].forEach(function (field) {
                if (field in record && (parentIsTargetAunt || isTargetAunt(record[field]))) record[field] = null;
            });
            if (parentIsTargetAunt && record.isMockWorkerData !== true && "reviewId" in record) record.reviewId = null;
            return record;
        }

        var originalValues = {};
        var keysToUpdate = [];
        for (var index = 0; index < global.localStorage.length; index += 1) {
            var storageKey = global.localStorage.key(index);
            if (storageKey && storageKey.indexOf(TRANSACTION_PREFIX) === 0) keysToUpdate.push(storageKey);
        }
        if (keysToUpdate.indexOf("reviews") === -1) keysToUpdate.push("reviews");
        if (keysToUpdate.indexOf("auntiesData") === -1) keysToUpdate.push("auntiesData");

        try {
            keysToUpdate.forEach(function (key) {
                originalValues[key] = global.localStorage.getItem(key);
                var records = read(key, []);
                if (!Array.isArray(records)) return;

                if (key === "reviews") {
                    records = records.filter(function (review) { return !isTargetAunt(review); });
                } else if (key.indexOf(TRANSACTION_PREFIX) === 0) {
                    var ownerPhone = key.slice(TRANSACTION_PREFIX.length);
                    records = records.filter(function (order) {
                        var employerPhone = String(order && (order.employerPhone || order.userPhone) || ownerPhone);
                        var isLegacyTargetOrder = employerPhone === targetEmployerPhone && isTargetAunt(order);
                        return order && !(isLegacyTargetOrder && order.isMockWorkerData !== true);
                    }).map(removeEmbeddedTargetReviews);
                } else {
                    records = records.map(removeEmbeddedTargetReviews);
                }
                write(key, records);
            });
            global.localStorage.setItem(LEGACY_WORKER_CLEANUP_FLAG, "true");
        } catch (error) {
            Object.keys(originalValues).forEach(function (key) {
                var originalValue = originalValues[key];
                if (originalValue === null) global.localStorage.removeItem(key);
                else global.localStorage.setItem(key, originalValue);
            });
            global.console.warn("旧服务者数据清理失败：", error);
        }
    }

    function initialize() {
        cleanupLegacyWorker16Data();
        var users = read(STORAGE_KEYS.users, []);
        if (!Array.isArray(users)) users = [];

        var adminIndex = users.findIndex(function (user) {
            return user && String(user.phone) === ADMIN_PHONE;
        });
        if (adminIndex === -1) users.push(clone(ADMIN_USER));
        else users[adminIndex] = Object.assign({}, users[adminIndex], clone(ADMIN_USER));
        write(STORAGE_KEYS.users, users);

        var feedback = read(STORAGE_KEYS.feedback, []);
        if (!Array.isArray(feedback)) feedback = [];

        // 仅首次追加模拟反馈：保留已有数据，并用独立标记防止刷新时重复注入。
        if (global.localStorage.getItem(MOCK_FEEDBACK_FLAG) !== "true") {
            var defaultFeedbackIds = DEFAULT_FEEDBACK.map(function (record) { return String(record.id); });
            feedback = feedback.filter(function (record) {
                var user = String(record && record.user || "");
                var userPhone = String(record && record.userPhone || "");
                var isMaskedLegacyRecord = user.indexOf("*") !== -1 || userPhone.indexOf("*") !== -1;
                var isPreviousDemoVersion = record && defaultFeedbackIds.indexOf(String(record.id)) !== -1;
                return !isMaskedLegacyRecord && !isPreviousDemoVersion;
            });
            feedback = feedback.concat(clone(DEFAULT_FEEDBACK));
            write(STORAGE_KEYS.feedback, feedback);
            global.localStorage.setItem(MOCK_FEEDBACK_FLAG, "true");
        }

        return { users: clone(users), feedback: getFeedbackList() };
    }

    function getUsers() {
        var users = read(STORAGE_KEYS.users, []);
        return clone(Array.isArray(users) ? users : []);
    }

    function login(phone) {
        var normalizedPhone = normalizePhone(phone);
        var users = getUsers();
        var user = users.find(function (item) { return item.phone === normalizedPhone; });

        if (normalizedPhone === ADMIN_PHONE) {
            user = clone(ADMIN_USER);
        } else if (!user) {
            user = { phone: normalizedPhone, nickname: normalizedPhone, role: "employer" };
            users.push(user);
            write(STORAGE_KEYS.users, users);
        } else {
            user.role = user.role === "worker" ? "worker" : "employer";
        }

        write(STORAGE_KEYS.currentUser, user);
        global.localStorage.setItem("role", user.role);
        return clone(user);
    }

    function logout() {
        global.localStorage.removeItem(STORAGE_KEYS.currentUser);
        global.localStorage.removeItem("role");
        global.localStorage.removeItem("isLoggedIn");
        global.localStorage.removeItem("userInfo");
    }

    function logoutAndRedirect(target) {
        logout();
        global.location.href = target || "index.html";
    }

    function getCurrentUser() {
        var user = read(STORAGE_KEYS.currentUser, null);
        return user && user.phone ? clone(user) : null;
    }

    function updateCurrentUser(changes) {
        changes = changes || {};
        var currentUser = getCurrentUser();
        if (!currentUser) throw new Error("当前没有已登录用户。");

        var nickname = String(changes.nickname == null ? currentUser.nickname : changes.nickname).trim();
        var avatar = String(changes.avatar == null ? (currentUser.avatar || "") : changes.avatar).trim();
        if (currentUser.phone === ADMIN_PHONE) nickname = ADMIN_USER.nickname;
        if (!nickname) throw new TypeError("昵称不能为空。");

        var updatedUser = Object.assign({}, currentUser, {
            nickname: nickname,
            avatar: avatar,
            role: currentUser.phone === ADMIN_PHONE ? "admin" : (currentUser.role === "worker" ? "worker" : "employer")
        });
        write(STORAGE_KEYS.currentUser, updatedUser);

        var users = getUsers();
        var userIndex = users.findIndex(function (user) { return user.phone === updatedUser.phone; });
        if (userIndex === -1) users.push(clone(updatedUser));
        else users[userIndex] = Object.assign({}, users[userIndex], clone(updatedUser));
        write(STORAGE_KEYS.users, users);

        // 同步旧登录系统的注册用户表，保证退出后再次登录仍保留资料。
        var registeredUsers = read("registeredUsers", []);
        if (Array.isArray(registeredUsers)) {
            var registeredIndex = registeredUsers.findIndex(function (user) {
                return user && user.phone === updatedUser.phone;
            });
            if (registeredIndex !== -1) {
                registeredUsers[registeredIndex] = Object.assign({}, registeredUsers[registeredIndex], {
                    nickname: updatedUser.nickname,
                    avatar: updatedUser.avatar
                });
                write("registeredUsers", registeredUsers);
            }
        }

        return clone(updatedUser);
    }

    function getFeedbackList(filters) {
        var records = read(STORAGE_KEYS.feedback, []);
        if (!Array.isArray(records)) records = [];
        filters = filters || {};

        var result = records.filter(function (record) {
            if (filters.userPhone && record.userPhone !== String(filters.userPhone)) return false;
            if (filters.status && record.status !== filters.status) return false;
            return true;
        });
        return clone(result);
    }

    function getFeedbackById(id) {
        var record = getFeedbackList().find(function (item) {
            return String(item.id) === String(id);
        });
        return record || null;
    }

    function createFeedback(data) {
        data = data || {};
        var currentUser = getCurrentUser();
        var userPhone = normalizePhone(data.userPhone || (currentUser && currentUser.phone));
        var content = String(data.content == null ? "" : data.content).trim();
        var category = String(data.category == null ? "" : data.category).trim();
        if (!content) throw new TypeError("反馈内容不能为空。");
        if (!category) throw new TypeError("反馈类型不能为空。");

        var records = getFeedbackList();
        var record = {
            id: "feedback_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9),
            userPhone: userPhone,
            category: category,
            content: content,
            timestamp: new Date().toISOString(),
            reply: "",
            status: "pending"
        };
        records.push(record);
        write(STORAGE_KEYS.feedback, records);
        return clone(record);
    }

    function updateFeedback(id, changes) {
        changes = changes || {};
        var records = getFeedbackList();
        var index = records.findIndex(function (item) { return String(item.id) === String(id); });
        if (index === -1) throw new Error("未找到指定的反馈记录。");

        var allowed = ["content", "reply", "status"];
        allowed.forEach(function (field) {
            if (!Object.prototype.hasOwnProperty.call(changes, field)) return;
            var value = String(changes[field] == null ? "" : changes[field]).trim();
            if (field === "content" && !value) throw new TypeError("反馈内容不能为空。");
            if (field === "status" && ALLOWED_STATUSES.indexOf(value) === -1) {
                throw new TypeError("无效的处理状态。");
            }
            records[index][field] = value;
        });
        write(STORAGE_KEYS.feedback, records);
        return clone(records[index]);
    }

    function replyFeedback(id, reply, status) {
        return updateFeedback(id, {
            reply: reply,
            status: status || "resolved"
        });
    }

    function deleteFeedback(id) {
        var records = getFeedbackList();
        var index = records.findIndex(function (item) { return String(item.id) === String(id); });
        if (index === -1) return false;
        records.splice(index, 1);
        write(STORAGE_KEYS.feedback, records);
        return true;
    }

    var dataService = Object.freeze({
        STORAGE_KEYS: STORAGE_KEYS,
        ADMIN_PHONE: ADMIN_PHONE,
        FEEDBACK_STATUSES: Object.freeze(ALLOWED_STATUSES.slice()),
        initialize: initialize,
        login: login,
        logout: logout,
        logoutAndRedirect: logoutAndRedirect,
        getCurrentUser: getCurrentUser,
        updateCurrentUser: updateCurrentUser,
        getUsers: getUsers,
        createFeedback: createFeedback,
        getFeedbackList: getFeedbackList,
        getFeedbackById: getFeedbackById,
        updateFeedback: updateFeedback,
        replyFeedback: replyFeedback,
        deleteFeedback: deleteFeedback
    });

    initialize();
    global.dataService = dataService;
    global.DataService = dataService;
})(window);
