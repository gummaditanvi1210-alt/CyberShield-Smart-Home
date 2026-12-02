
const API_URL = "http://127.0.0.1:5000/api";

const refreshButton = document.getElementById("refreshBtn");
const refreshMessage = document.getElementById("refreshMessage");
const eventList = document.getElementById("eventList");
const alertList = document.getElementById("alertList");
const themeToggle = document.getElementById("themeToggle");

// Change between light and dark themes
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");

    const isLightMode = document.body.classList.contains("light-theme");

    themeToggle.textContent = isLightMode
        ? "☾ Dark mode"
        : "☀ Light mode";
});

// Create Simulate Motion button
const simulateButton = document.createElement("button");

simulateButton.id = "simulateMotionBtn";
simulateButton.textContent = "⚡ Simulate Motion";
simulateButton.type = "button";

simulateButton.style.padding = "10px 18px";
simulateButton.style.marginLeft = "10px";
simulateButton.style.borderRadius = "8px";
simulateButton.style.border = "none";
simulateButton.style.cursor = "pointer";
simulateButton.style.fontWeight = "bold";

refreshButton.insertAdjacentElement("afterend", simulateButton);

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    }
}

function showMessage(message) {
    refreshMessage.textContent = message;
}

function formatValue(value) {
    if (value === true) return "Connected";
    if (value === false) return "Offline";

    if (value === undefined || value === null || value === "") {
        return "Unknown";
    }

    return String(value).replaceAll("_", " ");
}

function makeCell(value) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "—";
    return cell;
}

async function loadStatus() {
    const response = await fetch(`${API_URL}/status`);

    if (!response.ok) {
        throw new Error("Could not load system status.");
    }

    const status = await response.json();

    setText("backendMetric", formatValue(status.backend));
    setText("databaseMetric", formatValue(status.database));
    setText("aiMetric", formatValue(status.ai_model));

    setText(
        "systemStatus",
        status.backend === "online" ? "Online" : "Offline"
    );
}

async function loadEvents() {
    const response = await fetch(`${API_URL}/events`);

    if (!response.ok) {
        throw new Error("Could not load events.");
    }

    const data = await response.json();
    const events = data.events || [];

    setText("eventCount", data.count ?? events.length);
    eventList.replaceChildren();

    if (events.length === 0) {
        const row = document.createElement("tr");
        const cell = makeCell("No motion events recorded yet.");

        cell.colSpan = 4;
        cell.className = "empty-state";

        row.appendChild(cell);
        eventList.appendChild(row);
        return;
    }

    events.forEach(event => {
        const row = document.createElement("tr");

        row.appendChild(makeCell(event.timestamp));
        row.appendChild(makeCell(event.event_type || "Motion Detected"));
        row.appendChild(makeCell(event.location || "Home"));
        row.appendChild(makeCell(event.ai_result || "Pending"));

        eventList.appendChild(row);
    });
}

async function loadAlerts() {
    const response = await fetch(`${API_URL}/alerts`);

    if (!response.ok) {
        throw new Error("Could not load alerts.");
    }

    const data = await response.json();
    const alerts = data.alerts || [];

    alertList.replaceChildren();

    if (alerts.length === 0) {
        const empty = document.createElement("div");

        empty.className = "empty-state";
        empty.textContent = "No AI alerts available.";

        alertList.appendChild(empty);
        return;
    }

    alerts.forEach(alert => {
        const item = document.createElement("div");
        item.className = "alert-item";

        const title = document.createElement("strong");
        title.textContent =
            `${alert.event_type || "Event"} · ${alert.ai_result || "Pending"}`;

        const details = document.createElement("p");
        details.textContent =
            `${alert.timestamp || ""} — ${alert.message || ""}`;

        item.append(title, details);
        alertList.appendChild(item);
    });
}

// Simulate motion without ESP32 hardware
async function simulateMotion() {
    simulateButton.disabled = true;
    simulateButton.textContent = "Sending...";

    try {
        const response = await fetch(`${API_URL}/motion`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                event_type: "Motion Detected",
                message: "Simulated motion event",
                location: "Home"
            })
        });

        if (!response.ok) {
            throw new Error("Motion simulation failed.");
        }

        showMessage("Simulated motion event sent successfully!");

        await refreshDashboard();

    } catch (error) {
        showMessage("Could not simulate motion. Check whether Flask is running.");
        console.error(error);

    } finally {
        simulateButton.disabled = false;
        simulateButton.textContent = "⚡ Simulate Motion";
    }
}

async function refreshDashboard() {
    refreshButton.disabled = true;
    showMessage("Refreshing dashboard...");

    try {
        await Promise.all([
            loadStatus(),
            loadEvents(),
            loadAlerts()
        ]);

        setText("lastUpdated", `Updated ${new Date().toLocaleTimeString()}`);
        showMessage("Dashboard data refreshed.");

    } catch (error) {
        showMessage(
            "Could not connect to the backend. Make sure Flask is running at 127.0.0.1:5000."
        );

        console.error(error);

    } finally {
        refreshButton.disabled = false;
    }
}

refreshButton.addEventListener("click", refreshDashboard);
simulateButton.addEventListener("click", simulateMotion);

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});

// Load dashboard data when the page opens
refreshDashboard();
