export function readJson(key, fallbackValue) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return structuredClone(fallbackValue);
    }

    return JSON.parse(raw);
  } catch {
    return structuredClone(fallbackValue);
  }
}

export function writeJson(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}
