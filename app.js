/* ==========================================================================
   AegisPen JavaScript - Core Application, Router, Scanners, and Theme System
   ========================================================================== */

// --- Global Application State ---
const state = {
    user: {
        name: "Vishwajeet S.",
        email: "admin@aegis.com",
        role: "SecOps Lead Auditor",
        isLoggedIn: false
    },
    theme: {
        mode: "dark", // 'dark' | 'light'
        useSystem: false
    },
    activeView: "dashboard",
    logs: [
        { id: "LOG-3091", target: "https://threat-payload-example.com", category: "URL Scan", severity: "High", status: "Open", date: "2026-07-08 10:24:12" },
        { id: "LOG-3090", target: "104.244.42.1", category: "Port Probe", severity: "Medium", status: "Mitigated", date: "2026-07-08 09:12:45" },
        { id: "LOG-3089", target: "secure-banking-node.in", category: "SSL Check", severity: "Low", status: "Closed", date: "2026-07-07 16:45:00" },
        { id: "LOG-3088", target: "https://aegis-vulnerable-node.com/api/items?id=", category: "SQLi Check", severity: "Critical", status: "Open", date: "2026-07-07 14:32:19" },
        { id: "LOG-3087", target: "https://e-commerce-portal.in/search", category: "XSS Check", severity: "Medium", status: "Open", date: "2026-07-06 11:20:05" },
        { id: "LOG-3086", target: "government-records-portal.gov.in", category: "Headers Check", severity: "High", status: "Open", date: "2026-07-05 08:05:44" }
    ],
    workers: [
        { name: "AP-Node-01 (India Core)", ip: "103.45.2.14", load: "34%", status: "Active" },
        { name: "AP-Node-02 (Singapore Relay)", ip: "172.56.89.2", load: "12%", status: "Active" },
        { name: "AP-Node-03 (Backup Mirror)", ip: "192.168.10.15", load: "0%", status: "Standby" }
    ],
    charts: {
        trends: null,
        severity: null
    }
};

// --- Theme Colors Map (matching styles.css variables) ---
const themeColors = {
    dark: {
        bgCard: "#1E293B",
        text: "#F8FAFC",
        textMuted: "#94A3B8",
        border: "rgba(255, 255, 255, 0.08)",
        primary: "#00E5FF",
        success: "#22C55E",
        warning: "#FACC15",
        danger: "#EF4444"
    },
    light: {
        bgCard: "#FFFFFF",
        text: "#111827",
        textMuted: "#64748B",
        border: "rgba(0, 0, 0, 0.08)",
        primary: "#0891B2",
        success: "#16A34A",
        warning: "#EAB308",
        danger: "#DC2626"
    }
};

// --- Initialization ---
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    setupAuthListeners();
    setupNavigation();
    setupRippleEffect();
    setupScanners();
    setupAdminControls();
    
    // Check if user is already logged in (simulated auth check)
    const savedSession = localStorage.getItem("aegis-session");
    if (savedSession) {
        const sessionData = JSON.parse(savedSession);
        state.user.name = sessionData.name;
        state.user.email = sessionData.email;
        loginUser();
    }
});

// ==========================================================================
// Theme Management Engine (Light / Dark / System Sync)
// ==========================================================================

function initTheme() {
    // Load preferences from Local Storage
    const savedTheme = localStorage.getItem("aegis-theme");
    const savedSystemTheme = localStorage.getItem("aegis-use-system-theme");
    
    state.theme.useSystem = savedSystemTheme === "true";
    
    if (savedTheme) {
        state.theme.mode = savedTheme;
    } else {
        // Detect system theme on first visit
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        state.theme.mode = prefersDark ? "dark" : "light";
    }

    // Apply active theme
    applyTheme();

    // Listen to device system theme changes
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
        if (state.theme.useSystem) {
            state.theme.mode = e.matches ? "dark" : "light";
            applyTheme();
            updatePreferencesUI();
        }
    });

    // Theme Toggle navbar button listener
    document.getElementById("btn-theme-toggle").addEventListener("click", () => {
        state.theme.useSystem = false; // Override system theme when toggled manually
        state.theme.mode = state.theme.mode === "dark" ? "light" : "dark";
        saveThemePreferences();
        applyTheme();
        updatePreferencesUI();
        showToast("Theme Updated", `Switched to ${state.theme.mode === "dark" ? "Dark" : "Light"} theme mode`, "info");
    });
}

function applyTheme() {
    const body = document.body;
    const btnToggle = document.getElementById("btn-theme-toggle");
    const sunIcon = btnToggle.querySelector(".sun-icon");
    const moonIcon = btnToggle.querySelector(".moon-icon");

    if (state.theme.mode === "dark") {
        body.classList.remove("light-theme");
        body.classList.add("dark-theme");
        sunIcon.style.display = "block";
        moonIcon.style.display = "none";
    } else {
        body.classList.remove("dark-theme");
        body.classList.add("light-theme");
        sunIcon.style.display = "none";
        moonIcon.style.display = "block";
    }

    // Update charts to reflect new theme styling if they are loaded
    updateChartTheme();
}

function saveThemePreferences() {
    localStorage.setItem("aegis-theme", state.theme.mode);
    localStorage.setItem("aegis-use-system-theme", state.theme.useSystem.toString());
}

function updatePreferencesUI() {
    const select = document.getElementById("pref-theme-select");
    const checkbox = document.getElementById("pref-system-theme-checkbox");
    
    if (select) select.value = state.theme.mode;
    if (checkbox) checkbox.checked = state.theme.useSystem;
}

// ==========================================================================
// Authentication Flow & Sessions
// ==========================================================================

function setupAuthListeners() {
    // Navigate between Auth Views
    document.getElementById("link-forgot-pass").addEventListener("click", (e) => {
        e.preventDefault();
        switchAuthView("forgot");
    });
    
    document.getElementById("link-signup").addEventListener("click", (e) => {
        e.preventDefault();
        switchAuthView("signup");
    });
    
    document.getElementById("link-login-from-signup").addEventListener("click", (e) => {
        e.preventDefault();
        switchAuthView("login");
    });

    document.getElementById("link-login-from-forgot").addEventListener("click", (e) => {
        e.preventDefault();
        switchAuthView("login");
    });

    // Form Submit Handlers
    document.getElementById("form-login").addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("login-email").value;
        const pass = document.getElementById("login-password").value;
        
        // Mock Verification
        if (email === "admin@aegis.com" && pass === "admin123") {
            state.user.name = "Vishwajeet S.";
            state.user.email = email;
            loginUser();
        } else {
            showToast("Login Failed", "Invalid auditor email credentials or access key", "danger");
        }
    });

    document.getElementById("form-signup").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("signup-name").value;
        const email = document.getElementById("signup-email").value;
        const pass = document.getElementById("signup-password").value;
        const confirm = document.getElementById("signup-confirm-password").value;

        if (pass !== confirm) {
            showToast("Registry Failure", "Access keys confirmation mismatch", "danger");
            return;
        }

        // Register new simulated user
        state.user.name = name;
        state.user.email = email;
        loginUser();
        showToast("Account Created", "Successfully enrolled into auditing node list", "success");
    });

    document.getElementById("form-forgot").addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("forgot-email").value;
        showToast("Reset Transmitted", `Access verification guidelines transmitted to ${email}`, "success");
        switchAuthView("login");
    });
}

function switchAuthView(view) {
    const login = document.getElementById("view-login");
    const signup = document.getElementById("view-signup");
    const forgot = document.getElementById("view-forgot");
    
    login.style.display = "none";
    signup.style.display = "none";
    forgot.style.display = "none";
    
    if (view === "login") login.style.display = "block";
    else if (view === "signup") signup.style.display = "block";
    else if (view === "forgot") forgot.style.display = "block";
}

function loginUser() {
    state.user.isLoggedIn = true;
    
    // Save Session to Local Storage
    localStorage.setItem("aegis-session", JSON.stringify({
        name: state.user.name,
        email: state.user.email
    }));
    
    // Hide auth wrappers, display workspace wrapper
    document.getElementById("auth-wrapper").style.display = "none";
    document.getElementById("app-wrapper").style.display = "flex";
    
    // Update header profile display
    updateProfileDisplay();
    
    // Launch dashboard default state
    switchView("dashboard");
    showToast("SecOps Session Opened", `Welcome, Auditor ${state.user.name}`, "success");
}

function logoutUser() {
    state.user.isLoggedIn = false;
    localStorage.removeItem("aegis-session");
    
    // Hide App workspace, show login auth wrapper
    document.getElementById("app-wrapper").style.display = "none";
    document.getElementById("auth-wrapper").style.display = "flex";
    switchAuthView("login");
    
    showToast("Workspace Closed", "Audit session deactivated successfully", "warning");
}

function updateProfileDisplay() {
    // Sidebar User
    document.getElementById("sidebar-user-name").textContent = state.user.name;
    // Navbar User
    const nameNode = document.getElementById("profile-menu-trigger").querySelector("span");
    if (nameNode) {
        nameNode.textContent = state.user.name.split(" ")[0];
    }
    // Profile view inputs
    const pName = document.getElementById("profile-name");
    const pEmail = document.getElementById("profile-email");
    if (pName) pName.value = state.user.name;
    if (pEmail) pEmail.value = state.user.email;
    
    updatePreferencesUI();
}

// ==========================================================================
// SPA Router & Navigation Systems
// ==========================================================================

function setupNavigation() {
    // Sidebar Link Switching
    const links = document.querySelectorAll(".sidebar-nav .nav-link");
    links.forEach(link => {
        link.addEventListener("click", () => {
            links.forEach(l => l.classList.remove("active"));
            link.classList.add("active");
            
            const targetView = link.getAttribute("data-view");
            switchView(targetView);
        });
    });

    // Dashboard quick scan button triggers unified-scanner redirect and execution
    const btnQuickScan = document.getElementById("btn-quick-audit");
    if (btnQuickScan) {
        btnQuickScan.addEventListener("click", () => {
            setLinkActive("unified-scanner");
            switchView("unified-scanner");
            // Auto run scan with standard settings
            setTimeout(() => {
                const startBtn = document.getElementById("btn-start-unified-scan");
                if (startBtn && !startBtn.disabled) {
                    startBtn.click();
                }
            }, 300);
        });
    }

    // Navbar dropdown trigger
    const trigger = document.getElementById("profile-menu-trigger");
    const dropOverlay = document.getElementById("dropdown-profile-menu");
    
    trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        dropOverlay.classList.toggle("active");
    });

    // Dropdown link bindings
    document.getElementById("drop-link-profile").addEventListener("click", (e) => {
        e.preventDefault();
        dropOverlay.classList.remove("active");
        setLinkActive("profile");
        switchView("profile");
    });

    document.getElementById("drop-link-pref").addEventListener("click", (e) => {
        e.preventDefault();
        dropOverlay.classList.remove("active");
        setLinkActive("profile");
        switchView("profile");
    });

    document.getElementById("drop-link-logout").addEventListener("click", (e) => {
        e.preventDefault();
        dropOverlay.classList.remove("active");
        logoutUser();
    });

    // Close dropdown on viewport click
    document.addEventListener("click", () => {
        dropOverlay.classList.remove("active");
    });

    // Mobile Navigation Drawer Toggle
    const mobMenuBtn = document.getElementById("menu-toggle-btn");
    const sidebar = document.getElementById("sidebar");
    
    mobMenuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        sidebar.classList.toggle("mobile-active");
    });

    document.addEventListener("click", (e) => {
        if (!sidebar.contains(e.target) && e.target !== mobMenuBtn) {
            sidebar.classList.remove("mobile-active");
        }
    });
}

function setLinkActive(view) {
    const links = document.querySelectorAll(".sidebar-nav .nav-link");
    links.forEach(link => {
        link.classList.remove("active");
        if (link.getAttribute("data-view") === view) {
            link.classList.add("active");
        }
    });
}

function switchView(viewName) {
    state.activeView = viewName;
    
    // Update Navbar view title text
    const titleNode = document.getElementById("navbar-view-title");
    titleNode.textContent = viewName.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    
    // Hide all view screens, show current target
    const views = document.querySelectorAll(".app-view");
    views.forEach(view => {
        view.classList.remove("active");
    });
    
    const targetViewNode = document.getElementById(`view-content-${viewName}`);
    if (targetViewNode) {
        targetViewNode.classList.add("active");
    }

    // Trigger specific page view loaders
    if (viewName === "dashboard") {
        initDashboard();
    } else if (viewName === "reports") {
        loadReportsTable();
    } else if (viewName === "admin") {
        loadAdminTable();
    }
}

// ==========================================================================
// Dashboard telemetry & Chart loaders
// ==========================================================================

function initDashboard() {
    loadDashboardTable();
    initCharts();
}

function loadDashboardTable() {
    const tbody = document.getElementById("dashboard-recent-table").querySelector("tbody");
    tbody.innerHTML = "";
    
    // Display top 4 threat logs
    state.logs.slice(0, 4).forEach(log => {
        const severityClass = getSeverityBadgeClass(log.severity);
        const statusClass = log.status === "Mitigated" || log.status === "Closed" ? "badge-success" : "badge-danger";
        
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code style="font-family: var(--font-mono); color: var(--primary);">${log.target}</code></td>
            <td><strong>${log.category}</strong></td>
            <td><span class="badge ${severityClass}">${log.severity}</span></td>
            <td><small style="color: var(--text-muted);">${log.date}</small></td>
            <td><span class="badge ${statusClass}">${log.status}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

function getSeverityBadgeClass(severity) {
    switch (severity.toLowerCase()) {
        case "critical": return "badge-danger";
        case "high": return "badge-danger";
        case "medium": return "badge-warning";
        case "low": return "badge-info";
        default: return "badge-info";
    }
}

function initCharts() {
    const isDark = state.theme.mode === "dark";
    const colors = themeColors[state.theme.mode];
    
    // Chart 1: Vulnerability Trends
    const trendsCtx = document.getElementById("chart-trends").getContext("2d");
    if (state.charts.trends) {
        state.charts.trends.destroy();
    }
    
    // Aggregate data dynamically from state.logs
    const criticals = state.logs.filter(l => l.severity === "Critical").length;
    const highs = state.logs.filter(l => l.severity === "High").length;
    const mediums = state.logs.filter(l => l.severity === "Medium").length;
    const lows = state.logs.filter(l => l.severity === "Low").length;

    state.charts.trends = new Chart(trendsCtx, {
        type: "line",
        data: {
            labels: ["Jul 2", "Jul 3", "Jul 4", "Jul 5", "Jul 6", "Jul 7", "Jul 8"],
            datasets: [
                {
                    label: "Scans Running",
                    data: [12, 19, 15, 8, 22, 28, state.logs.length + 15],
                    borderColor: colors.primary,
                    backgroundColor: "rgba(0, 229, 255, 0.08)",
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true
                },
                {
                    label: "Threats Found",
                    data: [2, 5, 1, 0, 8, 4, state.logs.filter(l => l.status === "Open").length],
                    borderColor: colors.danger,
                    backgroundColor: "rgba(239, 68, 68, 0.05)",
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: colors.text,
                        font: { family: "Outfit", size: 12 }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: colors.border },
                    ticks: { color: colors.textMuted, font: { family: "Outfit" } }
                },
                y: {
                    grid: { color: colors.border },
                    ticks: { color: colors.textMuted, font: { family: "Outfit" } }
                }
            }
        }
    });

    // Chart 2: Threat Severities
    const severityCtx = document.getElementById("chart-severity").getContext("2d");
    if (state.charts.severity) {
        state.charts.severity.destroy();
    }

    state.charts.severity = new Chart(severityCtx, {
        type: "doughnut",
        data: {
            labels: ["Critical", "High", "Medium", "Low"],
            datasets: [{
                data: [criticals || 5, highs || 12, mediums || 14, lows || 6],
                backgroundColor: [
                    colors.danger,
                    "#FF6B6B",
                    colors.warning,
                    colors.primary
                ],
                borderWidth: isDark ? 2 : 1,
                borderColor: colors.bgCard
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: colors.text,
                        font: { family: "Outfit", size: 12 }
                    }
                }
            }
        }
    });
}

function updateChartTheme() {
    if (!state.charts.trends || !state.charts.severity) return;
    
    const colors = themeColors[state.theme.mode];
    const isDark = state.theme.mode === "dark";

    // Update Trends Line Chart
    state.charts.trends.options.plugins.legend.labels.color = colors.text;
    state.charts.trends.options.scales.x.grid.color = colors.border;
    state.charts.trends.options.scales.x.ticks.color = colors.textMuted;
    state.charts.trends.options.scales.y.grid.color = colors.border;
    state.charts.trends.options.scales.y.ticks.color = colors.textMuted;
    
    state.charts.trends.data.datasets[0].borderColor = colors.primary;
    state.charts.trends.data.datasets[1].borderColor = colors.danger;
    state.charts.trends.update();

    // Update Severity Doughnut Chart
    state.charts.severity.options.plugins.legend.labels.color = colors.text;
    state.charts.severity.data.datasets[0].borderColor = colors.bgCard;
    state.charts.severity.data.datasets[0].borderWidth = isDark ? 2 : 1;
    state.charts.severity.data.datasets[0].backgroundColor[0] = colors.danger;
    state.charts.severity.data.datasets[0].backgroundColor[2] = colors.warning;
    state.charts.severity.data.datasets[0].backgroundColor[3] = colors.primary;
    state.charts.severity.update();
}

// ==========================================================================
// Unified Pentest Scanner Suite Logic Controls
// ==========================================================================

function setupScanners() {
    const formUnified = document.getElementById("form-unified-scan");
    const consoleOutput = document.getElementById("unified-console-output");

    if (!formUnified) return;

    formUnified.addEventListener("submit", async () => {
        const target = document.getElementById("unified-target-input").value;
        const submitBtn = document.getElementById("btn-start-unified-scan");
        const progressContainer = document.getElementById("unified-progress-container");
        const progressFill = document.getElementById("unified-progress-fill");
        const progressStatus = document.getElementById("unified-progress-status");
        const progressPercent = document.getElementById("unified-progress-percent");

        // Scan Configuration Options
        const checkUrl = document.getElementById("check-vector-url").checked;
        const checkPort = document.getElementById("check-vector-port").checked;
        const checkSsl = document.getElementById("check-vector-ssl").checked;
        const checkSqli = document.getElementById("check-vector-sqli").checked;
        const checkXss = document.getElementById("check-vector-xss").checked;
        const checkHeaders = document.getElementById("check-vector-headers").checked;

        const selectedVectors = [];
        if (checkUrl) selectedVectors.push({ key: "url", name: "URL Phishing Analyzer" });
        if (checkPort) selectedVectors.push({ key: "port", name: "Port Socket Prober" });
        if (checkSsl) selectedVectors.push({ key: "ssl", name: "SSL Handshake Checker" });
        if (checkSqli) selectedVectors.push({ key: "sqli", name: "SQL Injection Fuzzer" });
        if (checkXss) selectedVectors.push({ key: "xss", name: "XSS Reflection Auditor" });
        if (checkHeaders) selectedVectors.push({ key: "headers", name: "HTTP Protection Headers" });

        if (selectedVectors.length === 0) {
            showToast("Selection Error", "Please check at least one vulnerability vector to test.", "warning");
            return;
        }

        // Reset UI Configurations
        submitBtn.disabled = true;
        progressContainer.style.display = "block";
        progressFill.style.width = "0%";
        progressPercent.textContent = "0%";
        consoleOutput.textContent = ``;

        logToConsole(consoleOutput, `[+] ====================================================`);
        logToConsole(consoleOutput, `[+] AEGISPEN INTEGRATED AUDIT SUITE STARTING`);
        logToConsole(consoleOutput, `[+] TARGET HOST: ${target}`);
        logToConsole(consoleOutput, `[+] ACTIVE ENGINE WORKER: AP-Node-01 (India Core)`);
        logToConsole(consoleOutput, `[+] SECTOR LOAD LIMIT: 4 concurrent scan slots`);
        logToConsole(consoleOutput, `[+] ====================================================`);

        // Initialize status table badges
        const keys = ["url", "port", "ssl", "sqli", "xss", "headers"];
        keys.forEach(k => {
            const statusCell = document.getElementById(`status-vector-${k}`);
            const findingCell = document.getElementById(`finding-vector-${k}`);
            
            const isChecked = selectedVectors.some(v => v.key === k);
            if (isChecked) {
                statusCell.className = "badge badge-info";
                statusCell.textContent = "Pending";
                statusCell.style.backgroundColor = "";
                statusCell.style.color = "";
                findingCell.textContent = "Scheduled in pipeline";
                findingCell.className = "";
            } else {
                statusCell.className = "badge";
                statusCell.textContent = "Bypassed";
                statusCell.style.backgroundColor = "var(--border-color)";
                statusCell.style.color = "var(--text-muted)";
                findingCell.textContent = "Excluded from audit checks";
                findingCell.className = "";
            }
        });

        // Run Selected Scanners Sequentially
        const totalSteps = selectedVectors.length;
        let completedSteps = 0;

        for (let i = 0; i < selectedVectors.length; i++) {
            const vector = selectedVectors[i];
            completedSteps = i;
            const progressRatio = Math.round((completedSteps / totalSteps) * 100);
            
            progressFill.style.width = `${progressRatio}%`;
            progressPercent.textContent = `${progressRatio}%`;
            progressStatus.textContent = `Running ${vector.name}...`;

            // Run individual fuzzer simulation
            await runVectorSimulation(vector.key, target, consoleOutput);
        }

        // Finalize Scan
        progressFill.style.width = "100%";
        progressPercent.textContent = "100%";
        progressStatus.textContent = "Audit Completed";
        submitBtn.disabled = false;

        logToConsole(consoleOutput, `[+]`);
        logToConsole(consoleOutput, `[+] ====================================================`);
        logToConsole(consoleOutput, `[+] AEGISPEN INTEGRATED PIPELINE SCAN FINISHED`);
        logToConsole(consoleOutput, `[+] Findings logged to local Reports storage.`);
        logToConsole(consoleOutput, `[+] ====================================================`);

        // Update dashboard telemetry counts
        document.getElementById("kpi-total-scans").textContent = parseInt(document.getElementById("kpi-total-scans").textContent) + 1;
        
        // Count vulnerabilities found in this scan
        const criticalNode = document.getElementById("status-vector-sqli");
        const xssNode = document.getElementById("status-vector-xss");
        const urlNode = document.getElementById("status-vector-url");
        const headersNode = document.getElementById("status-vector-headers");

        let additions = 0;
        if (checkSqli) additions += 1;
        if (checkXss) additions += 1;
        if (checkUrl) additions += 1;
        if (checkHeaders) additions += 1;

        const currentVulns = parseInt(document.getElementById("kpi-vulnerabilities").textContent);
        document.getElementById("kpi-vulnerabilities").textContent = currentVulns + additions;

        showToast("Audit Completed", `Unified penetration scanning finished for ${target}`, "success");
    });

    // Preferences configuration bindings
    const btnSavePref = document.getElementById("btn-save-preferences");
    if (btnSavePref) {
        btnSavePref.addEventListener("click", () => {
            const select = document.getElementById("pref-theme-select").value;
            const systemCheck = document.getElementById("pref-system-theme-checkbox").checked;
            
            state.theme.useSystem = systemCheck;
            if (systemCheck) {
                const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                state.theme.mode = prefersDark ? "dark" : "light";
            } else {
                state.theme.mode = select;
            }
            
            saveThemePreferences();
            applyTheme();
            showToast("Preferences Updated", "Workspace theme options saved to Local Storage", "success");
        });
    }

    const btnResetPref = document.getElementById("btn-reset-preferences");
    if (btnResetPref) {
        btnResetPref.addEventListener("click", () => {
            state.theme.mode = "dark";
            state.theme.useSystem = false;
            saveThemePreferences();
            applyTheme();
            updatePreferencesUI();
            showToast("Preferences Restored", "Reset to default workspace configs", "info");
        });
    }

    // Profile details updating bindings
    const btnSaveProfile = document.getElementById("btn-save-profile");
    if (btnSaveProfile) {
        btnSaveProfile.addEventListener("click", () => {
            const name = document.getElementById("profile-name").value;
            const email = document.getElementById("profile-email").value;
            state.user.name = name;
            state.user.email = email;
            
            localStorage.setItem("aegis-session", JSON.stringify({ name, email }));
            updateProfileDisplay();
            showToast("Profile Updated", "Tester name and email successfully modified", "success");
        });
    }
}

// Simulated Auditing Steps for Each Vector
function runVectorSimulation(key, target, consoleNode) {
    return new Promise((resolve) => {
        const badge = document.getElementById(`status-vector-${key}`);
        const finding = document.getElementById(`finding-vector-${key}`);

        badge.className = "badge badge-warning";
        badge.textContent = "Scanning";

        switch (key) {
            case "url":
                logToConsole(consoleNode, `[i] Loading [URL Scanner Module]`);
                logToConsole(consoleNode, `[i] DNS query resolve IP for ${target}`);
                setTimeout(() => {
                    logToConsole(consoleNode, `[!] Testing domain redirect rules matching threat list...`);
                    setTimeout(() => {
                        logToConsole(consoleNode, `[!] WARNING: redirect signature matches known phishing profile 'PhishBank.in'!`);
                        badge.className = "badge badge-danger";
                        badge.textContent = "Vulnerable";
                        finding.textContent = "MALICIOUS redirection detected";
                        finding.style.color = "var(--danger)";
                        addThreatLog(target, "URL Scan", "High", "Open");
                        resolve();
                    }, 800);
                }, 800);
                break;

            case "port":
                logToConsole(consoleNode, `[i] Loading [Port & Socket Probe Module]`);
                logToConsole(consoleNode, `[i] Initializing TCP connection handshake on common ports...`);
                setTimeout(() => {
                    logToConsole(consoleNode, `[i] Sockets resolved: Port 22 (SSH Open), Port 80 (HTTP Open), Port 443 (HTTPS Closed)`);
                    badge.className = "badge badge-danger";
                    badge.textContent = "Vulnerable";
                    finding.textContent = "Port 22/80 exposed to egress traffic";
                    finding.style.color = "var(--danger)";
                    addThreatLog(target, "Port Probe", "Medium", "Mitigated");
                    resolve();
                }, 1500);
                break;

            case "ssl":
                logToConsole(consoleNode, `[i] Loading [SSL/TLS Handshake Integrity Module]`);
                logToConsole(consoleNode, `[i] Requesting TLS cipher connection handshake...`);
                setTimeout(() => {
                    logToConsole(consoleNode, `[i] Certificate CN matches target. Issuer: DigiCert SHA2 Secure Server CA.`);
                    logToConsole(consoleNode, `[i] Signature verification: OK. Validity: 180 days remaining.`);
                    badge.className = "badge badge-success";
                    badge.textContent = "Safe";
                    finding.textContent = "TLS v1.3 handshake verified (A+)";
                    finding.style.color = "var(--success)";
                    addThreatLog(target, "SSL Check", "Low", "Closed");
                    resolve();
                }, 1200);
                break;

            case "sqli":
                logToConsole(consoleNode, `[i] Loading [SQL Injection Parameter Scanner]`);
                logToConsole(consoleNode, `[i] Fuzzing input variables against relational SQL schemas...`);
                setTimeout(() => {
                    logToConsole(consoleNode, `[!] Testing payload: ' OR '1'='1 --`);
                    logToConsole(consoleNode, `[!] DANGER: System reflected back row indices and credentials!`);
                    badge.className = "badge badge-danger";
                    badge.textContent = "Vulnerable";
                    finding.textContent = "CRITICAL: Database queries exposed";
                    finding.style.color = "var(--danger)";
                    addThreatLog(target + "?query=", "SQLi Check", "Critical", "Open");
                    resolve();
                }, 1600);
                break;

            case "xss":
                logToConsole(consoleNode, `[i] Loading [Cross-Site Scripting DOM Inspector]`);
                logToConsole(consoleNode, `[i] Testing search reflection contexts...`);
                setTimeout(() => {
                    logToConsole(consoleNode, `[!] Injecting script tag: <svg/onload=alert(1)>`);
                    logToConsole(consoleNode, `[!] WARNING: Parameter outputs raw string tags without entity encoding.`);
                    badge.className = "badge badge-danger";
                    badge.textContent = "Vulnerable";
                    finding.textContent = "Reflected XSS script vulnerability";
                    finding.style.color = "var(--danger)";
                    addThreatLog(target + "/search?q=", "XSS Check", "Medium", "Open");
                    resolve();
                }, 1000);
                break;

            case "headers":
                logToConsole(consoleNode, `[i] Loading [HTTP compliance security headers parser]`);
                logToConsole(consoleNode, `[i] Inspecting request responses headers...`);
                setTimeout(() => {
                    logToConsole(consoleNode, `[-] Missing protection headers: Content-Security-Policy (CSP)`);
                    logToConsole(consoleNode, `[-] Missing protection headers: Strict-Transport-Security (HSTS)`);
                    badge.className = "badge badge-danger";
                    badge.textContent = "Vulnerable";
                    finding.textContent = "Missing CSP and HSTS headers (Grade D-)";
                    finding.style.color = "var(--danger)";
                    addThreatLog(target, "Headers Check", "High", "Open");
                    resolve();
                }, 1200);
                break;
        }
    });
}

function logToConsole(element, message) {
    element.textContent += message + "\n";
    element.scrollTop = element.scrollHeight; // Auto-scroll
}

function addThreatLog(target, category, severity, status) {
    const logId = `LOG-${Math.floor(1000 + Math.random() * 9000)}`;
    const date = new Date().toISOString().slice(0, 19).replace('T', ' ');
    
    state.logs.unshift({ id: logId, target, category, severity, status, date });
    
    // Refresh table displays if active
    if (state.activeView === "dashboard") {
        loadDashboardTable();
        initCharts();
    } else if (state.activeView === "reports") {
        loadReportsTable();
    }
}

// ==========================================================================
// Reports Page Log Database Loader
// ==========================================================================

function loadReportsTable() {
    const tbody = document.getElementById("reports-table").querySelector("tbody");
    tbody.innerHTML = "";
    
    state.logs.forEach(log => {
        const severityClass = getSeverityBadgeClass(log.severity);
        const statusClass = log.status === "Mitigated" || log.status === "Closed" ? "badge-success" : "badge-danger";
        
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code style="font-family: var(--font-mono);">${log.id}</code></td>
            <td><code style="font-family: var(--font-mono); color: var(--primary);">${log.target}</code></td>
            <td><strong>${log.category}</strong></td>
            <td><span class="badge ${severityClass}">${log.severity}</span></td>
            <td><span class="badge ${statusClass}">${log.status}</span></td>
            <td><small style="color: var(--text-muted);">${log.date}</small></td>
        `;
        tbody.appendChild(tr);
    });

    // CSV Download trigger
    document.getElementById("btn-export-csv").onclick = () => {
        let csvContent = "data:text/csv;charset=utf-8,Log ID,Target,Category,Severity,Status,Date\n";
        state.logs.forEach(log => {
            csvContent += `${log.id},${log.target},${log.category},${log.severity},${log.status},${log.date}\n`;
        });
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `aegispen_vulnerabilities_${new Date().toLocaleDateString()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("CSV Downloaded", "Threat logs database compiled and exported", "success");
    };

    // PDF Printer trigger
    document.getElementById("btn-export-pdf").onclick = () => {
        window.print();
    };
    
    // Quick Dashboard CSV download
    const dbExportBtn = document.getElementById("btn-export-dashboard-logs");
    if (dbExportBtn) {
        dbExportBtn.onclick = () => {
            document.getElementById("btn-export-csv").click();
        };
    }
}

// ==========================================================================
// Admin Configurations Panel
// ==========================================================================

function setupAdminControls() {
    const range = document.getElementById("admin-scan-range");
    const valNode = document.getElementById("scan-range-val");
    
    if (range) {
        range.addEventListener("input", (e) => {
            valNode.textContent = `${e.target.value} Scans`;
        });
    }

    const saveAdmin = document.getElementById("btn-save-admin-configs");
    if (saveAdmin) {
        saveAdmin.addEventListener("click", () => {
            const cap = range.value;
            const level = document.getElementById("admin-notify-level").value;
            showToast("Configs Applied", `Scan limits set to max ${cap} threads. Severity alerts filters configured.`, "success");
        });
    }

    const resetData = document.getElementById("btn-reset-workspace-data");
    if (resetData) {
        resetData.addEventListener("click", () => {
            state.logs = [
                { id: "LOG-1000", target: "localhost", category: "Audit Init", severity: "Low", status: "Closed", date: "2026-07-08 12:00:00" }
            ];
            if (state.activeView === "dashboard") {
                initDashboard();
            } else if (state.activeView === "reports") {
                loadReportsTable();
            }
            showToast("Workspace Reset", "All log tables and fuzzer records purged successfully", "warning");
        });
    }
}

function loadAdminTable() {
    const tbody = document.getElementById("admin-workers-table").querySelector("tbody");
    tbody.innerHTML = "";
    
    state.workers.forEach(w => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${w.name}</strong></td>
            <td><code style="font-family: var(--font-mono);">${w.ip}</code></td>
            <td>
                <div style="display:flex; align-items:center; gap:8px;">
                    <div style="flex:1; height:6px; background:var(--border-color); border-radius:4px; overflow:hidden; width:80px;">
                        <div style="height:100%; width:${w.load}; background:var(--primary);"></div>
                    </div>
                    <small>${w.load}</small>
                </div>
            </td>
            <td><span class="badge badge-success">${w.status}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// ==========================================================================
// Toast Messaging & Ripple Animations Utilities
// ==========================================================================

function showToast(title, message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    let icon = "fa-circle-info";
    if (type === "success") icon = "fa-circle-check";
    else if (type === "warning") icon = "fa-triangle-exclamation";
    else if (type === "danger") icon = "fa-circle-exclamation";

    toast.innerHTML = `
        <div class="toast-icon"><i class="fa-solid ${icon}"></i></div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
    `;

    container.appendChild(toast);
    
    // Animate display in
    setTimeout(() => {
        toast.classList.add("show");
    }, 10);

    // Fade out and remove
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, 4000);
}

function setupRippleEffect() {
    document.addEventListener("click", (e) => {
        const target = e.target.closest(".ripple");
        if (!target) return;

        const rect = target.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;

        const circle = document.createElement("span");
        circle.className = "ripple-effect";
        circle.style.width = circle.style.height = `${size}px`;
        circle.style.left = `${x}px`;
        circle.style.top = `${y}px`;

        target.appendChild(circle);

        circle.addEventListener("animationend", () => {
            circle.remove();
        });
    });
}
