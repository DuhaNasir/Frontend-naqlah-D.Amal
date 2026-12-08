import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import {
  careerOptionsQuery, careerSelectionQuery, getAvailableCareers,
  getCareerSelection, saveCareerSelection,
} from "../src/pages/profile/api/careerSelectionApi.js";

test("career API reads database IDs and supports a null current selection", async () => {
  const careers = await getAvailableCareers(async (path) => {
    assert.equal(path, "/api/career-paths");
    return { careers: [{ path_id: 41, name: "Web" }] };
  });
  assert.deepEqual(careers.map(({ id, name }) => ({ id, name })), [{ id: 41, name: "Web" }]);
  assert.equal(await getCareerSelection(async () => ({ selected_path_id: null })), null);
});

test("career change sends verified payload and returns the authoritative selection", async () => {
  let call;
  const saved = await saveCareerSelection(async (path, options) => {
    call = { path, ...options };
    return { selected_path_id: 41 };
  }, 41);
  assert.equal(saved, 41);
  assert.deepEqual({ path: call.path, method: call.method, body: call.body }, {
    path: "/api/career-selection", method: "PUT", body: { path_id: 41 },
  });
});

test("career query caches are isolated by student scope", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const first = careerSelectionQuery(["student", 1], async () => ({ selected_path_id: 41 }));
  const second = careerSelectionQuery(["student", 2], async () => ({ selected_path_id: null }));
  await Promise.all([client.fetchQuery(first), client.fetchQuery(second)]);
  assert.equal(client.getQueryData(first.queryKey), 41);
  assert.equal(client.getQueryData(second.queryKey), null);
  assert.notDeepEqual(careerOptionsQuery(["student", 1], () => {}).queryKey, careerOptionsQuery(["student", 2], () => {}).queryKey);
});

test("career API rejects malformed payloads and failed saves preserve cached state", async (t) => {
  await assert.rejects(getAvailableCareers(async () => ({ careers: [{ path_id: "web", name: "Web" }] })), { code: "response" });
  await assert.rejects(saveCareerSelection(async () => { throw Object.assign(new Error("failed"), { status: 404 }); }, 41), { status: 404 });
  const client = new QueryClient();
  t.after(() => client.clear());
  const query = careerSelectionQuery(["student", 3], async () => ({ selected_path_id: 41 }));
  await client.fetchQuery(query);
  try { await saveCareerSelection(async () => { throw new Error("failed"); }, 42); } catch {}
  assert.equal(client.getQueryData(query.queryKey), 41);
});
