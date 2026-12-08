import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { createApiClient } from "../src/shared/api/apiClient.js";
import {
  buildCvCandidateDecisions, candidatesQuery, confirmedSkillsQuery, extractCv,
  pendingCandidates, pendingCvReviews, submitCandidateDecisions,
} from "../src/pages/auth/api/liveCvApi.js";
import { validateCvFile, withCvUploadLock } from "../src/pages/auth/services/liveCvEligibility.js";
import { confirmedSkillQueries, refreshConfirmedSkillQueries } from "../src/shared/api/confirmedSkillCache.js";

const row = (id, status = "pending", source = 22, sourceType = "cv") => ({
  candidate_id: id,
  skill_id: id + 100,
  skill_name: "Git",
  status,
  state: "extracted",
  source_id: source,
  source_type: sourceType,
});
const file = new File(["sample"], "resume.pdf", { type: "application/pdf" });

test("the shared client sends multipart without adding a header and still serializes JSON", async () => {
  const signal = new AbortController().signal;
  const calls = [];
  const request = createApiClient("https://api.example.test", async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({ data: { source_id: 22, source_type: "cv", candidates: [row(1)] } });
  });
  const token = "synthetic-auth-fixture";
  const protectedRequest = (path, options) => request(path, { ...options, token }).then(({ payload }) => payload);
  const extraction = await extractCv(protectedRequest, file, signal);
  assert.equal(extraction.sourceId, "22");
  assert.equal(extraction.candidates[0].id, "1");
  assert.equal(extraction.candidates[0].skillId, "101");
  assert.equal(calls[0].url, "https://api.example.test/api/skill-extraction/cv");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].body.get("file"), file);
  assert.equal(calls[0].headers["Content-Type"], undefined);
  assert.ok(calls[0].headers.Authorization === `Bearer ${token}`);
  assert.equal(calls[0].signal, signal);

  await protectedRequest("/api/example", { method: "POST", body: { value: 1 } });
  assert.equal(calls[1].headers["Content-Type"], "application/json");
  assert.equal(calls[1].body, '{"value":1}');
});

test("extraction supports empty results and propagates validation and uncertain failures", async () => {
  assert.deepEqual(await extractCv(async () => ({ data: { source_id: 22, source_type: "cv", candidates: [] } }), file),
    { sourceId: "22", candidates: [] });
  await assert.rejects(extractCv(async () => ({ data: { source_id: 22, candidates: [] } }), file), { code: "response" });
  await assert.rejects(extractCv(async () => ({ data: { source_id: 22, source_type: "practical_work", candidates: [] } }), file), { code: "response" });

  const request = createApiClient("https://api.example.test", async () => Response.json({
    errors: { file: ["Test error"] },
  }, { status: 422 }));
  await assert.rejects(extractCv(request, file), { code: "validation", fields: ["file"] });
  await assert.rejects(extractCv(async () => { throw new Error("offline"); }, file), /offline/);
});

test("identical CV re-upload keeps the backend source ID and its confirmed and rejected decisions", async () => {
  let calls = 0;
  const response = {
    data: {
      source_id: 22,
      source_type: "cv",
      candidates: [row(1, "confirmed"), row(2, "rejected")],
    },
  };
  const request = async () => { calls += 1; return response; };
  const first = await extractCv(request, file);
  const second = await extractCv(request, file);
  assert.equal(calls, 2);
  assert.equal(second.sourceId, first.sourceId);
  assert.deepEqual(second.candidates.map(({ id, status }) => ({ id, status })), [
    { id: "1", status: "confirmed" },
    { id: "2", status: "rejected" },
  ]);
});

test("LIVE file validation accepts PDF, DOCX and TXT up to five MiB", () => {
  for (const name of ["resume.PDF", "resume.docx", "resume.txt"]) {
    assert.equal(validateCvFile({ name, size: 5 * 1024 * 1024 }), null);
  }
  assert.ok(validateCvFile({ name: "resume.pdf", size: 5 * 1024 * 1024 + 1 }));
  assert.ok(validateCvFile({ name: "resume.pdf", size: 0 }));
  assert.ok(validateCvFile({ name: "resume.doc", size: 100 }));
});

test("direct entry and refresh load authoritative data under each student's query scope", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const first = ["live-student", 1];
  const second = ["live-student", 2];
  const fetchFirst = async () => ({ data: { candidates: [row(1), row(2, "confirmed"), row(3, "rejected")] } });
  const fetchSecond = async () => ({ data: [row(4)] });

  const candidates = await client.fetchQuery(candidatesQuery(first, fetchFirst));
  assert.deepEqual(pendingCandidates(candidates).map(({ id }) => id), ["1"]);
  assert.deepEqual(pendingCandidates(candidates, "wrong-source"), []);
  assert.deepEqual(pendingCandidates(candidates, "22").map(({ id }) => id), ["1"]);
  assert.deepEqual(pendingCandidates(await client.fetchQuery(candidatesQuery(second, fetchSecond)))
    .map(({ id }) => id), ["4"]);
  assert.equal(client.getQueryData(candidatesQuery(first, fetchFirst).queryKey).length, 3);
  const refresh = new QueryClient();
  t.after(() => refresh.clear());
  const refreshedQuery = candidatesQuery(["live-student", 99], fetchFirst);
  assert.equal(refresh.getQueryData(refreshedQuery.queryKey), undefined);
  assert.deepEqual(pendingCandidates(await refresh.fetchQuery(refreshedQuery)).map(({ id }) => id), ["1"]);
  const result = await refresh.fetchQuery(confirmedSkillsQuery(first, async () => ({
    data: { confirmed: [{ skill_id: 102, skill: { name: "Git" } }] },
  })));
  assert.deepEqual(result, [{ id: "102", name: "Git" }]);
  assert.equal(candidatesQuery(null, null).enabled, false);
});

test("CV review is scoped to its CV source and candidate IDs, excluding colliding work and older CV sources", () => {
  const current = [
    { id: "1", skillId: "101", sourceId: "22", sourceType: "cv", status: "pending", state: "extracted" },
    { id: "2", skillId: "102", sourceId: "22", sourceType: "cv", status: "pending", state: "extracted" },
    { id: "3", skillId: "103", sourceId: "22", sourceType: "practical_work", status: "pending", state: "extracted" },
    { id: "4", skillId: "104", sourceId: "21", sourceType: "cv", status: "pending", state: "extracted" },
    { id: "5", skillId: "105", sourceId: "22", sourceType: "cv", status: "rejected", state: "rejected" },
  ];
  assert.deepEqual(pendingCandidates(current, "22", ["1", "2", "3"]).map(({ id }) => id), ["1", "2"]);
  assert.deepEqual(pendingCvReviews(current), [
    { sourceId: "22", candidateIds: ["1", "2"] },
    { sourceId: "21", candidateIds: ["4"] },
  ]);
});

test("CV decisions associate already-confirmed skills without showing them again and preserve prior decisions", () => {
  const current = [
    { id: "1", skillId: "101", sourceId: "22", sourceType: "cv", status: "pending", state: "extracted" },
    { id: "2", skillId: "102", sourceId: "22", sourceType: "cv", status: "pending", state: "extracted" },
    { id: "3", skillId: "103", sourceId: "22", sourceType: "cv", status: "confirmed", state: "confirmed" },
    { id: "4", skillId: "104", sourceId: "22", sourceType: "cv", status: "rejected", state: "rejected" },
    { id: "5", skillId: "105", sourceId: "22", sourceType: "practical_work", status: "pending", state: "extracted" },
  ];
  const decisions = buildCvCandidateDecisions(current, { sourceId: "22", candidateIds: ["1", "2", "3", "4", "5"] },
    [{ id: "101", name: "Python" }, { id: "999", name: "HTML" }], new Map([["2", false]]));
  assert.deepEqual([...decisions], [["1", true], ["2", false]]);
  assert.deepEqual([...buildCvCandidateDecisions(current, { sourceId: "22", candidateIds: ["3", "4"] },
    [{ id: "101", name: "Python" }])], []);
});

test("explicit draft decisions POST without a body and retries skip completed decisions", async () => {
  const decisions = new Map([["1", true], ["2", false], ["3", true], ["4", true]]);
  const current = () => [
    { id: "1", status: "pending", state: "extracted" },
    { id: "2", status: "pending", state: "extracted" },
    { id: "3", status: "confirmed", state: "extracted" },
    { id: "4", status: "rejected", state: "extracted" },
    { id: "5", status: "pending", state: "extracted" },
  ];
  const paths = [];
  const saved = [];
  const signal = new AbortController().signal;
  let fail = true;
  const request = async (path, options) => {
    paths.push(path);
    assert.deepEqual(options, { method: "POST", signal });
    if (fail && path.endsWith("/reject")) throw new Error("temporary");
  };
  await assert.rejects(submitCandidateDecisions(request, current(), decisions, signal, (id) => saved.push(id)), /temporary/);
  assert.deepEqual(saved, ["1"]);
  fail = false;
  const refreshed = current().map((candidate) => candidate.id === "1" ? { ...candidate, status: "confirmed" } : candidate);
  await submitCandidateDecisions(request, refreshed, decisions, signal, (id) => saved.push(id));
  assert.deepEqual(paths, [
    "/api/student-skills/candidates/1/confirm",
    "/api/student-skills/candidates/2/reject",
    "/api/student-skills/candidates/2/reject",
  ]);
  assert.deepEqual(saved, ["1", "2"]);
});

test("re-upload locking prevents concurrent requests but releases after success or failure", async () => {
  let release;
  const first = withCvUploadLock("existing-student", new AbortController().signal, () =>
    new Promise((resolve) => { release = resolve; }));
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(await withCvUploadLock("existing-student", new AbortController().signal, async () => "duplicate"),
    { acquired: false });
  release("uploaded");
  assert.deepEqual(await first, { acquired: true, result: "uploaded" });

  await assert.rejects(withCvUploadLock("existing-student", new AbortController().signal, async () => {
    throw new Error("ambiguous network failure");
  }), /ambiguous network failure/);
  assert.deepEqual(await withCvUploadLock("existing-student", new AbortController().signal, async () => "retry"),
    { acquired: true, result: "retry" });
  assert.deepEqual(await withCvUploadLock("unknown-history-student", new AbortController().signal, async () => "upload"),
    { acquired: true, result: "upload" });
});

test("shared confirmed-skill refresh updates Profile and Practical Work caches without crossing students", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const scope = ["live-student", 31];
  const otherScope = ["live-student", 32];
  let names = ["Python", "HTML"];
  const request = async (path) => path.endsWith("/confirmed")
    ? { data: { confirmed: names.map((name, index) => ({ skill_id: index + 1, skill_name: name })) } }
    : { confirmed_skills: names };

  const queries = confirmedSkillQueries(scope, request);
  const other = confirmedSkillQueries(otherScope, request);
  assert.notDeepEqual(queries.map(({ queryKey }) => queryKey), other.map(({ queryKey }) => queryKey));
  await Promise.all(queries.map((query) => client.fetchQuery(query)));
  await Promise.all(other.map((query) => client.fetchQuery(query)));

  names = ["Python", "HTML", "React"];
  await refreshConfirmedSkillQueries(client, scope, request);
  assert.deepEqual(client.getQueryData(queries[0].queryKey).map(({ name }) => name), names);
  assert.deepEqual(client.getQueryData(queries[1].queryKey), names);
  assert.deepEqual(client.getQueryData(other[0].queryKey).map(({ name }) => name), ["Python", "HTML"]);

  // Existing confirmations remain in the server-authoritative collection.
  names = ["Python", "HTML"];
  await refreshConfirmedSkillQueries(client, scope, request);
  assert.deepEqual(client.getQueryData(queries[1].queryKey), ["Python", "HTML"]);
});
