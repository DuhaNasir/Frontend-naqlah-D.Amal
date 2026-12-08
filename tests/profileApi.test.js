import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { createApiClient } from "../src/shared/api/apiClient.js";
import { createLiveSession, liveUserQueryKey } from "../src/pages/auth/services/liveSession.js";
import { createLiveProgress } from "../src/shared/context/liveProgressStorage.js";
import {
  profileChanges, profileQuery, saveProfileChanges, syncAuthenticatedProfile,
} from "../src/pages/profile/api/profileApi.js";
import { validateProfileAvatar } from "../src/pages/profile/services/validateProfileAvatar.js";

const scope = ["live-student", 1];
const origin = "https://profile.example.test";
const image = "data:image/png;base64,AAAA";
const user = { user_id: 12, full_name: "Test Student", email: "user@example.test", academic_major: null, avatar_url: null };
const profile = { id: "12", name: user.full_name, email: user.email, major: null, avatar: null };
const file = new File(["synthetic"], "avatar.png", { type: "image/png" });
const response = (overrides = {}) => ({ success: true, user: { ...user, ...overrides } });

test("profile GET maps stable identity, Arabic major and nullable fields", async () => {
  const request = async (path) => {
    assert.equal(path, "/api/profile");
    return response();
  };
  assert.deepEqual(await profileQuery(scope, request, "12").queryFn({}), profile);
  const updated = async () => response({ academic_major: "هندسة البرمجيات", avatar_url: image });
  assert.deepEqual(await profileQuery(scope, updated, "12").queryFn({}), {
    ...profile, major: "هندسة البرمجيات", avatar: image,
  });
  await assert.rejects(profileQuery(scope, request, "13").queryFn({}), { code: "response" });
  await assert.rejects(profileQuery(scope, async () => response({ avatar_url: "javascript:invalid" }), "12").queryFn({}), { code: "response" });
});

test("profile query exposes loading, error and retry, and is disabled in MOCK", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  let succeed = false;
  const request = t.mock.fn(async () => {
    if (!succeed) throw new Error("Simulated failure");
    return response();
  });
  const mockOptions = profileQuery(null, null, null);
  const mock = new QueryObserver(client, mockOptions);
  mock.subscribe(() => {})();
  assert.equal(mock.getCurrentResult().fetchStatus, "idle");
  assert.equal(mockOptions.enabled, false);
  assert.equal(request.mock.callCount(), 0);

  const live = new QueryObserver(client, profileQuery(scope, request, "12"));
  const result = await new Promise((resolve) => {
    const off = live.subscribe((value) => {
      if (value.isError) {
        resolve(value);
        off();
      }
    });
    assert.equal(live.getCurrentResult().isPending, true);
    assert.equal(live.getCurrentResult().isFetching, true);
  });
  assert.equal(result.isError, true);
  succeed = true;
  assert.deepEqual((await live.refetch()).data, profile);
});

test("PATCH includes only changed supported fields, maps null major, and skips no-op saves", async (t) => {
  const request = t.mock.fn(async (path, options) => {
    assert.equal(path, "/api/profile");
    assert.equal(options.method, "PATCH");
    assert.deepEqual(options.body, { full_name: "Edited Student", academic_major: null });
    const { avatar_url, ...updated } = response({ full_name: "Edited Student" }).user;
    return { success: true, user: updated };
  });
  const initial = { ...profile, major: "علوم الحاسب", avatar: image };
  const unchanged = profileChanges({ ...profile, name: ` ${profile.name} ` }, profile);
  assert.deepEqual(unchanged, {});
  await saveProfileChanges({ request, profile, changes: unchanged, onSaved: assert.fail });
  assert.equal(request.mock.callCount(), 0);

  const changes = profileChanges({ ...initial, name: " Edited Student ", major: undefined }, initial);
  const result = await saveProfileChanges({
    request, profile: initial, changes, onSaved: (saved) => {
      assert.equal(saved.name, "Edited Student");
      assert.equal(saved.avatar, image);
    },
  });
  assert.deepEqual(result, { detailsSaved: true, avatarSaved: false });
});

test("the client identifies a Laravel duplicate email without copying server strings", async () => {
  const fetch = async () => Response.json({ errors: {
    email: ["The email has already been taken."],
    academic_major: ["Untrusted validation detail"],
  } }, { status: 422 });
  const transport = createApiClient(origin, fetch);
  const request = async (path, options) => (await transport(path, options)).payload;
  const result = await saveProfileChanges({
    request, profile, changes: { email: "duplicate@example.test" }, file, onSaved: assert.fail,
  });
  assert.equal(result.error.code, "duplicateEmail");
  assert.deepEqual(result.error.fields, ["email", "academic_major"]);
  assert.doesNotMatch(JSON.stringify(result.error), /Untrusted/);
  assert.equal(result.detailsSaved, false);
  assert.equal(result.avatarSaved, false);
  assert.equal(result.operation, "details");
});

test("avatar POST sends FormData with a browser-provided boundary and PATCH still sends JSON", async () => {
  const calls = [];
  const transport = createApiClient(origin, async (url, options) => {
    calls.push({ url, ...options });
    return Response.json(options.method === "PATCH" ? response({ full_name: "Edited Student" }) : {
      success: true, avatar_url: image,
    });
  });
  const signal = new AbortController().signal;
  const token = "synthetic-profile-fixture";
  const request = async (path, options) => (await transport(path, { ...options, token })).payload;
  const saved = [];
  const result = await saveProfileChanges({
    request, profile, changes: { full_name: "Edited Student" }, file, signal,
    onSaved: (data, operation) => saved.push({ data, operation }),
  });
  assert.equal(calls[0].url, `${origin}/api/profile`);
  assert.equal(calls[0].headers["Content-Type"], "application/json");
  assert.equal(calls[0].body, '{"full_name":"Edited Student"}');
  assert.equal(calls[1].url, `${origin}/api/profile/avatar`);
  assert.equal(calls[1].method, "POST");
  assert.ok(calls[1].headers.Authorization === `Bearer ${token}`);
  assert.equal(calls[1].headers.Accept, "application/json");
  assert.equal(calls[1].headers["Content-Type"], undefined);
  assert.equal(calls[1].signal, signal);
  assert.equal(calls[1].body.get("avatar"), file);
  assert.deepEqual(result, { detailsSaved: true, avatarSaved: true });
  assert.deepEqual(saved.map(({ operation }) => operation), ["details", "avatar"]);
  assert.equal(saved[1].data.avatar, image);
});

test("avatar validation checks MIME type, size and actual image dimensions", async () => {
  const good = async () => ({ width: 4096, height: 4096 });
  for (const type of ["image/jpeg", "image/png", "image/webp"]) {
    assert.equal(await validateProfileAvatar({ type, size: 1024 * 1024 }, good), null);
  }
  assert.ok(await validateProfileAvatar({ type: "image/gif", size: 1024 }, good));
  assert.ok(await validateProfileAvatar({ type: "image/png", size: 1024 * 1024 + 1 }, good));
  assert.ok(await validateProfileAvatar({ type: "image/png", size: 0 }, good));
  assert.ok(await validateProfileAvatar(file, async () => ({ width: 4097, height: 100 })));
  assert.ok(await validateProfileAvatar(file, async () => { throw new Error("Unreadable"); }));
});

test("partial save keeps confirmed details and retries only the failed avatar", async () => {
  let avatarFails = true;
  let latest = profile;
  const methods = [];
  const request = async (_, { method }) => {
    methods.push(method);
    if (method === "PATCH") return response({ full_name: "Edited Student" });
    if (avatarFails) throw new Error("Simulated upload failure");
    return { success: true, avatar_url: image };
  };
  const values = { ...profile, name: "Edited Student" };
  const onSaved = (data) => { latest = data; };
  const first = await saveProfileChanges({
    request, profile, changes: profileChanges(values, latest), file, onSaved,
  });
  assert.equal(first.detailsSaved, true);
  assert.equal(first.avatarSaved, false);
  assert.equal(first.operation, "avatar");
  assert.equal(latest.name, values.name);
  assert.equal(latest.avatar, null);

  avatarFails = false;
  const retry = await saveProfileChanges({
    request, profile: latest, changes: profileChanges(values, latest), file, onSaved,
  });
  assert.deepEqual(retry, { detailsSaved: false, avatarSaved: true });
  assert.deepEqual(methods, ["PATCH", "POST", "POST"]);
  assert.equal(latest.avatar, image);
});

test("email changes keep the existing session and progress, and switching removes the old profile scope", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const token = "synthetic-first-session";
  const writeToken = t.mock.fn();
  const live = createLiveSession({
    token,
    queryClient: client,
    authApi: { getUser: async () => profile },
    request: async (_path, { body }) => ({ payload: response({ email: body.email }) }),
    writeToken,
    onChange: () => {},
  });
  const first = live.current;
  const authKey = liveUserQueryKey(first.queryKey);
  client.setQueryData(authKey, await live.verify(first));
  const key = profileQuery(first.queryKey, null, profile.id).queryKey;
  client.setQueryData(key, profile);

  const local = new Map();
  const storage = () => ({
    getItem: (key) => local.get(key) ?? null,
    setItem: (key, value) => local.set(key, value),
  });
  const initial = () => ({ path: "" });
  createLiveProgress(profile, initial, (saved) => saved, storage)
    .replace({ path: "web", email: profile.email, avatar: image }, { persist: true });

  const email = "changed@example.test";
  const result = await saveProfileChanges({
    request: (path, options) => live.request(first, path, options),
    profile, changes: { email }, onSaved(updated) {
      assert.ok(syncAuthenticatedProfile(client, first.queryKey, updated));
      client.setQueryData(key, updated);
    },
  });
  assert.equal(result.detailsSaved, true);
  assert.equal(client.getQueryData(authKey).email, email);
  assert.equal(client.getQueryData(authKey).id, profile.id);
  assert.equal(live.current, first);
  assert.equal(writeToken.mock.callCount(), 0);
  const reloaded = createLiveProgress(client.getQueryData(authKey), initial, (saved) => saved, storage).current;
  assert.equal(reloaded.path, "web");
  assert.equal(reloaded.email, email);
  assert.doesNotMatch([...local.values()][0], /example|data:image/);

  live.start({ token: "synthetic-second-session" });
  assert.equal(client.getQueryData(key), undefined);
  assert.equal(syncAuthenticatedProfile(client, first.queryKey, profile), false);
  assert.notDeepEqual(profileQuery(live.current.queryKey, null, "22").queryKey, key);
});
