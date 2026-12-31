
const fs = require('fs');
const path = require('path');
const os = require('os');
const { monitorEventLoopDelay } = require('perf_hooks');

const dataDir = path.join(__dirname, '../data');
const statsFile = path.join(dataDir, 'edricMetrics.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let saved = {
  restarts: 0,
  lastRestart: null
};

try {
  if (fs.existsSync(statsFile)) {
    saved = {
      ...saved,
      ...JSON.parse(fs.readFileSync(statsFile, 'utf8'))
    };
  }
} catch (err) {
  console.error('[METRICS] Could not read saved statistics:', err.message);
}

saved.restarts = (Number(saved.restarts) || 0) + 1;
saved.lastRestart = new Date().toISOString();

try {
  fs.writeFileSync(statsFile, JSON.stringify(saved, null, 2));
} catch (err) {
  console.error('[METRICS] Could not save restart statistics:', err.message);
}

// Current-process counters
let commands = 0;
let messages = 0;
let errors = 0;
const groups = new Set();

// CPU measurement
let previousCpu = process.cpuUsage();
let previousTime = process.hrtime.bigint();
let cpuPercent = null;

// Event-loop delay measurement
const eventLoop = monitorEventLoopDelay({ resolution: 20 });
eventLoop.enable();

function getCpuUsage() {
  const currentCpu = process.cpuUsage();
  const currentTime = process.hrtime.bigint();

  const elapsedMicros = Number(currentTime - previousTime) / 1000;

  const cpuMicros =
    (currentCpu.user - previousCpu.user) +
    (currentCpu.system - previousCpu.system);

  if (elapsedMicros > 0) {
    // Percentage of one CPU core used by this process.
    cpuPercent = (cpuMicros / elapsedMicros) * 100;
  }

  previousCpu = currentCpu;
  previousTime = currentTime;

  return cpuPercent;
}

function getEventLoopDelay() {
  const delay = eventLoop.mean / 1e6;
  return Number.isFinite(delay) ? delay : 0;
}

function recordMessage(chatId) {
  messages++;

  if (typeof chatId === 'string' && chatId.endsWith('@g.us')) {
    groups.add(chatId);
  }
}

function recordCommand() {
  commands++;
}

function recordError() {
  errors++;
}

function getSnapshot() {
  return {
    commands,
    messages,
    errors,
    groups: groups.size,
    restarts: saved.restarts,
    lastRestart: saved.lastRestart,
    cpu: getCpuUsage(),
    eventLoop: getEventLoopDelay()
  };
}

module.exports = {
  recordMessage,
  recordCommand,
  recordError,
  getSnapshot
};
