import { readJson, writeJson } from "./storage.js";

const STORAGE_KEY = "prepflow.progress.v1";

const defaultState = {
  focusSubjectId: "eng_reading",
  subjects: [
    {
      id: "eng_reading",
      title: "Англійська: Reading",
      completed: 3,
      target: 20,
    },
    {
      id: "eng_vocabulary",
      title: "Англійська: Vocabulary",
      completed: 6,
      target: 30,
    },
    {
      id: "critical_thinking",
      title: "Логіка та аналітика",
      completed: 2,
      target: 16,
    },
    {
      id: "writing",
      title: "Есе та аргументація",
      completed: 1,
      target: 12,
    },
  ],
};

let state = hydrate(readJson(STORAGE_KEY, defaultState));
const listeners = new Set();

function hydrate(raw) {
  const merged = {
    ...defaultState,
    ...raw,
  };

  return {
    focusSubjectId: merged.focusSubjectId || defaultState.focusSubjectId,
    subjects: Array.isArray(merged.subjects)
      ? merged.subjects.map((subject) => ({
          ...subject,
          completed: Math.max(0, Number.parseInt(subject.completed, 10) || 0),
          target: Math.max(1, Number.parseInt(subject.target, 10) || 1),
        }))
      : structuredClone(defaultState.subjects),
  };
}

function persist() {
  writeJson(STORAGE_KEY, state);
}

function notify() {
  persist();
  const snapshot = getProgressState();
  listeners.forEach((listener) => listener(snapshot));
}

export function getProgressState() {
  return structuredClone(state);
}

export function subscribeProgress(listener) {
  listeners.add(listener);
  listener(getProgressState());
  return () => listeners.delete(listener);
}

export function setFocusSubject(subjectId) {
  state.focusSubjectId = subjectId;
  notify();
}

export function incrementFocusSubject(delta = 1) {
  const points = Math.max(1, Number.parseInt(delta, 10) || 1);

  state.subjects = state.subjects.map((subject) => {
    if (subject.id !== state.focusSubjectId) {
      return subject;
    }

    return {
      ...subject,
      completed: Math.min(subject.target, subject.completed + points),
    };
  });

  notify();
}

export function setSubjectCompleted(subjectId, value) {
  const completed = Math.max(0, Number.parseInt(value, 10) || 0);

  state.subjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }

    return {
      ...subject,
      completed: Math.min(subject.target, completed),
    };
  });

  notify();
}

export function calculateOverallProgress(progressState = state) {
  const totalCompleted = progressState.subjects.reduce(
    (sum, subject) => sum + subject.completed,
    0
  );
  const totalTarget = progressState.subjects.reduce(
    (sum, subject) => sum + subject.target,
    0
  );

  return {
    totalCompleted,
    totalTarget,
    percentage: Math.round((totalCompleted / totalTarget) * 100),
  };
}
