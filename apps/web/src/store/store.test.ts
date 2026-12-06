import { describe, expect, it } from 'vitest';
import { createStore } from './store';

describe('createStore', () => {
  it('notifies subscribers after each change and stops after unsubscribe', () => {
    const store = createStore(1);
    const seen: number[] = [];
    const unsubscribe = store.subscribe((value) => seen.push(value));
    store.set(2);
    store.update((value) => value + 1);
    unsubscribe();
    store.set(10);
    expect(seen).toEqual([2, 3]);
    expect(store.get()).toBe(10);
  });
});
