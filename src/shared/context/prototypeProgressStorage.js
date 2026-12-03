export const prototypeProgressKey = "naqlah-onboarding-prototype-v1";

export function createPrototypeProgress(initial, write) {
  let current = initial;
  let persisted;

  function save(snapshot) {
    write(snapshot);
    persisted = snapshot;
  }

  return {
    get current() {
      return current;
    },
    replace(change, { persist = false } = {}) {
      const next = typeof change === "function" ? change(current) : change;
      if (persist) save(next);
      current = next;
      return current;
    },
    persist() {
      if (current !== persisted) save(current);
    },
  };
}
