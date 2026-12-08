import assert from "node:assert/strict";
import test from "node:test";
import { careerPaths } from "../src/pages/careers/services/careerCatalog.js";
import { skillMatch } from "../src/pages/careers/services/careerMatching.js";
import {
  createWork,
  deleteWork,
  editWork,
  englishConceptsPattern,
  inferWorkOnlyConfirmed,
  recordWork,
} from "../src/pages/practical-work/services/workService.js";

test("practical work concepts accept English technology names and reject Arabic or blank terms", () => {
  for (const value of ["Python", "React", "C++", "C#", "Node.js", "REST APIs", "ASP.NET", "Python, Pandas", "CI/CD", "React، SQL"]) {
    assert.match(value, englishConceptsPattern);
  }
  for (const value of ["قواعد البيانات", "React, جافاسكربت", "", " ", ", ,"]) {
    assert.doesNotMatch(value, englishConceptsPattern);
  }
});

test("new work stores trimmed concepts and only links recognized, canonical skills", () => {
  const work = createWork({
    title: "  تطبيق إدارة المهام  ",
    type: "مشروع",
    concepts: "  react, JavaScript, REACT, REST APIs, Node.js, Unknown Tool  ",
    course: "مقرر سابق",
    description: "حقل سابق",
  });
  assert.equal(work.title, "تطبيق إدارة المهام");
  assert.equal(work.concepts, "react, JavaScript, REACT, REST APIs, Node.js, Unknown Tool");
  assert.deepEqual(work.skills, ["React", "JavaScript", "REST APIs", "Node.js"]);
  assert.equal(work.type, "مشروع");
  assert.equal(Object.hasOwn(work, "course"), false);
  assert.equal(Object.hasOwn(work, "description"), true);
});

test("saving work preserves prior evidence, deduplicates confirmations and updates Skill Match", () => {
  const legacy = { title: "عمل سابق", course: "مقرر سابق", description: "وصف سابق" };
  const existing = { name: "React", source: "Projects", fromCv: true };
  const state = {
    works: [legacy],
    candidates: [existing],
    confirmed: ["react"],
    completed: { "concept:Git": { title: "Git" } },
  };
  const work = createWork({ title: "تطبيق", type: "مشروع", concepts: "React, Git, React" });
  const patch = recordWork(state, work, "project:web", "تطوير الويب");
  assert.deepEqual(patch.confirmed, ["React", "Git"]);
  assert.deepEqual(patch.review, patch.confirmed);
  assert.deepEqual(patch.candidates, [existing, { name: "Git", source: "عمل تطبيقي" }]);
  assert.deepEqual(patch.works, [legacy, work]);
  assert.deepEqual(patch.completed["project:web"], {
    workId: work.id, title: "تطبيق", pathName: "تطوير الويب", skills: ["React", "Git"],
  });
  assert.equal(patch.completed["concept:Git"], state.completed["concept:Git"]);
  assert.equal(skillMatch(careerPaths.find(({ id }) => id === "web"), patch.confirmed), 0);
});

const emptyState = {
  works: [], confirmed: [], candidates: [], review: [], completed: {},
  manualSkills: [], unconfirmedManualSkills: [], workOnlyConfirmed: [],
};
const web = careerPaths.find(({ id }) => id === "web");
const makeWork = (id, concepts, type = "مشروع") => createWork({ title: id, concepts, type }, id);

test("editing replaces the right work and recalculates Skill Match while preserving CV evidence", () => {
  const cvCandidate = { name: "JavaScript", source: "Projects", fromCv: true };
  const original = makeWork("first", "React, JavaScript, SQL");
  const other = makeWork("second", "Pandas", "لاب");
  const state = {
    ...emptyState,
    candidates: [cvCandidate],
    confirmed: ["JavaScript"],
  };
  const afterAdd = { ...state, ...recordWork(state, original) };
  const afterSecondAdd = { ...afterAdd, ...recordWork(afterAdd, other) };
  const updated = makeWork(original.id, "Python, Git, SQL", "واجب");
  updated.title = "Updated title";
  const patch = editWork(afterSecondAdd, updated);
  assert.deepEqual(patch.works, [updated, other]);
  assert.equal(patch.works[1], other);
  assert.deepEqual(patch.confirmed, ["JavaScript", "SQL", "Pandas", "Python", "Git"]);
  assert.equal(patch.candidates[0], cvCandidate);
  assert.ok(!patch.candidates.some(({ name }) => name === "React"));
  assert.equal(skillMatch(web, patch.confirmed), 14);
});

test("deleting work removes its sole confirmations and keeps shared work skills and independent CV skills", () => {
  const state = { ...emptyState, confirmed: ["Python"] };
  const first = makeWork("first", "Python, React, SQL", "لاب");
  const second = makeWork("second", "SQL, Git", "واجب");
  const firstSaved = { ...state, ...recordWork(state, first) };
  const bothSaved = { ...firstSaved, ...recordWork(firstSaved, second) };
  const remaining = { ...bothSaved, ...deleteWork(bothSaved, first.id) };
  assert.deepEqual(remaining.works, [second]);
  assert.deepEqual(remaining.confirmed, ["Python", "SQL", "Git"]);
  assert.deepEqual(remaining.candidates.map(({ name }) => name), ["SQL", "Git"]);
  const emptyAgain = deleteWork(remaining, second.id);
  assert.deepEqual(emptyAgain.works, []);
  assert.deepEqual(emptyAgain.confirmed, ["Python"]);
  assert.equal(skillMatch(web, emptyAgain.confirmed), 0);
  assert.throws(() => editWork(remaining, first), /Work record not found/);
  assert.throws(() => deleteWork(remaining, first.id), /Work record not found/);
});

test("legacy work-only evidence is removed and ambiguous prior confirmations are preserved", () => {
  const work = { ...makeWork("legacy", "SQL, Python, HTML"), description: "Old description" };
  const legacy = {
    ...emptyState,
    works: [work],
    confirmed: ["SQL", "Python", "HTML"],
    candidates: ["SQL", "Python"].map((name) => ({ name, source: "عمل تطبيقي" })),
    cvReview: { file: "resume.pdf", skills: ["python"] },
    workOnlyConfirmed: undefined,
  };
  assert.deepEqual(inferWorkOnlyConfirmed(legacy), ["sql"]);
  const pickedFile = { ...legacy, cvReview: null, cv: "سيرة تجريبية" };
  assert.deepEqual(inferWorkOnlyConfirmed(pickedFile), ["sql", "python"]);
  assert.deepEqual(inferWorkOnlyConfirmed({
    ...pickedFile,
    candidates: [...legacy.candidates, { name: "Python", source: "Technical Skills" }],
  }), ["sql"]);
  assert.deepEqual(deleteWork(legacy, work.id).confirmed, ["Python", "HTML"]);
  assert.equal(editWork(legacy, makeWork(work.id, "SQL")).works[0].description, work.description);
});

test("a later CV review supplies independent evidence for a work-confirmed skill", () => {
  const first = makeWork("first", "Python, React");
  const saved = { ...emptyState, cv: "resume.pdf", ...recordWork(emptyState, first) };
  const withCv = {
    ...saved,
    cvReview: { file: "resume.pdf", skills: ["python"] },
    candidates: saved.candidates.map((skill) => skill.name === "Python"
      ? { name: "Python", source: "Technical Skills", fromCv: true }
      : skill),
    workOnlyConfirmed: ["react"],
  };
  assert.deepEqual(withCv.workOnlyConfirmed, ["react"]);
  assert.deepEqual(deleteWork(withCv, first.id).confirmed, ["Python"]);
});

test("a title-only edit respects explicit skill removal and maintains linked roadmap records", () => {
  const first = makeWork("first", "React");
  const previous = { ...emptyState, completed: { "concept:Git": { title: "Git" } } };
  const saved = { ...previous, ...recordWork(previous, first, "project:web", "Web") };
  const unconfirmed = { ...saved, confirmed: [], review: [], workOnlyConfirmed: [] };
  const edited = { ...unconfirmed, ...editWork(unconfirmed, { ...first, title: "Renamed" }) };
  assert.deepEqual(edited.confirmed, []);
  assert.equal(edited.completed["project:web"].title, "Renamed");
  assert.deepEqual(deleteWork(edited, first.id).completed, previous.completed);
});

test("work with valid English but unrecognized concepts adds no confirmed skills", () => {
  const work = createWork({ title: "تجربة", type: "لاب", concepts: "Unknown Tool" });
  const patch = recordWork({ confirmed: [], candidates: [], works: [] }, work);
  assert.deepEqual(patch.works, [work]);
  assert.deepEqual(patch.confirmed, []);
  assert.deepEqual(patch.candidates, []);
});

test("a metadata-only edit preserves legacy concepts, skills, and unrelated completions", () => {
  const work = {
    id: "legacy",
    title: "تطبيق قديم",
    type: "مشروع",
    concepts: "قواعد البيانات",
    skills: ["قواعد البيانات"],
    course: "مقرر سابق",
    description: "وصف محفوظ",
  };
  const attachedCompletion = { workId: work.id, title: work.title, skills: work.skills };
  const unlinkedCompletion = { title: work.title, skills: work.skills };
  const state = {
    ...emptyState,
    works: [work],
    confirmed: work.skills,
    completed: { "project:web": attachedCompletion, "project:data": unlinkedCompletion },
  };
  const fields = createWork({ title: "عنوان جديد", type: work.type }, work.id);
  const edited = editWork(state, fields);
  assert.deepEqual(edited.works, [{ ...work, title: "عنوان جديد" }]);
  assert.deepEqual(edited.completed["project:web"], { ...attachedCompletion, title: "عنوان جديد" });
  assert.equal(edited.completed["project:data"], unlinkedCompletion);
  assert.equal(Object.hasOwn(edited, "confirmed"), false);
  assert.equal(deleteWork({ ...state, ...edited }, work.id).completed["project:data"], unlinkedCompletion);
});

test("saving work preserves draft skill review choices and course coverage", () => {
  const state = {
    ...emptyState,
    candidates: [{ name: "HTML", source: "أضفتها يدويًا" }],
    confirmed: ["Python"],
    review: ["HTML"],
    covered: ["SQL"],
  };
  const saved = { ...state, ...recordWork(state, makeWork("first", "Git")) };
  assert.deepEqual(saved.confirmed, ["Python", "Git"]);
  assert.deepEqual(saved.review, ["HTML", "Git"]);
  assert.deepEqual(saved.covered, ["SQL"]);
  assert.deepEqual(deleteWork(saved, "first").review, ["HTML"]);
});
