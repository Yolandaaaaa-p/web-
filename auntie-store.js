(function (global) {
    "use strict";

    var STORAGE_KEY = "globalAuntieList";
    var LEGACY_KEY = "auntiesData";
    var TEST_WORKER_PHONE = "12345678909";
    var TEST_AUNT_ID = "16";

    function read(key, fallback) {
        try {
            var value = JSON.parse(global.localStorage.getItem(key));
            return Array.isArray(value) ? value : fallback;
        } catch (error) {
            return fallback;
        }
    }

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function identity(auntie) {
        if (!auntie) return "";
        return String(auntie.phone || auntie.workerPhone || auntie.providerPhone || auntie.auntPhone || "") || "id:" + String(auntie.id || "");
    }

    function merge(primary, additions) {
        var result = [];
        var seen = new Set();
        var seenIds = new Set();
        [primary, additions].forEach(function (source) {
            (Array.isArray(source) ? source : []).forEach(function (auntie) {
                if (!auntie || typeof auntie !== "object") return;
                var key = identity(auntie);
                var id = auntie.id === undefined || auntie.id === null ? "" : String(auntie.id);
                if (!key || seen.has(key) || (id && seenIds.has(id))) return;
                seen.add(key);
                if (id) seenIds.add(id);
                result.push(Object.assign({}, auntie));
            });
        });
        return result;
    }

    function ensureTestWorker(list, defaults) {
        var testWorker = list.find(function (auntie) {
            return String(auntie && (auntie.phone || auntie.workerPhone) || "") === TEST_WORKER_PHONE;
        });
        if (!testWorker) {
            var source = (Array.isArray(defaults) ? defaults : []).find(function (auntie) {
                return String(auntie && auntie.id || "") === TEST_AUNT_ID;
            }) || {};
            // ID 16 的旧默认身份会被测试服务者身份替换，避免同一 ID 出现两张卡片。
            list = list.filter(function (auntie) {
                return String(auntie && auntie.id || "") !== TEST_AUNT_ID;
            });
            testWorker = Object.assign({}, source, {
                id: source.id === undefined ? 16 : source.id,
                phone: TEST_WORKER_PHONE,
                workerPhone: TEST_WORKER_PHONE,
                name: "测试用户",
                avatar: source.avatar || "",
                serviceType: source.serviceType || "家政服务",
                hourlyRate: source.hourlyRate || 50,
                age: source.age || 35,
                community: source.community || "社区服务区",
                workTime: source.workTime || "全职",
                yearsExp: source.yearsExp || 3,
                strengths: source.strengths || "耐心细致，服务认真"
            });
            list.unshift(testWorker);
        }
        return list;
    }

    function ensure(defaults) {
        var stored = read(STORAGE_KEY, null);
        var legacy = read(LEGACY_KEY, []);
        var list = Array.isArray(stored) ? merge(stored, []) : merge(legacy, defaults);

        // 首次从旧数据迁移后，后续只以 globalAuntieList 为准；默认数据仅补齐缺失项。
        if (Array.isArray(stored)) list = merge(list, defaults);
        list = ensureTestWorker(list, defaults);

        if (!Array.isArray(stored) || JSON.stringify(stored) !== JSON.stringify(list)) {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        }
        return clone(list);
    }

    function save(list) {
        var normalized = merge(list, []);
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        return clone(normalized);
    }

    function upsert(auntie, defaults) {
        var list = ensure(defaults);
        var key = identity(auntie);
        var index = list.findIndex(function (item) {
            return identity(item) === key || (auntie.id !== undefined && String(item.id) === String(auntie.id));
        });
        if (index === -1) list.unshift(Object.assign({}, auntie));
        else list[index] = Object.assign({}, list[index], auntie);

        // 测试服务者保持置顶，但不覆盖其已编辑的字段。
        var testIndex = list.findIndex(function (item) {
            return String(item.phone || item.workerPhone || "") === TEST_WORKER_PHONE;
        });
        if (testIndex > 0) list.unshift(list.splice(testIndex, 1)[0]);
        return save(list);
    }

    function removeById(id, defaults) {
        var list = ensure(defaults).filter(function (auntie) {
            return String(auntie.id) !== String(id);
        });
        return save(list);
    }

    global.AuntieStore = {
        KEY: STORAGE_KEY,
        ensure: ensure,
        getAll: function (defaults) { return ensure(defaults); },
        save: save,
        upsert: upsert,
        removeById: removeById
    };
})(window);
