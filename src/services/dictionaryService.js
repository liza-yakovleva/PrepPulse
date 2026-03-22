import { readJson, writeJson } from "./storage.js";
import { emitEvent } from "../utils/eventBus.js";

const STORAGE_KEY = "prepflow.dictionary.v1";

const defaultState = {
  words: [
    {
      id: "w-1",
      term: "mitigate",
      translation: "пом'якшувати",
      example: "Early planning helps mitigate exam stress.",
      known: false,
    },
    {
      id: "w-2",
      term: "coherent",
      translation: "послідовний, логічний",
      example: "Your essay should present a coherent argument.",
      known: false,
    },
    {
      id: "w-3",
      term: "constraint",
      translation: "обмеження",
      example: "Time is the biggest constraint during preparation.",
      known: true,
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
  const snapshot = getDictionaryState();
  listeners.forEach((listener) => listener(snapshot));
}

export function getDictionaryState() {
  return structuredClone(state);
}

export function subscribeDictionary(listener) {
  listeners.add(listener);
  listener(getDictionaryState());
  return () => listeners.delete(listener);
}

export function toggleWordKnown(id) {
  state.words = state.words.map((word) =>
    word.id === id ? { ...word, known: !word.known } : word
  );
  notify();
}

export function addWord(payload) {
  const term = payload.term?.trim();
  const translation = payload.translation?.trim();

  if (!term || !translation) {
    return;
  }

  state.words = [
    {
      id: `w-${Date.now()}`,
      term,
      translation,
      example: payload.example?.trim() || "",
      known: false,
    },
    ...state.words,
  ];

  notify();
  emitEvent("toast", {
    message: "Слово додано до словника.",
  });
}

export function removeWord(id) {
  const nextWords = state.words.filter((word) => word.id !== id);

  if (nextWords.length === state.words.length) {
    return;
  }

  state.words = nextWords;
  notify();

  emitEvent("toast", {
    message: "Слово видалено зі словника.",
  });
}
