import assert from "node:assert/strict";
import test from "node:test";
import {
  manualSkillSource,
  prepareCvReview,
  previouslyConfirmedSource,
  removeReviewedSkill,
  sampleSkills,
  skillKey,
} from "../src/pages/auth/services/demoExtraction.js";
import {
  getReviewedSkills,
  hasCvReview,
  prepareManualReview,
  restoreReviewedSkill,
} from "../src/pages/auth/services/skillReviewService.js";
import { normalizeWorkProgress, patchWorkProgress } from "../src/pages/practical-work/services/workProgress.js";
import { createWork, deleteWork, recordWork } from "../src/pages/practical-work/services/workService.js";
import {
  applyCvSkillPatch,
  normalizeCvSkillState,
  projectCvSkillState,
} from "../src/shared/context/cvSkillState.js";

const manual = (name) => ({ name, source: manualSkillSource });
const work = (name) => ({ name, source: "عمل تطبيقي" });
const skillKeys = ({ confirmed }) => new Set(confirmed.map(skillKey));

test("legacy manual drafts remain visible and unchecked while submitted manual skills remain confirmed", () => {
  const saved = normalizeCvSkillState({
    candidates: [manual("js custom"), manual("git"), work("React"), manual("React")],
    confirmed: [" gIt ", "react"],
    review: ["Git", "js custom", "React"],
    workOnlyConfirmed: ["react"],
  });
  assert.deepEqual(saved.confirmed, ["React"]);
  assert.deepEqual(saved.manualSkills, ["js custom", "Git", "React"]);
  assert.deepEqual(saved.unconfirmedManualSkills, ["js custom", "React"]);
  assert.deepEqual(saved.review, ["React"]);
  const projected = projectCvSkillState(saved);
  assert.deepEqual(projected.confirmed, ["React", "Git"]);
  assert.deepEqual(getReviewedSkills(projected, skillKeys(projected)), [work("React"), manual("Git"), manual("js custom")]);
  assert.deepEqual(normalizeCvSkillState(JSON.parse(JSON.stringify(saved))), saved);
});

test("legacy same-file CV exclusions survive review without treating work evidence as CV evidence", () => {
  const stored = normalizeCvSkillState({
    cv: "older.pdf",
    candidates: [{ name: "React", source: "Projects" }, work("Git")],
    confirmed: ["Git"],
  });
  assert.deepEqual(stored.cvReview, { file: "older.pdf", skills: ["react"] });
  assert.equal(hasCvReview(stored), true);
  assert.deepEqual(getReviewedSkills(stored, skillKeys(stored)), stored.candidates);
  const reviewed = applyCvSkillPatch(stored, (state) => prepareCvReview(state, sampleSkills));
  assert.equal(reviewed.confirmed.includes("React"), false);
  assert.ok(reviewed.candidates.some(({ name, source }) => name === "Git" && source === "عمل تطبيقي"));
  assert.ok(prepareCvReview({ ...stored, cv: "new.pdf" }, sampleSkills).confirmed.includes("React"));
  const skipped = applyCvSkillPatch(stored, prepareManualReview(stored));
  assert.deepEqual(skipped.candidates, [work("Git")]);
  assert.equal(hasCvReview(skipped), false);
});

test("profile and skip patches preserve raw confirmation independently of the manual projection", () => {
  const state = normalizeCvSkillState({ confirmed: ["React"], manualSkills: ["react", "Git"] });
  const projected = projectCvSkillState(state);
  assert.deepEqual(projected.confirmed, ["React", "Git"]);
  const next = applyCvSkillPatch(state, (raw) => {
    assert.deepEqual(raw.confirmed, ["React"]);
    return prepareManualReview(projected);
  });
  assert.deepEqual(next.confirmed, ["React"]);
  assert.deepEqual(next.review, ["React"]);
  assert.deepEqual(next.candidates, [{ name: "React", source: previouslyConfirmedSource }]);
  assert.deepEqual(projectCvSkillState(next).confirmed, projected.confirmed);
});

test("CV updates work-only evidence if present without adding the optional marker to older saves", () => {
  const prior = normalizeCvSkillState({
    cv: "cv.pdf", confirmed: ["React", "Git"], candidates: [work("React"), work("Git")],
  });
  const onlyCv = applyCvSkillPatch(prior, (state) => prepareCvReview(state, sampleSkills));
  assert.equal(Object.hasOwn(onlyCv, "workOnlyConfirmed"), false);
  assert.equal(Object.hasOwn(removeReviewedSkill(onlyCv, "Git"), "workOnlyConfirmed"), false);

  const withWork = applyCvSkillPatch({ ...prior, workOnlyConfirmed: ["react", "git"] }, (state) =>
    prepareCvReview(state, sampleSkills));
  assert.deepEqual(withWork.workOnlyConfirmed, ["git"]);
  const unchecked = applyCvSkillPatch(withWork, (state) => removeReviewedSkill(state, "Git"));
  assert.deepEqual(unchecked.workOnlyConfirmed, []);
  assert.equal(unchecked.cvReview.skills.includes("git"), false);
  const checked = applyCvSkillPatch(unchecked, (state) => restoreReviewedSkill(state, { ...work("Git"), workOnly: true }));
  assert.deepEqual(checked.workOnlyConfirmed, ["git"]);
});

test("rechecking a CV skill preserves unrelated work-only evidence until its work is deleted", () => {
  const initial = normalizeCvSkillState(normalizeWorkProgress({ cv: "example.pdf" }));
  const cvSkills = sampleSkills.filter(({ name }) => name === "React" || name === "CSS");
  const reviewed = applyCvSkillPatch(initial, (state) => prepareCvReview(state, cvSkills));
  const rejected = applyCvSkillPatch(reviewed, (state) => removeReviewedSkill(state, "React"));
  const work = createWork({ title: "Example", type: "Project", concepts: "React" }, "work-1");
  const withWork = patchWorkProgress(rejected, (state) => recordWork(state, work));
  assert.deepEqual(withWork.workOnlyConfirmed, ["react"]);

  const unchecked = applyCvSkillPatch(withWork, (state) => removeReviewedSkill(state, "CSS"));
  const rechecked = patchWorkProgress(unchecked, (state) =>
    restoreReviewedSkill(state, { name: "CSS", source: "Technical Skills", workOnly: false }));
  assert.deepEqual(rechecked.workOnlyConfirmed, ["react"]);

  const deleted = patchWorkProgress(rechecked, (state) => deleteWork(state, work.id));
  assert.deepEqual(deleted.confirmed, ["CSS"]);
});

test("CV normalization leaves profile, career, course, and work progress intact", () => {
  const untouched = {
    logged: true,
    name: "طالب",
    email: "student@example.test",
    avatar: "data:image/png;base64,fixture",
    major: "علوم الحاسب",
    interests: { activity: 0 },
    covered: ["Git"],
    courses: [{ name: "Git and GitHub" }],
    works: [{ id: "work-1", course: "course", description: "description" }],
    completed: { "project:web": { title: "work", workId: "work-1" } },
  };
  const recovered = normalizeCvSkillState({
    ...untouched,
    candidates: [null, { name: 1 }],
    manualSkills: "Git",
    review: [null, ""],
    cvReview: { file: 10, skills: ["js"] },
  });
  for (const [key, value] of Object.entries(untouched)) assert.equal(recovered[key], value);
  assert.deepEqual(recovered.candidates, []);
  assert.deepEqual(recovered.manualSkills, []);
  assert.deepEqual(recovered.review, []);
  assert.equal(recovered.cvReview, null);
});
