const eventTarget = new EventTarget();

export function emitEvent(type, detail = {}) {
  eventTarget.dispatchEvent(new CustomEvent(type, { detail }));
}

export function onEvent(type, callback) {
  const handler = (event) => callback(event.detail);
  eventTarget.addEventListener(type, handler);

  return () => {
    eventTarget.removeEventListener(type, handler);
  };
}
