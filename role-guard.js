(function () {
    "use strict";

    function getCurrentRole() {
        try {
            var currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
            return currentUser && currentUser.role || localStorage.getItem("userRole");
        } catch (error) {
            return null;
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        if (document.body.dataset.requiredRole !== "employer") return;

        var role = getCurrentRole();
        if (role === "employer") return;

        alert("对不起，您当前是服务者账号，无权访问雇主页面！");
        window.location.href = role === "worker" ? "worker-index.html" : "index.html";
    });
})();
