import assert from "node:assert/strict";
import test from "node:test";
import { createLiveProgress } from "../src/shared/context/liveProgressStorage.js";
import { createPrototypeProgress, prototypeProgressKey } from "../src/shared/context/prototypeProgressStorage.js";

const first = { id: "101", name: "First student", email: "first@example.test", major: "Computer Science" };
const second = { id: "102", name: "Second student", email: "second@example.test", major: "Software Engineering" };
const initial = () => ({ cv: "", path: "", confirmed: [], works: [], onboarding: true });
const normalize = (state) => ({ ...initial(), ...state });

function storageFixture() {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  return { values, open: (user) => createLiveProgress(user, initial, normalize, () => storage) };
}

test("LIVE restores progress for a verified student and saves only feature data", () => {
  const { values, open } = storageFixture();
  const progress = open(first);
  progress.replace({
    ...progress.current,
    cv: "resume.pdf",
    cvReview: { file: "resume.pdf", skills: ["python"], bytes: "synthetic-file-contents" },
    candidates: [{ name: "Python", source: "Projects", fromCv: true }],
    confirmed: ["Python"],
    manualSkills: ["Git"],
    interests: { question: 5 },
    interestSubmitted: true,
    interestVersion: 2,
    path: "web",
    pathMode: "interest",
    started: true,
    onboarding: false,
    completed: { lesson: { workId: "work-1", title: "Project", pathName: "Web", skills: ["Python"] } },
    works: [{ id: "work-1", title: "Project", type: "project", concepts: "Python", skills: ["Python"] }],
    workOnlyConfirmed: ["python"],
    avatar: "synthetic-avatar",
    logged: true,
    token: "synthetic-token",
    password: "synthetic-password",
    file: new File(["synthetic-file-contents"], "resume.pdf"),
  });
  progress.persist();
  const reloaded = open(first).current;

  for (const field of ["candidates", "confirmed", "manualSkills", "interests", "interestVersion",
    "interestSubmitted", "path", "pathMode", "started", "onboarding", "completed", "works", "workOnlyConfirmed"]) {
    assert.deepEqual(reloaded[field], progress.current[field], field);
  }
  assert.equal(reloaded.cv, "resume.pdf");
  assert.deepEqual(reloaded.cvReview, { file: "resume.pdf", skills: ["python"] });
  assert.equal(reloaded.email, first.email);
  assert.doesNotMatch([...values.values()][0], /synthetic-|first@example\.test|Computer Science|First student/);
});

test("guest, MOCK, and different verified accounts cannot load one another's progress", () => {
  const { values, open } = storageFixture();
  const mock = createPrototypeProgress({ path: "mock" }, (state) => {
    values.set(prototypeProgressKey, JSON.stringify(state));
  });
  mock.persist();
  open(first).replace({ ...initial(), path: "first" }, { persist: true });
  open(second).replace({ ...initial(), path: "second" }, { persist: true });
  assert.equal(open(null).current.path, "");
  open(null).persist();
  assert.equal(values.size, 3);
  assert.equal(open(first).current.path, "first");
  assert.equal(open(second).current.path, "second");
  assert.equal(JSON.parse(values.get(prototypeProgressKey)).path, "mock");
});

test("reset clears only the current student's progress and restores verified identity", () => {
  const { open } = storageFixture();
  const progress = open(first);
  progress.replace({ ...progress.current, path: "first", name: "Local draft", cv: "resume.pdf" }, { persist: true });
  open(second).replace({ ...initial(), path: "second" }, { persist: true });

  assert.deepEqual(progress.reset(), {
    ...initial(), name: first.name, email: first.email, major: first.major,
  });
  assert.equal(open(first).current.cv, "");
  assert.equal(open(second).current.path, "second");
});

test("unavailable progress storage does not block sign-in or report a failed reset as saved", () => {
  const storage = () => { throw new Error("Storage unavailable"); };
  const progress = createLiveProgress(first, initial, normalize, storage);
  progress.replace({ ...progress.current, path: "web" });
  assert.equal(progress.current.email, first.email);
  assert.throws(() => progress.reset(), /Storage unavailable/);
  assert.equal(progress.current.path, "web");
});
