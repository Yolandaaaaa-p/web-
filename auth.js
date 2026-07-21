(function () {
    "use strict";

    const USERS_KEY = "registeredUsers";
    const CURRENT_USER_KEY = "currentUser";
    const ADMIN_PHONE = "12345678911";
    const PHONE_PATTERN = /^1\d{10}$/;
    const PASSWORD_PATTERN = /^\d{6}$/;
    const ROLE_TEST_DATA_FLAG = "role_test_accounts_initialized_v1";

    function enforceTestAccountPasswords() {
        const testAccounts = [
            { phone: "12345678910", nickname: "测试雇主", role: "employer" },
            { phone: "12345678911", nickname: "pyy", role: "admin" },
            { phone: "12345678909", nickname: "测试服务者", role: "worker", auntId: 16 }
        ];
        [USERS_KEY, "feedbackSystem.users"].forEach(function (key) {
            let users;
            try { users = JSON.parse(localStorage.getItem(key) || "[]"); }
            catch (error) { users = []; }
            if (!Array.isArray(users)) users = [];
            testAccounts.forEach(function (account) {
                const index = users.findIndex(function (user) { return user && user.phone === account.phone; });
                if (index === -1) users.push(Object.assign({ avatar: "" }, account, { password: "123456" }));
                else users[index] = Object.assign({}, users[index], account, { password: "123456" });
            });
            localStorage.setItem(key, JSON.stringify(users));
        });
    }

    function initializeRoleTestAccounts() {
        if (localStorage.getItem(ROLE_TEST_DATA_FLAG) === "true") return;
        let users;
        try { users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
        catch (error) { users = []; }
        if (!Array.isArray(users)) users = [];

        let employer = users.find(function (user) { return user && user.phone === "12345678910"; });
        if (employer) employer.role = "employer";
        else {
            employer = { phone: "12345678910", nickname: "测试雇主", avatar: "", role: "employer" };
            users.push(employer);
        }

        const workerIndex = users.findIndex(function (user) { return user && user.phone === "12345678909"; });
        const worker = { phone: "12345678909", password: "123456", nickname: "测试服务者", avatar: "", role: "worker", auntId: 16 };
        if (workerIndex === -1) users.push(worker);
        else users[workerIndex] = Object.assign({}, users[workerIndex], worker);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));

        let serviceUsers;
        try { serviceUsers = JSON.parse(localStorage.getItem("feedbackSystem.users") || "[]"); }
        catch (error) { serviceUsers = []; }
        if (!Array.isArray(serviceUsers)) serviceUsers = [];
        [employer, worker].filter(Boolean).forEach(function (account) {
            const index = serviceUsers.findIndex(function (user) { return user && user.phone === account.phone; });
            if (index === -1) serviceUsers.push(Object.assign({}, account));
            else serviceUsers[index] = Object.assign({}, serviceUsers[index], account);
        });
        localStorage.setItem("feedbackSystem.users", JSON.stringify(serviceUsers));
        localStorage.setItem(ROLE_TEST_DATA_FLAG, "true");
    }

    enforceTestAccountPasswords();
    initializeRoleTestAccounts();

    function updateRoleBasedNavigation(user) {
        var isWorker = user && user.role === "worker";
        document.querySelectorAll('.nav-links a[href="list.html"], .nav-links a[href="feedback.html"]').forEach(function (link) {
            link.style.display = isWorker ? "none" : "";
            link.setAttribute("aria-hidden", String(isWorker));
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        const modal = document.querySelector(".login-modal");
        const loginTab = document.getElementById("loginTab");
        const registerTab = document.getElementById("registerTab");
        const loginPanel = document.getElementById("loginPanel");
        const registerPanel = document.getElementById("registerPanel");
        const loginPhone = document.getElementById("loginPhone");
        const loginCode = document.getElementById("loginCode");
        const loginGetCode = document.getElementById("loginGetCode");
        const loginButton = document.getElementById("loginButton");
        const loginError = document.getElementById("loginError");
        const registerPhone = document.getElementById("registerPhone");
        const registerCode = document.getElementById("registerCode");
        const registerGetCode = document.getElementById("registerGetCode");
        const registerNickname = document.getElementById("registerNickname");
        const registerAvatar = document.getElementById("registerAvatar");
        const avatarPreview = document.getElementById("registerAvatarPreview");
        const registerButton = document.getElementById("registerButton");
        const registerError = document.getElementById("registerError");

        const loginPasswordField = document.createElement("div");
        loginPasswordField.className = "auth-extra-field";
        loginPasswordField.innerHTML = '<label class="login-label" for="loginPassword">密码</label><input id="loginPassword" class="login-input" type="password" inputmode="numeric" minlength="6" maxlength="6" pattern="\\d{6}" autocomplete="current-password" placeholder="请输入 6 位纯数字密码">';
        loginPhone.insertAdjacentElement("afterend", loginPasswordField);

        const registerRoleFields = document.createElement("div");
        registerRoleFields.className = "auth-registration-extra";
        registerRoleFields.innerHTML = [
            '<label class="login-label" for="registerPassword">设置密码</label>',
            '<input id="registerPassword" class="login-input" type="password" inputmode="numeric" minlength="6" maxlength="6" pattern="\\d{6}" autocomplete="new-password" placeholder="请输入 6 位纯数字密码">',
            '<fieldset class="role-selector"><legend>选择账号角色</legend><div class="role-card-grid">',
            '<label class="role-card"><input type="radio" name="registerRole" value="employer" checked><span class="role-card-content"><strong>🏠 我是雇主</strong><small>找阿姨、预约服务</small></span></label>',
            '<label class="role-card"><input type="radio" name="registerRole" value="worker"><span class="role-card-content"><strong>🤝 我是服务者</strong><small>找工作、管理服务</small></span></label>',
            '</div></fieldset>'
        ].join("");
        registerNickname.insertAdjacentElement("afterend", registerRoleFields);
        const loginPassword = document.getElementById("loginPassword");
        const registerPassword = document.getElementById("registerPassword");
        let avatarData = "";

        if (!modal || !loginButton || !registerButton) return;

        function readJson(key, fallback) {
            try {
                const value = JSON.parse(localStorage.getItem(key));
                return value === null ? fallback : value;
            } catch (error) {
                localStorage.removeItem(key);
                return fallback;
            }
        }

        function getRegisteredUsers() {
            const users = readJson(USERS_KEY, []);
            return Array.isArray(users) ? users : [];
        }

        function setMessage(element, message, success) {
            element.textContent = message;
            element.classList.toggle("success", Boolean(success));
        }

        function createUserDropdown() {
            const dropdown = document.createElement("div");
            dropdown.className = "user-dropdown";
            dropdown.setAttribute("role", "menu");

            const profileButton = document.createElement("button");
            profileButton.className = "profile-button";
            profileButton.type = "button";
            profileButton.setAttribute("role", "menuitem");
            profileButton.textContent = "修改资料";
            dropdown.appendChild(profileButton);

            const logoutButton = document.createElement("button");
            logoutButton.className = "logout-button";
            logoutButton.type = "button";
            logoutButton.setAttribute("role", "menuitem");
            logoutButton.textContent = "退出登录";
            dropdown.appendChild(logoutButton);
            return dropdown;
        }

        function createProfileModal() {
            const overlay = document.createElement("div");
            overlay.id = "profileModal";
            overlay.className = "profile-modal";
            overlay.hidden = true;
            overlay.setAttribute("role", "dialog");
            overlay.setAttribute("aria-modal", "true");
            overlay.setAttribute("aria-labelledby", "profileModalTitle");
            overlay.innerHTML = `
                <div class="profile-modal-card">
                    <button class="profile-modal-close" type="button" aria-label="关闭修改资料弹窗">×</button>
                    <h2 id="profileModalTitle">修改基本信息</h2>
                    <p class="profile-modal-subtitle">完善昵称和头像，让邻居更容易认识您。</p>
                    <form id="profileForm" novalidate>
                        <label for="profileNickname">昵称</label>
                        <input id="profileNickname" type="text" maxlength="20" autocomplete="nickname" required>
                        <small id="profileNicknameHint" class="profile-field-hint"></small>
                        <label for="avatar-upload">上传头像</label>
                        <div class="profile-avatar-row">
                            <div class="profile-avatar-preview">
                                <img id="profileAvatarPreview" alt="新头像预览">
                            </div>
                            <input id="avatar-upload" class="profile-avatar-upload" type="file" accept="image/*">
                        </div>
                        <small class="profile-field-hint">支持 JPG、PNG、WebP 等图片，建议不超过 2 MB。</small>
                        <p id="profileError" class="profile-error" role="alert"></p>
                        <button class="profile-save-button" type="submit">保存资料</button>
                    </form>
                </div>`;
            document.body.appendChild(overlay);
            return overlay;
        }

        function renderUser(user) {
            document.querySelectorAll(".user-info").forEach(function (container) {
                container.innerHTML = "";

                if (!user) {
                    container.innerHTML = '<span class="user-placeholder" aria-hidden="true">👤</span><span class="user-name">未登录</span>';
                    return;
                }

                const avatar = document.createElement("img");
                avatar.className = "user-avatar";
                avatar.src = user.avatar || window.generateAvatar(user.nickname);
                avatar.alt = user.nickname + "的头像";
                avatar.addEventListener("error", function () {
                    avatar.src = window.generateAvatar(user.nickname);
                }, { once: true });

                const name = document.createElement("span");
                name.className = "user-name";
                name.textContent = user.nickname;
                container.append(avatar, name, createUserDropdown());
            });
        }

        const profileModal = createProfileModal();
        const profileForm = profileModal.querySelector("#profileForm");
        const profileNickname = profileModal.querySelector("#profileNickname");
        const profileAvatarUpload = profileModal.querySelector("#avatar-upload");
        const profileAvatarPreview = profileModal.querySelector("#profileAvatarPreview");
        const profileSaveButton = profileModal.querySelector(".profile-save-button");
        const profileError = profileModal.querySelector("#profileError");
        const profileNicknameHint = profileModal.querySelector("#profileNicknameHint");
        let pendingAvatarData = "";

        function openProfileModal() {
            const user = window.dataService.getCurrentUser();
            if (!user) return;
            profileNickname.value = user.nickname || "";
            profileAvatarUpload.value = "";
            pendingAvatarData = user.avatar || window.generateAvatar(user.nickname);
            profileAvatarPreview.src = pendingAvatarData;
            profileNickname.disabled = user.role === "admin";
            profileNicknameHint.textContent = user.role === "admin" ? "管理员昵称固定为 pyy。" : "";
            profileError.textContent = "";
            profileSaveButton.disabled = false;
            profileModal.hidden = false;
            document.body.classList.add("profile-modal-open");
            (profileNickname.disabled ? profileAvatarUpload : profileNickname).focus();
        }

        function closeProfileModal() {
            profileModal.hidden = true;
            document.body.classList.remove("profile-modal-open");
        }

        profileAvatarUpload.addEventListener("change", function () {
            const file = profileAvatarUpload.files && profileAvatarUpload.files[0];
            if (!file) return;
            if (!file.type.startsWith("image/")) {
                profileAvatarUpload.value = "";
                profileError.textContent = "请选择有效的图片文件。";
                return;
            }
            if (file.size > 2 * 1024 * 1024) {
                profileAvatarUpload.value = "";
                profileError.textContent = "图片不能超过 2 MB，请压缩后重试。";
                return;
            }

            const reader = new FileReader();
            profileSaveButton.disabled = true;
            profileError.textContent = "正在读取图片……";
            reader.addEventListener("load", function () {
                pendingAvatarData = String(reader.result);
                profileAvatarPreview.src = pendingAvatarData;
                profileError.textContent = "";
                profileSaveButton.disabled = false;
            });
            reader.addEventListener("error", function () {
                profileError.textContent = "图片读取失败，请重新选择。";
                profileSaveButton.disabled = false;
            });
            reader.readAsDataURL(file);
        });

        profileForm.addEventListener("submit", function (event) {
            event.preventDefault();
            if (profileSaveButton.disabled) {
                profileError.textContent = "请等待图片读取完成。";
                return;
            }
            try {
                const updatedUser = window.dataService.updateCurrentUser({
                    nickname: profileNickname.value,
                    avatar: pendingAvatarData
                });
                renderUser(updatedUser);
                closeProfileModal();
            } catch (error) {
                profileError.textContent = error.message;
            }
        });
        profileModal.querySelector(".profile-modal-close").addEventListener("click", closeProfileModal);
        profileModal.addEventListener("click", function (event) {
            if (event.target === profileModal) closeProfileModal();
        });

        function logout() {
            const isWorkerPage = /\/worker-[^/]+\.html$/i.test(window.location.pathname);
            window.dataService.logoutAndRedirect(isWorkerPage ? "worker-index.html" : "index.html");
        }

        function switchPanel(panelName) {
            const showLoginPanel = panelName === "login";
            loginTab.classList.toggle("active", showLoginPanel);
            registerTab.classList.toggle("active", !showLoginPanel);
            loginTab.setAttribute("aria-selected", String(showLoginPanel));
            registerTab.setAttribute("aria-selected", String(!showLoginPanel));
            loginPanel.classList.toggle("active", showLoginPanel);
            registerPanel.classList.toggle("active", !showLoginPanel);
            loginPanel.hidden = !showLoginPanel;
            registerPanel.hidden = showLoginPanel;
            setMessage(loginError, "", false);
            setMessage(registerError, "", false);

            window.requestAnimationFrame(function () {
                (showLoginPanel ? loginPhone : registerPhone).focus();
            });
        }

        function showModal() {
            renderUser(null);
            modal.hidden = false;
            document.body.classList.add("login-locked");
            switchPanel("login");
        }

        function hideModal() {
            modal.hidden = true;
            document.body.classList.remove("login-locked");
        }

        function normalizeNumberInput(input, maxLength) {
            input.value = input.value.replace(/\D/g, "").slice(0, maxLength);
        }

        function startCodeCountdown(phoneInput, button, messageElement) {
            if (!PHONE_PATTERN.test(phoneInput.value.trim())) {
                setMessage(messageElement, "请先输入正确的 11 位手机号", false);
                phoneInput.focus();
                return;
            }

            let seconds = 60;
            button.disabled = true;
            setMessage(messageElement, "验证码已发送（演示环境可输入任意验证码）", true);
            button.textContent = seconds + " 秒后重试";

            const timer = window.setInterval(function () {
                seconds -= 1;
                button.textContent = seconds + " 秒后重试";
                if (seconds <= 0) {
                    window.clearInterval(timer);
                    button.disabled = false;
                    button.textContent = "获取验证码";
                }
            }, 1000);
        }

        function previewAvatar(file) {
            if (!file) {
                avatarData = "";
                avatarPreview.textContent = "👤";
                return;
            }

            if (!file.type.startsWith("image/")) {
                registerAvatar.value = "";
                setMessage(registerError, "请选择图片文件", false);
                return;
            }

            const reader = new FileReader();
            reader.addEventListener("load", function () {
                avatarData = String(reader.result);
                const image = document.createElement("img");
                image.src = avatarData;
                image.alt = "新头像预览";
                avatarPreview.innerHTML = "";
                avatarPreview.appendChild(image);
                setMessage(registerError, "", false);
            });
            reader.addEventListener("error", function () {
                avatarData = "";
                setMessage(registerError, "头像读取失败，请重新选择", false);
            });
            reader.readAsDataURL(file);
        }

        function register() {
            const phone = registerPhone.value.trim();
            const code = registerCode.value.trim();
            const nickname = registerNickname.value.trim();
            const password = registerPassword.value;
            const selectedRole = registerPanel.querySelector('input[name="registerRole"]:checked');
            const role = selectedRole ? selectedRole.value : "employer";

            if (!phone || !code || !nickname) {
                setMessage(registerError, "请完整填写手机号、验证码和昵称", false);
                return;
            }
            if (!PHONE_PATTERN.test(phone)) {
                setMessage(registerError, "请输入正确的 11 位手机号", false);
                registerPhone.focus();
                return;
            }
            if (!PASSWORD_PATTERN.test(password)) {
                setMessage(registerError, "密码不能为空，且必须为 6 位纯数字！", false);
                registerPassword.focus();
                return;
            }

            const users = getRegisteredUsers();
            if (users.some(function (user) { return user.phone === phone; })) {
                setMessage(registerError, "该手机号已注册，请直接登录", false);
                return;
            }

            const user = {
                phone: phone,
                nickname: nickname,
                avatar: avatarData || window.generateAvatar(nickname),
                password: password,
                role: role
            };
            users.push(user);

            try {
                localStorage.setItem(USERS_KEY, JSON.stringify(users));
                const serviceUsers = readJson("feedbackSystem.users", []);
                if (Array.isArray(serviceUsers)) {
                    const serviceIndex = serviceUsers.findIndex(function (item) { return item && item.phone === phone; });
                    if (serviceIndex === -1) serviceUsers.push(Object.assign({}, user));
                    else serviceUsers[serviceIndex] = Object.assign({}, serviceUsers[serviceIndex], user);
                    localStorage.setItem("feedbackSystem.users", JSON.stringify(serviceUsers));
                }
            } catch (error) {
                setMessage(registerError, "头像文件过大，无法保存，请选择较小的图片", false);
                return;
            }

            loginPhone.value = phone;
            registerPhone.value = "";
            registerCode.value = "";
            registerNickname.value = "";
            registerPassword.value = "";
            registerAvatar.value = "";
            avatarData = "";
            avatarPreview.textContent = "👤";
            switchPanel("login");
            setMessage(loginError, "注册成功，请使用 6 位数字密码登录", true);
        }

        function login() {
            const phone = loginPhone.value.trim();
            const code = loginCode.value.trim();
            const password = loginPassword.value;

            if (!phone || !password) {
                setMessage(loginError, "密码不能为空，且必须为 6 位纯数字！", false);
                return;
            }
            if (!PHONE_PATTERN.test(phone)) {
                setMessage(loginError, "请输入正确的 11 位手机号", false);
                loginPhone.focus();
                return;
            }
            if (!PASSWORD_PATTERN.test(password)) {
                setMessage(loginError, "密码不能为空，且必须为 6 位纯数字！", false);
                loginPassword.focus();
                return;
            }

            const registeredUser = getRegisteredUsers().find(function (item) {
                return item.phone === phone;
            });

            if (!registeredUser && phone !== ADMIN_PHONE) {
                setMessage(loginError, "该手机号未注册，请先注册", false);
                return;
            }
            if (registeredUser && registeredUser.password !== password) {
                setMessage(loginError, "密码不正确", false);
                loginPassword.focus();
                return;
            }

            const serviceUser = window.dataService.login(phone);
            const user = phone === ADMIN_PHONE
                ? Object.assign({}, serviceUser, {
                    avatar: serviceUser.avatar || window.generateAvatar(serviceUser.nickname)
                })
                : Object.assign({}, registeredUser, { role: registeredUser.role || "employer" });

            // dataService 与旧登录状态共用 currentUser；写入完整昵称、头像和角色。
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
            localStorage.setItem("role", user.role);
            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("userInfo");
            renderUser(user);
            setMessage(loginError, "", false);
            hideModal();
            if (user.role === "admin" || user.phone === ADMIN_PHONE) {
                window.location.href = "admin-dashboard.html";
            } else if (user.role === "worker") {
                window.location.href = "worker-index.html";
            } else {
                window.location.href = "index.html";
            }
        }

        loginTab.addEventListener("click", function () { switchPanel("login"); });
        registerTab.addEventListener("click", function () { switchPanel("register"); });
        loginPhone.addEventListener("input", function () { normalizeNumberInput(loginPhone, 11); });
        loginCode.addEventListener("input", function () { normalizeNumberInput(loginCode, 6); });
        registerPhone.addEventListener("input", function () { normalizeNumberInput(registerPhone, 11); });
        registerCode.addEventListener("input", function () { normalizeNumberInput(registerCode, 6); });
        registerAvatar.addEventListener("change", function () { previewAvatar(registerAvatar.files[0]); });
        loginGetCode.addEventListener("click", function () { startCodeCountdown(loginPhone, loginGetCode, loginError); });
        registerGetCode.addEventListener("click", function () { startCodeCountdown(registerPhone, registerGetCode, registerError); });
        loginButton.addEventListener("click", login);
        registerButton.addEventListener("click", register);
        modal.addEventListener("click", function (event) { event.stopPropagation(); });
        document.addEventListener("click", function (event) {
            const profileButton = event.target.closest(".profile-button");
            if (profileButton) {
                event.preventDefault();
                event.stopPropagation();
                openProfileModal();
                return;
            }

            const logoutButton = event.target.closest(".logout-button");
            if (logoutButton) {
                event.preventDefault();
                event.stopPropagation();
                logout();
            }
        });
        document.addEventListener("keydown", function (event) {
            if (modal.hidden) return;
            if (event.key === "Escape") event.preventDefault();
            if (event.key === "Enter") {
                if (loginPanel.hidden) register();
                else login();
            }
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && !profileModal.hidden) closeProfileModal();
        });
        let currentUser = readJson(CURRENT_USER_KEY, null);
        if (currentUser && currentUser.phone && currentUser.nickname) {
            // 兼容升级前已登录但尚无 role 字段的旧会话。
            const serviceUser = window.dataService.login(currentUser.phone);
            currentUser = currentUser.phone === ADMIN_PHONE
                ? Object.assign({}, serviceUser, {
                    avatar: currentUser.avatar || window.generateAvatar(serviceUser.nickname)
                })
                : Object.assign({}, currentUser, {
                    role: (getRegisteredUsers().find(function (user) { return user.phone === currentUser.phone; }) || {}).role || currentUser.role || "employer"
                });
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
            localStorage.setItem("role", currentUser.role);
            renderUser(currentUser);
            updateRoleBasedNavigation(currentUser);
            hideModal();
        } else {
            localStorage.removeItem(CURRENT_USER_KEY);
            localStorage.removeItem("role");
            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("userInfo");
            updateRoleBasedNavigation(null);
            showModal();
        }
    });
})();
