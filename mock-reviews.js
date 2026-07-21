(function () {
    "use strict";

    const REVIEW_CONTENT_LIBRARY = [
        "阿姨干活很麻利，厨房和卫生间的死角都打扫干净了。",
        "做饭很合我们家的胃口，少油少盐，孩子也特别喜欢。",
        "性格温和好沟通，照顾老人非常有耐心，家里人都很放心。",
        "每次都提前到，做事有条理，清洁用品也收拾得整整齐齐。",
        "玻璃擦得很透亮，连窗槽里的积灰都清理了，细节很到位。",
        "阿姨很有经验，不用反复交代就知道该怎么安排家务。",
        "给老人做的饭软硬合适，还会主动询问口味和忌口，很贴心。",
        "带孩子认真负责，会陪孩子读绘本，孩子每天都盼着阿姨来。",
        "收纳能力很强，整理后空间大了很多，找东西也更方便了。",
        "临时加了一些清洁任务，阿姨也耐心完成了，服务态度很好。",
        "做事认真稳妥，贵重物品都会先询问怎么处理，让人很安心。",
        "家常菜做得很地道，荤素搭配合理，每天的菜单也不重样。",
        "照顾术后老人很细心，翻身、吃药和记录时间都没有遗漏。",
        "沟通很顺畅，开始前会确认服务重点，结束后也会逐项检查。",
        "卫生做得比预期还好，沙发底和柜子后面都主动清理到了。",
        "阿姨为人朴实热情，和老人聊得来，家里的气氛都轻松了很多。",
        "衣服分类清洗得很仔细，容易缩水的衣物也会提前问清楚。",
        "第一次合作整体不错，动作稍微慢一些，但打扫得比较细致。",
        "服务态度挺好，做饭味道也不错，如果时间安排更准时就更好了。",
        "阿姨手脚利落，两个小时完成了全屋清洁，效果很满意。",
        "对宝宝很有耐心，喂奶、拍嗝和哄睡都很熟练，经验丰富。",
        "每周固定来两次，半年多一直很稳定，临时有事也会提前沟通。",
        "会根据老人的身体情况调整饮食，清淡又有营养，非常专业。",
        "清洁时很爱惜家具，木地板和台面都用了合适的清洁方式。",
        "人很随和，接受建议也很快，第二次服务就完全符合我们的习惯。",
        "家里有宠物，阿姨一点也不介意，还帮忙清理了宠物活动区域。",
        "过年前做了深度保洁，油烟机和瓷砖缝都处理得很干净。",
        "服务过程安静不打扰，完成后还把垃圾分类带走了，很省心。"
    ];

    const AUTHOR_NAMES = [
        "匿名雇主", "张先生", "李女士", "王女士", "陈先生",
        "刘女士", "赵先生", "周女士", "孙先生", "吴女士",
        "社区住户", "幸福家园业主", "林先生", "徐女士", "郭女士"
    ];

    function randomItem(items) {
        return items[Math.floor(Math.random() * items.length)];
    }

    function randomRecentDate() {
        const now = new Date();
        const daysAgo = Math.floor(Math.random() * 60);
        const date = new Date(now);
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() - daysAgo);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return year + "-" + month + "-" + day;
    }

    function initMockReviews(auntiesData) {
        if (!Array.isArray(auntiesData) || auntiesData.length === 0) return [];

        const mockReviews = [];
        const randomTimestampBase = Date.now() - Math.floor(Math.random() * 60 * 24 * 60 * 60 * 1000);
        auntiesData.forEach(function (auntie) {
            // ID 16 的张秀芳已迁移为测试用户，不再生成旧身份的随机评价。
            if (String(auntie && auntie.id) === "16" || String(auntie && auntie.name || "").trim() === "张秀芳") return;
            const reviewCount = 3 + Math.floor(Math.random() * 3);
            for (let index = 0; index < reviewCount; index += 1) {
                const authorName = randomItem(AUTHOR_NAMES);
                mockReviews.push({
                    id: randomTimestampBase + mockReviews.length,
                    auntName: auntie.name,
                    authorName: authorName,
                    authorAvatar: window.generateAvatar(authorName),
                    stars: Math.random() < 0.84 ? 5 : 4,
                    content: randomItem(REVIEW_CONTENT_LIBRARY),
                    date: randomRecentDate()
                });
            }
        });

        return mockReviews;
    }

    window.initMockReviews = initMockReviews;

    // 一次性兼容旧数据：外部网络头像改为本地生成的文字头像。
    try {
        const existingReviews = JSON.parse(localStorage.getItem("reviews") || "[]");
        let avatarsMigrated = false;
        if (Array.isArray(existingReviews)) {
            existingReviews.forEach(function (review) {
                if (/^https?:\/\//i.test(String(review.authorAvatar || ""))) {
                    review.authorAvatar = window.generateAvatar(review.authorName);
                    avatarsMigrated = true;
                }
            });
            if (avatarsMigrated) {
                localStorage.setItem("reviews", JSON.stringify(existingReviews));
            }
        }
    } catch (error) {
        console.warn("旧评价头像迁移失败：", error);
    }

    if (localStorage.getItem("isMockDataSeeded") === "true") return;
    if (!Array.isArray(window.auntiesDataForReviews)) return;

    let oldReviews = [];
    try {
        const storedReviews = JSON.parse(localStorage.getItem("reviews") || "[]");
        oldReviews = Array.isArray(storedReviews) ? storedReviews : [];
    } catch (error) {
        oldReviews = [];
    }

    const newReviews = initMockReviews(window.auntiesDataForReviews);
    const mergedReviews = [...oldReviews, ...newReviews].sort(function (a, b) {
        return (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0);
    });

    try {
        localStorage.setItem("reviews", JSON.stringify(mergedReviews));
        localStorage.setItem("isMockDataSeeded", "true");
        console.log(
            "评价数据安全合并成功：",
            "原有 " + oldReviews.length + " 条，",
            "新增 " + newReviews.length + " 条，",
            "合计 " + mergedReviews.length + " 条。"
        );
    } catch (error) {
        console.error("评价数据合并保存失败：", error);
    }
})();
