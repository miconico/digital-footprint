"use strict";

const socket = io();
const ids = {
  connection: document.getElementById("connectionStatus"),
  mode: document.getElementById("modePill"),
  idle: document.getElementById("idleOverlay"),
  result: document.getElementById("resultOverlay"),
  liveTotal: document.getElementById("liveTotal"),
  resultNumber: document.getElementById("resultNumber"),
  resultProfile: document.getElementById("resultProfile"),
  resultMessage: document.getElementById("resultMessage"),
  resultBreakdown: document.getElementById("resultBreakdown"),
  resultTip: document.getElementById("resultTip"),
  confetti: document.getElementById("confettiLayer")
};

const labels = {
  streaming: "Streaming",
  ai: "AI usage",
  gaming: "Gaming",
  storage: "Cloud storage"
};

let latestState = null;
let lastResultTime = 0;

function setConnected(connected) {
  ids.connection.classList.toggle("connected", connected);
  ids.connection.querySelector(".status-text").textContent = connected ? "Live link connected" : "Reconnecting";
}

function percentage(value, limits) {
  return Math.max(3, Math.min(100, ((value - limits.min) / (limits.max - limits.min)) * 100));
}

function formatValue(key, value) {
  if (key === "storage") return Math.round(value);
  return Number(value).toFixed(value % 1 ? 1 : 0);
}

function formatImpact(value) {
  return Number(value).toFixed(value > 0 && value < 1 ? 2 : 1);
}

function impactFor(key, value, state) {
  const annualMultiplier = key === "storage" ? 1 : state.weeksPerYear;
  return value * annualMultiplier * state.factors[key];
}

function updateBars(state) {
  const values = state.values;
  let total = 0;

  for (const key of Object.keys(values)) {
    const value = Number(values[key]);
    const impact = impactFor(key, value, state);
    total += impact;

    document.getElementById(`bar-${key}`).style.height = `${percentage(value, state.limits[key])}%`;
    document.getElementById(`value-${key}`).textContent = formatValue(key, value);
    document.getElementById(`impact-${key}`).textContent = formatImpact(impact);
  }

  ids.liveTotal.textContent = `${total.toFixed(1)} kg CO₂e/year`;
}

function showResult(result) {
  ids.resultNumber.textContent = result.annualKg.toFixed(1);
  ids.resultProfile.textContent = result.profile;
  ids.resultMessage.textContent = result.message;
  ids.resultTip.textContent = result.tip;

  ids.resultBreakdown.innerHTML = Object.entries(result.breakdown)
    .map(([key, value]) => `
      <div class="breakdown-item">
        <span>${labels[key]}</span>
        <strong>${formatImpact(Number(value))} kg</strong>
      </div>
    `)
    .join("");

  ids.result.classList.remove("hidden");

  if (result.calculatedAt !== lastResultTime) {
    lastResultTime = result.calculatedAt;
    launchConfetti();
  }
}

function launchConfetti() {
  ids.confetti.innerHTML = "";
  const palette = ["#b7f34a", "#55e6d0", "#ffd75f", "#ff78a8", "#ff9f61", "#ffffff"];
  for (let i = 0; i < 80; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = palette[i % palette.length];
    piece.style.animationDelay = `${Math.random() * 0.8}s`;
    piece.style.animationDuration = `${2.1 + Math.random() * 1.7}s`;
    ids.confetti.appendChild(piece);
  }
}

function render(state) {
  latestState = state;
  updateBars(state);

  ids.idle.classList.toggle("hidden", state.mode !== "idle");
  ids.result.classList.toggle("hidden", state.mode !== "result");

  if (state.mode === "idle") ids.mode.textContent = "Waiting for visitor";
  if (state.mode === "active") ids.mode.textContent = "Touchscreen active";
  if (state.mode === "result") ids.mode.textContent = "Result revealed";

  if (state.mode === "result" && state.result) showResult(state.result);
}

socket.on("connect", () => setConnected(true));
socket.on("disconnect", () => setConnected(false));
socket.on("experience:quiz", ({ quiz = "ai" } = {}) => { window.location.href = `/quiz?role=display&quiz=${quiz}`; });
socket.on("state:update", render);
socket.emit("state:request");
