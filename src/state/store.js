export function createStore(initialState) {
  let state = structuredClone(initialState);
  const subscribers = new Set();

  return {
    getState() {
      return structuredClone(state);
    },
    setState(updater) {
      const nextState =
        typeof updater === "function" ? updater(structuredClone(state)) : updater;

      state = structuredClone(nextState);
      subscribers.forEach((listener) => listener(this.getState()));
    },
    subscribe(listener) {
      subscribers.add(listener);
      return () => subscribers.delete(listener);
    },
  };
}
