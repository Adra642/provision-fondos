/** Observer-based store: subscribers are notified after every state change. */
export interface Store<T> {
  get(): T;
  set(next: T): void;
  update(change: (current: T) => T): void;
  /** Registers a listener and returns the function that removes it. */
  subscribe(listener: (state: T) => void): () => void;
}

/** Creates a store holding `initial`. Listeners are not called on subscribe. */
export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<(state: T) => void>();
  const store: Store<T> = {
    get: () => state,
    set(next) {
      state = next;
      for (const listener of [...listeners]) listener(state);
    },
    update(change) {
      store.set(change(state));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return store;
}
