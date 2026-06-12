const state = {
    token: localStorage.getItem("taskmanager.token") || "",
    email: localStorage.getItem("taskmanager.email") || "",
    tasks: [],
    editingTaskId: null
};

const elements = {
    stages: document.querySelectorAll(".stage"),
    startBtn: document.querySelector("#startBtn"),
    registerForm: document.querySelector("#registerForm"),
    loginForm: document.querySelector("#loginForm"),
    taskForm: document.querySelector("#taskForm"),
    taskList: document.querySelector("#taskList"),
    tasksEmpty: document.querySelector("#tasksEmpty"),
    sessionStatus: document.querySelector("#sessionStatus"),
    logoutBtn: document.querySelector("#logoutBtn"),
    refreshBtn: document.querySelector("#refreshBtn"),
    cancelEditBtn: document.querySelector("#cancelEditBtn"),
    toast: document.querySelector("#toast"),
    navButtons: document.querySelectorAll("[data-nav]")
};

let toastTimer;

elements.startBtn.addEventListener("click", () => showStage("register"));
elements.registerForm.addEventListener("submit", onRegister);
elements.loginForm.addEventListener("submit", onLogin);
elements.taskForm.addEventListener("submit", onSaveTask);
elements.logoutBtn.addEventListener("click", onLogout);
elements.refreshBtn.addEventListener("click", () => loadTasks(true));
elements.cancelEditBtn.addEventListener("click", resetTaskForm);
elements.navButtons.forEach((button) => {
    button.addEventListener("click", () => showStage(button.dataset.nav));
});

if (state.token && state.email) {
    showStage("tasks");
    refreshSession();
    loadTasks(false);
} else {
    showStage("welcome");
}

async function onRegister(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
        email: String(formData.get("email") || "").trim(),
        password: formData.get("password")
    };

    if (!payload.email || !payload.password) {
        showToast("Email and password are required.");
        return;
    }

    try {
        await request("/users/register", {
            method: "POST",
            body: JSON.stringify(payload)
        });
        form.reset();
        elements.loginForm.elements.email.value = payload.email;
        showStage("login");
        showToast("Account created. Login to continue.");
    } catch (error) {
        showToast(error.message);
    }
}

async function onLogin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
        email: String(formData.get("email") || "").trim(),
        password: formData.get("password")
    };

    try {
        const response = await request("/auth/login", {
            method: "POST",
            body: JSON.stringify(payload)
        });
        state.token = response.token;
        state.email = payload.email;
        localStorage.setItem("taskmanager.token", state.token);
        localStorage.setItem("taskmanager.email", state.email);
        form.reset();
        refreshSession();
        showStage("tasks");
        await loadTasks(false);
        showToast("Login successful.");
    } catch (error) {
        showToast(error.message || "Invalid email or password.");
    }
}

async function onSaveTask(event) {
    event.preventDefault();
    if (!state.token) {
        showToast("Login first.");
        showStage("login");
        return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const taskId = formData.get("id");
    const payload = {
        title: String(formData.get("title") || "").trim(),
        description: String(formData.get("description") || "").trim(),
        status: formData.get("status"),
        priority: formData.get("priority")
    };

    try {
        if (taskId) {
            await request(`/tasks/${taskId}`, {
                method: "PUT",
                body: JSON.stringify(payload),
                auth: true
            });
            showToast("Task updated.");
        } else {
            await request("/tasks", {
                method: "POST",
                body: JSON.stringify(payload),
                auth: true
            });
            showToast("Task created.");
        }
        resetTaskForm();
        await loadTasks(false);
    } catch (error) {
        showToast(error.message);
    }
}

function onLogout() {
    state.token = "";
    state.email = "";
    state.tasks = [];
    state.editingTaskId = null;
    localStorage.removeItem("taskmanager.token");
    localStorage.removeItem("taskmanager.email");
    resetTaskForm();
    renderTasks();
    refreshSession();
    elements.loginForm.reset();
    showStage("login");
    showToast("Logged out.");
}

async function loadTasks(showFeedback) {
    if (!state.token) {
        state.tasks = [];
        renderTasks();
        return;
    }

    try {
        state.tasks = await request("/tasks", { auth: true });
        renderTasks();
        if (showFeedback) {
            showToast("Tasks refreshed.");
        }
    } catch (error) {
        if (error.status === 401) {
            onLogout();
            showToast("Session expired. Login again.");
            return;
        }
        showToast(error.message);
    }
}

function renderTasks() {
    elements.taskList.innerHTML = "";

    if (state.tasks.length === 0) {
        elements.tasksEmpty.hidden = false;
        return;
    }

    elements.tasksEmpty.hidden = true;

    state.tasks.forEach((task) => {
        const article = document.createElement("article");
        article.className = "task-card";
        article.innerHTML = `
            <div>
                <h4>${escapeHtml(task.title)}</h4>
                <p>${escapeHtml(task.description)}</p>
            </div>
            <div class="badge-row">
                <span class="badge">${escapeHtml(task.status || "UNSET")}</span>
                <span class="badge">${escapeHtml(task.priority || "UNSET")}</span>
            </div>
            <div class="task-actions">
                <button type="button" class="secondary-action" data-action="edit">Edit</button>
                <button type="button" class="secondary-action" data-action="delete">Delete</button>
            </div>
        `;
        article.querySelector('[data-action="edit"]').addEventListener("click", () => startEdit(task));
        article.querySelector('[data-action="delete"]').addEventListener("click", () => deleteTask(task.id));
        elements.taskList.appendChild(article);
    });
}

function startEdit(task) {
    const form = elements.taskForm;
    form.elements.id.value = task.id;
    form.elements.title.value = task.title || "";
    form.elements.description.value = task.description || "";
    form.elements.status.value = task.status || "TODO";
    form.elements.priority.value = task.priority || "LOW";
    state.editingTaskId = task.id;
    elements.cancelEditBtn.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteTask(taskId) {
    if (!confirm("Delete this task?")) {
        return;
    }

    try {
        await request(`/tasks/${taskId}`, {
            method: "DELETE",
            auth: true
        });
        if (String(state.editingTaskId) === String(taskId)) {
            resetTaskForm();
        }
        await loadTasks(false);
        showToast("Task deleted.");
    } catch (error) {
        showToast(error.message);
    }
}

function resetTaskForm() {
    elements.taskForm.reset();
    elements.taskForm.elements.id.value = "";
    elements.taskForm.elements.status.value = "TODO";
    elements.taskForm.elements.priority.value = "LOW";
    state.editingTaskId = null;
    elements.cancelEditBtn.hidden = true;
}

function refreshSession() {
    elements.sessionStatus.textContent = state.email
        ? `Signed in as ${state.email}`
        : "Not signed in";
}

function showStage(name) {
    elements.stages.forEach((stage) => {
        stage.classList.toggle("is-active", stage.dataset.stage === name);
    });
}

async function request(url, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (options.auth && state.token) {
        headers.Authorization = `Bearer ${state.token}`;
    }

    const response = await fetch(url, {
        method: options.method || "GET",
        headers,
        body: options.body
    });

    const contentType = response.headers.get("content-type") || "";
    let data = null;

    if (contentType.includes("application/json")) {
        try {
            data = await response.json();
        } catch {
            data = null;
        }
    } else {
        const text = await response.text();
        data = text ? { error: text } : null;
    }

    if (!response.ok) {
        const message = extractErrorMessage(data) || `Request failed with status ${response.status}`;
        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return data;
}

function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        elements.toast.hidden = true;
    }, 2800);
}

function extractErrorMessage(data) {
    if (!data) {
        return "";
    }

    if (typeof data.message === "string" && data.message.trim()) {
        return data.message;
    }

    if (typeof data.error === "string" && data.error.trim()) {
        return data.error;
    }

    if (typeof data === "object") {
        const messages = Object.values(data)
            .filter((value) => typeof value === "string" && value.trim());
        if (messages.length > 0) {
            return messages.join(", ");
        }
    }

    return "";
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
