(function (global) {
    "use strict";

    var STORAGE_KEY = "neighborhoodHelp.favoritesByUser";

    function getUserKey(user) {
        if (!user) throw new Error("请先登录后再收藏。");
        var key = user.phone || user.id || user.nickname;
        if (!key) throw new Error("当前登录信息无效，请重新登录。");
        return String(key);
    }

    function readAll() {
        try {
            var value = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || "{}");
            return value && typeof value === "object" && !Array.isArray(value) ? value : {};
        } catch (error) {
            return {};
        }
    }

    function getIds(user) {
        var ids = readAll()[getUserKey(user)];
        return Array.isArray(ids) ? ids.map(String) : [];
    }

    function hydrate(workers, user) {
        var ids = new Set(getIds(user));
        return (Array.isArray(workers) ? workers : []).map(function (worker) {
            return Object.assign({}, worker, { isFavorited: ids.has(String(worker.id)) });
        });
    }

    function setFavorite(user, workerId, isFavorited) {
        return Promise.resolve().then(function () {
            var userKey = getUserKey(user);
            var all = readAll();
            var ids = new Set(Array.isArray(all[userKey]) ? all[userKey].map(String) : []);
            var id = String(workerId);
            if (isFavorited) ids.add(id);
            else ids.delete(id);
            all[userKey] = Array.from(ids);
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
            return isFavorited;
        });
    }

    global.FavoriteStore = Object.freeze({ hydrate: hydrate, setFavorite: setFavorite });
})(window);
