"use strict";

const express = require("express");
const http = require("http");
const os = require("os");
const path = require("path");
const { Server } = require("socket.io");

const PORT = Number(process.env.PORT || 3000);
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  transports: ["websocket", "polling"],
  pingInterval: 10000,
  pingTimeout: 20000
});

const publicDir = path.join(__dirname, "public");
app.use(express.static(publicDir));

app.get("/", (_req, res) => res.sendFile(path.join(publicDir, "display.html")));
app.get("/display", (_req, res) => res.sendFile(path.join(publicDir, "display.html")));
app.get("/controller", (_req, res) => res.sendFile(path.join(publicDir, "controller.html")));
app.get("/demo", (_req, res) => res.sendFile(path.join(publicDir, "demo.html")));
app.get("/quiz", (_req, res) => res.sendFile(path.join(publicDir, "quiz.html")));
app.get("/health", (_req, res) => res.json({ ok: true }));

const LIMITS = Object.freeze({
  streaming: { min: 0, max: 35, step: 1 },
  ai: { min: 0, max: 200, step: 5 },
  gaming: { min: 0, max: 35, step: 1 },
  storage: { min: 0, max: 1000, step: 25 }
});

/*
  Operational CO2e factors used by both screens.

  streaming: kg CO2e per streaming hour
  ai:        kg CO2e per AI request
  gaming:    kg CO2e per gaming hour
  storage:   kg CO2e per stored GB per year
*/
const FACTORS = Object.freeze({
  streaming: 0.036,
  ai: 0.00003,
  gaming: 0.050,
  storage: 0.002
});

const WEEKS_PER_YEAR = 365.25 / 7;

const METHODOLOGY = Object.freeze({
  streaming: "IEA 2019 central estimate; device, resolution and network affect the result.",
  ai: "Google 2025 median Gemini text prompt; other models and media generation can differ greatly.",
  gaming: "Sony 2019 average; device, display and electricity mix affect the result.",
  storage: "Operational estimate for persistent cloud storage; excludes uploads and downloads."
});

const DEFAULT_VALUES = Object.freeze({
  streaming: 8,
  ai: 25,
  gaming: 5,
  storage: 100
});

const state = {
  mode: "idle",
  values: { ...DEFAULT_VALUES },
  result: null,
  session: 1,
  updatedAt: Date.now()
};

let inactivityTimer = null;
let resultTimer = null;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clearTimers() {
  clearTimeout(inactivityTimer);
  clearTimeout(resultTimer);
  inactivityTimer = null;
  resultTimer = null;
}

function scheduleInactivityReset() {
  clearTimeout(inactivityTimer);
  inactivityTimer = setTimeout(() => resetExperience("idle-timeout"), 90000);
}

function scheduleResultReset() {
  clearTimeout(resultTimer);
  resultTimer = setTimeout(() => resetExperience("result-timeout"), 45000);
}

function breakdown(values) {
  return {
    streaming: values.streaming * WEEKS_PER_YEAR * FACTORS.streaming,
    ai: values.ai * WEEKS_PER_YEAR * FACTORS.ai,
    gaming: values.gaming * WEEKS_PER_YEAR * FACTORS.gaming,
    storage: values.storage * FACTORS.storage
  };
}

function calculate(values) {
  const byCategory = breakdown(values);
  const annualKg = Object.values(byCategory).reduce((sum, value) => sum + value, 0);
  const ranked = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const topCategory = ranked[0][0];

  let profile = "Digital Seedling";
  let message = "Your habits are relatively light. Small choices can keep them that way.";

  if (annualKg >= 85) {
    profile = "Data Headliner";
    message = "Your digital activity is running at headline-act level. Start with the tallest bar.";
  } else if (annualKg >= 45) {
    profile = "Connected Festival Goer";
    message = "You are in the middle of the field. A few practical changes can lower the total.";
  } else if (annualKg >= 20) {
    profile = "Low-Impact Listener";
    message = "Your digital footprint is fairly controlled. Keep questioning automatic data use.";
  }

  const tips = {
    streaming: "Reduce unnecessary high-resolution streaming and reuse downloaded content where practical.",
    ai: "Use focused prompts, avoid repeated retries, and use simpler tools for simple tasks.",
    gaming: "Shorten idle game time and fully power down equipment after use.",
    storage: "Delete duplicate files, old backups and unused cloud media."
  };

  return {
    annualKg: Number(annualKg.toFixed(1)),
    monthlyKg: Number((annualKg / 12).toFixed(1)),
    breakdown: Object.fromEntries(
      Object.entries(byCategory).map(([key, value]) => [key, Number(value.toFixed(2))])
    ),
    profile,
    message,
    topCategory,
    tip: tips[topCategory],
    calculatedAt: Date.now()
  };
}

function snapshot() {
  return {
    mode: state.mode,
    values: { ...state.values },
    result: state.result,
    session: state.session,
    updatedAt: state.updatedAt,
    limits: LIMITS,
    factors: FACTORS,
    weeksPerYear: WEEKS_PER_YEAR,
    methodology: METHODOLOGY
  };
}

function broadcastState() {
  io.emit("state:update", snapshot());
}

function startExperience() {
  clearTimers();
  state.mode = "active";
  state.result = null;
  state.updatedAt = Date.now();
  broadcastState();
  scheduleInactivityReset();
}

function resetExperience(reason = "manual") {
  clearTimers();
  state.mode = "idle";
  state.values = { ...DEFAULT_VALUES };
  state.result = null;
  state.session += 1;
  state.updatedAt = Date.now();
  io.emit("experience:reset", { reason, session: state.session });
  broadcastState();
}

function calculateExperience() {
  clearTimers();
  state.mode = "result";
  state.result = calculate(state.values);
  state.updatedAt = Date.now();
  broadcastState();
  scheduleResultReset();
}

io.on("connection", (socket) => {
  socket.emit("state:update", snapshot());
  io.emit("presence:update", { connectedClients: io.engine.clientsCount });

  socket.on("control:start", startExperience);

  socket.on("control:update", (payload) => {
    const control = payload?.control;
    if (!Object.prototype.hasOwnProperty.call(LIMITS, control)) return;

    const numeric = Number(payload?.value);
    if (!Number.isFinite(numeric)) return;

    const { min, max } = LIMITS[control];
    state.values[control] = clamp(numeric, min, max);
    state.mode = "active";
    state.result = null;
    state.updatedAt = Date.now();

    broadcastState();
    scheduleInactivityReset();
  });

  socket.on("control:calculate", calculateExperience);
  socket.on("control:quiz", (payload) => {
    const allowedQuizzes = ["ai", "solar", "sustainability", "makerspace"];
    const quiz = allowedQuizzes.includes(payload?.quiz) ? payload.quiz : "ai";
    io.emit("experience:quiz", { quiz });
  });
  socket.on("control:reset", () => resetExperience("manual"));
  socket.on("state:request", () => socket.emit("state:update", snapshot()));

  socket.on("quiz:action", (action) => {
    if (!action || !["start", "answer", "next", "restart", "initials"].includes(action.type)) return;
    socket.broadcast.emit("quiz:action", action);
  });
  socket.on("quiz:return", () => {
    resetExperience("quiz-finished");
    io.emit("experience:return");
  });

  socket.on("disconnect", () => {
    io.emit("presence:update", { connectedClients: io.engine.clientsCount });
  });
});

function localIPv4Addresses() {
  const found = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) found.push(entry.address);
    }
  }
  return found;
}

server.listen(PORT, "0.0.0.0", () => {
  console.log("");
  console.log("Digital Footprint Touch Prototype");
  console.log(`Main display : http://localhost:${PORT}/display`);
  console.log(`Controller   : http://localhost:${PORT}/controller`);
  console.log(`Side-by-side : http://localhost:${PORT}/demo`);
  console.log(`Green quiz   : http://localhost:${PORT}/quiz`);
  for (const address of localIPv4Addresses()) {
    console.log(`Tablet URL   : http://${address}:${PORT}/controller`);
  }
  console.log("");
});
