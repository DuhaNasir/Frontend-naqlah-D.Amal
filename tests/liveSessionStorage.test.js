import assert from "node:assert/strict";
import test from "node:test";
import { readLiveToken, writeLiveToken } from "../src/pages/auth/services/liveSessionStorage.js";

test("LIVE session survives a new module instance and clearing leaves MOCK storage intact", async (t) => {
  const tab = new Map();
  const mock = new Map([["logged", "true"]]);
  for (const [name, storage] of [["sessionStorage", tab], ["localStorage", mock]]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: (key) => storage.delete(key),
      },
    });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }
  const fixture = "synthetic-session";
  assert.equal(readLiveToken(), null);
  writeLiveToken(fixture);
  const reloaded = await import("../src/pages/auth/services/liveSessionStorage.js?reload");
  assert.ok(reloaded.readLiveToken() === fixture);
  reloaded.writeLiveToken(null);
  assert.equal(readLiveToken(), null);
  assert.deepEqual([...mock], [["logged", "true"]]);
});
