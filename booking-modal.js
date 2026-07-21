(function (global) {
    "use strict";

    var modal = document.getElementById("bookingModal");
    if (!modal) return;

    var title = document.getElementById("bookingModalTitle");
    var workerInfo = document.getElementById("bookingWorkerInfo");
    var timeInput = document.getElementById("bookingTime");
    var locationInput = document.getElementById("bookingLocation");
    var errorElement = document.getElementById("bookingError");
    var activeWorker = null;

    function readJson(key, fallback) {
        try { var value = JSON.parse(localStorage.getItem(key)); return value === null ? fallback : value; }
        catch (error) { return fallback; }
    }

    function getLocalDateTimeMin() {
        var now = new Date();
        return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }

    function open(worker) {
        if (!worker || worker.id === undefined || !worker.name) return;
        activeWorker = worker;
        title.textContent = "预约 " + worker.name + " 面谈";
        workerInfo.textContent = worker.name + " · " + (worker.serviceType || "家政服务");
        timeInput.min = getLocalDateTimeMin();
        errorElement.textContent = "";
        modal.classList.add("visible");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");
        timeInput.focus();
    }

    function close() {
        modal.classList.remove("visible");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
        timeInput.value = "";
        locationInput.value = "";
        errorElement.textContent = "";
        activeWorker = null;
    }

    function submit() {
        var selectedTime = timeInput.value;
        var selectedLocation = locationInput.value.trim();
        if (!selectedTime || !selectedLocation) {
            errorElement.textContent = "请完整填写面谈时间和地点！";
            (!selectedTime ? timeInput : locationInput).focus();
            return;
        }

        var currentUser = readJson("currentUser", null);
        if (!currentUser || !currentUser.phone) {
            errorElement.textContent = "请先登录后再提交预约。";
            return;
        }

        var key = "feedbackSystem.transactions." + currentUser.phone;
        var records = readJson(key, []);
        if (!Array.isArray(records)) records = [];
        var record = {
            id: "service_" + currentUser.phone + "_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
            auntId: activeWorker.id,
            auntName: activeWorker.name,
            serviceType: activeWorker.serviceType || "家政服务",
            serviceTime: new Date(selectedTime).toISOString(),
            bookingLocation: selectedLocation,
            bookedAt: new Date().toISOString(),
            reviewId: null,
            status: "pending",
            source: "user_booking"
        };

        try { records.unshift(record); localStorage.setItem(key, JSON.stringify(records)); }
        catch (error) { errorElement.textContent = "预约保存失败，请检查浏览器存储空间。"; return; }

        close();
        global.dispatchEvent(new CustomEvent("booking:submitted", { detail: record }));
        global.alert("预约提交成功！新的预约记录已保存。 ");
    }

    document.getElementById("bookingCancel").addEventListener("click", close);
    document.getElementById("bookingConfirm").addEventListener("click", submit);
    modal.querySelectorAll("[data-modal-close]").forEach(function (element) { element.addEventListener("click", close); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape" && modal.classList.contains("visible")) close(); });

    global.BookingModal = Object.freeze({ open: open, close: close });
})(window);
