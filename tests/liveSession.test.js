import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { createApiClient } from "../src/shared/api/apiClient.js";
import { createAuthApi } from "../src/pages/auth/api/authApi.js";
import { createLiveSession } from "../src/pages/auth/services/liveSession.js";

const origin = "https://api.example.test";
const first = "synthetic-first-session";
const second = "synthetic-second-session";

function fixture(t, fetchImpl, { blockRemoval = false } = {}) {
  let stored = first;
  const queryClient = new QueryClient();
  const session = createLiveSession({
    token: stored,
    authApi: createAuthApi(origin, fetchImpl),
    request: createApiClient(origin, fetchImpl),
    queryClient,
    writeToken(token) {
      if (token === null && blockRemoval) throw new Error("Storage unavailable");
      stored = token;
    },
    onChange: () => {},
  });
  t.after(() => queryClient.clear());
  return { session, queryClient, stored: () => stored };
}

test("shared requests attach Bearer on GET and POST, accept cancellation, and reject foreign paths", async (t) => {
  const signal = new AbortController().signal;
  const fetchImpl = t.mock.fn(async (url, options) => {
    assert.equal(url, `${origin}/api/resource`);
    assert.equal(options.headers.Authorization, `Bearer ${first}`);
    assert.equal(options.signal, signal);
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    return Response.json({ method: options.method, body: JSON.parse(options.body ?? "null") });
  });
  const { session } = fixture(t, fetchImpl);
  const active = session.current;
  assert.deepEqual(await session.request(active, "/api/resource", { signal }), { method: "GET", body: null });
  assert.deepEqual(await session.request(active, "/api/resource", {
    method: "POST", body: { value: 1 }, signal,
  }), { method: "POST", body: { value: 1 } });

  for (const path of ["https://other.example.test/api/resource", "//other.example.test/api/resource", "/api/../../outside"]) {
    await assert.rejects(session.request(active, path), { code: "path" });
  }
  assert.equal(fetchImpl.mock.callCount(), 2);
});

test("network, server and validation errors retain the session; confirmed 401 clears it", async (t) => {
  let outcome = "offline";
  const { session, queryClient, stored } = fixture(t, async () => {
    if (outcome === "offline") throw new Error("Synthetic network failure");
    if (outcome === 422) return Response.json({ errors: { title: ["Synthetic validation detail"] } }, { status: 422 });
    return new Response(null, { status: outcome });
  });
  const active = session.current;
  const key = [...active.queryKey, "resource"];
  queryClient.setQueryData(key, "first student's cache");

  await assert.rejects(session.request(active, "/api/resource"), { code: "network", status: null });
  outcome = 503;
  await assert.rejects(session.request(active, "/api/resource"), { code: "http", status: 503 });
  outcome = 422;
  await assert.rejects(session.request(active, "/api/resource"), { code: "validation", fields: ["title"] });
  assert.ok(session.current === active);
  assert.ok(stored() === first);
  assert.ok(queryClient.getQueryData(key));

  outcome = 401;
  await assert.rejects(session.request(active, "/api/resource"), { code: "unauthorized", status: 401 });
  assert.equal(session.current.token, null);
  assert.equal(stored(), null);
  assert.equal(queryClient.getQueryData(key), undefined);
});

test("successful server logout discards cached queries even if removing the stored token fails", async (t) => {
  const { session, queryClient } = fixture(t, async (url, options) => {
    assert.equal(url, `${origin}/api/logout`);
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, `Bearer ${first}`);
    return new Response(null, { status: 204 });
  }, { blockRemoval: true });
  const oldSession = session.current;
  const authKey = [...oldSession.queryKey, "user"];
  const featureKey = [...oldSession.queryKey, "resource"];
  queryClient.setQueryData(authKey, { verified: true });
  queryClient.setQueryData(featureKey, "private");
  queryClient.setQueryData(["public"], "public");
  assert.equal(await session.signOut(), true);
  assert.equal(session.current.token, null);
  assert.equal(queryClient.getQueryData(authKey), undefined);
  assert.equal(queryClient.getQueryData(featureKey), undefined);
  assert.equal(queryClient.getQueryData(["public"]), "public");
});

test("switching accounts evicts only the old scope and ignores late responses from it", async (t) => {
  let respond;
  const { session, queryClient, stored } = fixture(t, () => new Promise((resolve) => { respond = resolve; }));
  const oldSession = session.current;
  const oldKey = [...oldSession.queryKey, "resource"];
  queryClient.setQueryData(oldKey, "first");
  const oldRequest = session.request(oldSession, "/api/resource");
  session.start({ token: second });
  const newSession = session.current;
  const newKey = [...newSession.queryKey, "resource"];
  queryClient.setQueryData(newKey, "second");
  respond(new Response(null, { status: 401 }));
  await assert.rejects(oldRequest, { name: "AbortError" });

  assert.notDeepEqual(newKey, oldKey);
  assert.equal(queryClient.getQueryData(oldKey), undefined);
  assert.equal(queryClient.getQueryData(newKey), "second");
  assert.ok(stored() === second);
  await assert.rejects(session.request(oldSession, "/api/resource"), { name: "AbortError" });
});

test("startup verification clears an invalid saved token and temporary logout failure keeps it", async (t) => {
  const { session, queryClient, stored } = fixture(t, async (url) => {
    if (url.endsWith("/logout")) return new Response(null, { status: 503 });
    return new Response(null, { status: 401 });
  });
  const active = session.current;
  await assert.rejects(session.signOut(), { status: 503 });
  assert.ok(session.current === active);
  const key = [...active.queryKey, "user"];
  await assert.rejects(queryClient.fetchQuery({
    queryKey: key,
    queryFn: ({ signal }) => session.verify(active, signal),
  }));
  assert.equal(session.current.token, null);
  assert.equal(stored(), null);
  assert.equal(queryClient.getQueryState(key), undefined);
});
