import assert from "node:assert/strict";
import test from "node:test";
import {
  prepareCvReview,
  manualSkillSource,
  removeReviewedSkill,
  sampleSkills,
} from "../src/pages/auth/services/demoExtraction.js";
import { restoreReviewedSkill } from "../src/pages/auth/services/skillReviewService.js";
import { careerPaths } from "../src/pages/careers/services/careerCatalog.js";
import { skillGap, skillMatch } from "../src/pages/careers/services/careerMatching.js";

const web = careerPaths.find(({ id }) => id === "web");

function reviewCv() {
  const initial = {
    cv: "resume.pdf",
    confirmed: [],
    manualSkills: [],
    unconfirmedManualSkills: [],
    covered: ["Git"],
  };
  return { ...initial, ...prepareCvReview(initial, sampleSkills) };
}

test("CV review confirms the six extracted skills and keeps their sources", () => {
  const state = reviewCv();
  assert.deepEqual(state.confirmed, sampleSkills.map(({ name }) => name));
  assert.deepEqual(state.review, state.confirmed);
  assert.deepEqual(state.candidates.map(({ source }) => source), sampleSkills.map(({ source }) => source));
  assert.equal(skillMatch(web, state.confirmed), 43);
});

test("removing a skill clears its confirmation and survives reopening the same CV", () => {
  const state = { ...reviewCv(), manualSkills: ["Javascript", "Git"] };
  const removed = { ...state, ...removeReviewedSkill(state, " javascript ") };
  assert.deepEqual(removed.confirmed, ["HTML", "CSS", "React", "Python", "SQL"]);
  assert.deepEqual(removed.review, removed.confirmed);
  assert.deepEqual(removed.manualSkills, ["Git"]);
  assert.equal(skillMatch(web, removed.confirmed), 29);
  assert.ok(skillGap(web, removed.confirmed).missing.includes("JavaScript"));
  assert.equal(removed.candidates, state.candidates);
  assert.deepEqual(removed.covered, ["Git"]);

  const saved = JSON.parse(JSON.stringify(removed));
  assert.deepEqual(prepareCvReview(saved, sampleSkills).confirmed, removed.confirmed);
  assert.ok(prepareCvReview({ ...saved, cv: "new.pdf" }, sampleSkills).confirmed.includes("JavaScript"));
});

test("removing every CV skill leaves an empty review when the same CV is reopened", () => {
  const state = reviewCv();
  const cleared = state.confirmed.reduce(
    (current, name) => ({ ...current, ...removeReviewedSkill(current, name) }),
    state,
  );
  assert.deepEqual(cleared.confirmed, []);
  assert.deepEqual(cleared.review, []);
  assert.equal(skillMatch(web, cleared.confirmed), null);
  assert.deepEqual(prepareCvReview(cleared, sampleSkills).confirmed, []);
});

test("removals persist when reopening a CV from an older saved review", () => {
  const state = { ...reviewCv(), cvReview: null, candidates: sampleSkills };
  const withoutCss = { ...state, ...removeReviewedSkill(state, "CSS") };
  const removed = { ...withoutCss, ...removeReviewedSkill(withoutCss, "JavaScript") };

  assert.deepEqual(prepareCvReview(removed, sampleSkills).confirmed, [
    "HTML", "React", "Python", "SQL",
  ]);
  assert.deepEqual(
    prepareCvReview({ ...removed, cv: "new.pdf" }, sampleSkills).confirmed,
    [...removed.confirmed, "CSS", "JavaScript"],
  );
});

test("rechecking an extracted skill restores its contribution to Skill Match", () => {
  const state = reviewCv();
  const javaScript = state.candidates.find(({ name }) => name === "JavaScript");
  const unchecked = { ...state, ...removeReviewedSkill(state, javaScript.name) };
  assert.equal(skillMatch(web, unchecked.confirmed), 29);

  const rechecked = { ...unchecked, ...restoreReviewedSkill(unchecked, javaScript) };
  assert.equal(skillMatch(web, rechecked.confirmed), 43);
  assert.ok(rechecked.review.includes(javaScript.name));
});

test("an unchecked manual skill is removed from saved entries and can be rechecked", () => {
  const state = { ...reviewCv(), manualSkills: ["Git"] };
  const unchecked = { ...state, ...removeReviewedSkill(state, "Git") };
  assert.deepEqual(unchecked.manualSkills, []);
  const rechecked = restoreReviewedSkill(unchecked, { name: "Git", source: manualSkillSource });
  assert.deepEqual(rechecked.manualSkills, ["Git"]);
});
