import { readJson, writeJson } from "./storage.js";
import { emitEvent } from "../utils/eventBus.js";

const STORAGE_KEY = "prepflow.deadlines.v1";

function futureDate(daysAhead) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

const defaultState = {
  deadlines: [
    {
      id: "dl-1",
      title: "Пробний тест ЄВІ",
      date: futureDate(5),
      category: "Тест",
      notes: "Провести в умовах, максимально наближених до реальних",
    },
    {
      id: "dl-2",
      title: "Повторити 150 нових слів",
      date: futureDate(2),
      category: "Словник",
      notes: "Фокус на академічній лексиці",
    },
  ],
};

let state = readJson(STORAGE_KEY, defaultState);
const listeners = new Set();

function persist() {
  writeJson(STORAGE_KEY, state);
}

function notify() {
  persist();
  const snapshot = getDeadlineState();
  listeners.forEach((listener) => listener(snapshot));
}

export function getDeadlineState() {
  return structuredClone(state);
}

export function subscribeDeadlines(listener) {
  listeners.add(listener);
  listener(getDeadlineState());
  return () => listeners.delete(listener);
}

export function addDeadline(payload) {
  const title = payload.title?.trim();
  const date = payload.date;

  if (!title || !date) {
    return;
  }

  state.deadlines = [
    ...state.deadlines,
    {
      id: `dl-${Date.now()}`,
      title,
      date,
      category: payload.category?.trim() || "План",
      notes: payload.notes?.trim() || "",
    },
  ].sort((a, b) => a.date.localeCompare(b.date));

  notify();
  emitEvent("toast", {
    message: "Дедлайн додано до календаря.",
  });
}

export function removeDeadline(id) {
  state.deadlines = state.deadlines.filter((deadline) => deadline.id !== id);
  notify();
}
