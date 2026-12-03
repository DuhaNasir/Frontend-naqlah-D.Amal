import assert from "node:assert/strict";
import test from "node:test";
import { normalizeWorkProgress, patchWorkProgress } from "../src/pages/practical-work/services/workProgress.js";
import {
  createPrototypeProgress,
  prototypeProgressKey,
} from "../src/shared/context/prototypeProgressStorage.js";

test("legacy work normalization preserves progress and assigns stable unique IDs", () => {
  const legacy = {
    logged: true,
    major: "علوم الحاسب",
    interests: { question: 0 },
    covered: ["Git"],
    works: [
      { title: "مشروع سابق", id: "same", concepts: "قواعد البيانات", skills: ["SQL"], course: "قواعد البيانات", description: "وصف" },
      { title: "مشروع ثان", id: "same", skills: [] },
      { title: "بلا معرّف", skills: [] },
      { title: "موجود", id: "legacy-work-2", skills: [] },
    ],
    candidates: [{ name: "SQL", source: "عمل تطبيقي" }],
    confirmed: ["SQL"],
    review: ["SQL"],
    completed: {
      "project:web": { title: "بدون معرّف عمل", skills: ["SQL"] },
      "project:data": { title: "رابط غير محدد", workId: "same", skills: ["SQL"] },
      "project:security": { title: "رابط معروف", workId: "legacy-work-2", skills: [] },
    },
  };
  const normalized = normalizeWorkProgress(legacy);
  assert.equal(normalized.works[0].id, "same");
  assert.equal(normalized.works[3].id, "legacy-work-2");
  assert.equal(new Set(normalized.works.map(({ id }) => id)).size, 4);
  assert.equal(normalized.works[0].description, "وصف");
  assert.equal(normalized.works[0].course, "قواعد البيانات");
  assert.equal(normalized.completed["project:web"], legacy.completed["project:web"]);
  assert.deepEqual(normalized.completed["project:data"], { title: "رابط غير محدد", skills: ["SQL"] });
  assert.equal(normalized.completed["project:security"], legacy.completed["project:security"]);
  assert.equal(normalized.logged, true);
  assert.equal(normalized.major, legacy.major);
  assert.deepEqual(normalized.interests, { question: 0 });
  assert.deepEqual(normalized.covered, ["Git"]);
  assert.deepEqual(normalized.workOnlyConfirmed, ["sql"]);
  assert.deepEqual(normalizeWorkProgress(legacy), normalized);
  assert.deepEqual(normalizeWorkProgress(JSON.parse(JSON.stringify(normalized))), normalized);
});

test("an explicit empty provenance list is preserved", () => {
  const normalized = normalizeWorkProgress({
    works: [{ title: "عمل", skills: ["SQL"] }],
    candidates: [{ name: "SQL", source: "عمل تطبيقي" }],
    confirmed: ["SQL"],
    review: ["SQL"],
    workOnlyConfirmed: [],
  });
  assert.deepEqual(normalized.workOnlyConfirmed, []);
});

test("strict progress writes fail before publication and can be retried", () => {
  let blocked = true;
  const storage = {};
  const initial = { works: [] };
  const store = createPrototypeProgress(initial, (next) => {
    if (blocked) throw new Error("Storage unavailable");
    storage[prototypeProgressKey] = JSON.stringify(next);
  });
  const add = (previous) => ({ ...previous, works: [...previous.works, { id: "work" }] });
  assert.throws(() => store.replace(add, { persist: true }), /Storage unavailable/);
  assert.equal(store.current, initial);
  assert.equal(Object.hasOwn(storage, prototypeProgressKey), false);
  blocked = false;
  const saved = store.replace(add, { persist: true });
  assert.equal(store.current, saved);
  assert.deepEqual(JSON.parse(storage["naqlah-onboarding-prototype-v1"]), saved);
});

test("ordinary writes use the latest consecutive prototype updates", () => {
  const writes = [];
  const store = createPrototypeProgress({ logged: false }, (next) => writes.push(next));
  store.replace({ logged: false, name: "Preview", major: "علوم الحاسب" });
  store.replace((previous) => ({ ...previous, logged: true }));
  assert.deepEqual(writes, []);
  store.persist();
  assert.deepEqual(writes, [{ logged: true, name: "Preview", major: "علوم الحاسب" }]);
  store.replace((previous) => ({ ...previous, works: [] }), { persist: true });
  store.persist();
  assert.equal(writes.length, 2);
});

test("legacy skill review preserves accepted independent CV and manual evidence", () => {
  const state = {
    cv: "resume.pdf",
    candidates: [
      { name: "React", source: "Projects" },
      { name: "Git", source: "أضفتها يدويًا" },
      { name: "SQL", source: "عمل تطبيقي" },
      { name: "Python", source: "Technical Skills", fromCv: true },
      { name: "CSS", source: "مؤكدة سابقًا" },
    ],
    confirmed: ["React", "Git", "SQL", "Python", "CSS"],
    workOnlyConfirmed: ["react", "git", "sql", "python", "css"],
  };
  const reviewed = patchWorkProgress(state, { confirmed: ["React", "SQL", "Python", "CSS"] });
  assert.deepEqual(reviewed.workOnlyConfirmed, ["git", "sql", "css"]);
  const reselected = patchWorkProgress(reviewed, { confirmed: [...reviewed.confirmed, "Git"] });
  assert.deepEqual(reselected.workOnlyConfirmed, ["sql", "css"]);
  const explicit = patchWorkProgress(state, { confirmed: ["React"], workOnlyConfirmed: ["react"] });
  assert.deepEqual(explicit.workOnlyConfirmed, ["react"]);
});
