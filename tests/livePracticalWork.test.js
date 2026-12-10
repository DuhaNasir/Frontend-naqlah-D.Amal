import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { candidatesQuery, confirmedSkillsQuery, readCandidate, saveCandidateDecisions } from "../src/shared/api/studentSkills.js";
import {
  candidateChoices, createWorkOnce, deleteLiveWork, extractWork, readWorkReviews, roadmapSkillCandidates, saveLiveWork, workCandidates,
  workPayload, worksQuery, writeWorkReviews,
} from "../src/pages/practical-work/services/livePracticalWork.js";
import { workReviewChips } from "../src/pages/practical-work/services/workReviewChips.js";
import { associatedWorkSkills, conceptDraftError, conceptEntryError, minimumConceptMessage, unaddedConceptMessage, workEditorFields, workTypeLabel } from "../src/pages/practical-work/services/workEditorValues.js";
import { createWork, editWork } from "../src/pages/practical-work/services/workService.js";
import { createPrototypeProgress } from "../src/shared/context/prototypeProgressStorage.js";
import { ApiError } from "../src/shared/api/apiClient.js";

const row = { work_id: 7, title: "Lab", work_type: "لاب", description: "Describe this lab\nconst n = 1;", concepts: ["Git"] };
const candidate = (id, sourceId = 7, sourceType = "practical_work", status = "pending") => ({
  candidate_id: id, source_id: sourceId, source_type: sourceType, skill_name: "Git", status,
});
const storage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) };
};

test("create persists optional description and extraction retries use the saved work ID", async () => {
  const calls = [];
  let extractFails = true;
  const signal = new AbortController().signal;
  const request = async (path, options) => {
    calls.push(path);
    assert.equal(options.signal, signal);
    if (path === "/api/practical-works") {
      assert.equal(options.method, "POST");
      assert.deepEqual(options.body, { title: row.title, work_type: row.work_type, description: row.description, concepts: ["Git"] });
      return { project: row };
    }
    assert.deepEqual(options.body, { source_id: row.work_id });
    if (extractFails) throw new ApiError("network");
    return { data: { source_id: 7, source_type: "practical_work", dictionary_version: "1", candidates: [candidate(11)] } };
  };
  const body = workPayload({ title: row.title, type: row.work_type, description: row.description, concepts: ["Git"] });
  const work = await createWorkOnce(request, body, signal, "123", storage());
  assert.equal(work.description, row.description);
  await assert.rejects(extractWork(request, work.id, signal), { code: "network" });
  extractFails = false;
  assert.equal((await extractWork(request, work.id, signal))[0].status, "pending");
  assert.deepEqual(calls, ["/api/practical-works", "/api/skill-extraction/practical-work", "/api/skill-extraction/practical-work"]);
});

test("an ambiguous create blocks another POST after refresh and isolates other students", async () => {
  const browser = storage();
  const request = test.mock.fn(async () => { throw new ApiError("network"); });
  const body = workPayload({ title: "Project", type: "مشروع", concepts: ["Git"] });
  await assert.rejects(createWorkOnce(request, body, undefined, "1", browser), { code: "network" });
  await assert.rejects(createWorkOnce(request, body, undefined, "1", browser), { code: "createUncertain" });
  assert.equal(request.mock.callCount(), 1);
  assert.equal((await createWorkOnce(async () => ({ project: row }), body, undefined, "2", browser)).id, "7");
});

test("422 permits a corrected create and work validation follows the backend limits", async () => {
  const body = workPayload({ title: "A".repeat(255), type: "واجب", concepts: ["C123", "a,b"] });
  assert.equal(body.description, null);
  assert.throws(() => workPayload({ title: "A".repeat(256), type: "واجب" }), { fields: ["title", "concepts"] });
  assert.throws(() => workPayload({ title: "A", type: "واجب", concepts: ["Git", "Git"] }), { fields: ["concepts"] });
  assert.throws(() => workPayload({ title: "A", type: "واجب", concepts: ["ع"] }), { fields: ["concepts"] });
  assert.throws(() => workPayload({ title: "A", type: "واجب", concepts: Array.from({ length: 101 }, (_, i) => `Concept${i}`) }), { fields: ["concepts"] });
  const browser = storage();
  await assert.rejects(createWorkOnce(async () => { throw new ApiError("validation", 422, ["concepts.0"]); }, body, undefined, "1", browser),
    { status: 422, fields: ["concepts.0"] });
  await createWorkOnce(async () => ({ project: row }), body, undefined, "1", browser);
});

test("refresh loads authoritative work details and candidates under the active student scope", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const a = ["live-student", 1];
  const b = ["live-student", 2];
  let calls = 0;
  const request = async (path) => {
    calls++;
    if (path.endsWith("/7")) return { project: row };
    if (path.endsWith("/practical-works")) return { projects: [row] };
    if (path.endsWith("/confirmed")) return { data: [{ skill_name: "Git" }, { skill: { name: "Python" } }] };
    return { data: { candidates: [candidate(11), candidate(12, 7, "course"), candidate(13, 8)] } };
  };
  const works = await client.fetchQuery(worksQuery(a, request));
  assert.equal(client.getQueryData(worksQuery(b, request).queryKey), undefined);
  assert.equal(works[0].description, row.description);
  assert.equal((await client.fetchQuery(worksQuery(a, request, "7"))).description, row.description);
  assert.deepEqual(workCandidates(await client.fetchQuery(candidatesQuery(a, request)), "7").map(({ id }) => id), ["11"]);
  assert.deepEqual(await client.fetchQuery(confirmedSkillsQuery(a, request)), ["Git", "Python"]);
  assert.equal(worksQuery(null, request).enabled, false);
  assert.equal(calls, 4);
});

test("partial decisions retry only pending IDs from the same type and source", async () => {
  const choices = new Map([["1", true], ["2", false], ["3", true]]);
  const requests = [];
  let fail = true;
  const request = async (path, options) => {
    if (path.endsWith("/candidates")) return { candidates: [
      candidate(1, 7, "practical_work", fail ? "pending" : "confirmed"),
      candidate(2), candidate(3, 7, "course"),
    ] };
    requests.push(path);
    assert.deepEqual(options, { method: "POST", signal: undefined });
    if (fail && path.endsWith("/reject")) throw new ApiError("network");
  };
  const current = async () => workCandidates(await candidatesQuery(["live-student", 1], request).queryFn({}), "7");
  await assert.rejects(saveCandidateDecisions(request, await current(), choices), { code: "network" });
  fail = false;
  await saveCandidateDecisions(request, await current(), choices);
  assert.deepEqual(requests.map((path) => path.split("/").slice(-2).join("/")), ["1/confirm", "2/reject", "2/reject"]);
});

test("LIVE title PATCH sends no evidence fields and MOCK descriptions can be edited and persisted", async () => {
  const editing = { id: "7", title: row.title, type: "Lab", description: row.description, concepts: ["Git"] };
  const updated = await saveLiveWork(async (path, options) => {
    assert.equal(path, "/api/practical-works/7");
    assert.deepEqual(options.body, { title: "Renamed" });
    assert.equal(options.method, "PATCH");
    return { project: { ...row, title: "Renamed" } };
  }, { title: " Renamed ", type: "لاب", description: row.description, concepts: ["Git"] }, editing);
  assert.equal(updated.work.description, row.description);
  assert.equal(updated.needsExtraction, false);

  const work = { ...createWork({ title: "Lab", type: "لاب", concepts: "Git", description: "Original" }, "local"), skills: ["Git"] };
  let stored;
  const progress = createPrototypeProgress({ works: [work], completed: {} }, (value) => { stored = JSON.stringify(value); });
  progress.replace((previous) => ({ ...previous, ...editWork(previous,
    createWork({ title: "Lab", type: "لاب", description: "Updated" }, "local")) }), { persist: true });
  assert.equal(JSON.parse(stored).works[0].description, "Updated");
  assert.deepEqual(JSON.parse(stored).works[0].skills, ["Git"]);
});


test("empty, description-only, removed and unadded concepts block both kinds of save before any request", async () => {
  const request = test.mock.fn();
  const editing = { id: "7", title: "Old", type: "Project", description: "", concepts: ["Git"] };
  const base = { title: "New", type: "مشروع" };
  for (const original of [null, editing]) {
    for (const fields of [
      { concepts: [] },
      { concepts: [], description: "Known skills" },
      { concepts: [], conceptDraft: "React" },
      { concepts: ["Git"], conceptDraft: "React" },
      { concepts: ["Git", "gIt"] },
    ]) {
      await assert.rejects(saveLiveWork(request, { ...base, ...fields }, original), { fields: ["concepts"] });
    }
  }
  assert.equal(request.mock.callCount(), 0);
  assert.equal(conceptDraftError(), minimumConceptMessage);
  assert.equal(conceptDraftError({ items: ["Git"], draft: "React" }), unaddedConceptMessage);
  assert.equal(conceptDraftError({ items: ["Git"], draft: "" }), null);
  assert.equal(conceptEntryError("git", ["Git"], false), "هذه المهارة مضافة بالفعل.");
  assert.equal(workPayload({ ...base, concepts: ["Git"], description: "" }).description, null);
});

test("editor maps known aliases and keeps unknown or unchanged server types out of PATCH", async () => {
  for (const value of ["project", "Project", "University Project"]) assert.equal(workTypeLabel(value), "مشروع");
  for (const type of ["Lab", "لاب", "معمل"]) {
    assert.equal(workTypeLabel(type), "معمل");
    assert.equal(workEditorFields({ ...row, type }).type, "لاب");
  }
  assert.equal(workTypeLabel("Assignment"), "واجب");
  assert.equal(workTypeLabel("Other"), "نوع غير مدرج");
  const editing = { id: "7", title: row.title, type: "University Project", description: row.description, concepts: ["Git"] };
  const { concepts, ...fields } = workEditorFields(editing);
  const values = { ...fields, concepts: concepts.items };
  assert.equal(values.type, "مشروع");
  assert.equal(values.description, row.description);
  const request = test.mock.fn();
  assert.equal(await saveLiveWork(request, values, editing), null);
  assert.equal(request.mock.callCount(), 0);
});

test("evidence-changing edit PATCHes the existing ID once and extraction retries independently", async () => {
  const editing = { id: "7", title: row.title, type: "Project", description: row.description, concepts: ["Git"] };
  const description = "   code\n<em>render as text</em>\n";
  const calls = [];
  const request = async (path, options) => {
    calls.push([path, options.method]);
    if (options.method === "PATCH") {
      assert.deepEqual(options.body, {
        title: "Edited", work_type: "واجب", description, concepts: ["React", "Git"],
      });
      return { project: { ...row, ...options.body } };
    }
    assert.deepEqual(options.body, { source_id: 7 });
    if (calls.length === 2) throw new ApiError("network");
    return { data: { source_id: 7, source_type: "practical_work", candidates: [candidate(19)] } };
  };
  const saved = await saveLiveWork(request, {
    title: "Edited", type: "واجب", description, concepts: ["React", "Git"],
  }, editing);
  assert.equal(saved.needsExtraction, true);
  assert.equal(saved.work.description, description);
  await assert.rejects(extractWork(request, saved.work.id), { code: "network" });
  const recovered = await extractWork(request, saved.work.id);
  assert.equal(recovered[0].status, "pending");
  assert.deepEqual(calls, [
    ["/api/practical-works/7", "PATCH"],
    ["/api/skill-extraction/practical-work", "POST"],
    ["/api/skill-extraction/practical-work", "POST"],
  ]);
});

test("DELETE targets the saved ID and failed deletion leaves the list unchanged", async () => {
  const signal = new AbortController().signal;
  const works = [{ id: "7" }, { id: "8" }];
  let displayed = works;
  const remove = async (request) => {
    await deleteLiveWork(request, "7", signal);
    displayed = displayed.filter(({ id }) => id !== "7");
  };
  await assert.rejects(remove(async () => { throw new ApiError("http", 500); }), { status: 500 });
  assert.deepEqual(displayed, works);
  await remove(async (path, options) => {
    assert.equal(path, "/api/practical-works/7");
    assert.deepEqual(options, { method: "DELETE", signal });
    return null;
  });
  assert.deepEqual(displayed, [{ id: "8" }]);
});

test("review checkpoints migrate the legacy record and preserve unfinished work per student", () => {
  const browser = storage();
  const getStorage = () => browser;
  const saved = { id: "7", needsExtraction: true };
  browser.setItem("naqlah-live-work-review-v1:11", JSON.stringify(saved));
  assert.deepEqual(readWorkReviews("11", getStorage), [saved]);
  assert.deepEqual(readWorkReviews("12", getStorage), []);
  const other = { id: "8", needsExtraction: false };
  writeWorkReviews("11", [saved, other], getStorage);
  assert.deepEqual(readWorkReviews("11", getStorage), [saved, other]);
  writeWorkReviews("11", [other], getStorage);
  assert.deepEqual(readWorkReviews("11", getStorage), [other]);
  writeWorkReviews("11", [], getStorage);
  assert.deepEqual(readWorkReviews("11", getStorage), []);
});

test("candidate parsing preserves skill IDs when supplied without requiring them", () => {
  assert.deepEqual(readCandidate({
    candidate_id: 19, skill_id: 4, skill_name: "Git", source_id: 7,
    source_type: "practical_work", status: "pending",
  }), { id: "19", skillId: "4", name: "Git", sourceId: "7", sourceType: "practical_work", status: "pending" });
  assert.equal(readCandidate(candidate(11)).skillId, undefined);
});

test("server-side edit validation reports the PATCH failure without extracting or creating", async () => {
  const request = test.mock.fn(async (path, options) => {
    assert.equal(path, "/api/practical-works/7");
    assert.equal(options.method, "PATCH");
    throw new ApiError("validation", 422, ["description"]);
  });
  const editing = { id: "7", title: row.title, type: row.work_type, description: row.description, concepts: ["Git"] };
  await assert.rejects(saveLiveWork(request, { ...editing, description: "Updated" }, editing), {
    code: "validation", status: 422, fields: ["description"],
  });
  assert.equal(request.mock.callCount(), 1);
});


test("inline review choices use candidate IDs, ignore completed decisions and allow rejecting every pending chip", async () => {
  const concepts = ["JavaScript", "Node.js"];
  const extracted = [
    { id: "11", name: "JavaScript", status: "pending" },
    { id: "12", name: "JavaScript", status: "pending" },
    { id: "13", name: "Git", status: "confirmed" },
    { id: "14", name: "Python", status: "rejected" },
  ];
  const removed = new Set(["12", "13"]);
  const decisions = candidateChoices(extracted, removed);
  assert.deepEqual([...decisions], [["11", true], ["12", false]]);
  assert.deepEqual([...candidateChoices(extracted, new Set(["11", "12"]))], [["11", false], ["12", false]]);
  assert.deepEqual([...candidateChoices([], removed)], []);
  const requests = [];
  await saveCandidateDecisions(async (path) => { requests.push(path); }, extracted, decisions);
  assert.deepEqual(requests.map((path) => path.split("/").slice(-2).join("/")), ["11/confirm", "12/reject"]);
  assert.deepEqual(concepts, ["JavaScript", "Node.js"]);
  assert.equal(extracted[1].status, "pending");
});


test("review chips merge display names without losing pending IDs or marking unmatched concepts confirmed", () => {
  const concepts = Object.freeze(["HTML", "html", "Git", "Other"]);
  const candidates = Object.freeze([
    Object.freeze({ id: "1", skillId: "11", name: "html", sourceId: "7", status: "pending" }),
    Object.freeze({ id: "2", skillId: "12", name: " HTML ", sourceId: "7", status: "pending" }),
    Object.freeze({ id: "3", skillId: "13", name: "git", sourceId: "7", status: "confirmed" }),
    Object.freeze({ id: "4", skillId: "14", name: "React", sourceId: "7", status: "pending" }),
    Object.freeze({ id: "5", skillId: "15", name: "Rejected", sourceId: "7", status: "rejected" }),
  ]);

  const chips = workReviewChips(concepts, candidates, ["React", "Other"], new Set());
  assert.deepEqual(chips.map(({ name, status, pendingIds }) => [name, status, pendingIds]), [
    ["HTML", "pending", ["1", "2"]],
    ["Git", "confirmed", []],
    ["Other", undefined, []],
    ["React", "confirmed", ["4"]],
  ]);
  assert.equal(chips[1].removable, false);

  const removed = new Set([...chips[0].pendingIds, ...chips[3].pendingIds]);
  assert.deepEqual([...candidateChoices(candidates, removed)], [["1", false], ["2", false], ["4", false]]);
  assert.deepEqual(workReviewChips(concepts, candidates, ["React"], removed)
    .map(({ name, status, removable }) => [name, status, removable]), [
    ["HTML", undefined, false], ["Git", "confirmed", false],
    ["Other", undefined, false], ["React", "confirmed", false],
  ]);
  assert.deepEqual(concepts, ["HTML", "html", "Git", "Other"]);
  assert.equal(candidates[0].skillId, "11");
  assert.equal(candidates[0].status, "pending");
});

test("edit display keeps work-scoped extracted skills separate from saved concepts and payload", () => {
  const fixtures = [
    { id: "5", concepts: ["HTML"], names: ["SQL", "PHP"] },
    { id: "7", concepts: ["Python"], names: ["React", "Laravel", "SQL"] },
  ];
  for (const fixture of fixtures) {
    const work = {
      id: fixture.id,
      title: `Work ${fixture.id}`,
      type: "Project",
      concepts: fixture.concepts,
      skillRows: [
        ...fixture.concepts.map((name, index) => ({ id: `${fixture.id}-c${index}`, skillId: `${index + 1}`, name, sourceId: fixture.id, sourceType: "practical_work", status: "confirmed" })),
        ...fixture.names.map((name, index) => ({ id: `${fixture.id}-s${index}`, skillId: `${index + 10}`, name, sourceId: fixture.id, sourceType: "practical_work", status: "confirmed" })),
        { id: "other-work", skillId: "99", name: "Other", sourceId: fixture.id === "5" ? "7" : "5", sourceType: "practical_work", status: "confirmed" },
      ],
    };
    // Duplicate case/spacing collapses visually while retaining each backend record.
    work.skillRows.push({ ...work.skillRows.at(-fixture.names.length - 1), id: `${fixture.id}-duplicate`, name: ` ${fixture.concepts[0].toLowerCase()} ` });
    const shown = associatedWorkSkills(work);
    assert.deepEqual(shown.map(({ name }) => name), fixture.names);
    assert.ok(shown.every(({ candidates }) => candidates.every(({ sourceId }) => sourceId === fixture.id)));
    assert.deepEqual(workEditorFields(work).concepts.items, fixture.concepts);
    assert.deepEqual(workPayload({ title: work.title, type: work.type, concepts: fixture.concepts }).concepts, fixture.concepts);
    assert.ok(shown.every(({ candidates }) => candidates.every(({ id, skillId, status }) => id && skillId && status === "confirmed")));
  }
});

test("Roadmap review only accepts a candidate for the exact skill and saved work", () => {
  const rows = [
    { candidate_id: 1, source_id: 7, source_type: "practical_work", skill_name: "HTML", status: "pending" },
    { candidate_id: 2, source_id: 7, source_type: "practical_work", skill_name: "CSS", status: "pending" },
    { candidate_id: 3, source_id: 8, source_type: "practical_work", skill_name: "HTML", status: "pending" },
    { candidate_id: 4, source_id: 7, source_type: "cv", skill_name: "HTML", status: "pending" },
  ].map((row) => ({
    id: String(row.candidate_id),
    sourceId: String(row.source_id),
    sourceType: row.source_type,
    name: row.skill_name,
    status: row.status,
  }));

  assert.deepEqual(roadmapSkillCandidates(rows, "7", "html").map(({ id }) => id), ["1"]);
  assert.deepEqual(roadmapSkillCandidates(rows, "7", "React"), []);
});
