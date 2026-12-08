import assert from "node:assert/strict";
import test from "node:test";
import { createAuthApi } from "../src/pages/auth/api/authApi.js";

import { ApiError } from "../src/shared/api/apiClient.js";

const origin = "https://auth.example.test";
const fixture = { user_id: 12, full_name: "Synthetic User", email: "user@example.test", academic_major: null };
const user = { id: "12", name: fixture.full_name, email: fixture.email, major: null };
const token = "synthetic-fixture-only";
const password = "synthetic-test-password";
const credentials = { email: fixture.email, password };

const json = (data, status = 200) => Response.json(data, { status });
const session = (status = 200) => json({ success: true, user: fixture, token }, status);
const errorWith = (code, status = null, fields = []) => (error) => {
  assert.ok(error instanceof ApiError);
  assert.equal(error.code, code);
  assert.equal(error.status, status);
  assert.deepEqual(error.fields, fields);
  return true;
};

test("LIVE Login posts only verified fields and uses the direct user response", async () => {
  const signal = new AbortController().signal;
  const api = createAuthApi(`${origin}/`, async (url, options) => {
    assert.equal(url, `${origin}/api/login`);
    assert.equal(options.method, "POST");
    assert.deepEqual(options.headers, { Accept: "application/json", "Content-Type": "application/json" });
    assert.deepEqual(JSON.parse(options.body), credentials);
    assert.equal(options.signal, signal);
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    return session();
  });
  assert.deepEqual(await api.login({ ...credentials, major: "أخرى" }, { signal }), { token, user });
});

test("LIVE Registration maps name and confirmation and includes the selected major", async () => {
  const api = createAuthApi(origin, async (url, options) => {
    assert.equal(url, `${origin}/api/register`);
    assert.equal(options.method, "POST");
    assert.deepEqual(JSON.parse(options.body), {
      full_name: user.name, email: user.email, password, password_confirmation: password, academic_major: "أخرى",
    });
    return json({ success: true, user: { ...fixture, academic_major: "أخرى" }, token }, 201);
  });
  assert.deepEqual(await api.register({
    ...credentials, name: user.name, passwordConfirmation: password, major: "أخرى",
  }), { token, user: { ...user, major: "أخرى" } });
});

test("LIVE user retrieval and logout send bearer credentials only to the configured API", async () => {
  const requests = [];
  const signal = new AbortController().signal;
  const api = createAuthApi(origin, async (url, options) => {
    requests.push([url, options.method]);
    assert.deepEqual(options.headers, { Accept: "application/json", Authorization: `Bearer ${token}` });
    assert.equal(options.credentials, "omit");
    assert.equal(options.signal, signal);
    assert.equal(options.body, undefined);
    return url.endsWith("/user")
      ? json({ success: true, user: { ...fixture, academic_major: "أخرى" } })
      : json({ success: true, message: "Synthetic logout confirmation." });
  });
  assert.deepEqual(await api.getUser(token, { signal }), { ...user, major: "أخرى" });
  assert.equal(await api.logout(token, { signal }), undefined);
  assert.deepEqual(requests, [[`${origin}/api/user`, "GET"], [`${origin}/api/logout`, "POST"]]);
});

test("LIVE logout accepts 204 and empty 200 responses, and rejects explicit failures", async () => {
  const noContent = createAuthApi(origin, async () => new Response(null, { status: 204 }));
  assert.equal(await noContent.logout(token), undefined);
  const empty = createAuthApi(origin, async () => new Response(null));
  assert.equal(await empty.logout(token), undefined);
  const unconfirmed = createAuthApi(origin, async () => json({ success: false }));
  await assert.rejects(unconfirmed.logout(token), errorWith("response", 200));
});

test("LIVE invalid credentials and validation failures expose only classified errors", async () => {
  const literal = "The provided credentials are incorrect.";
  const rejected = createAuthApi(origin, async () => json({ message: literal, errors: { email: [literal] } }, 422));
  await assert.rejects(rejected.login(credentials), errorWith("credentials", 422));

  const invalid = createAuthApi(origin, async () => json({
    message: "synthetic raw error body",
    errors: { email: ["synthetic email error"], password_confirmation: ["synthetic password error"], other: ["ignored"] },
  }, 422));
  await assert.rejects(invalid.register(credentials), (error) => {
    assert.doesNotMatch(JSON.stringify(error), /synthetic|ignored/);
    assert.doesNotMatch(error.message, /synthetic/);
    return errorWith("validation", 422, ["email", "password_confirmation"])(error);
  });
});

test("LIVE distinguishes confirmed unauthorized status, rate limits, and invalid response shapes", async () => {
  const unauthorized = createAuthApi(origin, async () => json({ message: "Unauthenticated." }, 401));
  await assert.rejects(unauthorized.getUser(token), errorWith("unauthorized", 401));
  const limited = createAuthApi(origin, async () => new Response(null, { status: 429 }));
  await assert.rejects(limited.login(credentials), errorWith("http", 429));
  const obsolete = createAuthApi(origin, async () => json({ success: true, data: { user: fixture }, token }));
  await assert.rejects(obsolete.login(credentials), errorWith("response", 200));
  const missingToken = createAuthApi(origin, async () => json({ success: true, user: fixture }));
  await assert.rejects(missingToken.login(credentials), errorWith("response", 200));
  const invalidUser = createAuthApi(origin, async () => json({ success: true, user: { ...fixture, user_id: false } }));
  await assert.rejects(invalidUser.getUser(token), errorWith("response", 200));
});

test("LIVE rejects invalid origins and malformed bearer credentials before Fetch", async () => {
  const fetchImpl = test.mock.fn(async () => session());
  for (const value of [undefined, "http://auth.example.test", `${origin}/api`, `${origin}?query=yes`, `${origin}#hash`, "https://name:pass@auth.example.test"]) {
    await assert.rejects(createAuthApi(value, fetchImpl).login(credentials), errorWith("unavailable"));
  }
  await assert.rejects(createAuthApi(origin, fetchImpl).getUser(undefined), errorWith("unauthorized"));
  await assert.rejects(createAuthApi(origin, fetchImpl).logout("line\r\nbreak"), errorWith("unauthorized"));
  assert.equal(fetchImpl.mock.callCount(), 0);
});

test("LIVE handles network failures and sanitizes request cancellation", async () => {
  const failure = createAuthApi(origin, async () => { throw new Error("synthetic network diagnostic"); });
  await assert.rejects(failure.login(credentials), errorWith("network"));

  const controller = new AbortController();
  const fetchImpl = test.mock.fn(async () => {
    controller.abort("synthetic caller-owned secret");
    return session();
  });
  const api = createAuthApi(origin, fetchImpl);
  const options = { signal: controller.signal };
  await assert.rejects(api.login(credentials, options), { name: "AbortError", message: "API request cancelled." });
  await assert.rejects(api.login(credentials, options), { name: "AbortError" });
  assert.equal(fetchImpl.mock.callCount(), 1);
});

test("LIVE duplicate registration and login 401 map to form errors", async () => {
  const duplicate = createAuthApi(origin, async () => json({
    errors: { email: ["The email has already been taken."] },
  }, 422));
  await assert.rejects(duplicate.register(credentials), errorWith("duplicateEmail", 422, ["email"]));

  const unauthorized = createAuthApi(origin, async () => json({ success: false }, 401));
  await assert.rejects(unauthorized.login(credentials), errorWith("credentials", 401));
});
