const toastRoot = document.getElementById("toast-root");
const panel = document.getElementById("panel");
const closeButton = document.getElementById("close-button");
const filterButtons = Array.from(document.querySelectorAll(".filter-button"));
const alertList = document.getElementById("alert-list");
const staffState = document.getElementById("staff-state");
const totalAlerts = document.getElementById("total-alerts");
const visibleAlerts = document.getElementById("visible-alerts");
const highestRisk = document.getElementById("highest-risk");

const riskScores = { LOW: 1, MEDIUM: 2, HIGH: 3 };
const riskColors = { LOW: "#22c55e", MEDIUM: "#f59e0b", HIGH: "#ef4444" };

const state = {
  staff: false,
  open: false,
  alerts: [],
  config: {
    alertDurationMs: 14000,
    playSound: true,
    maxHistory: 30,
    defaultFilters: { LOW: true, MEDIUM: true, HIGH: true }
  },
  filters: loadFilters()
};

function getResourceName() {
  if (typeof GetParentResourceName === "function") {
    return GetParentResourceName();
  }

  return "vigilantmarks_staff_alerts";
}

function postNui(name, data = {}) {
  return fetch(`https://${getResourceName()}/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  }).catch(() => null);
}

function loadFilters() {
  try {
    const saved = JSON.parse(localStorage.getItem("vigilantmarks_alert_filters") || "null");
    if (saved && typeof saved === "object") {
      return {
        LOW: saved.LOW !== false,
        MEDIUM: saved.MEDIUM !== false,
        HIGH: saved.HIGH !== false
      };
    }
  } catch {
    /* localStorage unavailable */
  }

  return { LOW: true, MEDIUM: true, HIGH: true };
}

function saveFilters() {
  try {
    localStorage.setItem("vigilantmarks_alert_filters", JSON.stringify(state.filters));
  } catch {
    /* localStorage unavailable */
  }
}

function hasSavedFilters() {
  try {
    return localStorage.getItem("vigilantmarks_alert_filters") !== null;
  } catch {
    return false;
  }
}

function normalizeRisk(risk) {
  const value = String(risk || "UNKNOWN").toUpperCase();
  return riskScores[value] ? value : "UNKNOWN";
}

function riskColor(risk) {
  return riskColors[normalizeRisk(risk)] || "#38bdf8";
}

function isRiskVisible(risk) {
  risk = normalizeRisk(risk);
  if (risk === "UNKNOWN") {
    return true;
  }

  return state.filters[risk] !== false;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatTime(timestamp) {
  const date = timestamp ? new Date(timestamp * 1000) : new Date();
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function playTone(risk) {
  if (!state.config.playSound) {
    return;
  }

  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = normalizeRisk(risk) === "HIGH" ? 880 : 620;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.18);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.2);
  } catch {
    /* audio can be blocked until the user interacts with NUI */
  }
}

function renderFilters() {
  filterButtons.forEach((button) => {
    const risk = button.dataset.risk;
    button.classList.toggle("active", state.filters[risk] !== false);
  });
}

function renderSummary(visible) {
  totalAlerts.textContent = String(state.alerts.length);
  visibleAlerts.textContent = String(visible.length);

  const topRisk = state.alerts.reduce((best, alert) => {
    const risk = normalizeRisk(alert.risk);
    if (!riskScores[risk]) {
      return best;
    }

    if (!best || riskScores[risk] > riskScores[best]) {
      return risk;
    }

    return best;
  }, null);

  highestRisk.textContent = topRisk || "None";
}

function renderStaffState() {
  staffState.textContent = state.staff ? "Staff" : "Locked";
  staffState.classList.toggle("state-active", state.staff);
}

function renderIdentifiers(identifiers) {
  const entries = Object.entries(identifiers || {}).filter(([, value]) => value);
  if (entries.length === 0) {
    return "";
  }

  return `
    <div class="identifier-grid">
      ${entries.map(([key, value]) => `
        <div class="identifier-row">
          <span>${escapeHtml(key)}</span>
          <code>${escapeHtml(value)}</code>
        </div>
      `).join("")}
    </div>
  `;
}

function renderMarks(marks) {
  if (!Array.isArray(marks) || marks.length === 0) {
    return "";
  }

  return `
    <div class="mark-list">
      ${marks.map((mark) => `
        <div class="mark-row" style="--risk-color: ${riskColor(mark.risk)}">
          <span>${escapeHtml(normalizeRisk(mark.risk))}</span>
          <p>${escapeHtml(mark.reason || "No reason provided.")}</p>
          ${mark.post ? `<a href="${escapeHtml(mark.post)}" target="_blank">${escapeHtml(mark.post)}</a>` : ""}
        </div>
      `).join("")}
    </div>
  `;
}

function renderAlertCard(alert) {
  const risk = normalizeRisk(alert.risk);

  return `
    <article class="alert-card" style="--risk-color: ${riskColor(risk)}">
      <div class="alert-top">
        <div>
          <h2 class="alert-title">${escapeHtml(alert.playerName || "Unknown player")}</h2>
          <p class="alert-subtitle">Server ID ${escapeHtml(alert.playerId)} joined at ${formatTime(alert.joinedAt)}</p>
        </div>
        <span class="risk-badge">${escapeHtml(risk)}</span>
      </div>
      <p class="alert-reason">${escapeHtml(alert.primaryReason || "No reason provided.")}</p>
      <div class="alert-meta">
        <span class="meta-pill">${escapeHtml(alert.markCount || 0)} verified mark(s)</span>
        ${alert.primaryPost ? `<span class="meta-pill">Post linked</span>` : ""}
      </div>
      ${renderIdentifiers(alert.identifiers)}
      ${renderMarks(alert.marks)}
    </article>
  `;
}

function renderPanel() {
  const visible = state.alerts.filter((alert) => isRiskVisible(alert.risk));
  renderFilters();
  renderSummary(visible);

  if (visible.length === 0) {
    alertList.innerHTML = `
      <div class="empty-state">
        No alerts for the selected filter
      </div>
    `;
    return;
  }

  alertList.innerHTML = visible.map(renderAlertCard).join("");
}

function showToast(alert) {
  const risk = normalizeRisk(alert.risk);
  const card = document.createElement("article");
  card.className = "toast-card";
  card.style.setProperty("--risk-color", riskColor(risk));
  card.innerHTML = `
    <div class="toast-top">
      <div>
        <h2 class="toast-title">${escapeHtml(alert.playerName || "Unknown player")}</h2>
        <p class="toast-subtitle">Marked player joined. Server ID ${escapeHtml(alert.playerId)}</p>
      </div>
      <span class="risk-badge">${escapeHtml(risk)}</span>
    </div>
    <p class="toast-reason">${escapeHtml(alert.primaryReason || "No reason provided.")}</p>
  `;

  toastRoot.prepend(card);
  requestAnimationFrame(() => card.classList.add("visible"));
  playTone(risk);

  const duration = Number(state.config.alertDurationMs) || 14000;
  setTimeout(() => {
    card.classList.remove("visible");
    setTimeout(() => card.remove(), 260);
  }, duration);
}

function pushAlert(alert) {
  if (!alert) {
    return;
  }

  alert.localId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  alert.risk = normalizeRisk(alert.risk);
  state.alerts.unshift(alert);
  state.alerts = state.alerts.slice(0, Number(state.config.maxHistory) || 30);

  if (isRiskVisible(alert.risk)) {
    showToast(alert);
  }

  renderPanel();
}

function setOpen(open) {
  state.open = open === true;
  panel.classList.toggle("panel-hidden", !state.open);
  renderPanel();
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const risk = button.dataset.risk;
    state.filters[risk] = state.filters[risk] === false;
    saveFilters();
    postNui("setFilters", state.filters);
    renderPanel();
  });
});

closeButton.addEventListener("click", () => {
  setOpen(false);
  postNui("close");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.open) {
    setOpen(false);
    postNui("close");
  }
});

window.addEventListener("message", (event) => {
  const data = event.data || {};

  if (data.action === "init") {
    state.config = { ...state.config, ...(data.config || {}) };
    if (!hasSavedFilters()) {
      state.filters = { ...state.config.defaultFilters };
    }
    renderPanel();
    return;
  }

  if (data.action === "setStaff") {
    state.staff = data.staff === true;
    renderStaffState();
    if (!state.staff) {
      setOpen(false);
    }
    return;
  }

  if (data.action === "setOpen") {
    setOpen(data.open === true);
    return;
  }

  if (data.action === "pushAlert") {
    pushAlert(data.alert);
  }
});

postNui("ready");
renderStaffState();
renderPanel();
