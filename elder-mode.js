/**
 * 全站长辈模式状态管理。
 * 三个页面共享 localStorage 中的 isElderlyMode 状态。
 */
(function () {
    "use strict";

    const STORAGE_KEY = "isElderlyMode";
    const ACTIVE_CLASS = "elder-mode";

    function updateElderMode(isActive) {
        const button = document.getElementById("elderToggle");

        document.documentElement.classList.toggle(ACTIVE_CLASS, isActive);
        if (document.body) document.body.classList.toggle(ACTIVE_CLASS, isActive);

        if (button) {
            button.textContent = isActive ? "👴 退出长辈模式" : "👴 长辈模式";
            button.classList.toggle("active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        }
    }

    function toggleElderMode() {
        const isActive = !document.documentElement.classList.contains(ACTIVE_CLASS);

        updateElderMode(isActive);
        localStorage.setItem(STORAGE_KEY, String(isActive));
    }

    document.addEventListener("DOMContentLoaded", function () {
        const savedMode = localStorage.getItem(STORAGE_KEY) === "true";
        const button = document.getElementById("elderToggle");

        updateElderMode(savedMode);

        if (button) {
            button.addEventListener("click", toggleElderMode);
        }

        // 等待初始化样式完成两帧后再恢复过渡，后续手动切换仍保留动画。
        window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
                document.body.classList.remove("no-fouc");
            });
        });
    });
})();
