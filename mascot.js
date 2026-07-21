(function () {
    "use strict";

    const WARM_MESSAGES = [
        "今天也是元气满满的一天！",
        "邻里互助，让社区更温暖～",
        "需要帮忙找阿姨吗？我来陪您看看！",
        "慢慢挑、放心选，合适最重要。",
        "记得看看大家的真实评价哦！",
        "有需要就说，邻里之间互相照应。",
        "愿每一份家务，都有人温柔分担。",
        "长辈模式可以让文字看得更清楚哦！"
    ];

    document.addEventListener("DOMContentLoaded", function () {
        const widget = document.getElementById("mascot-widget");
        if (!widget) return;

        const icon = document.getElementById("lottie-icon");
        const bubble = document.getElementById("mascot-bubble");
        const closeButton = document.getElementById("mascot-close");
        let animation = null;
        let hideTimer = 0;
        let messageTimer = 0;
        let dragging = false;
        let moved = false;
        let offsetX = 0;
        let offsetY = 0;

        if (!window.lottie) {
            console.error("Lottie 加载失败，请检查 CDN 脚本是否可用。");
        } else if (typeof cleanerData === "undefined") {
            console.error("Lottie 初始化失败：未找到 cleanerData，请检查 cleanerData.js 的加载顺序。");
        } else if (!icon) {
            console.error("Lottie 初始化失败：找不到 #lottie-icon 容器。");
        } else {
            try {
                console.log("正在使用 cleanerData 初始化小助手动画。");
                animation = window.lottie.loadAnimation({
                    container: icon,
                    renderer: "svg",
                    loop: true,
                    autoplay: false,
                    animationData: cleanerData
                });

                animation.addEventListener("DOMLoaded", function () {
                    animation.goToAndStop(0, true);
                    console.log("Lottie 动画渲染成功：cleanerData");
                });
                animation.addEventListener("data_ready", function () {
                    console.log("Lottie JSON 数据加载成功。");
                });
                animation.addEventListener("error", function (error) {
                    console.error("Lottie 动画解析或渲染出错：", error);
                });
            } catch (error) {
                console.error("lottie.loadAnimation() 初始化异常：", error);
                animation = null;
            }
        }

        function showRandomMessage() {
            const message = WARM_MESSAGES[Math.floor(Math.random() * WARM_MESSAGES.length)];
            bubble.textContent = message;
            bubble.classList.add("show");
            window.clearTimeout(hideTimer);
            hideTimer = window.setTimeout(function () {
                bubble.classList.remove("show");
            }, 3000);
        }

        function keepInsideViewport(left, top) {
            const maxLeft = Math.max(0, window.innerWidth - widget.offsetWidth);
            const maxTop = Math.max(0, window.innerHeight - widget.offsetHeight);
            return {
                left: Math.min(Math.max(0, left), maxLeft),
                top: Math.min(Math.max(0, top), maxTop)
            };
        }

        function beginDrag(event) {
            if (event.button !== 0) return;
            const rect = widget.getBoundingClientRect();
            dragging = true;
            moved = false;
            offsetX = event.clientX - rect.left;
            offsetY = event.clientY - rect.top;
            widget.style.left = rect.left + "px";
            widget.style.top = rect.top + "px";
            widget.style.right = "auto";
            widget.style.bottom = "auto";
            widget.classList.add("is-dragging");
            event.preventDefault();
        }

        function drag(event) {
            if (!dragging) return;
            const position = keepInsideViewport(
                event.clientX - offsetX,
                event.clientY - offsetY
            );
            widget.style.left = position.left + "px";
            widget.style.top = position.top + "px";
            moved = true;
        }

        function endDrag() {
            if (!dragging) return;
            dragging = false;
            widget.classList.remove("is-dragging");
        }

        function correctPositionAfterResize() {
            const rect = widget.getBoundingClientRect();
            const position = keepInsideViewport(rect.left, rect.top);
            widget.style.left = position.left + "px";
            widget.style.top = position.top + "px";
            widget.style.right = "auto";
            widget.style.bottom = "auto";
        }

        icon.addEventListener("mouseenter", function () {
            if (animation) animation.play();
        });
        icon.addEventListener("mouseleave", function () {
            if (animation) animation.goToAndStop(0, true);
        });

        icon.addEventListener("mousedown", beginDrag);
        window.addEventListener("mousemove", drag);
        window.addEventListener("mouseup", endDrag);
        window.addEventListener("resize", correctPositionAfterResize);

        icon.addEventListener("click", function () {
            if (!moved) showRandomMessage();
            moved = false;
        });
        icon.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                showRandomMessage();
            }
        });

        closeButton.addEventListener("click", function () {
            window.clearTimeout(hideTimer);
            window.clearInterval(messageTimer);
            if (animation) animation.destroy();
            widget.style.display = "none";
        });

        messageTimer = window.setInterval(showRandomMessage, 10000);
    });
})();
