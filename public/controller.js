"use strict";

const socket = io();

const connectionStatus = document.getElementById("connectionStatus");
const introPanel = document.getElementById("introPanel");
const controlsPanel = document.getElementById("controlsPanel");
const resultPanel = document.getElementById("resultPanel");

const limits = {
  streaming: { min: 0, max: 35, step: 1 },
  ai: { min: 0, max: 200, step: 5 },
  gaming: { min: 0, max: 35, step: 1 },
  storage: { min: 0, max: 1000, step: 25 }
};

let values = {
  streaming: 8,
  ai: 25,
  gaming: 5,
  storage: 100
};

function setConnected(connected) {
  connectionStatus.classList.toggle("connected", connected);
  connectionStatus.querySelector(".status-text").textContent = connected ? "Display connected" : "Reconnecting";
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function snap(value, step) {
  return Math.round(value / step) * step;
}

function angleForValue(key, value) {
  const limit = limits[key];
  const ratio = (value - limit.min) / (limit.max - limit.min);
  return -120 + ratio * 240;
}

function renderControl(key) {
  const value = values[key];
  const knob = document.querySelector(`.knob[data-control="${key}"]`);
  const output = document.getElementById(`controller-value-${key}`);
  knob.style.setProperty("--angle", `${angleForValue(key, value)}deg`);
  knob.setAttribute("aria-valuemin", limits[key].min);
  knob.setAttribute("aria-valuemax", limits[key].max);
  knob.setAttribute("aria-valuenow", value);
  output.textContent = Number(value).toFixed(value % 1 ? 1 : 0);
}

function updateValue(key, nextValue, emit = true) {
  const limit = limits[key];
  values[key] = clamp(snap(nextValue, limit.step), limit.min, limit.max);
  renderControl(key);

  if (emit) {
    socket.emit("control:update", { control: key, value: values[key] });
    if (navigator.vibrate) navigator.vibrate(8);
  }
}

function renderMode(mode) {
  introPanel.classList.toggle("hidden", mode !== "idle");
  controlsPanel.classList.toggle("hidden", mode !== "active");
  resultPanel.classList.toggle("hidden", mode !== "result");
}

function pointerValue(key, event, knob) {
  const rect = knob.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = event.clientX - cx;
  const dy = event.clientY - cy;
  let degrees = Math.atan2(dy, dx) * (180 / Math.PI) + 90;

  if (degrees > 180) degrees -= 360;
  degrees = clamp(degrees, -120, 120);

  const ratio = (degrees + 120) / 240;
  const limit = limits[key];
  return limit.min + ratio * (limit.max - limit.min);
}

document.querySelectorAll(".knob").forEach(knob => {
  const key = knob.dataset.control;
  let dragging = false;

  knob.addEventListener("pointerdown", event => {
    dragging = true;
    knob.setPointerCapture(event.pointerId);
    updateValue(key, pointerValue(key, event, knob));
  });

  knob.addEventListener("pointermove", event => {
    if (!dragging) return;
    updateValue(key, pointerValue(key, event, knob));
  });

  knob.addEventListener("pointerup", () => { dragging = false; });
  knob.addEventListener("pointercancel", () => { dragging = false; });

  knob.addEventListener("keydown", event => {
    if (!["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    const direction = ["ArrowUp", "ArrowRight"].includes(event.key) ? 1 : -1;
    updateValue(key, values[key] + limits[key].step * direction);
  });
});

document.querySelectorAll(".step-button").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.control;
    const direction = Number(button.dataset.direction);
    updateValue(key, values[key] + limits[key].step * direction);
  });
});

document.getElementById("startButton").addEventListener("click", () => {
  socket.emit("control:start");
  if (navigator.vibrate) navigator.vibrate(20);
});

document.getElementById("calculateButton").addEventListener("click", () => {
  socket.emit("control:calculate");
  if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
});

document.getElementById("resetButton").addEventListener("click", () => socket.emit("control:reset"));
document.getElementById("againButton").addEventListener("click", () => socket.emit("control:start"));
document.querySelectorAll(".quiz-launch").forEach(button => {
  button.addEventListener("click", () => socket.emit("control:quiz", { quiz: button.dataset.quiz }));
});

socket.on("connect", () => {
  setConnected(true);
  socket.emit("state:request");
});

socket.on("disconnect", () => setConnected(false));
socket.on("experience:quiz", ({ quiz = "ai" } = {}) => { window.location.href = `/quiz?role=controller&quiz=${quiz}`; });

socket.on("state:update", state => {
  values = { ...state.values };
  for (const key of Object.keys(values)) renderControl(key);
  renderMode(state.mode);
});

for (const key of Object.keys(values)) renderControl(key);
