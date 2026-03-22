import { readJson, writeJson } from "./storage.js";
import { emitEvent } from "../utils/eventBus.js";

const STORAGE_KEY = "prepflow.pomodoro.v1";

function createDemoHistory() {
  const entries = [];
  const sessionsByDay = [1, 2, 1, 3, 2, 2, 1];

  for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
    const sessions = sessionsByDay[6 - daysAgo];
    for (let i = 0; i < sessions; i += 1) {
      const stamp = new Date();
      stamp.setDate(stamp.getDate() - daysAgo);
      stamp.setHours(9 + i * 2, 10, 0, 0);
      entries.push(stamp.toISOString());
    }
  }

  return entries;
}

const defaultState = {
  mode: "work",
  isRunning: false,
  secondsLeft: 25 * 60,
  completedInCycle: 0,
  completedTotal: 12,
  endAt: null,
  history: createDemoHistory(),
  settings: {
    workMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsBeforeLongBreak: 4,
  },
};

const listeners = new Set();
let state = hydrateState(readJson(STORAGE_KEY, defaultState));

const tickerId = window.setInterval(tick, 250);

function hydrateState(raw) {
  const next = {
    ...defaultState,
    ...raw,
    settings: {
      ...defaultState.settings,
      ...(raw?.settings || {}),
    },
  };

  const settings = sanitizeSettings(next.settings);
  const safeMode = ["work", "shortBreak", "longBreak"].includes(next.mode)
    ? next.mode
    : "work";

  const durationSeconds = getDurationForMode(safeMode, settings);

  const normalizedHistory = Array.isArray(next.history) ? next.history.slice(-365) : [];
  const hasSavedHistory = normalizedHistory.length > 0;

  return {
    ...next,
    settings,
    mode: safeMode,
    isRunning: Boolean(next.isRunning),
    secondsLeft:
      Number.isFinite(next.secondsLeft) && next.secondsLeft > 0
        ? Math.floor(next.secondsLeft)
        : durationSeconds,
    completedInCycle: Math.max(0, Math.floor(next.completedInCycle || 0)),
    completedTotal: hasSavedHistory
      ? Math.max(0, Math.floor(next.completedTotal || 0))
      : defaultState.completedTotal,
    endAt: Number.isFinite(next.endAt) ? next.endAt : null,
    history: hasSavedHistory ? normalizedHistory : createDemoHistory(),
  };
}

function sanitizeSettings(settings) {
  return {
    workMinutes: clampInt(settings.workMinutes, 10, 90),
    shortBreakMinutes: clampInt(settings.shortBreakMinutes, 3, 30),
    longBreakMinutes: clampInt(settings.longBreakMinutes, 10, 60),
    sessionsBeforeLongBreak: clampInt(settings.sessionsBeforeLongBreak, 2, 8),
  };
}

function clampInt(value, min, max) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) {
    return min;
  }

  return Math.min(max, Math.max(min, number));
}

function getDurationForMode(mode, settings) {
  if (mode === "shortBreak") {
    return settings.shortBreakMinutes * 60;
  }

  if (mode === "longBreak") {
    return settings.longBreakMinutes * 60;
  }

  return settings.workMinutes * 60;
}

function persist() {
  writeJson(STORAGE_KEY, state);
}

function notify() {
  persist();
  const snapshot = getPomodoroState();
  listeners.forEach((listener) => listener(snapshot));
}

function setMode(mode) {
  state.mode = mode;
  state.secondsLeft = getDurationForMode(mode, state.settings);
  state.endAt = null;
  state.isRunning = false;
}

function completeCurrentMode() {
  const completedMode = state.mode;

  if (completedMode === "work") {
    state.completedTotal += 1;
    state.completedInCycle += 1;
    state.history = [...state.history, new Date().toISOString()].slice(-365);
    emitEvent("pomodoro:work-completed", { total: state.completedTotal });
  }

  let nextMode = "work";

  if (completedMode === "work") {
    if (state.completedInCycle >= state.settings.sessionsBeforeLongBreak) {
      nextMode = "longBreak";
      state.completedInCycle = 0;
    } else {
      nextMode = "shortBreak";
    }
  }

  setMode(nextMode);

  emitEvent("toast", {
    message:
      completedMode === "work"
        ? "Навчальний блок завершено. Час на перерву."
        : "Перерва завершена. Повертаємось до фокусу.",
  });
}

function tick() {
  if (!state.isRunning || !state.endAt) {
    return;
  }

  const now = Date.now();
  const remainingMs = state.endAt - now;
  const nextSeconds = Math.max(0, Math.ceil(remainingMs / 1000));

  if (nextSeconds !== state.secondsLeft) {
    state.secondsLeft = nextSeconds;
    notify();
  }

  if (remainingMs <= 0) {
    completeCurrentMode();
    notify();
  }
}

if (state.isRunning && state.endAt) {
  const remainingMs = state.endAt - Date.now();
  if (remainingMs <= 0) {
    completeCurrentMode();
  } else {
    state.secondsLeft = Math.ceil(remainingMs / 1000);
  }
  notify();
}

window.addEventListener("beforeunload", () => {
  if (tickerId) {
    persist();
  }
});

export function getPomodoroState() {
  return structuredClone(state);
}

export function subscribePomodoro(listener) {
  listeners.add(listener);
  listener(getPomodoroState());
  return () => listeners.delete(listener);
}

export function startPomodoro() {
  if (state.isRunning) {
    return;
  }

  state.isRunning = true;
  state.endAt = Date.now() + state.secondsLeft * 1000;
  notify();
}

export function pausePomodoro() {
  if (!state.isRunning || !state.endAt) {
    return;
  }

  const remainingMs = state.endAt - Date.now();
  state.secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  state.isRunning = false;
  state.endAt = null;
  notify();
}

export function resetPomodoro() {
  state.isRunning = false;
  state.endAt = null;
  state.secondsLeft = getDurationForMode(state.mode, state.settings);
  notify();
}

export function skipPomodoroPhase() {
  const currentMode = state.mode;

  if (currentMode === "work") {
    setMode("shortBreak");
  } else {
    setMode("work");
  }

  emitEvent("toast", {
    message: "Фаза таймера змінена вручну.",
  });

  notify();
}

export function switchPomodoroMode(mode) {
  if (!["work", "shortBreak", "longBreak"].includes(mode)) {
    return;
  }

  setMode(mode);
  notify();
}

export function updatePomodoroSettings(partialSettings) {
  state.settings = sanitizeSettings({
    ...state.settings,
    ...partialSettings,
  });

  state.secondsLeft = getDurationForMode(state.mode, state.settings);
  state.endAt = state.isRunning ? Date.now() + state.secondsLeft * 1000 : null;
  notify();

  emitEvent("toast", {
    message: "Налаштування Pomodoro оновлено.",
  });
}
